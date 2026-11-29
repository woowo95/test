// Scenarier för fas 15, grupp 24 (stegen 15.1.198–15.1.225).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, tandEld, testBy } from './hjalp';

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

// en jägare i byn b jagar i timmar timmar: hur långt från byn hen går som längst innan hen gör ett försök, och hur långt från byn hargruppen låg där hen
// gjorde sitt första försök
function jaktTur(b: SIM.State, timmar: number) {
  klockan(b, 8);
  const p = SIM.living(b).find(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen && SIM.kanGa(q))!;
  const behov = () => Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
  behov(); tandEld(b); SIM.setAmount(b, 'ved', 100); SIM.put(b, 'torrkott', 300, { [p.id]: 300 }); // egen mat och värme, så att hen jagar klart
  const tk: SIM.Task = { act: 'jakt', phase: 'do', tx: p.x, ty: p.y, until: b.now + timmar * SIM.HOUR, carry: 0, why: 'test', dark: !SIM.isLight(b.now) };
  p.task = tk;
  const f0 = b.stat?.jaktForsok ?? 0, ut = (x: number, y: number) => SIM.utanforByn(b, Math.floor(x), Math.floor(y));
  let langst = 0, forsok = -1;
  for (let i = 0; i < timmar * 3600 / 2 && p.task === tk; i++) {
    SIM.step(b, 2); behov();
    if (forsok < 0) langst = Math.max(langst, ut(p.x, p.y)); // så långt hen letade innan hen fann en hare
    if (forsok < 0 && (b.stat?.jaktForsok ?? 0) > f0) forsok = ut(tk.jf?.x ?? p.x, tk.jf?.y ?? p.y);
  }
  return { langst, forsok };
}

SCENARIER.jaktlangt = {
  lang: true,
  text: 'Steg 15.1.221: jägarna letar så långt det lönar sig. En jägare i en by där hargrupperna håller till långt bort (4634 efter 35 dygn: 57–130 rutor) letar sig fram till dem, och en by med harar nära (1511 efter 45 dygn) letar inte långt',
  kor: () => {
    const langt = SIM.cloneState(testBy(35, v => v.seed === 4634)), naraGrupper = SIM.grupperOf(langt).map(g => Math.round(SIM.utanforByn(langt, Math.floor(g.x), Math.floor(g.y))));
    const a = jaktTur(langt, 6);
    const nara = SIM.cloneState(testBy(45, v => v.seed === 1511)), gN = SIM.grupperOf(nara).map(g => Math.round(SIM.utanforByn(nara, Math.floor(g.x), Math.floor(g.y))));
    const b = jaktTur(nara, 3);
    return [
      [`i ${langt.seed} ligger grupperna långt bort (${naraGrupper.sort((x, y) => x - y).join(', ')} rutor), och jägaren gör ett försök ${a.forsok < 0 ? 'aldrig' : `${Math.round(a.forsok)} rutor från byn`} (hen letade som längst ${Math.round(a.langst)} rutor bort)`, a.forsok > 45],
      [`i en by med harar nära (${gN.sort((x, y) => x - y).join(', ')} rutor) gör jägaren ett försök ${b.forsok < 0 ? 'aldrig' : `${Math.round(b.forsok)} rutor från byn`} och letade som längst ${Math.round(b.langst)} rutor bort`, b.forsok >= 0 && b.forsok < 40 && b.langst < 40],
    ];
  },
};
