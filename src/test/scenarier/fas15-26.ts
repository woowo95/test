// Scenarier för fas 15, grupp 26 (steg 15.1.210–15.1.216 och 15.1.229).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, tandEld, testBy } from './hjalp';

SCENARIER.utsadesbruk = {
  lang: true,
  text: 'Steg 15.1.210: utsädet räcker till ett fält och säljs inte. Fröna till fälten har sin rad i BRUK, och en familj utan fält behåller ett minsta fält av sin sort. En familj med 16 ärtfrön byter inte bort dem och lägger ett fält',
  kor: () => {
    const s = SIM.createState(6, START); s.kal = SIM.nyKalender(s.now, 1); klockan(s, 7); tandEld(s);
    for (const q of SIM.living(s)) q.tek = { ...q.tek, odling: 1 };
    for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 0);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    SIM.put(s, 'artfron', 16, { [p.id]: 16 });
    const rad = SIM.brukAv('artfron').id, behall = SIM.utsadeBehall(s, p, 'artfron'), betalar = SIM.payable(s, p, []).some(v => v.k === 'artfron');
    const vill = SIM.utsade(s, 'artfron'), krukan = SIM.utsade(s, 'rolleka'), brist = SIM.froBrist(s);
    kor(s, 48);
    const fam = SIM.familjOf(s, p.id).map(q => q.id), falt = SIM.faltOf(s).find(f => fam.includes(f.agare!));
    return [
      [`ärtfröna har raden utsäde i BRUK (${rad})`, rad === 'utsade'],
      [`familjen behåller ett minsta fält av ärtfrön (${behall} av ${SIM.ODLING.faltMin})`, behall === SIM.ODLING.faltMin * SIM.ODLING.froPerRuta],
      ['ärtfröna finns inte bland det familjen kan betala med', !betalar],
      [`byns utsäde av ärtfrön är ett minsta fält per familj utan fält (${vill}), och krukans frön sparas inte (${krukan})`, vill >= SIM.ODLING.faltMin && krukan === 0],
      [`bristen är den största över sorterna, och familjens ärtfrön räknas (${SIM.kortTal(brist)})`, brist >= 0 && brist < 1],
      [`familjen lägger ett fält (${falt ? `${falt.n} rutor ${falt.groda}` : 'inget'})`, !!falt],
    ];
  },
};

SCENARIER.matandel = {
  text: 'Steg 15.1.211: byns rad för mat vägs efter hur stor del av fångsten som går till byn (wFood = wBy × andelen + wEgen × resten). I en by med fulla familjeförråd samlar färre för byn när andelen är 0,06 än när allt går till byn, och de andra tar projekt',
  kor: () => {
    const by = (andel: number) => {
      const s = SIM.cloneState(testBy(10)); klockan(s, 10);
      const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && !p.gast);
      for (const k of SIM.FOOD) SIM.setAmount(s, k, 0); // byn äger nästan ingen mat (som i 4634, där byn ägde 1 %) ...
      for (const p of vuxna) SIM.put(s, 'torrkott', 150, { [p.id]: 150 }); // ... och familjernas förråd är fulla
      SIM.put(s, 'torrkott', 2);
      for (const a of SIM.stacksOf(s)) if (!SIM.isStored(s, a.x, a.y)) a.n = 0; // inget ligger bredvid lagret och väntar
      SIM.touch(s); s.delning = { andel };
      let mat = 0, annat = 0;
      for (let i = 0; i < 5; i++) for (const p of vuxna) {
        Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined;
        SIM.tidyTools(s); SIM.chooseTask(s, p);
        const tk = p.task as SIM.Task | undefined;
        if (/^(Byn behöver mat|Mer mat till förrådet)/.test(tk?.why ?? '')) mat++; else if (tk) annat++;
      }
      return { mat, annat };
    };
    const lite = by(0.06), allt = by(1);
    return [
      [`med andelen 0,06 samlar färre för byn (${lite.mat} val) än när allt går till byn (${allt.mat})`, lite.mat < allt.mat],
      [`de andra valen är annat arbete (${lite.annat} val)`, lite.annat > 0],
    ];
  },
};
