// Scenarier för fas 15, grupp 23 av system 15.1 (stora sår, barnens sjukdomar, dödsorsaken, näringen och döden före 60).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, setMat, tandEld, tandOchFlinta } from './hjalp';
import { villGrupp } from '../../sim/behov';

SCENARIER.storsar = {
  text: 'Steg 15.1.195: ett stort sår kan sys och snöras av så länge det är stort (g0), sömnaden kräver lite Läkekonst (HALSA.syLak, steg 16.3.105), och nålen blir förrådsmål när byn haft ett stort sår. En person med ett armsår g0 0,70 som läkt till 0,59, en vårdare och en nål i förrådet: såret snörs av eller sys, och personen lever efter tre timmar',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 10); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
    const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), q = vuxna[0]!;
    const nalFore = villGrupp(s, 'nal');
    for (const p of vuxna) p.skill.lakekonst = SIM.HALSA.syLak; // vårdarna kan just så mycket som sömnaden kräver (steg 16.3.105)
    SIM.setAmount(s, 'rep', 4); SIM.setAmount(s, 'nal', 1);
    q.skador = [{ d: 'armV', k: 'skarsar', g: 0.59, b: 1, g0: 0.7 }];
    const w = q.skador[0]!;
    const krav = SIM.VARD.sy.krav(s, q, w, vuxna[1]!) && SIM.VARD.avsnora.krav(s, q, w, vuxna[1]!);
    // avsnörningen släpps inte av sig själv när graden sjunker under storSar
    const t = SIM.cloneState(s), tq = t.people.find(r => r.id === q.id)!; tq.skador = [{ d: 'armV', k: 'skarsar', g: 0.59, b: 1, g0: 0.7, av: t.now }];
    t.people = [tq]; // ingen annan i byn: en granne som syr såret släpper avsnörningen, som hen ska
    kor(t, 0.25); const sitter = tq.skador![0]?.av !== undefined;
    let vardad = false;
    kor(s, 3, () => { if (w.sydd || w.av !== undefined) vardad = true; });
    const s2 = SIM.createState(3, START); const fore2 = villGrupp(s2, 'nal');
    SIM.skada(s2, SIM.living(s2)[0]!, 'armV', 'skarsar', 0.7, 'olycka', 'i ett prov');
    const efter2 = villGrupp(s2, 'nal');
    return [
      [`ett sår med g0 0,70 och g 0,59 kan sys och snöras av`, krav],
      [`sömnaden kräver HALSA.syLak i Läkekonst (${SIM.VARD.sy.fardighet ?? 'inget krav'}), och vårdaren har det`, SIM.VARD.sy.fardighet === SIM.HALSA.syLak && vuxna[1]!.skill.lakekonst >= SIM.VARD.sy.fardighet],
      [`avsnörningen sitter kvar fast graden är under storSar (${sitter ? 'ja' : 'nej'})`, sitter],
      [`såret snördes av eller syddes (${w.sydd ? 'sytt' : w.av !== undefined ? 'avsnört' : vardad ? 'vårdat' : 'nej'})`, vardad],
      [`personen lever efter tre timmar (${q.died === undefined ? 'ja' : q.cause})`, q.died === undefined],
      [`nålen blir förrådsmål när byn haft ett stort sår (${fore2} → ${efter2}; byn i provet ${nalFore})`, efter2 > fore2 && (s2.stat?.storaSar ?? 0) === 1],
    ];
  },
};

SCENARIER.sarefter = {
  text: 'Steg 15.1.197: dödsorsaken säger vad som hände också efter björnen, jakten och olyckan: den som förblöder av ett sår från björnen dog "av blodförlust efter björnens anfall", från ett vildsvin "efter en strid med ett vildsvin" och från en olycka "efter en olycka". Varje orsak som kan stå som ett sårs o har efter (vakten i testerna)',
  kor: () => {
    const prov = (o: SIM.Dodsorsak) => {
      const s = SIM.createState(6, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= 20)!;
      SIM.HALSA_PROV.grov = true;
      SIM.skada(s, p, 'benV', 'sticksar', 0.95, o, 'i ett prov', true);
      SIM.HALSA_PROV.grov = false;
      let satt: SIM.Dodsorsak | undefined;
      for (let m = 0; m < 48 * 60 && !satt; m++) { s.now += 60e3; satt = SIM.halsaSteg(s, p, 60); }
      if (satt) SIM.die(s, p, satt);
      return p.cause ?? '(lever)';
    };
    const bjorn = prov('bjorn'), jakt = prov('jakt'), olycka = prov('olycka');
    // orsakerna som kan stå som ett sårs o: de som skada() får (strid, brand, tornado, resan, olyckorna, jakten)
    const kan: SIM.Dodsorsak[] = ['drap', 'rovare', 'varg', 'bjorn', 'jakt', 'olycka', 'brand', 'tornado', 'bistick', 'drunkning'];
    const utan = kan.filter(k => !SIM.DODSORSAKER[k].efter);
    return [
      [`björnens sår: dog ${bjorn}`, bjorn === 'av blodförlust efter björnens anfall'],
      [`vildsvinets sår: dog ${jakt}`, jakt === 'av blodförlust efter en strid med ett vildsvin'],
      [`olyckans sår: dog ${olycka}`, olycka === 'av blodförlust efter en olycka'],
      [`alla orsaker som kan stå som ett sårs o har efter (${utan.join(', ') || 'alla'})`, !utan.length],
    ];
  },
};

SCENARIER.utsliten = {
  text: 'Steg 15.1.224: döden före 60. När kroppen slits ut före 60 år står det "när kroppen gav upp", och från 60 "av ålderdom"',
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,kropp.dodAlder=50' }, // tärningen slår genast
  kor: () => {
    const s = SIM.createState(4, START), [a, b] = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    a.born = s.now - 45 * SIM.DAY; b.born = s.now - 65 * SIM.DAY;
    SIM.HALSA_PROV.grov = true;
    kor(s, 1);
    SIM.HALSA_PROV.grov = false;
    const text = (p: SIM.Person) => p.died !== undefined ? `${Math.floor(SIM.ageOf(p, p.died))} år ${p.cause}` : 'lever';
    return [
      [`den som var 45 dog när kroppen gav upp (${text(a)})`, a.cause === 'när kroppen gav upp' && SIM.ageOf(a, a.died!) < 60],
      [`den som var 65 dog av ålderdom (${text(b)})`, b.cause === 'av ålderdom'],
      [`ALDER.alderdom är 60 (${SIM.ALDER.alderdom})`, SIM.ALDER.alderdom === 60],
    ];
  },
};

SCENARIER.naringtakt = {
  text: 'Steg 15.1.209: hur fort näringen sjunker beror på vad personen gör. Varje värde sjunker med sjunker(k) × h × (1 + Σ f): tungt arbete tar energi och protein, kylan energi och fett, läkningen protein och vitaminer, och graviditeten och amningen allt. Byborna och gästerna räknas likadant',
  kor: () => {
    const s = SIM.createState(3, START), [p] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen && r.sex === 'k');
    const B = SIM.NARINGBAL, K = SIM.KROPP;
    const fall = (f: (q: SIM.Person) => void) => {
      const q: SIM.Person = { ...p, id: 31000, naring: Object.fromEntries(SIM.NARINGAR.map(k => [k, 1])) as Record<SIM.Naring, number>, hunger: 1, warm: 1, sjuk: undefined, skador: undefined, pregnantSince: undefined, lastBirth: undefined, task: undefined };
      f(q);
      const v = SIM.naringVillkor(q, s.now);
      SIM.naringSjunker(q, 1, K.hungerTim, v);
      return Object.fromEntries(SIM.NARINGAR.map(k => [k, (1 - q.naring![k]) / SIM.sjunker(k, K.hungerTim)])) as Record<SIM.Naring, number>; // gånger den vanliga takten
    };
    const lika = (r: Record<SIM.Naring, number>, fort: SIM.Naring[], f: number) => SIM.NARINGAR.every(k => Math.abs(r[k] - (fort.includes(k) ? 1 + f : 1)) < 1e-6);
    const vila = fall(() => {});
    const tung = (Object.keys(SIM.ACTS) as SIM.Act[]).find(a => SIM.ACTS[a].tungt)!;
    const arbetar = fall(q => { q.task = { act: tung, phase: 'do', tx: q.x, ty: q.y } as SIM.Task; });
    const kall = fall(q => { q.warm = 0; });
    const sjuk = fall(q => { q.skador = [{ d: 'armV', k: 'skarsar', g: 0.3, b: 0, g0: 0.3 }]; });
    const gravid = fall(q => { q.pregnantSince = s.now; });
    const ammar = fall(q => { q.lastBirth = s.now - B.ammaTim / 2 * SIM.HOUR; }), slutat = fall(q => { q.lastBirth = s.now - B.ammaTim * 2 * SIM.HOUR; });
    const vagrar = SIM.NARINGFAKTORER.map(f => `${f.v} ${f.varden.join('/')} ${f.tal()}`).join(', ');
    const visa = (r: Record<SIM.Naring, number>) => SIM.NARINGAR.map(k => r[k].toFixed(2)).join(' ');
    return [
      [`faktorerna står i registret (${vagrar})`, SIM.NARINGFAKTORER.length === 5 && B.arbete === 0.3 && B.kyla === 0.3 && B.lakning === 0.3 && B.gravid === 0.3],
      [`den som vilar varm sjunker som vanligt (${visa(vila)})`, lika(vila, [], 0)],
      [`den som arbetar tungt (${tung}) tappar energi och protein 1,3 gånger fortare (${visa(arbetar)})`, lika(arbetar, ['energi', 'protein'], B.arbete)],
      [`den som fryser helt tappar energi och fett 1,3 gånger fortare (${visa(kall)})`, lika(kall, ['energi', 'fett'], B.kyla)],
      [`den som har ett öppet sår tappar protein och vitaminer fortare (${visa(sjuk)})`, lika(sjuk, ['protein', 'vitamin'], B.lakning)],
      [`den som väntar barn tappar allt fortare (${visa(gravid)})`, lika(gravid, SIM.NARINGAR, B.gravid)],
      [`den som ammar tappar allt fortare, och efter ammaTim som vanligt (${visa(ammar)} / ${visa(slutat)})`, lika(ammar, SIM.NARINGAR, B.gravid) && lika(slutat, [], 0)],
      [`barnen äter fortfarande 0,7 av en vuxens mat (KROPP.hungerBarn ${K.hungerBarn})`, K.hungerBarn === 0.7],
    ];
  },
};
