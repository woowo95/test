// Scenarier för fas 15 (grupp 33: steg 15.2.5, 15.2.7, 15.2.8 och 15.2.13).
import * as SIM from '../../sim';
import { SCENARIER, testBy, utanFarder } from './hjalp';
import { START } from '../kor';
import { foretagBy } from './fas14';
import { KONTROLLER, MALLKOLL, type Register } from '../textkoll';
import type { Fyllning } from '../../sim/berattelser';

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

SCENARIER.nyanotiser = {
  text: 'Steg 15.2.7 och 16.1.66: nya notiser under Folket när en sed eller en av trons skalor slår över till den andra sidan av vågen, och under Handel när ett företag öppnar, stänger eller säljs och när det är marknad; ett sålt företag ger notisen om försäljningen och ingen om ett nytt företag dygnet efter',
  kor: () => {
    const antal = (s: SIM.State, id: string) => (s.notiser?.lista ?? []).reduce((a, n) => a + (n.id === id ? n.n : 0), 0);
    const rad = (s: SIM.State, id: string) => [...(s.notiser?.lista ?? [])].reverse().find(n => n.id === id)?.rader.at(-1) ?? '';
    // seden: vågen lutar åt Vila, går till jämvikt och åt Vila igen (ingen notis), och slår sedan över till Plikt
    const s = SIM.cloneState(testBy(25, b => !!b.tron?.some(t => t.slut === undefined && SIM.troende(b, t).length > 0)));
    const sd = s.seder, steg = (v: number) => { sd.v.arbete = v; sd.at = s.now; s.now += 1000; SIM.stepSeder(s); };
    s.notiser = { nr: 0, lista: [] }; sd.sida = {};
    steg(-0.5); steg(0); steg(-0.4); const sed0 = antal(s, 'sed');
    steg(0.5); const sed1 = antal(s, 'sed'), sedText = rad(s, 'sed');
    // trons skala: Natur slår över till Människa
    const tr = s.tron!.find(t => t.slut === undefined && SIM.troende(s, t).length > 0)!, p = SIM.troende(s, tr)[0]!;
    tr.sida = {}; tr.natur = 30; SIM.troUpplev(s, p, 'gammal'); const tro0 = antal(s, 'troskala');
    tr.natur = 70; SIM.troUpplev(s, p, 'gammal'); const tro1 = antal(s, 'troskala'), troText = rad(s, 'troskala');
    // företaget öppnar när det har sitt hus, och stänger
    const fb = foretagBy(), fs = fb.s; fs.notiser = { nr: 0, lista: [] };
    fb.f.hus ??= fb.h.id; fb.f.oppnat = undefined;
    for (const g of SIM.dygnet) g(fs);
    const oppnar = antal(fs, 'foretagOppnar'), oppText = rad(fs, 'foretagOppnar');
    for (const g of SIM.dygnet) g(fs); const oppnarIgen = antal(fs, 'foretagOppnar');
    SIM.stangForetag(fs, fb.f); const stanger = antal(fs, 'foretagStanger'), stText = rad(fs, 'foretagStanger');
    // företaget som säljs (steg 16.1.66): en notis om försäljningen, och ingen om ett nytt företag dygnet efter
    const sb = foretagBy(), ss = sb.s; sb.f.hus ??= sb.h.id; for (const g of SIM.dygnet) g(ss);
    ss.notiser = { nr: 0, lista: [] };
    const kop = SIM.living(ss).find(q => q.id !== sb.f.ag && !q.gast && SIM.ageOf(q, ss.now) >= SIM.ALDER.vuxen)!;
    SIM.laggIn(ss, 'silver', 2000, kop.id);
    const salt = SIM.saljForetag(ss, sb.f, sb.h, kop), saltText = rad(ss, 'foretagSalt');
    ss.now += SIM.DAY; for (const g of SIM.dygnet) g(ss);
    const efterSalj = { salt: antal(ss, 'foretagSalt'), stanger: antal(ss, 'foretagStanger'), oppnar: antal(ss, 'foretagOppnar') };
    // marknaden: någon kallar till marknad
    const ms = SIM.cloneState(testBy(25)), folk = SIM.living(ms).filter(q => !q.gast && SIM.ageOf(q, ms.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
    ms.notiser = { nr: 0, lista: [] }; ms.marknad = undefined; ms.foretag = [];
    for (const q of folk) { q.task = undefined; SIM.laggIn(ms, 'silver', 30, q.id); }
    ms.ting = ms.ting!.filter(x => x.k !== 'benspade'); for (let i = 0; i < 12; i++) SIM.addTool(ms, 'benspade', folk[0]!); // en har benspadar över, och de andra saknar en
    SIM.marknadDygn(ms);
    const marknad = antal(ms, 'marknad'), mText = rad(ms, 'marknad');
    const slag = (id: string) => SIM.NOTISER[id]?.slag;
    return [
      ['de nya notiserna står i NOTISER, sederna och tron under Folket och företagen och marknaden under Handel', slag('sed') === 'folk' && slag('troskala') === 'folk' && ['foretagOppnar', 'foretagStanger', 'marknad'].every(k => slag(k) === 'handel')],
      [`en sed som går till jämvikt och tillbaka till samma sida ger ingen notis (${sed0})`, sed0 === 0],
      [`en sed som slår över ger en notis ("${sedText}")`, sed1 === 1 && sedText.includes('Vila') && sedText.includes('Plikt')],
      [`en av trons skalor som slår över ger en notis ("${troText}")`, tro0 === 0 && tro1 === 1 && troText.includes('Natur') && troText.includes('Människa')],
      [`företaget som öppnar ger en notis, en gång ("${oppText}")`, oppnar === 1 && oppnarIgen === 1 && oppText.includes(fb.f.namn)],
      [`företaget som stänger ger en notis ("${stText}")`, stanger === 1 && stText.includes('stängde')],
      [`företaget som säljs ger en notis om försäljningen ("${saltText}"), ingen om att det stängt och ingen om ett nytt företag dygnet efter (${JSON.stringify(efterSalj)})`, salt && efterSalj.salt === 1 && efterSalj.stanger === 0 && efterSalj.oppnar === 0 && saltText.includes(kop.name) && SIM.NOTISER.foretagSalt?.rubrik === 'Ett företag har sålts' && SIM.NOTISER.foretagSalt?.slag === 'handel'],
      ['den nya ägarens provtid börjar vid köpet', sb.f.oppnat !== undefined && sb.f.ag === kop.id],
      [`marknaden ger en notis ("${mText}")`, marknad === 1 && mText.includes('marknad')],
    ];
  },
};

SCENARIER.benbrottben = {
  text: 'Steg 15.2.13: ett benbrott hamnar bara på en del med ben. En träff i bålen eller huvudet kan bli ett brutet revben, en bruten skalle eller käke, men aldrig ett brutet hjärta, öga eller öra; andra skador kan fortfarande hamna på de finare delarna',
  kor: () => {
    const s = SIM.createState(5, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const delar = (k: SIM.SkadaTyp) => {
      const ut = new Set<string>();
      for (let i = 0; i < 400; i++) { p.skador = []; SIM.skada(s, p, i % 2 ? 'bal' : 'huvud', k, 0.05, 'olycka', 'i ett prov'); for (const w of p.skador) if (w.k === k) ut.add(w.d); }
      p.skador = []; return [...ut];
    };
    const brott = delar('benbrott'), sar = delar('krossar');
    const utan = Object.entries(SIM.KROPPSDELAR).filter(([, d]) => 'utanBen' in d).map(([k]) => k);
    return [
      [`registret säger vilka delar som saknar ben (${utan.join(', ')})`, ['hjarta', 'lungor', 'lever', 'mage', 'ogaV', 'oraH'].every(k => utan.includes(k)) && !utan.includes('kake') && !utan.includes('bal')],
      [`benbrotten i bålen och huvudet hamnar bara på delar med ben (${brott.join(', ')})`, brott.length > 0 && brott.every(d => SIM.harBen(d as SIM.Kroppsdel))],
      [`och kan hamna på käken (${brott.includes('kake') ? 'ja' : 'nej'})`, brott.includes('kake')],
      [`andra skador hamnar också på de finare delarna utan ben (${sar.filter(d => !SIM.harBen(d as SIM.Kroppsdel)).join(', ')})`, sar.some(d => !SIM.harBen(d as SIM.Kroppsdel))],
    ];
  },
};

const NOTISMALLAR = ['n_match', 'n_gravid', 'n_dod', 'n_ledare', 'n_gast', 'n_hus', 'n_bynamn'] as const;
SCENARIER.notismallar = {
  text: 'Steg 15.2.13: notiserna om matchen, graviditeten, döden, ledaren, handlaren, huset och byns namn skrivs med mallar i textlistan (BERATTELSER), med de nya varianterna ur listan ovriga.md: förloraren, skrällen och publiken, fadern och första barnet, de som lämnas kvar och grundaren, den förra ledaren, kvällen och handlarens packning, hur många som får tak över huvudet och varför byn fått sitt namn',
  kor: () => {
    const reg = Object.fromEntries(NOTISMALLAR.map(m => [m, SIM.BERATTELSER[m]])) as Register;
    const mallLarm = MALLKOLL.flatMap(k => k.hitta(reg)).map(x => `${x.mall} ${x.vad}`);
    // varje variant ifylld med fält som uppfyller dess villkor: textkontrollerna larmar inte
    const prov: Record<string, Fyllning> = {
      n_match: { best: 'brottningen', sport: 'brottning', ensam: true, antal: 2, vinnare: 'Bo', forlorare: 'Ylva', skrall: true, bast: 'Ylva', publik: 'Ask och Embla', nPub: 2 },
      n_gravid: { namn: 'Ylva', partner: 'Bo', forsta: true },
      n_dod: { namn: 'Bo', orsak: 'av svält', alder: '40 år gammal', efter: 'Ylva och två barn', grundare: true },
      n_ledare: { namn: 'Bo', titel: 'hövding', forre: 'Ask' },
      n_gast: { handlare: 'Vigge', hem: 'Ekby', natt: true, utr: 'kärran', full: 'full' },
      n_hus: { namn: 'Bo', hus: 'stugan', klart: 'klar', det: 'den', sova: 'fyra' },
      n_bynamn: { namn: 'Bostorp', slag: 'person', om: 'Bo' },
    };
    const kon = () => undefined, textLarm: string[] = [];
    for (const m of NOTISMALLAR) for (const v of SIM.BERATTELSER[m]) {
      const f = { ...prov[m] }; if (typeof v !== 'string' && !v.om(f)) { Object.assign(f, { ensam: false, laget: 'Bo och Ylva', installd: true, forsta: true, utan: true, slag: v.t.includes('glömma') ? 'minne' : 'tro' }); }
      const t = SIM.fyll(typeof v === 'string' ? v : v.t, f);
      for (const k of KONTROLLER) { const x = k.hitta(t, f, kon, true); if (x) textLarm.push(`${m}: ${k.id} (${x}) i "${t}"`); }
    }
    // döden i byn skrivs med mallen och säger vem som lämnas kvar
    const s = SIM.createState(5, START), vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    const a = vuxna.find(q => q.partner !== undefined && SIM.byId(s, q.partner!) && SIM.alive(SIM.byId(s, q.partner!)!)) ?? vuxna[0]!;
    s.notiser = { nr: 0, lista: [] }; SIM.die(s, a, 'svalt');
    const dod = s.notiser.lista.find(n => n.id === 'dod')?.rader[0] ?? '', dodOk = SIM.BERATTELSER.n_dod.some(v => new RegExp('^' + (typeof v === 'string' ? v : v.t).replace(/[.,]/g, '\\$&').replace(/\{\w+\}/g, '.+') + '$').test(dod));
    const partner = a.partner !== undefined ? SIM.byId(s, a.partner) : undefined;
    // byns namn efter en person
    s.notiser = { nr: 0, lista: [] }; SIM.dop(s, { namn: 'Provtorp', rad: 'person', om: vuxna[1]!.id });
    const dop = s.notiser.lista.find(n => n.id === 'bynamn')?.rader[0] ?? '';
    return [
      [`mallarna finns i textlistan (${NOTISMALLAR.filter(m => SIM.BERATTELSER[m]?.length).length} av ${NOTISMALLAR.length})`, NOTISMALLAR.every(m => (SIM.BERATTELSER[m]?.length ?? 0) >= 3)],
      [`mallarnas kontroller larmar inte (${mallLarm.join(' | ') || 'inga'})`, mallLarm.length === 0],
      [`textkontrollerna larmar inte på någon ifylld variant (${textLarm.slice(0, 3).join(' | ') || 'inga'})`, textLarm.length === 0],
      [`dödsnotisen kommer ur mallen ("${dod}")`, dodOk && dod.startsWith(a.name)],
      ...(partner ? [[`och kan säga att ${partner.name} lämnas kvar`, SIM.BERATTELSER.n_dod.some(v => typeof v !== 'string' && v.om({ efter: partner.name }))]] as [string, boolean][] : []),
      [`byns nya namn kommer ur mallen ("${dop}")`, /^Byn kallar sig nu Provtorp/.test(dop)],
    ];
  },
};
