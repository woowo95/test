// Scenarier för fas 15, grupp 27 (steg 15.1.77, 15.1.187, 15.1.218 och 15.1.219).
import * as SIM from '../../sim';
import { START } from '../kor';
import { byggare, klockan, medHus, tandEld } from './hjalp';

// den påbörjade stationen väger mer (steg 15.1.218): en slöjdbänk med materialet framme görs klar före ett nytt projekt som var
// lika mycket värt innan den påbörjades. Kontrollerna läggs i scenariot byggblir (fas15-4.ts)
export function paborjadVager(): [string, boolean][] {
  const s = SIM.createState(1, START); klockan(s, 8); medHus(s); tandEld(s); byggare(s, 16);
  const v = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
  for (const q of v) (q.tek ??= {}).flatarbank = 1;
  const p = v[0], fara = { kyla: false, gras: 0 }, fam = SIM.familjOf(s, p.id), om = SIM.omtanke(s, p);
  SIM.setAmount(s, 'virke', 6); SIM.setAmount(s, 'grenar', 8);
  const varde = () => SIM.personVarde(s, 'flatarbank', fam, om, p);
  const bank = SIM.PROJEKT.flatarbank, vikt0 = bank.vikt;
  // det bästa andra projektet, och slöjdbänkens vikt så att den ny är lika mycket värd som det (lite mindre)
  bank.vikt = 0; const annat = SIM.bastaProjekt(s, p, fara); bank.vikt = vikt0;
  const ny = varde();
  if (annat && ny > 0) bank.vikt = vikt0 * annat.varde / ny * 0.99;
  const fore = SIM.bastaProjekt(s, p, fara), nyLika = varde();
  // slöjdbänken påbörjas med materialet framme (startStation tar det), och ingen har arbetat på den än
  const sp = SIM.stationSpot(s, 'flatarbank', p)!;
  const tk = { act: 'station', tool: 'flatarbank', phase: 'do', tx: sp.x, ty: sp.y, until: s.now, carry: 0, dark: false, why: '' } as SIM.Task;
  SIM.startStation(s, p, tk);
  const t = SIM.stationerOf(s).find(q => q.k === 'flatarbank'), kvar = SIM.stationKvar(s, 'flatarbank', p);
  const pab = varde(), efter = SIM.bastaProjekt(s, p, fara);
  bank.vikt = vikt0;
  return [
    [`det finns ett annat projekt att jämföra med (${annat?.k ?? 'inget'})`, !!annat && annat.k !== 'flatarbank'],
    [`ny är slöjdbänken nästan lika mycket värd som ${annat?.k} (${nyLika.toFixed(3)} mot ${annat?.varde.toFixed(3)}) och väljs inte (${fore?.k})`, !!fore && fore.k !== 'flatarbank'],
    [`slöjdbänken är påbörjad med materialet taget (${t ? SIM.isKlar(t) ? 'klar' : 'påbörjad' : 'ingen'}, material kvar ${JSON.stringify(kvar?.av)})`, !!t && !SIM.isKlar(t) && !!kvar && Object.values(kvar.av).every(n => n === 0)],
    [`påbörjad är den mer värd (${pab.toFixed(3)} mot ${nyLika.toFixed(3)}) och görs klar före det nya projektet (${efter?.k})`, pab > nyLika && efter?.k === 'flatarbank'],
  ];
}

