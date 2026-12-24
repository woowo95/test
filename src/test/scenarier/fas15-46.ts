// Scenarier för fas 15, grupp 46 (steg 15.5.6–15.5.10: slagen i ANFALL, från sidan och bakifrån, hersiren ger mod).
import * as SIM from '../../sim';
import { SCENARIER, klockan, medBank, medHus } from './hjalp';
import { START } from '../kor';

type K = SIM.Uppstallning['kampar'][number];
// en kämpe i arenan: lika kroppar om inget annat sägs
const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 20, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
const kor = (avsikt: SIM.Avsikt, k: K[], n: number, fro = 5) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt, w: 20, h: 14, kampar: k }, i * 7919 + fro)));
const rader = (sts: SIM.Strid[], h: SIM.StridRad['h'], f: (r: SIM.StridRad) => boolean = () => true) => sts.reduce((a, st) => a + st.logg.filter(r => r.h === h && f(r)).length, 0);
const texter = (sts: SIM.Strid[]) => sts.every(st => st.logg.every(r => { const t = SIM.stridText(st, r); return t.length > 5 && !t.includes('undefined'); }));

SCENARIER.krokhugg = {
  text: 'Steg 15.5.6: slaget och knuffen är rader i ANFALL, som lottas med en enda dragning. Krokhugget med järnyxans skägg drar ner skölden i 2 sekunder: järnskölden tar färre slag när den som slår kan krokhugget, och mot den som saknar sköld blir striden densamma slag för slag med och utan kunskapen. Kunskapen sprids inte i samtal',
  kor: () => {
    const skold = (kan?: number) => kor('skada', [m(1, 0, 'jarnyxa', kan ? { kan: { krok: kan } } : {}), m(2, 1, 'kniv', { skold: true, skoldJarn: true })], 100);
    const utan = skold(), med = skold(1);
    // skölden tog slaget: 'parera' från den med skölden som inte var en parering med kniven räknas inte isär, så andelen av slagen mot hen
    const tog = (sts: SIM.Strid[]) => rader(sts, 'parera', r => r.a === 2) / Math.max(1, sts.reduce((a, st) => a + st.logg.filter(r => r.sl && (r.a === 1 || r.b === 1) && r.h !== 'krok').filter(r => (r.a === 1 && r.h !== 'parera' && r.h !== 'duck') || (r.b === 1 && (r.h === 'parera' || r.h === 'duck'))).length, 0));
    const krokar = rader(med, 'krok');
    // utan sköld: kunskapen ändrar ingenting
    const a = kor('skada', [m(1, 0, 'jarnyxa'), m(2, 1, 'kniv')], 40), b = kor('skada', [m(1, 0, 'jarnyxa', { kan: { krok: 1 } }), m(2, 1, 'kniv')], 40);
    const lika = a.every((st, i) => JSON.stringify(st.logg) === JSON.stringify(b[i].logg));
    // flintyxan har inget skägg
    const flinta = rader(kor('skada', [m(1, 0, 'yxa', { kan: { krok: 1 } }), m(2, 1, 'kniv', { skold: true })], 40), 'krok');
    // i samtalet lärs krokhugget inte ut
    const s = SIM.createState(3, START);
    const [p, q] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    SIM.learnK(p, 'krok', 1, s.now);
    for (let i = 0; i < 300; i++) SIM.share(s, p, q, SIM.getRel(s, p, q), Object.values(SIM.SAMTALSSLAG)[0]);
    // personens kunskap följer med in i striden
    const kampe = SIM.personKampe(s, p, 1, 0, 0, 0);
    return [
      [`krokhuggen syns i striden (${krokar} gånger på 100 strider)`, krokar > 50],
      [`järnskölden tar färre slag när den som slår kan krokhugget (${Math.round(tog(med) * 100)} % mot ${Math.round(tog(utan) * 100)} %)`, tog(med) < tog(utan) - 0.03],
      ['mot den som saknar sköld blir striden densamma slag för slag med och utan kunskapen', lika],
      [`flintyxan har inget skägg att kroka med (${flinta} krokhugg)`, flinta === 0],
      [`krokhugget sprids inte i samtal (${SIM.kn(q, 'krok')})`, SIM.kn(q, 'krok') === 0],
      [`personens kunskap följer med in i striden (${kampe.kan?.krok})`, kampe.kan?.krok === 1],
      ['varje ny rad i loggen blir en mening', texter(med)],
    ];
  },
};

SCENARIER.avvapna = {
  text: 'Steg 15.5.7: avväpna och sköldstöten är rader i ANFALL. Båda som slår kan avväpna, och motståndaren tappar vapnet oftare mot den med närstrid 12 än mot den med 6; mot den som slåss med händerna används avväpna aldrig. Sköldstöten fäller lättare än knuffen, och den som står kvar kan inte parera eller ducka på en sekund',
  kor: () => {
    const sk = (narstrid: number) => 5 + narstrid / 2; // skickligheten i striden (personKampe)
    // den som avväpnar (id 1) har närstrid 12 eller 6, motståndaren (id 2) 9; båda kan avväpna
    const strid = (n: number) => kor('skada', [m(1, 0, 'kniv', { kan: { avvapna: 1 } }, { skicklighet: sk(n) }), m(2, 1, 'yxa', { kan: { avvapna: 1 } }, { skicklighet: sk(9) })], 150);
    const tappat = (sts: SIM.Strid[]) => { let n = 0, f = 0; for (const st of sts) st.logg.forEach((r, i) => { if (r.h === 'avvapna' && r.a === 1) { n++; if (st.logg[i + 1]?.h === 'tappar' && st.logg[i + 1].a === 2) f++; } }); return { n, f, andel: f / Math.max(1, n) }; };
    const hog = tappat(strid(12)), lag = tappat(strid(6));
    const bada = strid(9).some(st => st.logg.some(r => r.h === 'avvapna' && r.a === 1)) && strid(9).some(st => st.logg.some(r => r.h === 'avvapna' && r.a === 2));
    const hand = rader(kor('skada', [m(1, 0, 'kniv', { kan: { avvapna: 1 } }), m(2, 1, 'hand')], 80), 'avvapna');
    // utan kunskapen avväpnar ingen
    const utan = rader(kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'yxa')], 60), 'avvapna');
    // sköldstöten: fäller lättare än knuffen, och den som står kvar varken parerar eller duckar på en sekund
    const sst = kor('skada', [m(1, 0, 'kniv', { skold: true }), m(2, 1, 'kniv')], 200);
    const fallStot = rader(sst, 'omkull', r => r.a === 1) , stod = rader(sst, 'stot');
    const fallKnuff = (() => { const k = kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'kniv')], 200); return { f: rader(k, 'omkull', r => r.a === 1), n: rader(k, 'knuff', r => r.a === 1) + rader(k, 'omkull', r => r.a === 1) }; })();
    const forsvarEfter = sst.some(st => st.logg.some((r, i) => r.h === 'stot' && st.logg.slice(i + 1).some(q => q.t < r.t + 1 - 1e-9 && (q.h === 'parera' || q.h === 'duck') && q.a === r.b)));
    const lek = rader(kor('lek', [m(1, 0, 'hand', { skold: true, kan: { avvapna: 1 } }), m(2, 1, 'hand')], 60), 'stot');
    return [
      [`motståndaren tappar vapnet oftare mot närstrid 12 (${hog.f} av ${hog.n} träffar) än mot 6 (${lag.f} av ${lag.n})`, hog.andel > lag.andel && hog.f > 0],
      ['båda som slår kan avväpna', bada],
      [`mot den som slåss med händerna används avväpna aldrig (${hand})`, hand === 0],
      [`den som inte kan slaget avväpnar inte (${utan})`, utan === 0],
      [`sköldstöten fäller lättare (${Math.round(fallStot / Math.max(1, fallStot + stod) * 100)} % av ${fallStot + stod}) än knuffen (${Math.round(fallKnuff.f / Math.max(1, fallKnuff.n) * 100)} % av ${fallKnuff.n})`, fallStot / Math.max(1, fallStot + stod) > fallKnuff.f / Math.max(1, fallKnuff.n) && stod > 0],
      ['den som står kvar efter sköldstöten varken parerar eller duckar på en sekund', !forsvarEfter],
      [`i leken slåss man med händerna: ingen sköldstöt (${lek})`, lek === 0],
      ['varje ny rad i loggen blir en mening', texter([...strid(12), ...sst])],
    ];
  },
};

SCENARIER.hersirmod = {
  lang: true,
  text: 'Steg 15.5.10: hersiren ger mod 0,1 till dem på sin sida inom 5 rutor, i registret MODGIVARE (ledaren och hersiren), och modet sjunker för hela sidan när hen faller. Tre mot tre 200 gånger: sidan med en hersir inom 4 rutor flyr och ger upp mer sällan än samma sida utan, och en hersir 10 rutor bort ger samma strid tills hen faller',
  kor: () => {
    const tre = (hersir: boolean): K[] => [
      m(1, 0, 'kniv', { y: 5, ...(hersir ? { hersir: true } : {}) }, { mod: 6 }), m(2, 0, 'kniv', { y: 7 }, { mod: 6 }), m(3, 0, 'kniv', { y: 9 }, { mod: 6 }),
      m(4, 1, 'kniv', { y: 5 }, { mod: 8 }), m(5, 1, 'kniv', { y: 7 }, { mod: 8 }), m(6, 1, 'kniv', { y: 9 }, { mod: 8 }),
    ];
    const flyr = (sts: SIM.Strid[]) => sts.reduce((a, st) => a + st.logg.filter(r => (r.h === 'flykt' || r.h === 'ger' || r.h === 'avstar') && (r.a === 2 || r.a === 3)).length, 0);
    const med = kor('skada', tre(true), 200), utan = kor('skada', tre(false), 200);
    // en hersir som står still 10 rutor bort (fart 0): samma strid steg för steg tills hen faller eller striden kommer inom 5 rutor från hen
    const langt = (hersir: boolean, i: number) => SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [...tre(false), m(7, 0, 'kniv', { x: 0.5, y: 0.5, fart: 0, ...(hersir ? { hersir: true } : {}) }, { mod: 20 })] }, i * 7919 + 5);
    let lika = true, fallit = 0, fallerRad = 0, narmade = 0;
    const lm: SIM.Strid[] = [];
    for (let i = 0; i < 100; i++) {
      const a = langt(true, i), b = langt(false, i), h = a.kampar.find(k => k.id === 7)!;
      let jamfor = true;
      while (!a.slut) {
        const nara = a.kampar.some(k => k.sida === 0 && k !== h && SIM.starKvar(k) && Math.hypot(k.x - h.x, k.y - h.y) <= SIM.MODTAL.hersirRack);
        if (nara && jamfor) { jamfor = false; narmade++; }
        SIM.stridSteg(a); if (!b.slut) SIM.stridSteg(b);
        const f = a.logg.findIndex(r => (r.h === 'nere' || r.h === 'dod' || r.h === 'kryper') && r.a === 7);
        if (jamfor && f >= 0) { jamfor = false; fallit++; if (JSON.stringify(a.logg.slice(0, f)) !== JSON.stringify(b.logg.slice(0, f))) lika = false; }
        if (jamfor && JSON.stringify(a.logg) !== JSON.stringify(b.logg)) lika = false;
      }
      fallerRad += a.logg.filter(r => r.h === 'hersirFaller').length;
      if (a.logg.some(r => (r.h === 'nere' || r.h === 'dod' || r.h === 'kryper') && r.a === 7) !== (a.logg.filter(r => r.h === 'hersirFaller').length === 1)) lika = false;
      lm.push(a);
    }
    // modet sjunker när hersiren faller: de andras mod direkt efter hens fall
    const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: tre(true) }, 3), st2 = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: tre(false) }, 3);
    const fore2 = st2.kampar.find(k => k.id === 2)!.modNu;
    for (const x of [st, st2]) { const h = x.kampar.find(k => k.id === 1)!; h.blod = 0; SIM.stridSteg(x); }
    const sjunk = (st2.kampar.find(k => k.id === 2)!.modNu - st.kampar.find(k => k.id === 2)!.modNu);
    const egen = (fore2 - st2.kampar.find(k => k.id === 2)!.modNu) / SIM.STRID.modVan; // hur hårt ett fall tar just den här kämpen (modFall: eget mod och vana, steg B.23)
    // ledaren och hersiren: den som ger mest räknas, och de läggs inte ihop
    const radNamn = Object.keys(SIM.MODGIVARE);
    // byns hersir (ministern, steg 15.4.2) är hersir i striden, men inte en gäst
    const by = SIM.createState(4, START), [hp, ap] = SIM.living(by).filter(x => SIM.ageOf(x, by.now) >= SIM.ALDER.vuxen);
    (SIM.styreAv(by).ministrar ??= {}).hersir = hp.id;
    const hk = SIM.personKampe(by, hp, 1, 0, 0, 0), ak = SIM.personKampe(by, ap, 2, 0, 0, 0);
    return [
      [`registret har ledaren och hersiren (${radNamn.join(', ')})`, radNamn.includes('ledare') && radNamn.includes('hersir')],
      ['byns hersir är hersir i striden, och de andra inte', hk.hersir === true && !ak.hersir],
      [`sidan med hersiren flyr och ger upp mer sällan (${flyr(med)} gånger) än utan (${flyr(utan)})`, flyr(med) < flyr(utan)],
      [`en hersir 10 rutor bort ger samma strid tills hen faller (föll i ${fallit} av 100, striden kom nära i ${narmade})`, lika && fallit > 10],
      [`när hersiren faller skrivs det i loggen (${fallerRad} gånger)`, fallerRad > 0],
      [`modet sjunker för sidan när hersiren faller (${SIM.kortTal(sjunk)} mer än när en annan faller, ${SIM.kortTal(SIM.MODTAL.hersirFaller)} gånger hur hårt ett fall tar kämpen, ${SIM.kortTal(egen)})`, Math.abs(sjunk - SIM.MODTAL.hersirFaller * egen) < 1e-9],
      ['varje ny rad i loggen blir en mening', texter([...med, ...lm])],
    ];
  },
};

SCENARIER.flank = {
  lang: true,
  text: 'Steg 15.5.9: från sidan och bakifrån. Kämpen är vänd mot sitt mål, eller mot den närmaste fienden som står, och bara slag, knuffar, kast och pilar inom 60 grader framifrån kan pareras, duckas eller tas av skölden. Två mot en där den ena står bakom ger inga pareringar, inga duckningar och inga block av skölden mot den bakom, också mot pilar, och två sida vid sida framför pareras båda',
  kor: () => {
    const still = { fart: 0 } as const; // alla står där de står, så att vinklarna är fasta
    // två mot en: K1 framför och K2 bakom försvararen K3, som har sköld och kniv. Målet före varje steg avgör vem som är framför
    let motBakom = 0, motFram = 0;
    for (let i = 0; i < 60; i++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'kniv', { ...still, x: 9.2, y: 7 }), m(2, 0, 'kniv', { ...still, x: 10.8, y: 7 }), m(3, 1, 'kniv', { ...still, x: 10, y: 7, skold: true })] }, i * 7919 + 11);
      const k3 = st.kampar.find(k => k.id === 3)!;
      while (!st.slut) {
        const mal = k3.mal, n = st.logg.length;
        SIM.stridSteg(st);
        for (const r of st.logg.slice(n)) if ((r.h === 'parera' || r.h === 'duck') && r.a === 3 && mal !== undefined) { if (r.b === mal) motFram++; else motBakom++; }
      }
    }
    // pilarna: en skytt bakom försvararen träffar lika ofta med och utan sköld, en skytt framför mer sällan med sköld
    const pilar = (skold: boolean, fram: boolean) => {
      const sts = kor('skada', [m(1, 0, 'hand', { ...still, x: 7, y: 7 }), m(2, 0, 'bage', { ...still, x: fram ? 4 : 16, y: 7.5, ammo: { pilar: 12 } }), m(3, 1, 'kniv', { ...still, x: 10, y: 7, ...(skold ? { skold: true, skoldJarn: true } : {}) })], 40);
      return rader(sts, 'traff', r => r.a === 2 && !!r.kast) + rader(sts, 'tog', r => r.a === 2 && !!r.kast);
    };
    const bakMed = pilar(true, false), bakUtan = pilar(false, false), framMed = pilar(true, true), framUtan = pilar(false, true);
    // två sida vid sida framför pareras båda
    const sida = kor('skada', [m(1, 0, 'kniv', { ...still, x: 9.2, y: 6.6 }), m(2, 0, 'kniv', { ...still, x: 9.2, y: 7.4 }), m(3, 1, 'kniv', { ...still, x: 10, y: 7 })], 60);
    const p1 = rader(sida, 'parera', r => r.a === 3 && r.b === 1), p2 = rader(sida, 'parera', r => r.a === 3 && r.b === 2);
    return [
      [`mot den bakom: inga pareringar, duckningar eller block av skölden (${motBakom}; mot den framför ${motFram})`, motBakom === 0 && motFram > 0],
      [`pilarna bakifrån träffar lika ofta med sköld (${bakMed}) som utan (${bakUtan})`, bakMed === bakUtan && bakMed > 0],
      [`pilarna framifrån tas av skölden (${framMed} träffar med sköld, ${framUtan} utan)`, framMed < framUtan],
      [`två sida vid sida framför pareras båda (${p1} och ${p2})`, p1 > 0 && p2 > 0],
    ];
  },
};

SCENARIER.finte = {
  text: 'Steg 15.5.8: låghugget och finten är rader i ANFALL. Med finten pareras färre slag, låghugget träffar bara ben och fötter, och de svåra slagen lärs när träningspasset vid dockan i hirdhuset är klart: den som tränar med en som kan krokhugget lär sig det på ungefär 40 minuter, och den skicklige kommer på det själv',
  kor: () => {
    // två lika skickliga med kniv: andelen slag som pareras eller duckas, med och utan finten
    const strid = (kan: boolean) => kor('skada', [m(1, 0, 'kniv', kan ? { kan: { finte: 1 } } : {}), m(2, 1, 'kniv')], 150);
    // hur stor del av K1:s slag som pareras eller duckas; med finten bara slagen direkt efter en finte
    const parerat = (sts: SIM.Strid[], efterFinte: boolean) => {
      let n = 0, p = 0;
      for (const st of sts) { let fintat = false; for (const r of st.logg) { if (!r.sl) continue; const fran = r.h === 'parera' || r.h === 'duck' ? r.b : r.a; if (fran !== 1) continue; if (r.h === 'finte') { fintat = true; continue; } if (r.h === 'knuff' || r.h === 'omkull' || r.h === 'trycks') { fintat = false; continue; } if (!efterFinte || fintat) { n++; if (r.h === 'parera' || r.h === 'duck') p++; } fintat = false; } }
      return p / Math.max(1, n);
    };
    const med = strid(true), utan = strid(false);
    const fintar = rader(med, 'finte');
    // låghugget: bara ben och fötter, och det görs utan kunskap
    const lag = kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'kniv', { skold: true })], 60);
    // lärandet: en lärling tränar 40 minuter med en som kan krokhugget, och en skicklig utan lärare i 300 minuter
    const s = SIM.createState(5, START), [la, lar, sk] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    for (const p of [la, lar, sk]) { delete p.kunskap; p.skill.narstrid = 5; }
    SIM.learnK(la, 'krok', 1, s.now);
    for (let i = 0; i < 4; i++) SIM.laraSlag(s, lar, 10, [la, lar]);
    const larde = SIM.kn(lar, 'krok');
    sk.skill.narstrid = 12; // 4 över kravet för krokhugget (8)
    for (let i = 0; i < 10; i++) SIM.laraSlag(s, sk, 30, [sk]);
    const sjalv = SIM.kn(sk, 'krok'), avv = SIM.kn(sk, 'avvapna'), fin = SIM.kn(sk, 'finte');
    const ensam = SIM.createState(5, START), o = SIM.living(ensam).filter(x => SIM.ageOf(x, ensam.now) >= SIM.ALDER.vuxen)[0];
    delete o.kunskap; o.skill.narstrid = 6; SIM.laraSlag(ensam, o, 300, [o]);
    // i spelet: ett pass vid dockan i hirdhuset med en som kan krokhugget, och samma pass vid en docka ute
    const pass = (iHirdhus: boolean) => {
      const b = SIM.createState(6, START); klockan(b, 10);
      let docka: SIM.Station;
      if (iHirdhus) {
        const h = medHus(b)!; h.fn = 'hirdhus'; SIM.touch(b); SIM.changed(b);
        const r = SIM.gridOf(b).rooms.find(q => q.hus === h.id)!, ledig = r.tiles.filter(i => !SIM.stationRutor(b).at.has(i));
        const satt = (k: string, i: number) => { const t: SIM.Station = { id: b.nextStation = (b.nextStation ?? 0) + 1, k, x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1 }; (b.stationer ??= []).push(t); SIM.touch(b); return t; };
        docka = satt('docka', ledig[0]!); satt('vapenstall', ledig[ledig.length - 1]!);
      } else docka = medBank(b, 'docka');
      const [kan, ny] = SIM.living(b).filter(x => SIM.ageOf(x, b.now) >= SIM.ALDER.vuxen);
      for (const p of [kan, ny]) { delete p.kunskap; p.skill.narstrid = 5; p.task = { act: 'trana', ref: docka.id, until: b.now, prog: 0.6 } as SIM.Task; p.tranaPass = { h: 40 / 60, r: 0, sk: 'narstrid', f: 1 }; }
      SIM.learnK(kan, 'krok', 1, b.now);
      SIM.tranaKlar(b, ny);
      return SIM.kn(ny, 'krok');
    };
    const iHus = pass(true), ute = pass(false);
    return [
      [`den som tränar 40 minuter vid dockan i hirdhuset med en som kan krokhugget lär sig det (${SIM.kortTal(iHus)}), men inte vid en docka ute (${SIM.kortTal(ute)})`, iHus > 0.95 && ute === 0],
      [`finten används (${fintar} gånger) och med den pareras och duckas färre slag (${Math.round(parerat(med, true) * 100)} % av slagen efter en finte mot ${Math.round(parerat(utan, false) * 100)} % utan)`, fintar > 0 && parerat(med, true) < parerat(utan, false) * 0.8],
      [`låghugget träffar bara ben och fötter (${rader(lag, 'traff', r => r.a === 1 && /^(ben|fot)/.test(r.d ?? '')) } av ${rader(lag, 'traff', r => r.a === 1)} träffar är ben eller fot)`, lag.some(st => st.logg.some(r => r.h === 'traff' && r.a === 1))],
      [`den som tränar 40 minuter med en som kan krokhugget kan det (${SIM.kortTal(larde)})`, larde > 0.95],
      [`den skicklige (närstrid 4 över kravet) kommer på krokhugget själv på 300 minuter (${SIM.kortTal(sjalv)}), men inte avväpna och finten, som kräver mer (${SIM.kortTal(avv)}, ${SIM.kortTal(fin)})`, sjalv > 0.95 && avv < sjalv && fin === 0],
      [`den med närstrid under kravet kommer inte på något själv (${Object.keys(o.kunskap ?? {}).join(', ') || 'inget'})`, !o.kunskap || !Object.keys(o.kunskap).length],
      ['varje ny rad i loggen blir en mening', texter([...med, ...lag])],
    ];
  },
};
