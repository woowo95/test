// Scenarier för fas 15, grupp 13 (steg 15.1.121–15.1.128).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, nyInvanare, setMat } from './hjalp';

// en by med tio vuxna vars läggning i seden k står långt ut åt hållet rikt, och byns sed i taget
function taketsBy(seed: number, k: SIM.Sed, rikt: number, pot: Partial<SIM.Person['pot']>) {
  const s = SIM.createState(seed, START); klockan(s, 12);
  while (SIM.living(s).length < 10) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30);
  for (const p of SIM.living(s)) { Object.assign(p.pot, pot); p.sedArv = { [k]: rikt }; }
  s.seder.v[k] = rikt; s.seder.at = s.now;
  return s;
}
const vuxenUpp = (s: SIM.State, p: SIM.Person, k: SIM.UpplevelseTyp) => { (p.upp ??= []).push({ k, a: Math.floor(SIM.ageOf(p, s.now)), e: {}, v: 1, t: s.now }); };
const lev = (s: SIM.State, dygn: number) => { for (let i = 0; i < dygn * 4; i++) { s.now += SIM.DAY / 4; SIM.stepSeder(s); } };

SCENARIER.sedrorelse = {
  text: 'Steg 15.1.121: läggningen har en gräns per person, och det man varit med om ligger utanför den. En by vars sed Självförsörjning står i taget flyttar sig mot Sammanhållning när flera i byn ser någon frysa ihjäl medan andra har ved, och en by utan följderna står kvar',
  kor: () => {
    const k: SIM.Sed = 'gemenskap', pot = { empati: 1 };
    const utan = taketsBy(21, k, -1, pot), med = taketsBy(21, k, -1, pot);
    const p0 = SIM.living(med)[0]!, lagg = SIM.drarSed(med, p0, k);
    for (const p of SIM.living(med)) vuxenUpp(med, p, 'frosIhjal');
    const efterUpp = SIM.drarSed(med, p0, k), mal = SIM.sederTarget(med)[k], malUtan = SIM.sederTarget(utan)[k];
    lev(utan, 6); lev(med, 6);
    return [
      [`seden ${k} är öppen`, SIM.sedOppen(med, k)],
      [`läggningen stannar vid gränsen (${lagg.toFixed(2)}) fast personligheten och byns sed drar längre`, lagg === -1],
      [`upplevelsen ligger utanför gränsen (${efterUpp.toFixed(2)})`, efterUpp > -1 + 0.15],
      [`byns mål flyttar sig från taket med följderna (${mal.toFixed(2)}) men inte utan (${malUtan.toFixed(2)})`, mal > -0.95 && malUtan === -1],
      [`efter sex dygn har seden rört sig mot Sammanhållning (${med.seder.v[k].toFixed(2)}), och utan följderna står den kvar (${utan.seder.v[k].toFixed(2)})`, med.seder.v[k] > -0.95 && utan.seder.v[k] <= -0.99],
    ];
  },
};

// byns första vuxna leder byn, och seden k är öppen
const oppna = (s: SIM.State, k: SIM.Sed) => { const l = SIM.living(s)[0]!; s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Ålderman', fran: s.now }], oppna: [k], ledare: l.id, sedan: s.now, titel: 'Ålderman', satt: 1 } as never; };

SCENARIER.foljder2 = {
  text: 'Steg 15.1.123: följderna minns. Var och en minns varje följd, en gång per händelse och inte en gång per livsdel. En krigisk by som mister tre i strid i rad drar seden Krig tydligt mot Fred, och efter 15 dygn (15 år i spelet) har följden bleknat',
  kor: () => {
    const k: SIM.Sed = 'krig', pot = { aggression: 20, mod: 20, empati: 1 };
    const s = taketsBy(23, k, 1, pot); oppna(s, k);
    while (SIM.living(s).length < 14) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30);
    for (const p of SIM.living(s)) { Object.assign(p.pot, pot); p.sedArv = { [k]: 1 }; }
    const mal0 = SIM.sederTarget(s)[k], v0 = s.seder.v[k];
    for (let i = 0; i < 3; i++) SIM.die(s, SIM.living(s).at(-1)!, 'rovare');
    const kvar = SIM.living(s), f = (p: SIM.Person) => p.foljd?.v[k] ?? 0;
    const flera = kvar.filter(p => f(p) < -0.25).length, mal1 = SIM.sederTarget(s)[k], snitt = kvar.reduce((a, p) => a + SIM.drarSed(s, p, k), 0) / kvar.length;
    const fNu = () => kvar.reduce((a, p) => a + (p.foljd ? f(p) * Math.exp(-(s.now - p.foljd.t) / (SIM.SED.foljdDygn * SIM.DAY)) : 0), 0) / kvar.length;
    const f0 = fNu();
    lev(s, 6); const v6 = s.seder.v[k];
    lev(s, 9); const f15 = fNu(), mal15 = SIM.sederTarget(s)[k];
    // en död i strid utan ett stridslag (drap) är också en följd
    const s2 = taketsBy(24, k, 1, pot); oppna(s2, k); SIM.die(s2, SIM.living(s2).at(-1)!, 'drap');
    const drap = SIM.living(s2).filter(p => (p.foljd?.v[k] ?? 0) < 0).length;
    return [
      [`${flera} av ${kvar.length} minns mer än en av de tre (följden fastnar en gång per händelse)`, flera >= 2],
      [`byns mål för Krig flyttas tydligt (${mal0.toFixed(2)} → ${mal1.toFixed(2)}; läggningen och följderna i snitt ${snitt.toFixed(2)})`, mal1 < mal0 - 0.15],
      [`seden har rört sig mot Fred efter sex dygn (${v0.toFixed(2)} → ${v6.toFixed(2)})`, v6 < v0 - 0.05],
      [`efter 15 dygn har följden bleknat (${f0.toFixed(2)} → ${f15.toFixed(2)} i snitt), och målet går tillbaka mot det första (${mal1.toFixed(2)} → ${mal15.toFixed(2)})`, Math.abs(f15) < Math.abs(f0) * 0.45 && mal15 > mal1 + 0.1],
      [`den som dör av drap i en strid ger också följden stupade (${drap} minns)`, drap > 0],
    ];
  },
};

// en by med tio vuxna som alla tror på samma tro, med alla skalor på 50
function troBy(seed: number) {
  const s = SIM.createState(seed, START); klockan(s, 12);
  while (SIM.living(s).length < 10) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30);
  const g = SIM.living(s)[0]!; SIM.grunda(s, g, 'blixt');
  const tr = SIM.troOf(s, g.tro!)!;
  for (const p of SIM.living(s)) { p.tro = tr.id; p.troStyrka = 80; }
  tr.sk = { prast: 50, livet: 50, forlat: 50, fest: 50, krig: 50, oppen: 50, sprid: 50 }; tr.natur = 50; tr.manga = 50;
  return { s, tr };
}
// timmar timmar i följd där tillst gäller för alla (eller bara de första n), med stepUppvaxt varje timme
const timmar = (s: SIM.State, n: number, tillst: (p: SIM.Person) => void) => { for (let i = 0; i < n; i++) { for (const p of SIM.living(s)) { tillst(p); p.health = 0.3; } s.now += SIM.HOUR; SIM.stepUppvaxt(s); } };

SCENARIER.troskala = {
  text: 'Steg 15.1.124: trons skalor flyttas per händelse. En svår vinter där de troende är nära att frysa ihjäl flyttar skalan Fest – Försakelse mot Försakelse, och en svältperiod flyttar den en gång när svälten börjar och inte varje timme. En händelse i hela byn flyttar skalan lika mycket i en liten by som i en stor',
  kor: () => {
    const fest = (tr: SIM.Tro) => SIM.skalaV(tr, 'fest')!;
    // vintern: alla fryser i tio timmar
    const a = troBy(31); timmar(a.s, 10, p => { p.warm = SIM.KROPP.frysdod - 0.05; p.hunger = 0.9; });
    const vinter = fest(a.tr) - 50, flyttVinter = a.s.stat?.skalaFlytt ?? 0;
    // svälten: 24 timmar och 48 timmar ger samma flytt
    const b = troBy(32); timmar(b.s, 24, p => { p.hunger = 0; p.warm = 0.9; }); const svalt24 = fest(b.tr) - 50;
    timmar(b.s, 24, p => { p.hunger = 0; p.warm = 0.9; }); const svalt48 = fest(b.tr) - 50;
    // svälten tar slut och börjar igen: då flyttas den en gång till
    timmar(b.s, 2, p => { p.hunger = 0.9; p.warm = 0.9; }); timmar(b.s, 3, p => { p.hunger = 0; p.warm = 0.9; }); const igen = fest(b.tr) - 50;
    // samma upplevelse hos alla i en by med tre troende och i en med tio: skalan flyttas lika mycket
    const liten = troBy(33), stor = troBy(33);
    for (const p of SIM.living(liten.s).slice(3)) p.tro = undefined;
    for (const x of [liten, stor]) for (const p of SIM.living(x.s)) if (p.tro !== undefined) SIM.troUpplev(x.s, p, 'svalt', 0.5);
    const dl = fest(liten.tr) - 50, ds = fest(stor.tr) - 50;
    return [
      [`vintern flyttade skalan mot Försakelse (${vinter.toFixed(2)} steg, ${flyttVinter} flyttar)`, vinter > 0 && flyttVinter > 0 && flyttVinter <= 10],
      [`svälten flyttade skalan (${svalt24.toFixed(2)} steg efter ett dygn) och inte mer ett dygn till (${svalt48.toFixed(2)})`, svalt24 > 0 && Math.abs(svalt48 - svalt24) < 1e-9],
      [`en ny svält flyttar den igen (${igen.toFixed(2)})`, igen > svalt48],
      [`samma händelse hos alla flyttar skalan lika mycket med tre troende (${dl.toFixed(2)}) som med tio (${ds.toFixed(2)})`, dl > 0 && Math.abs(dl - ds) < 1e-9],
    ];
  },
};

SCENARIER.overflodtro = {
  text: 'Steg 16.3.417: trons skalor rör sig när ett överflöd börjar, med samma chans per händelse som sederna (foljdChans i UPPLEVELSER). I tjugo likadana byar rör sig skalan Fest – Försakelse mot Fest så stor del av en säker händelses steg som chansen säger, ungefär så ofta som följden fastnar i sederna, och ett långt överflöd ger inte mer än ett kort. Detsamma gäller tillstånden nära döden: svälten och kylan',
  kor: () => {
    const U = SIM.UPPLEVELSER as Record<string, { chans: number; foljdChans?: number }>, fest = (tr: SIM.Tro) => SIM.skalaV(tr, 'fest')!;
    const matt = (p: SIM.Person) => { p.hunger = 0.9; p.warm = 0.9; }, mat = (s: SIM.State, dygn: number) => setMat(s, { torrkott: Math.ceil(SIM.matPerDygn(s) * dygn) });
    // byarna: tio vuxna var (den som är barn görs vuxen, eftersom barn tar intryck oftare), och varje prov får sin egen kopia.
    // Det är istid: i kylan håller maten, så att vädret inte avbryter överflödet mitt i (i värme och regn kan det ta slut och börja om)
    const byar = Array.from({ length: 20 }, (_, i) => { const { s, tr } = troBy(100 + i); while (SIM.ageIndex(s) !== SIM.ISTID) s.now += SIM.DAY; for (const p of SIM.living(s)) if (SIM.ageOf(p, s.now) < 25) p.born = s.now - 25 * SIM.DAY; return { s, tro: tr.id }; });
    const kopia = (i: number) => { const s = SIM.cloneState(byar[i]!.s); return { s, tr: SIM.troOf(s, byar[i]!.tro)! }; };
    // slaget k börjar i by nr i och varar h timmar, och börjar sedan en gång till. steg = skalans rörelse, saker = rörelsen om alla säkert tagit intryck
    const prov = (i: number, k: 'overflod' | 'svalt' | 'frys', h: number) => {
      const { s, tr } = kopia(i), alla = kopia(i), n = SIM.living(s).length, till = k === 'overflod' ? matt : (p: SIM.Person) => { matt(p); if (k === 'svalt') p.hunger = 0; else p.warm = SIM.KROPP.frysdod - 0.05; };
      for (const p of SIM.living(alla.s)) SIM.troUpplev(alla.s, p, k, 1);
      let fel = 0;
      const nu = (pa: boolean, tim: number) => { mat(s, pa && k === 'overflod' ? SIM.UPPV.overflodDygn * 2 : 3); const fore = fest(tr); for (let j = 0; j < tim; j++) { timmar(s, 1, pa ? till : matt); if ((SIM.foodDays(s) > SIM.UPPV.overflodDygn) !== (pa && k === 'overflod')) fel++; } return fest(tr) - fore; };
      const lugn = nu(false, 3), steg = nu(true, h), foljd = (s.stat?.['foljd_' + k] ?? 0) / n, slut = nu(false, 2), igen = nu(true, 1);
      return { lugn: Math.abs(lugn) + Math.abs(slut), steg, foljd, igen, saker: fest(alla.tr) - 50, vuxna: !fel && SIM.living(s).every(p => !SIM.formas(s, p)) };
    };
    const sum = (l: number[]) => l.reduce((a, v) => a + v, 0);
    const alla = (k: 'overflod' | 'svalt' | 'frys', h: number) => { const l = byar.map((_, i) => prov(i, k, h)); return { l, andel: sum(l.map(b => b.steg)) / sum(l.map(b => b.saker)), steg: sum(l.map(b => b.steg)) / l.length, foljd: sum(l.map(b => b.foljd)) / l.length }; };
    const kort = alla('overflod', 1), lang = alla('overflod', 48), svalt = alla('svalt', 1), svaltLang = alla('svalt', 48), frys = alla('frys', 1), frysLang = alla('frys', 48);
    const lika = (a: typeof kort, b: typeof kort) => a.l.every((x, i) => Math.abs(x.steg - b.l[i]!.steg) < 1e-9), nara = (a: number, b: number) => Math.abs(a - b) <= 0.1, vux = SIM.UPPV.vuxenChans;
    // alla tillstånd som prövas varje timme men räknas när de börjar (uppNu): var och en har sin chans per händelse
    const x = troBy(130).s; mat(x, SIM.UPPV.overflodDygn * 2); for (const p of SIM.living(x)) { SIM.insjukna(x, p, 'magsjuka'); if (p.sjuk) p.sjuk.tecken = x.now; }
    timmar(x, 1, p => { p.hunger = 0; p.warm = SIM.KROPP.frysdod - 0.05; });
    const slag = [...new Set(SIM.living(x).flatMap(p => p.uppNu ?? []))], utan = slag.filter(k => !((U[k]?.foljdChans ?? 0) > U[k]!.chans));
    return [
      [`byarna har bara vuxna, maten är i överflöd bara när den ska, och tron står stilla utan överflöd, svält och kyla`, [kort, lang, svalt, svaltLang, frys, frysLang].every(a => a.l.every(b => b.vuxna && b.lugn < 1e-9))],
      [`överflödet flyttar tron mot Fest i alla ${byar.length} byar (${kort.steg.toFixed(2)} steg av 100 i snitt)`, kort.l.every(b => b.steg < 0)],
      [`så mycket av en säker händelse som chansen per händelse säger (${kort.andel.toFixed(2)} av ${U.overflod!.foljdChans}), och ungefär så ofta som följden fastnar i sederna (${kort.foljd.toFixed(2)})`, Math.abs(kort.andel - U.overflod!.foljdChans!) < 1e-6 && nara(kort.andel, kort.foljd)],
      [`två dygns överflöd ger inte mer än en timmes (${lang.steg.toFixed(2)} mot ${kort.steg.toFixed(2)}), och ett nytt överflöd flyttar tron igen`, lika(kort, lang) && kort.l.every(b => b.igen < 0)],
      [`svälten och kylan flyttar tron mot Försakelse med sin chans per händelse (${svalt.andel.toFixed(2)} och ${frys.andel.toFixed(2)}, för en vuxen ${(U.svalt!.foljdChans! * vux).toFixed(2)}), och svälten fastnar ungefär så ofta i sederna (${svalt.foljd.toFixed(2)})`, [svalt, frys].every(a => a.steg > 0) && Math.abs(svalt.andel - U.svalt!.foljdChans! * vux) < 1e-6 && Math.abs(frys.andel - U.frys!.foljdChans! * vux) < 1e-6 && nara(svalt.andel, svalt.foljd)],
      [`och inte mer när de varar i två dygn (${svaltLang.steg.toFixed(2)} mot ${svalt.steg.toFixed(2)}, ${frysLang.steg.toFixed(2)} mot ${frys.steg.toFixed(2)})`, lika(svalt, svaltLang) && lika(frys, frysLang)],
      [`varje tillstånd som räknas när det börjar har en egen chans per händelse (${slag.join(', ')}${utan.length ? `; saknas: ${utan.join(', ')}` : ''})`, slag.length >= 4 && !utan.length],
    ];
  },
};

SCENARIER.tvivel = {
  text: 'Steg 15.1.125: tron kan svikta och lämnas. Den som offrat och strax efter får en motgång tvivlar, tvivlet bleknar efter några dygn, en bön som inte hjälper sänker tron mer ju mer man tvivlar, och den vars tro blir svagare än 10 lämnar den. Hen kan sedan nås av en tro som vem som helst',
  kor: () => {
    const { s, tr } = troBy(41), folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const [a, b, c] = folk as [SIM.Person, SIM.Person, SIM.Person];
    // a offrade i går, b för länge sedan; sedan kommer en motgång
    a.offrade = s.now - SIM.DAY; b.offrade = s.now - 5 * SIM.DAY;
    SIM.svikKrok.motgang(s);
    const ta = a.tvivel ?? 0, tb = b.tvivel ?? 0;
    // tvivlet bleknar på några dygn (år i spelet)
    SIM.tvivelTimme(s, 5 * 24); const ta5 = a.tvivel ?? 0;
    SIM.tvivelTimme(s, 25 * 24); const ta30 = a.tvivel ?? 0;
    // c ber för någon som sedan dör: bönen hjälpte inte, och tron sviktar
    const sjuk = folk[3]!; c.troStyrka = 20; c.tvivel = 2;
    c.bonVan = { t: s.now, o: 'nara', vem: sjuk.id };
    SIM.die(s, sjuk, 'sjukdom');
    const tc = c.tvivel ?? 0;
    SIM.kultTimme(s);
    const styrka = c.troStyrka ?? 0, tc2 = c.tvivel ?? 0;
    SIM.tvivelTimme(s, 4);
    const lamnat = c.tro === undefined, stat = s.stat?.lamnade_tron ?? 0;
    return [
      [`den som offrade i går tvivlar efter motgången (${ta.toFixed(2)}), den som offrade för fem dygn sedan inte (${tb.toFixed(2)})`, ta >= 1 && tb === 0],
      [`tvivlet bleknar: ${ta.toFixed(2)} → ${ta5.toFixed(2)} efter fem dygn → ${ta30.toFixed(2)} efter 30`, ta5 < ta * 0.7 && ta30 < ta * 0.1],
      [`den som bett för den döda sörjer och tvivlar (2 → ${tc.toFixed(2)}), och bönen som inte hjälpte tvivlar hen mer (${tc2.toFixed(2)})`, tc >= 3 && tc2 >= tc + 1],
      [`bönen som inte hjälpte sänkte tron från 20 till ${styrka.toFixed(1)}`, styrka < 10],
      [`den vars tro blev svagare än 10 lämnade den (${lamnat ? 'utan tro' : 'tror'}, ${stat} lämnade)`, lamnat && stat >= 1 && tr.id !== undefined],
    ];
  },
};

SCENARIER.andearv = {
  text: 'Steg 15.1.126: andligheten förs vidare från byn. Ett barns andlighet är en del föräldrarnas snitt och resten byns andlighet, vägd med inflytandet bland de vuxna, och lite slump. Barnen till samma föräldrar blir andligare i en andlig by än i en världslig, och barnen skiljer sig från varandra',
  kor: () => {
    const barnI = (andlig: number) => {
      const s = SIM.createState(51, START);
      while (SIM.living(s).length < 12) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30);
      const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
      for (const p of vuxna) { p.andlig = andlig; p.upp = []; }
      const mor = vuxna.find(p => p.sex === 'k')!, far = vuxna.find(p => p.sex === 'm')!;
      mor.andlig = 50; far.andlig = 50;
      const by = SIM.byAndlighet(s);
      const barn = Array.from({ length: 40 }, (_, i) => SIM.andlighet(s, SIM.newPerson(s, i % 2 ? 'm' : 'k', s.now, mor, far)));
      return { by, snitt: barn.reduce((a, v) => a + v, 0) / barn.length, min: Math.min(...barn), max: Math.max(...barn) };
    };
    const a = barnI(90), v = barnI(10);
    return [
      [`byns andlighet följer de vuxna (${a.by.toFixed(0)} i den andliga byn, ${v.by.toFixed(0)} i den världsliga)`, a.by > 70 && v.by < 30],
      [`barnen blir andligare i den andliga byn (${a.snitt.toFixed(0)}) än i den världsliga (${v.snitt.toFixed(0)})`, a.snitt - v.snitt > 20],
      [`barnen skiljer sig från varandra (${a.min}–${a.max} i den andliga byn)`, a.max - a.min >= 15],
    ];
  },
};

SCENARIER.prastbrot = {
  text: 'Steg 15.1.127: prästen som bryter ett bud. De troende som ser trons präst bryta ett bud tvivlar och kan minnas det, skalan Präst flyttas mot Var och en, och brottet blir ett rykte: den troende som hör det tvivlar också. Ett bud som en vanlig troende bryter drabbar bara hen själv',
  kor: () => {
    const { s, tr } = troBy(61), folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const pr = folk[0]!, nara = folk.slice(1, 4), borta = folk[5]!;
    tr.prast = pr.id; tr.bud = [{ id: 'ingetRus', t: s.now }];
    for (const p of folk) { p.task = undefined; p.tvivel = undefined; }
    for (const q of nara) { q.x = pr.x + 1; q.y = pr.y; }
    borta.x = pr.x + 40; borta.y = pr.y + 40;
    // en vanlig troende bryter budet först
    SIM.budBrutet(s, nara[0]!, 'ingetRus');
    const vanlig = folk.filter(p => p !== nara[0] && (p.tvivel ?? 0) > 0).length;
    const prast0 = SIM.skalaV(tr, 'prast')!;
    SIM.budBrutet(s, pr, 'ingetRus');
    const sag = nara.filter(q => (q.tvivel ?? 0) >= 1).length, minns = nara.filter(q => q.upp?.some(u => u.k === 'prastBrot')).length, prast1 = SIM.skalaV(tr, 'prast')!;
    const bortaFore = borta.tvivel ?? 0;
    // den som såg det berättar för den som var borta
    const e = nara[1]!.intryck!.find(x => x.k === 'hycklare' && x.om === pr.id)!;
    SIM.beratta(s, nara[1]!, borta, e, SIM.getRel(s, nara[1]!, borta));
    const hort = borta.tvivel ?? 0;
    return [
      [`när en vanlig troende bryter budet tvivlar ingen annan (${vanlig})`, vanlig === 0],
      [`${sag} av ${nara.length} som såg prästen bryta budet tvivlar, och ${minns} minns det`, sag === nara.length],
      [`skalan Präst flyttas mot Var och en (${prast0.toFixed(2)} → ${prast1.toFixed(2)})`, prast1 < prast0],
      [`den som var långt borta såg inget (${bortaFore}), men tvivlar när hen hör om det (${hort})`, bortaFore === 0 && hort >= 1],
    ];
  },
};

SCENARIER.budrelation = {
  text: 'Steg 16.3.223: ett brutet bud försämrar relationen till trosfränderna. En troende som bryter ett bud blir sämre sedd av trosfränden som stod bredvid, men inte av den som saknar tro eller har en annan. Trosfränden som var långt borta påverkas först när hen hör om det, och ryktet säger inget den utan tro. Prästens brott ger samma följd genom sin egen händelse, och ett bud som tron inte har kan inte brytas',
  kor: () => {
    const { s, tr } = troBy(61), folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const [bryter, van, utan, annan, borta, utanBorta, prast] = folk as [SIM.Person, SIM.Person, SIM.Person, SIM.Person, SIM.Person, SIM.Person, SIM.Person];
    SIM.grunda(s, annan, 'blixt'); const andraTron = annan.tro;
    for (const p of folk) { p.task = undefined; if (p !== annan) { p.tro = tr.id; p.troStyrka = 80; } }
    for (const p of [utan, utanBorta]) { p.tro = undefined; p.troStyrka = undefined; }
    tr.prast = prast.id; tr.bud = [{ id: 'ingetRus', t: s.now }];
    for (const p of [van, utan, annan]) { p.x = bryter.x + 1; p.y = bryter.y; }
    for (const p of [borta, utanBorta, prast]) { p.x = bryter.x + 40; p.y = bryter.y + 40; }
    const alla = [van, utan, annan, borta, utanBorta], op = () => alla.map(q => SIM.getRel(s, q, bryter).op);
    for (const q of alla) SIM.getRel(s, q, bryter).op = 20;
    SIM.budBrutet(s, bryter, 'ingetKott');
    const inget = op();
    SIM.budBrutet(s, bryter, 'ingetRus');
    const sett = op(), e = SIM.intryckOm(van, bryter.id, 'budbrytare');
    if (e) for (const q of [borta, utanBorta]) SIM.beratta(s, van, q, e, SIM.getRel(s, van, q));
    const hort = op(), rykteUtan = alla.filter(q => q.tro !== tr.id && SIM.intryckOm(q, bryter.id, 'budbrytare')).length;
    // prästen bryter samma bud framför trosfränden
    van.x = prast.x + 1; van.y = prast.y; const rp = SIM.getRel(s, van, prast); rp.op = 20;
    SIM.budBrutet(s, prast, 'ingetRus');
    return [
      [`ett bud som tron inte har ändrar inget (${inget.join(', ')})`, inget.every(x => x === 20)],
      [`trosfränden som stod bredvid tycker sämre om den som bröt budet (20 → ${sett[0]!.toFixed(1)})`, sett[0]! < 20],
      [`den utan tro som stod bredvid tycker som förut (${sett[1]})`, sett[1] === 20],
      [`den med en annan tro tycker som förut (${sett[2]})`, andraTron !== undefined && andraTron !== tr.id && sett[2] === 20],
      [`trosfränden långt borta såg inget (${sett[3]}), men tycker sämre om hen när ryktet når fram (${hort[3]!.toFixed(1)})`, sett[3] === 20 && hort[3]! < 20],
      [`ryktet säger inget den utan tro (${hort[4]}, ${rykteUtan} intryck)`, hort[4] === 20 && rykteUtan === 0],
      [`trosfränden tycker sämre också om prästen som bryter budet (20 → ${rp.op.toFixed(1)})`, rp.op < 20],
    ];
  },
};

// en by med tolv vuxna med samma läggning och en ledare som satt sedan i dag
function styrdBy(seed: number) {
  const s = SIM.createState(seed, START); klockan(s, 12);
  while (SIM.living(s).length < 12) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 30);
  const folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), l = folk[0]!;
  for (const p of folk) Object.assign(p.pot, { ...l.pot });
  s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Ålderman', fran: s.now }], oppna: [], ledare: l.id, sedan: s.now, titel: 'Ålderman', satt: 1, vintrar: 2, vunna: 0, forlorade: 0, folk0: SIM.living(s).length } as never;
  return { s, l, folk };
}

SCENARIER.maktslit = {
  text: 'Steg 15.1.128: makten nöts. En ledare som förlorar strider mot rövarna och sitter många vintrar tappar legitimitet, de missnöjda stöder hen mindre, och missnöjet över sederna är ett eget minne som växer långsamt, inte nollas när ledaren byts, och till sist ger en fraktion',
  kor: () => {
    const a = styrdBy(71), st = a.s.styre!;
    const ny = SIM.legitimitet(a.s);
    st.forlorade = 3; const forlust = SIM.legitimitet(a.s);
    st.forlorade = 0; st.vintrar = 14; const gammal = SIM.legitimitet(a.s);
    st.vintrar = 2; for (const p of a.folk.slice(1)) p.missnoje = 0.4; const missnojda = SIM.legitimitet(a.s);
    for (const p of a.folk) p.missnoje = undefined;
    // sederna står långt från vad alla drar åt: missnöjet över sederna växer i 60 dygn (60 år i spelet)
    const b = styrdBy(72), d = SIM.drar(b.s, b.folk[1]!);
    for (const k of SIM.SED_LIST) b.s.seder.v[k] = d[k] >= 0 ? -1 : 1;
    const agg = (n: number) => b.folk.slice(1).reduce((x, p) => x + (p.sedAgg ?? 0), 0) / n;
    let agg10 = 0, fore = 0;
    for (let i = 1; i <= 60 * 6 && !(b.s.stat?.fraktion); i++) {
      b.s.now += 4 * SIM.HOUR; SIM.missnojeTimme(b.s, 4);
      if (i === 60) { agg10 = agg(b.folk.length - 1); SIM.missnojeNoll(b.s); fore = agg(b.folk.length - 1); b.s.styre!.lugn = undefined; }
    }
    const dygn = (b.s.now - a.s.now) / SIM.DAY, frak = b.s.stat?.fraktion ?? 0;
    return [
      [`förlorade strider sänker framgången under noll och legitimiteten (${ny.v.toFixed(2)} → ${forlust.v.toFixed(2)}, framgången ${forlust.fram.toFixed(2)})`, forlust.fram < 0 && forlust.v < ny.v],
      [`efter 14 vintrar har makten nötts (vintrarnas del ${ny.vint.toFixed(2)} → ${gammal.vint.toFixed(2)})`, gammal.vint < ny.vint * 0.25 && gammal.v < ny.v],
      [`de missnöjda stöder ledaren mindre (stödet ${ny.stod.toFixed(2)} → ${missnojda.stod.toFixed(2)})`, missnojda.stod < ny.stod - 0.1],
      [`missnöjet över sederna står kvar när ledaren byts (${agg10.toFixed(2)} → ${fore.toFixed(2)} efter tio dygn)`, agg10 > 0.2 && Math.abs(fore - agg10) < 1e-9],
      [`till sist bildas en fraktion av det långa missnöjet över sederna (efter ${dygn.toFixed(0)} dygn)`, frak > 0],
    ];
  },
};
