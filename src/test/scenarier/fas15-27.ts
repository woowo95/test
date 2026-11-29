// Scenarier för fas 15, grupp 27 (steg 15.1.77, 15.1.187, 15.1.218 och 15.1.219).
import * as SIM from '../../sim';
import { START } from '../kor';
import { readFileSync } from 'node:fs';
import { grundPergament, ritaPergament } from '../../ui/pergament';
import { SCENARIER, byggare, klockan, medHus, tandEld, testBy } from './hjalp';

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

// pergamentkartan visas i spelet (steg 15.1.187): världskartan ritar ritaPergament, och pergamentets grund (vattnet, floderna,
// marktecknen och utsmyckningen under platserna) ritas en gång per värld
SCENARIER.pergamentkarta = {
  text: 'Steg 15.1.187: världskartan i spelet är pergamentkartan (ritaPergament i ui/pergament.ts), utan färgkartan. Grunden (vattnet, floderna, marktecknen och utsmyckningen under platserna) ritas en gång per värld och havet räknas en gång, och kartan med platserna och lederna ritas ovanpå en kopia av den',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), vl = s.varld!, v = SIM.varldMark(s)!;
    const kod = readFileSync(new URL('../../ui/varldskarta.ts', import.meta.url), 'utf8');
    const g1 = grundPergament(v), t0 = performance.now(), b1 = ritaPergament(vl, v, SIM.bynsKarta(s)), t1 = performance.now(), b2 = ritaPergament(vl, v, SIM.bynsKarta(s)), g2 = grundPergament(v);
    const lika = b1.data.length === b2.data.length && b1.data.every((x, i) => x === b2.data[i]);
    const egen = b1.data !== g1.b.data && b1.data.some((x, i) => x !== g1.b.data[i]); // platserna och ramen ritas på en kopia
    return [
      ['världskartan i spelet ritar pergamentkartan och inte färgkartan', kod.includes('ritaPergament(') && !/ritaVarld\(/.test(kod)],
      ['grunden ritas en gång per värld (samma grund och samma hav båda gångerna)', g1 === g2 && g1.V === g2.V],
      [`två bilder av samma värld är lika (${(t1 - t0).toFixed(0)} ms för en bild ovanpå grunden)`, lika],
      ['platserna och huvudbyns ram ritas på en kopia av grunden, som inte ändras', egen && g1.b.data.length === b1.data.length],
    ];
  },
};
