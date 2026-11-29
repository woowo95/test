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

// istiden i världens byar (steg 15.1.77): kylan tar en del av folket efter hur väl byn skyddar sig (RAD.kyla, elden och teknikernas
// kolumn varme), och i istiden blir bristen över bärkraften inte mindre (tecknet i RAD.istid)
SCENARIER.radkyla = {
  text: 'Steg 15.1.77: i istiden förlorar byarna i världen folk av kylan efter hur de skyddar sig: en by med bara elden förlorar fler än samma by med timmerhus, skinnkläder, fällar och bäddar, som inte förlorar någon av kylan. Överskottet är en bråkdel i istiden, men bristen i en trång by är lika stor som annars',
  kor: () => {
    const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!, v = SIM.varldMark(s)!;
    s.now += SIM.HOUR; SIM.varldSteg(s); // världens perioder börjar räknas
    const r = vl.rader!.filter(q => SIM.lever(vl, q))[0];
    const istid = (n: number) => SIM.iIstiden(SIM.ageIndex(s, SIM.periodSlut(vl, 'timme', n) - 1));
    let n0 = 0; while (!istid(n0) && n0 < 60 * 24) n0++; // den första timmen i istiden
    let n1 = n0; while (istid(n1) && n1 < n0 + 60 * 24) n1++; // istidens slut
    const varmTek = ['timmervagg', 'skinnklader', 'skinnfall', 'halmbadd', 'skinndorr'];
    // samma by genom istiden, med bara elden och med husen och kläderna (samma slump i båda)
    const genom = (tek: string[]) => {
      const q: SIM.VarldRad = JSON.parse(JSON.stringify(r)); q.tek = [...q.tek, ...tek];
      q.tal.folk = 60; q.tal.mat = SIM.forradTak(q);
      for (let n = n0; n < n1; n++) SIM.radMat(s, vl, q, n);
      return q.tal.folk;
    };
    const kall = genom([]), varm = genom(varmTek);
    const skydd = SIM.tekTillskott({ ...r, tek: [...r.tek, ...varmTek] }, 'varme');
    // en timme i istiden och en utanför: maten som skaffas mot behovet i en trång by och i en by med plats
    const timme = (n: number, gr: number) => { const q: SIM.VarldRad = JSON.parse(JSON.stringify(r)); q.tal.folk = Math.round(SIM.barkraft(v, q) * gr); const m0 = q.tal.mat = Math.round(SIM.forradTak(q) / 2); SIM.radMat(s, vl, q, n); return q.tal.mat - m0; };
    const ute = n0 > 0 ? n0 - 1 : n1;
    const trangIs = timme(n0, 3), trangUte = timme(ute, 3), glesIs = timme(n0, 0.3), glesUte = timme(ute, 0.3);
    return [
      [`istiden varar ${((n1 - n0) / 24).toFixed(1)} dygn (timme ${n0}–${n1})`, n1 - n0 >= 24],
      [`med bara elden förlorar byn folk i istiden (60 → ${kall})`, kall < 60],
      [`med timmerhus, skinnkläder, fällar, bäddar och dörrar (skyddet ${SIM.RAD.kylaGrund} + ${skydd.toFixed(2)}) förlorar den färre (60 → ${varm})`, varm > kall],
      [`i istiden är bristen i en trång by inte mindre än annars (${trangIs} mot ${trangUte} mat på en timme)`, trangIs <= trangUte + 1],
      [`i istiden skaffar en by med plats mindre överskott (${glesIs} mot ${glesUte})`, glesIs < glesUte],
    ];
  },
};
