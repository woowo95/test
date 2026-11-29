// Scenarier för fas 15, grupp 25 (steg 15.1.204–15.1.208, 15.1.227 och 15.1.228).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, setMat } from './hjalp';

SCENARIER.soppvarm = {
  text: 'Steg 15.1.206: soppan värmer den som fryser. Kategorin soppa har varm (TE.varm), och den som fryser och äter soppa blir varmare än den som äter gröt; den som inte fryser blir inte varmare',
  kor: () => {
    const { MAT, setAmount, rattId, KROPP } = SIM;
    const s = SIM.createState(1, START), [p, q] = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    const ata = (r: SIM.Person, k: string, warm: number) => { setMat(s, {}); setAmount(s, k, 4); r.hunger = 0.2; r.warm = warm; MAT.anvand(s, r); return r.warm - warm; };
    const kall = KROPP.fryser - 0.1;
    const soppa = ata(p, rattId('fisk', 'soppa', 'lagad'), kall), grot = ata(q, rattId('rot', 'grot', 'lagad'), kall);
    const varmFore = KROPP.fryser + 0.1, inteKall = ata(p, rattId('fisk', 'soppa', 'lagad'), varmFore);
    return [
      [`soppan har varm (${SIM.KATEGORIER.soppa.varm}), som teet (${SIM.TE.varm})`, SIM.KATEGORIER.soppa.varm === SIM.TE.varm && SIM.TE.varm > 0],
      [`den som fryser och äter soppa blir varmare (${soppa.toFixed(3)}) än den som äter gröt (${grot.toFixed(3)})`, soppa > grot + 1e-6],
      [`den som inte fryser blir inte varmare av soppan (${inteKall.toFixed(3)})`, Math.abs(inteKall) < 1e-9],
    ];
  },
};
