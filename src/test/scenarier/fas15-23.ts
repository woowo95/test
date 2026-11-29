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
