// Scenarier för fas 15, grupp 24 (stegen 15.1.198–15.1.225).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER } from './hjalp';

SCENARIER.oxkon = {
  text: 'Steg 15.1.203: oxen är alltid en hane. Oxar som kommer till byn, köpta eller nya, är hanar, också när byn redan har en oxe, och en oxe i en gammal sparfil som stod som hona räknas som hane',
  kor: () => {
    const s = SIM.createState(3, START), x = SIM.living(s)[0]!.x, y = SIM.living(s)[0]!.y;
    for (let i = 0; i < 12; i++) SIM.nyttTamdjur(s, 'oxe', x, y);
    SIM.setAmount(s, 'levoxe', 3); SIM.stepBoskap(s);
    const oxar = SIM.tamdjurOf(s).filter(d => d.art === 'oxe'), honor = oxar.filter(SIM.arHona).length;
    const gammal = oxar[0]!; gammal.hona = true; // en sparfil från före steget
    const far = Array.from({ length: 12 }, () => SIM.nyttTamdjur(s, 'far', x, y)), farHonor = far.filter(SIM.arHona).length;
    return [
      [`${oxar.length} oxar kom till byn, alla hanar (${honor} honor)`, oxar.length === 15 && honor === 0],
      ['en oxe som stod som hona i sparfilen räknas som hane', !SIM.arHona(gammal)],
      [`fåren har fortfarande båda könen (${farHonor} honor av 12)`, farHonor > 0 && farHonor < 12],
    ];
  },
};
