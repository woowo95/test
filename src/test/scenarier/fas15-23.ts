// Scenarier för fas 15, grupp 23 av system 15.1 (stora sår, barnens sjukdomar, dödsorsaken, näringen och döden före 60).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, setMat, tandEld, tandOchFlinta } from './hjalp';
import { villGrupp } from '../../sim/behov';

SCENARIER.storsar = {
  text: 'Steg 15.1.195: ett stort sår kan sys och snöras av så länge det är stort (g0), sömnaden kräver ingen Läkekonst, och nålen blir förrådsmål när byn haft ett stort sår. En person med ett armsår g0 0,70 som läkt till 0,59, en vårdare och en nål i förrådet: såret snörs av eller sys, och personen lever efter tre timmar',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 10); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
    const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), q = vuxna[0]!;
    const nalFore = villGrupp(s, 'nal');
    for (const p of vuxna) p.skill.lakekonst = 0;
    SIM.setAmount(s, 'rep', 4); SIM.setAmount(s, 'nal', 1);
    q.skador = [{ d: 'armV', k: 'skarsar', g: 0.59, b: 1, g0: 0.7 }];
    const w = q.skador[0]!;
    const krav = SIM.VARD.sy.krav(s, q, w, vuxna[1]!) && SIM.VARD.avsnora.krav(s, q, w, vuxna[1]!);
    // avsnörningen släpps inte av sig själv när graden sjunker under storSar
    const t = SIM.cloneState(s), tq = t.people.find(r => r.id === q.id)!; tq.skador = [{ d: 'armV', k: 'skarsar', g: 0.59, b: 1, g0: 0.7, av: t.now }];
    kor(t, 0.25); const sitter = tq.skador![0]?.av !== undefined;
    let vardad = false;
    kor(s, 3, () => { if (w.sydd || w.av !== undefined) vardad = true; });
    const s2 = SIM.createState(3, START); const fore2 = villGrupp(s2, 'nal');
    SIM.skada(s2, SIM.living(s2)[0]!, 'armV', 'skarsar', 0.7, 'olycka', 'i ett prov');
    const efter2 = villGrupp(s2, 'nal');
    return [
      [`ett sår med g0 0,70 och g 0,59 kan sys och snöras av`, krav],
      [`sömnaden kräver ingen Läkekonst (${SIM.VARD.sy.fardighet ?? 'inget krav'})`, SIM.VARD.sy.fardighet === undefined],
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
