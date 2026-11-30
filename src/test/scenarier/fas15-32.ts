// Scenarier för fas 15, grupp 32 (steg 15.2.1–15.2.4 och 15.2.6).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, medBank } from './hjalp';
import { myrBy } from './fas12';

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
