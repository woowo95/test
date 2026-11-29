// Scenarier för fas 15, grupp 26 (steg 15.1.210–15.1.216 och 15.1.229).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, tandEld } from './hjalp';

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
