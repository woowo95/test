// Scenarier för fas 15, grupp 32 (steg 15.2.1–15.2.4 och 15.2.6).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, medBank, nyInvanare, utanWebblasare } from './hjalp';
import { myrBy } from './fas12';
import { foretagBy } from './fas14';
import { GRAFER, grafHtml } from '../../ui/graf';
import { setByn } from '../../ui/lage';

// de ämnen två personer pratar om under så många minuter i följd (samtalAmne väljer bland det som passar läget)
function amnenFor(s: SIM.State, a: SIM.Person, b: SIM.Person, min = 240) {
  const t0 = s.now, ut = new Map<string, string>();
  for (let i = 0; i < min; i++) { s.now = t0 + i * SIM.MIN; SIM.samtalBorjar(); const x = SIM.samtalAmne(s, a, b, 'prat'); if (!ut.has(x.k)) ut.set(x.k, x.o ?? ''); }
  s.now = t0;
  return ut;
}

// samtalen och berättelserna om järnet (steg 15.2.1)
SCENARIER.jarnprat = {
  text: 'Steg 15.2.1: de som var med vid en blåsning som gav järn (tände, såg till eller tömde) pratar om det nya järnet, de som var med när byn sänkte något i myren pratar om offret och om saken, och de som var med vid en kolning om kolningen, i ett dygn. De som var med vid den första blåsningen har den i sin beskrivning. Ämnena väljs som de andra, efter det var och en varit med om',
  kor: () => {
    const s = SIM.createState(1, START), v = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    const [tander, ser, tommer, borta] = v;
    for (const q of [tander, tommer]) (q.tek ??= {}).blasterugn = 1;
    const ugn = medBank(s, 'blasterugn'), d = SIM.BRANNINGAR.blasterugn;
    const tk = (k: string) => ({ act: k, phase: 'do', tx: ugn.x, ty: ugn.y, until: s.now, carry: 0, why: '', ref: ugn.id } as SIM.Task);
    SIM.setStock(s, { malm: d.in.malm, kol: d.in.kol });
    SIM.branningKlar(s, tander, tk('blasa'));
    const b = SIM.branningI(s, ugn)!;
    s.now = b.t0 + d.tillsyn[0]! * SIM.HOUR; SIM.passaKlar(s, ser, tk('passa'));
    b.sedd = 99; s.now = b.slut; SIM.branningKlar(s, tommer, tk('blasa'));
    const med = [tander, ser, tommer], harJarn = (q: SIM.Person) => amnenFor(s, q, borta).has('jarn');
    const allaPratar = med.every(harJarn), intePratar = !amnenFor(s, borta, v[4] ?? borta).has('jarn');
    const forsta = med.every(q => q.liv?.forstaJarn === 1) && !borta.liv?.forstaJarn;
    const besk = SIM.beskrivning(s, ser), iBesk = /första järn/.test(besk);
    // efter ett dygn är det inget nytt längre
    s.now += SIM.BERATT.jarnDygn * SIM.DAY + SIM.HOUR; const sedan = !harJarn(tander);
    // kolningen
    const mila = medBank(s, 'kolmila'), dk = SIM.BRANNINGAR.kolmila; (tander.tek ??= {}).kolmila = 1;
    const tkm = (k: string) => ({ act: k, phase: 'do', tx: mila.x, ty: mila.y, until: s.now, carry: 0, why: '', ref: mila.id } as SIM.Task);
    SIM.setStock(s, { ...Object.fromEntries(Object.keys(dk.in).map(k => [k, 0])), ...dk.in });
    SIM.branningKlar(s, tander, tkm('kola'));
    const bm = SIM.branningI(s, mila); if (bm) { bm.sedd = 99; s.now = bm.slut; } SIM.branningKlar(s, tommer, tkm('kola'));
    const kolPrat = !!bm && amnenFor(s, tommer, borta).has('kolning') && amnenFor(s, tander, borta).has('kolning');
    // offret i myren: de som var med pratar om saken som sänktes
    const m = myrBy(), mv = SIM.living(m).filter(p => SIM.ageOf(p, m.now) >= SIM.ALDER.vuxen), kid = SIM.kyrkaId(1);
    const tr: SIM.Tro = { id: 1, grundare: mv[0].id, gnamn: mv[0].name, t: m.now - SIM.TYNGD.alderDygn * SIM.DAY, ar: 1, k: 'drom', bakom: 'Rösten', vill: 'att man lyssnar', svek: 'det blir tyst', natur: 60, manga: 40, bekr: m.now, x: Math.floor(mv[0].x), y: Math.floor(mv[0].y), namn: 'Rösternas väg' };
    m.tron = [tr]; tr.bud = [{ id: 'myrOffer', t: m.now }];
    const troende = mv.slice(0, -1), utanfor = mv[mv.length - 1]!;
    for (const p of troende) { p.tro = 1; p.troStyrka = 20; }
    SIM.newTing(m, 'jarnspjut', 1, kid);
    klockan(m, 10); SIM.kultTimme(m);
    const r = m.ritual!;
    SIM.tidyTools(m);
    for (const p of SIM.RITUALER.myrOffer.vem(m, r)) { p.task = { act: 'ritual', phase: 'do', tx: r.x, ty: r.y, until: r.slut, carry: 0, why: '' } as SIM.Task; p.x = r.x; p.y = r.y; }
    m.now = r.slut; SIM.ritualTimme(m);
    for (const p of mv) p.task = undefined;
    const myr = amnenFor(m, troende[0]!, utanfor);
    const pratText = (() => { const a = troende[0]!; for (let i = 0; i < 240; i++) { m.now += SIM.MIN; SIM.samtalBorjar(); const x = SIM.samtalAmne(m, a, utanfor, 'prat'); if (x.k === 'myr') return SIM.pratText(m, a); } return ''; })();
    const B = SIM.BERATTELSER as Record<string, unknown[]>;
    return [
      [`de tre som tände, såg till och tömde ugnen pratar om järnet`, allaPratar],
      ['den som inte var med pratar inte om järnet med någon annan som inte var med', intePratar],
      ['de som var med vid den första blåsningen minns den (p.liv.forstaJarn), den som inte var med gör det inte', forsta],
      [`beskrivningen av den som såg till ugnen berättar om den första blåsningen (${besk})`, iBesk],
      [`ett dygn senare är järnet inget nytt ämne längre`, sedan],
      ['de som tände och tömde kolmilan pratar om kolningen', kolPrat],
      [`de som var med vid offret pratar om det som sänktes i myren (${myr.get('myr') ?? 'inget'})`, myr.get('myr') === tr.myrSankt && !!tr.myrSankt],
      [`texten i personrutan (${pratText})`, !!pratText && !/[{}]|undefined/.test(pratText)],
      ['mallarna har minst åtta varianter var', ['p_jarn', 'p_myr', 'p_kolning'].every(k => (B[k]?.length ?? 0) >= 8)],
      ['ämnena står i registret med symbol', ['jarn', 'myr', 'kolning'].every(k => !!SIM.AMNEN[k as SIM.AmneId]?.ikon)],
    ];
  },
};

// järnet i krönikan (steg 15.2.2)
SCENARIER.jarnkronika = {
  text: 'Steg 15.2.2: järnet i krönikan: en rad när det första järnet kommer ur ugnen, en när den första järnyxan smids (k_forstaJarnyxa, bara den första) och en när en blåsning misslyckas för att ingen såg till ugnen (k_blasningMiss: minst hälften av järnet gick förlorat), och raderna hör till Bygge och uppfinningar',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    klockan(s, 10); Object.assign((p.tek ??= {}), { blasterugn: 1, smedja: 1, yxa: 1 });
    const rader = (k: string) => (s.hist?.kronika ?? []).filter(r => r[2] === k);
    const ugn = medBank(s, 'blasterugn'), d = SIM.BRANNINGAR.blasterugn;
    const blas = (sedd: number) => {
      SIM.setStock(s, { malm: d.in.malm, kol: d.in.kol });
      const tk = () => ({ act: 'blasa', phase: 'do', tx: ugn.x, ty: ugn.y, until: s.now, carry: 0, why: '', ref: ugn.id } as SIM.Task);
      SIM.branningKlar(s, p, tk());
      const b = SIM.branningI(s, ugn)!; b.sedd = sedd; s.now = b.slut + SIM.HOUR; SIM.branningSteg(s);
      SIM.branningKlar(s, p, tk());
    };
    blas(7); const forsta = rader('k_forstaJarn').length, miss0 = rader('k_blasningMiss').length;
    blas(3); const enMiss = rader('k_blasningMiss').length; // en missad tillsyn: ett av sex järn förlorat
    blas(0); const tre = rader('k_blasningMiss'); // tre missade: hälften förlorat
    // smidet
    const t = medBank(s, 'smedja'); SIM.setStock(s, { jarn: 6, grenar: 6, kol: 4 });
    const smid = (k: string) => { const tk = { act: 'smida', phase: 'do', tx: t.x, ty: t.y, until: s.now, carry: 0, why: '', tool: k, ref: t.id } as SIM.Task; p.task = tk; SIM.smidaKlar(s, p, tk); p.task = undefined; };
    smid('jarnyxa'); const yxa1 = rader('k_forstaJarnyxa').length; smid('jarnyxa'); const yxa2 = rader('k_forstaJarnyxa');
    const B = SIM.BERATTELSER as Record<string, unknown[]>, bygge = SIM.KRONIKA_KAT.find(c => c.id === 'bygge')?.slag ?? [];
    return [
      [`det första järnet står i krönikan`, forsta === 1],
      ['en blåsning som sågs till står inte där som misslyckad', miss0 === 0],
      ['en blåsning med en missad tillsyn (ett av sex järn förlorat) misslyckades inte', enMiss === 0],
      [`en blåsning med tre missade tillsyner står där (${tre[0]?.[1] ?? 'inget'})`, tre.length === 1 && !/[{}]|undefined/.test(tre[0]![1])],
      [`byns första järnyxa står i krönikan (${yxa2[0]?.[1] ?? 'inget'}), och nästa gör det inte`, yxa1 === 1 && yxa2.length === 1],
      ['mallarna har åtta varianter var', ['k_forstaJarnyxa', 'k_blasningMiss'].every(k => (B[k]?.length ?? 0) >= 8)],
      ['raderna hör till Bygge och uppfinningar', ['k_forstaJarnyxa', 'k_blasningMiss'].every(k => bygge.includes(k))],
    ];
  },
};

// olyckan säger vad hen gjorde (steg 15.2.3, 16.1.65)
SCENARIER.olyckstext = {
  text: 'Steg 15.2.3 och 16.1.65: krönikan skriver vad den döda gjorde när olyckan hände ("dog i en olycka när hon smidde") vid ugnen, smedjan, milan, myren och djuren, ur såret efter olyckan; bara när olyckan kom av handlingen. Smeden som smider pilar bränner sig vid smedjan, och den som dör av brännskadan får "när hon smidde pilar"; den som faller av vagnen på en tur efter torv får vagnens text, inte myrens',
  kor: () => {
    const fall: [string, string, RegExp][] = [['blasa', 'blasterugn', /blåste järn vid ugnen/], ['smida', 'smedja', /smidde/], ['kola', 'kolmila', /kolade vid milan/], ['passa', 'blasterugn', /trampade bälgen vid ugnen/], ['passa', 'kolmila', /såg till milan/], ['torv', '', /grävde torv i myren/], ['mjolka', '', /mjölkade djuren/]];
    const ut: [string, boolean][] = [];
    const ny = () => { const s = SIM.createState(2, START); return { s, p: SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)! }; };
    const krona = (s: SIM.State) => (s.hist?.kronika ?? []).filter(r => r[2] === 'k_dog').pop()?.[1] ?? '';
    // texterna: ett dödligt sår av handlingen (som olyckan per tid ger det)
    for (const [act, st, re] of fall) {
      const { s, p } = ny(), ref = st ? medBank(s, st).id : undefined;
      p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: '', ...(ref !== undefined ? { ref } : {}) } as SIM.Task;
      SIM.die(s, p, SIM.skada(s, p, 'bal', 'krossar', 1, 'olycka', '', false, undefined, true)!);
      const rad = krona(s);
      ut.push([`${act}${st ? ' vid ' + st : ''}: ${rad}`, re.test(rad) && !/[{}]|undefined/.test(rad)]);
    }
    // smeden som smider pilar: olyckan per tid vid smedjan ger en brännskada, och hen dör av den när den blir infekterad
    const rad = SIM.stationDef('smedja')?.olycka, risk0 = rad?.risk ?? 0;
    const a = ny(), t = medBank(a.s, 'smedja'), vid = SIM.vidStation(t); a.p.x = vid.x; a.p.y = vid.y; // vid städet (steg 16.3.164)
    a.p.task = { act: 'smida_pilar', phase: 'do', tx: t.x, ty: t.y, until: a.s.now + SIM.HOUR, carry: 0, why: '', ref: t.id } as SIM.Task;
    if (rad) rad.risk = 1e6;
    try { SIM.halsaSteg(a.s, a.p, 60); } finally { if (rad) rad.risk = risk0; }
    const bran = (a.p.skador ?? []).find(w => w.k === 'brannskada');
    a.p.task = { act: 'vila', phase: 'do', tx: a.p.x, ty: a.p.y, until: a.s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    if (bran) bran.inf = 1;
    a.s.now += SIM.HOUR; SIM.die(a.s, a.p, 'kallbrand');
    const smed = krona(a.s);
    // fallet från vagnen under en tur efter torv: läget, inte handlingen
    const v = SIM.OLYCKOR_LAGE.vagn!, v0 = { risk: v.risk, lage: v.lage, delar: v.delar, min: v.min };
    const b = ny();
    b.p.task = { act: 'torv', phase: 'go', tx: b.p.x + 5, ty: b.p.y, until: b.s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    Object.assign(v, { risk: 1e6, lage: () => 1, delar: ['huvud'], min: 1 });
    let dod: SIM.Dodsorsak | undefined;
    try { dod = SIM.halsaSteg(b.s, b.p, 60); } finally { Object.assign(v, v0); }
    if (dod) SIM.die(b.s, b.p, dod);
    const vagn = krona(b.s);
    // döden av ett sår efter en olycka vid smedjan: det hen gjorde då, inte det hen gör nu
    const c = ny();
    c.p.task = { act: 'smida', phase: 'do', tx: c.p.x, ty: c.p.y, until: c.s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    SIM.skada(c.s, c.p, 'bal', 'brannskada', 0.9, 'olycka', 'vid smedjan', false, undefined, true);
    c.p.task = { act: 'vila', phase: 'do', tx: c.p.x, ty: c.p.y, until: c.s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    c.s.now += SIM.HOUR; SIM.die(c.s, c.p, 'blod');
    const sar = krona(c.s);
    return [...ut,
      [`smida_pilar har smedjans olycka`, !!rad && SIM.arbetsOlycka(a.s, a.p, 'smida_pilar') === rad && SIM.arbetsOlycka(a.s, a.p, 'smida') === rad],
      [`smeden som smider pilar brände sig och dog av det: "${smed}"`, !!bran && /smidde pilar/.test(smed)],
      [`den som föll av vagnen på väg efter torv får vagnens text: "${vagn}"`, dod === 'olycka' && /vagnen/.test(vagn) && !/myren/.test(vagn)],
      [`döden av såret efter olyckan säger smidet (${sar})`, /smidde/.test(sar) && /olycka/.test(sar)],
      ['avliva, slåtter och hage har ingen olyckstext (de har ingen olycka)', !['avliva', 'slatter', 'hage'].some(k => SIM.OLYCKOR[k as SIM.Act])],
    ];
  },
};

// avvikaren i krönikan (steg 15.2.4)
SCENARIER.avvikarrad = {
  text: 'Steg 15.2.4 och 16.1.64: när byns sed gått över till den sida avvikaren drog den åt får krönikan en rad med hens namn ("Vila har blivit byns sed, som Tora länge talat för"), en gång per avvikare och sed, också när byn stannar strax över mitten där avvikaren slutar tala; inte när byn bara rört sig en bit, inte när hen bara talat några gånger, inte när byns sed redan var där när hen började; ett samtal om en annan sed raderar inte den första, och raden hör till Styre',
  kor: () => {
    const { SED_LIST, sedOppen, drar, talaForSed } = SIM;
    const s = SIM.createState(9, START); klockan(s, 12);
    const a = nyInvanare(s, 'm', 30), kort = nyInvanare(s, 'k', 30);
    Object.assign(a.pot, { karisma: 18, flit: 20 }); Object.assign(kort.pot, { karisma: 18, flit: 20 });
    const vanner = Array.from({ length: 6 }, (_, i) => nyInvanare(s, i % 2 ? 'm' : 'k', 30));
    for (const q of vanner) for (const x in q.pot) q.pot[x as keyof typeof q.pot] = SIM.SED.mitt;
    const k: SIM.Sed = 'arbete', d = drar(s, a);
    for (const x of SED_LIST) s.seder.v[x] = sedOppen(s, x) ? Math.max(-1, Math.min(1, d[x])) : 0;
    s.seder.v[k] = -0.8; // byn vilar, avvikarna drar åt Plikt
    for (let i = 0; i < 2; i++) for (const q of vanner) talaForSed(s, a, q, 60); // a talar länge
    talaForSed(s, kort, vanner[0]!, 60); // kort talar bara en gång
    const rader = () => (s.hist?.kronika ?? []).filter(r => r[2] === 'k_avvikare');
    const steg = () => { s.seder.at = s.now - SIM.HOUR; SIM.stepSeder(s); };
    steg(); const fore = rader().length; // byns sed är inte där än
    s.seder.v[k] = -0.3; steg(); const halvvags = rader().length; // byn har rört sig men inte gått över
    // ett samtal om en annan sed raderar inte den första (steg 16.1.64)
    const annan = SED_LIST.find(x => x !== k && sedOppen(s, x))!;
    s.seder.v[annan] = -Math.sign(d[annan] || 1) * 0.9; talaForSed(s, a, vanner[1]!, 60);
    // byns sed går över till a:s sida, men bara till 0,15: där har a redan slutat tala (skillnaden avvikFran 0,8)
    s.seder.v[k] = 0.15; s.seder.v[annan] = 0; steg(); const efter = rader();
    s.seder.v[k] = 0.7; steg(); const igen = rader().length;
    const text = efter[0]?.[1] ?? '';
    const kortN = Object.values(kort.avvik ?? {}).reduce((n, e) => n + (e?.n ?? 0), 0);
    return [
      ['ingen rad innan byns sed kommit dit', fore === 0],
      ['ingen rad när byns sed rört sig åt hens håll men inte gått över', halvvags === 0],
      [`ett samtal om en annan sed (${annan}) raderar inte den första`, !!a.avvik?.[k] && !!a.avvik?.[annan]],
      [`en rad när byns sed gått över till avvikarens sida, innan hen slutar tala (${text})`, efter.length === 1 && text.includes(a.name) && !/[{}]|undefined/.test(text)],
      ['raden står bara en gång', igen === 1],
      [`den som bara talat en gång får ingen rad (${kortN} gång)`, kortN === 1 && !rader().some(r => r[1].includes(kort.name))],
      ['raden hör till Styre', !!SIM.KRONIKA_KAT.find(c => c.id === 'styre')?.slag.includes('k_avvikare')],
      ['mallen har åtta varianter', (SIM.BERATTELSER as Record<string, unknown[]>).k_avvikare!.length >= 8],
    ];
  },
};

// fyra nya tal i historiken (steg 15.2.6)
SCENARIER.historiktal = {
  lang: true,
  text: 'Steg 15.2.6: fyra nya tal i historiken med var sin graf i Byns tal: järnet byn gjort (blåst och omsmitt) och torven som grävts sedan byns början, antalet företag just nu och det företagen sålt per dygn (ett år i spelet), ur byns statistik när det händer',
  kor: () => {
    utanWebblasare();
    const s = SIM.createState(1, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    klockan(s, 10); Object.assign((p.tek ??= {}), { blasterugn: 1, smedja: 1 });
    const serie = (id: string) => SIM.historikSerie(s, id).at(-1)?.[1];
    SIM.historikSteg(s); const jarn0 = serie('jarnGjort'), torv0 = serie('torv');
    // en blåsning som gav sex järn och ett omsmide av skrot
    const ugn = medBank(s, 'blasterugn'), d = SIM.BRANNINGAR.blasterugn;
    SIM.setStock(s, { malm: d.in.malm, kol: d.in.kol });
    const tk = () => ({ act: 'blasa', phase: 'do', tx: ugn.x, ty: ugn.y, until: s.now, carry: 0, why: '', ref: ugn.id } as SIM.Task);
    SIM.branningKlar(s, p, tk()); const b = SIM.branningI(s, ugn)!; b.sedd = 7; s.now = b.slut; SIM.branningKlar(s, p, tk());
    const sm = medBank(s, 'smedja'); SIM.setStock(s, { jarnskrot: SIM.JARNSAK.omSkrot, kol: 4 });
    const om = { act: 'smida', phase: 'do', tx: sm.x, ty: sm.y, until: s.now, carry: 0, why: '', tool: 'jarn', ref: sm.id } as SIM.Task;
    p.task = om; SIM.smidaKlar(s, p, om); p.task = undefined;
    // en tur torv
    SIM.torvGravd(s, p, { act: 'torv', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' } as SIM.Task);
    s.now += SIM.HOUR; SIM.historikSteg(s);
    const jarn1 = serie('jarnGjort'), torv1 = serie('torv');
    // företagen: en by med ett företag som säljer
    const fb = foretagBy(), fs = fb.s;
    for (const q of fb.vux) { q.hunger = 0.25; q.task = undefined; }
    fb.p.task = undefined; fb.p.hunger = 1;
    const salt = () => (fs.stat?.foretagSalt ?? 0) as number, salt0 = salt();
    SIM.historikSteg(fs); const saltH0 = SIM.historikSerie(fs, 'foretagSalt').at(-1)?.[1] ?? 0;
    for (let j = 0; j < 3600 && salt() < salt0 + 1; j++) { fs.now += 2000; SIM.step(fs, 2); }
    SIM.historikSteg(fs);
    const antal = SIM.historikSerie(fs, 'foretag').at(-1)?.[1], saltH = SIM.historikSerie(fs, 'foretagSalt').at(-1)?.[1];
    const perAr = SIM.historikPerAr(fs, 'foretagSalt').at(-1)?.[1];
    setByn(s);
    const graf = ['jarnGjort', 'torv', 'foretag', 'foretagSalt'].every(k => !!GRAFER[k] && grafHtml(k).includes(GRAFER[k]!.namn));
    const rad = ['jarnGjort', 'torv', 'foretag', 'foretagSalt'].every(k => SIM.HISTORIK_TAL.some(t => t.id === k));
    return [
      [`järnet byn gjort: ${jarn0} före, ${jarn1} efter en blåsning med sex järn och ett omsmide`, jarn0 === 0 && jarn1 === d.ut.jarn + 1],
      [`torven: ${torv0} före, ${torv1} efter en tur (${SIM.TORV.perTur} torv)`, torv0 === 0 && torv1 === SIM.TORV.perTur],
      [`företagen just nu i historiken (${antal}, ${SIM.foretagOf(fs).length} i byn)`, antal === SIM.foretagOf(fs).length && (antal ?? 0) >= 1],
      [`det företagen sålt: ${saltH0} före och ${saltH} efter ${salt() - salt0} köp, ${perAr} det senaste året`, (saltH ?? 0) - saltH0 === salt() - salt0 && salt() - salt0 >= 1 && (perAr ?? 0) >= 1],
      ['talen är rader i HISTORIK_TAL', rad],
      ['graferna finns i Byns tal och ritas', graf],
    ];
  },
};
