// Scenarier för fas 15 (grupp 33: steg 15.2.5, 15.2.7, 15.2.8 och 15.2.13).
import * as SIM from '../../sim';
import { SCENARIER, testBy, utanFarder } from './hjalp';
import { foretagBy } from './fas14';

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
  text: 'Steg 15.2.7: nya notiser under Folket när en sed eller en av trons skalor slår över till den andra sidan av vågen, och under Handel när ett företag öppnar, stänger eller säljs och när det är marknad',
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
      [`marknaden ger en notis ("${mText}")`, marknad === 1 && mText.includes('marknad')],
    ];
  },
};
