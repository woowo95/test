// Scenarier för fas 15, grupp 40 (steg 15.3.1–15.3.6).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, testBy } from './hjalp';
import { foretagBy } from './fas14';

// barnet vid hantverket (steg 15.3.1): kolmilan, vävstolen, sömnaden och färgbaden, som smedjan
SCENARIER.hantverksbarn = {
  text: 'Steg 15.3.1: ett barn som ofta är nära kolaren vid milan, eller när det vävs, sys eller färgas, får en upplevelse som ger lite mer flit (lusten till hantverk) och gör färdigheten lättare att lära senare, som Växte upp vid smedjan',
  kor: () => {
    const ut: [string, boolean][] = [];
    for (const [k, act, skill] of [['milan', 'kola', 'smide'], ['vaven', 'vava', 'vavning'], ['sommen', 'skjorta', 'somnad'], ['fargen', 'farga', 'hantverk']] as const) {
      const s = SIM.createState(5, START);
      const barn = SIM.living(s).find(p => SIM.ageOf(p, s.now) >= SIM.UPPV.fran && SIM.ageOf(p, s.now) < SIM.ALDER.vuxen)
        ?? (() => { const p = SIM.living(s)[0]; p.born = s.now - (SIM.UPPV.fran + 2) * SIM.DAY; return p; })();
      const vuxen = SIM.living(s).find(q => q !== barn && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      for (const q of SIM.living(s)) if (q !== barn && q !== vuxen) { q.x = barn.x + 20; q.task = undefined; }
      const gor = (dx: number) => { vuxen.x = barn.x + dx; vuxen.y = barn.y; vuxen.task = { act, phase: 'do', tx: vuxen.x, ty: vuxen.y, until: s.now + SIM.HOUR, carry: 0, why: 'prov' }; };
      for (let i = 0; i < 500; i++) { gor(30); SIM.stepUppvaxt(s); }
      const langt = !barn.upp?.some(u => u.k === k);
      let timmar = 0;
      for (; timmar < 5000 && !barn.upp?.some(u => u.k === k); timmar++) { gor(2); SIM.stepUppvaxt(s); }
      const u = barn.upp?.find(x => x.k === k);
      const annan = 'samla' as const;
      barn.skill[skill] = barn.skill[annan] = 0; SIM.ovning(barn, skill, 0.01); SIM.ovning(barn, annan, 0.01);
      const kv = barn.skill[skill] / barn.skill[annan];
      ut.push(
        [`${act}: inget när den som arbetar är långt borta`, langt],
        [`${act}: nära fick barnet upplevelsen efter ${timmar} timmar (${u ? SIM.upplevelseText(u) : 'ingen'}), med flit ${JSON.stringify(u?.e ?? {})}`, !!u && (u.e.flit ?? 0) > 0 && !barn.upp!.some(x => x.k === 'smedjan')],
        [`${act}: ${skill} lärs ${kv.toFixed(2)} gånger så fort som ${annan}`, Math.abs(kv - SIM.UPPV.lar) < 1e-6],
      );
    }
    return ut;
  },
};

// företaget formar ägaren (steg 15.3.2): vinst länge ger mod och flit, att stänga ger försiktighet
SCENARIER.foretagsminne = {
  text: 'Steg 15.3.2: ägaren till ett företag som gått med vinst i UPPV.foretagBra dygn i följd får upplevelsen Drev ett företag som gick bra (modigare eller flitigare), en gång; den som fått stänga sitt får Fick stänga sitt företag (försiktigare)',
  kor: () => {
    const { s, p, f } = foretagBy();
    p.upp = p.upp?.filter(u => !u.v); // (som nedan)
    f.oppnat = s.now; f.resultat = 1; f.bra = undefined;
    const harUpp = (k: string) => (p.upp ?? []).some(u => u.k === k);
    const forsok = (n: number) => { for (let i = 0; i < n && SIM.foretagOf(s).includes(f); i++) { f.vinst = 1e6; s.now += SIM.DAY; SIM.foretagDygn(s); } };
    // före tiden: inget; en förlust nollställer räkningen
    forsok(SIM.UPPV.foretagBra - 2);
    const fore = harUpp('foretagBra') || f.bra === -1;
    // upplevelsen prövas en gång när tiden är nådd; för provet fastnar den alltid
    const chans = (SIM.UPPLEVELSER.foretagBra as { chans: number }).chans; (SIM.UPPLEVELSER.foretagBra as { chans: number }).chans = 1;
    try { forsok(4); } finally { (SIM.UPPLEVELSER.foretagBra as { chans: number }).chans = chans; }
    const u = p.upp?.find(x => x.k === 'foretagBra');
    const en = f.bra === -1;
    // ett annat företag som ägaren får stänga
    const { s: s2, p: p2, f: f2 } = foretagBy();
    p2.upp = p2.upp?.filter(u => !u.v); // (inga upplevelser från vuxenlivet: minnet rymmer bara UPPV.vuxenMax, och testbyns ägare kan ha fullt med lika starka)
    const c2 = (SIM.UPPLEVELSER.foretagStangt as { chans: number }).chans; (SIM.UPPLEVELSER.foretagStangt as { chans: number }).chans = 1;
    try { SIM.stangForetag(s2, f2); } finally { (SIM.UPPLEVELSER.foretagStangt as { chans: number }).chans = c2; }
    const u2 = p2.upp?.find(x => x.k === 'foretagStangt');
    const sed = SIM.upplevelseSed('foretagStangt');
    return [
      ['före tiden har ägaren ingen upplevelse av företaget', !fore],
      [`efter ${SIM.UPPV.foretagBra} dygn med vinst: ${u ? SIM.upplevelseText(u) : 'ingen'} ${JSON.stringify(u?.e ?? {})}`, !!u && ((u.e.mod ?? 0) > 0 || (u.e.flit ?? 0) > 0)],
      ['den prövas en gång per företag', en],
      [`den som fick stänga: ${u2 ? SIM.upplevelseText(u2) : 'ingen'} ${JSON.stringify(u2?.e ?? {})}, drar mot försiktighet ${JSON.stringify(sed)}`, !!u2 && (u2.e.mod ?? 0) < 0 && (sed?.forsiktighet ?? 0) > 0],
    ];
  },
};

// färgen man tycker om syns i humöret (steg 15.3.3): tanken för en gillad färg är en rad i TANKAR, och en ogillad ger en dålig
SCENARIER.fargtanke = {
  text: 'Steg 15.3.3: den som bär en färg hen tycker om får tanken barFarg i TANKAR, och den som måste bära en färg hen ogillar (smaken under noll, FARGSMAK) får en liten dålig tanke, Har på sig en färg hen ogillar',
  kor: () => {
    const s = SIM.createState(5, START);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= 20)!;
    for (const t of SIM.tingOf(s)) if (t.bar === p.id) t.bar = undefined;
    const r = SIM.KLADER_AV.find(x => x.plagg === 'byxor')!, t = SIM.addTool(s, r.k, p); t.bar = p.id; t.farg = 'rott';
    const kor = () => { p.thoughts = []; SIM.TAKTER.find(x => x.namn === 'stepNaken')!.fn(s, 3600, undefined as never); return (p.thoughts ?? []).filter(x => /färg/.test(x.text)).map(x => `${x.text} ${x.v.toFixed(3)}`).join(', '); };
    p.smak = { ...p.smak ?? {}, 'f:rott': 0.8 }; const gillar = kor();
    p.smak['f:rott'] = -0.8; const ogillar = kor();
    delete p.smak['f:rott']; const inget = kor();
    return [
      ['tanken för en gillad färg är en rad i TANKAR', !!SIM.TANKAR.barFarg && !!SIM.TANKAR.barOgilladFarg],
      [`gillar rött: ${gillar || 'ingen tanke'}`, /tycker om [0-9.]+$/.test(gillar) && !/ogillar/.test(gillar)],
      [`ogillar rött: ${ogillar || 'ingen tanke'}`, /ogillar -[0-9.]+$/.test(ogillar) && Math.abs(parseFloat(ogillar.split(' ').pop()!) + SIM.FARG.tanke * 0.8) < 1e-3],
      [`ingen smak: ${inget || 'ingen tanke'}`, !inget],
    ];
  },
};

// tryggt bakom en låst dörr (steg 15.3.4): pluset Låst dörr i RUM_PLUS ger en liten god tanke hos den som sover där
SCENARIER.lastdorr = {
  text: 'Steg 15.3.4: ett rum med en låst dörr får pluset Låst dörr i RUM_PLUS, och den som sover där får en liten god tanke, som i ett ljust rum; den som bara äter där får den inte. Ett rum utan låst dörr har inget plus',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), g = SIM.gridOf(s);
    const oppning = (r: SIM.Rum) => r.walls.map(w => g.at.get(w)).find(b => b?.k === 'oppning');
    const rum = g.rooms.filter(r => r.tiles.length >= 4 && r.hus !== undefined && oppning(r));
    const r = rum[0]!, b = oppning(r)!;
    // inga andra låsta dörrar i byn
    for (const x of SIM.bitsOf(s)) if (x.k === 'oppning' && SIM.dorrDef(x.dorr)?.last) x.dorr = 'tradorr';
    SIM.touch(s); SIM.rumPlusTimme(s);
    const fore = SIM.rumPlus(s, SIM.gridOf(s).rooms.find(x => x.tiles.includes(r.tiles[0]))!).some(m => m.id === 'last');
    b.dorr = 'lasdorr'; SIM.touch(s); SIM.rumPlusTimme(s);
    const r2 = SIM.gridOf(s).rooms.find(x => x.tiles.includes(r.tiles[0]))!;
    const pl = SIM.rumPlus(s, r2), last = pl.find(m => m.id === 'last');
    const andra = SIM.gridOf(s).rooms.filter(x => x !== r2 && x.tiles.length && !x.walls.some(w => { const y = SIM.gridOf(s).at.get(w); return y?.k === 'oppning' && SIM.dorrDef(y.dorr)?.last; }));
    const utan = andra.every(x => !SIM.rumPlus(s, x).some(m => m.id === 'last'));
    // någon sover i rummet: tanken kommer
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !q.gast)!, t = r2.tiles[0];
    for (const q of SIM.living(s)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 8 * SIM.HOUR, carry: 0 };
    p.x = t % SIM.W + 0.5; p.y = Math.floor(t / SIM.W) + 0.5; p.rest = 0.3;
    p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 8 * SIM.HOUR, carry: 0 }; p.thoughts = [];
    for (let i = 0; i < 30; i++) { SIM.step(s, 2); p.x = t % SIM.W + 0.5; p.y = Math.floor(t / SIM.W) + 0.5; if (p.task?.act !== 'sova') p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 8 * SIM.HOUR, carry: 0 }; }
    const tanke = p.thoughts.find(x => x.text === SIM.rumPlusTanke('last'));
    return [
      ['utan lås har rummet inget plus för dörren', !fore],
      [`med en låst dörr: ${pl.map(m => m.namn).join(', ') || 'inget plus'}`, !!last && (last.tanke ?? 0) > 0],
      ['pluset gäller den som sover, inte den som äter', !!last?.sov],
      [`rummen utan låst dörr har inget sådant plus (${andra.length} rum)`, utan],
      [`den som sover där tänker: ${tanke ? `${tanke.text} ${tanke.v.toFixed(3)}` : 'ingen tanke'}`, !!tanke && tanke.v > 0],
    ];
  },
};

// rangen i förväntan på rummen (steg 15.3.5)
SCENARIER.rangfinhet = {
  text: 'Steg 15.3.5: seden Rang väger in i förväntan på rummens finhet: i en by åt Envälde förväntar sig folk mer av rummen, och i en by åt Folkstyre (lika värde) nöjer de sig med mindre; samma rum blir för enkelt för den ena och finare än väntat för den andra',
  kor: () => {
    const s = SIM.createState(5, START);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !q.gast)!;
    const med = (r: number) => { s.seder.v.rang = r; return SIM.forvantanAv(s, p); };
    const mitt = med(0), hog = med(1), lag = med(-1);
    // samma rum (finheten mitt emellan): för enkelt i Envälde, finare än väntat i Folkstyre
    const fin = (hog + lag) / 2, d = (f: number) => fin - f;
    return [
      [`förväntan i Envälde ${hog.toFixed(2)}, i mitten ${mitt.toFixed(2)}, i Folkstyre ${lag.toFixed(2)}`, hog > mitt && mitt > lag && Math.abs(hog - mitt - SIM.FORVANTAN.rang) < 1e-9],
      [`ett rum med finheten ${fin.toFixed(2)} är för enkelt i Envälde (${d(hog).toFixed(2)}) och finare än väntat i Folkstyre (${d(lag).toFixed(2)})`, d(hog) <= -SIM.FORVANTAN.minst && d(lag) >= SIM.FORVANTAN.minst],
    ];
  },
};

// yrket Värd (steg 15.3.6)
SCENARIER.vardyrke = {
  text: 'Steg 15.3.6: yrket Värd är en rad i yrkena (YRKEN i seder.ts) för den som betjänar vid disken klart mer än andra, som Handlare för den som handlar',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    for (const x of vuxna) { x.tag = undefined; x.kallad = undefined; x.habit = { samla: 6, ved: 4, vila: 2 }; }
    const [v, h, ...ovriga] = vuxna;
    v!.habit = { betjana: 6, samla: 5, ved: 2 }; h!.habit = { handla: 4, samla: 6, ved: 3 };
    SIM.updateTags(s);
    const tag = SIM.TAGS.find(t => t.tag === 'Värd');
    return [
      [`yrket Värd räknar handlingarna ${tag?.acts.join(', ') ?? '(inget)'}`, !!tag && tag.acts.includes('betjana')],
      [`${v!.name} som mest betjänar vid disken kallas ${v!.tag ?? 'inget'}`, v!.tag === 'Värd'],
      [`${h!.name} som handlar kallas ${h!.tag ?? 'inget'}`, h!.tag === 'Handlare'],
      [`de andra blir inte värdar (${ovriga.map(x => x.tag ?? 'inget').join(', ')})`, !ovriga.some(x => x.tag === 'Värd')],
    ];
  },
};
