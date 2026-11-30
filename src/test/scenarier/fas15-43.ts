// Scenarier för fas 15, grupp 43: ämbetena och påbuden (system 15.4).
import * as SIM from '../../sim';
import type { Person, State } from '../../sim';
import { SCENARIER, testBy } from './hjalp';

// en by med en ledare och påbud, och med seden Allmogen – Envälde satt
export function styrdBy(rang = -0.5, dygn = 20): { s: State; l: Person; vuxna: Person[] } {
  const s = SIM.cloneState(testBy(dygn));
  const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && !p.gast);
  const st = SIM.styreAv(s), l = SIM.ledareOf(s) ?? vuxna[0]!;
  st.ledare = l.id; st.sedan ??= s.now; st.pabud ??= {}; st.fragor = []; st.nedrostat = {};
  s.seder.v.rang = rang; s.seder.v.gemenskap = 0;
  return { s, l, vuxna };
}
const pabudLista = (s: State, p: Person) => SIM.TAS_UPP.find(r => r.id === 'pabud')!.lista(s, p);

SCENARIER.pabudverkan = {
  text: 'Steg 15.4.1: varje påbud har fältet verkan, och när påbudet sätts högt och lågt i två kopior av samma by ändras talet i verkan åt rätt håll',
  kor: () => {
    const { s } = styrdBy(0.6);
    const ut: [string, boolean][] = [];
    const utan = SIM.PABUD_LIST.filter(k => !SIM.PABUD[k].verkan);
    ut.push([`varje påbud har sin verkan (saknas: ${utan.join(', ') || 'inget'})`, utan.length === 0]);
    for (const k of SIM.PABUD_LIST) {
      const d = SIM.PABUD[k];
      if (!d.verkan) continue;
      const tal = (v: number) => { const b = SIM.cloneState(s); SIM.styreAv(b).pabud![k] = v; return d.verkan!.tal(b); };
      const hi = tal(1), lo = tal(SIM.pabudMin(d)), ratt = (d.verkan.hall ?? 1) * (hi - lo) > 0;
      ut.push([`${d.namn}: ${d.verkan.text} ${SIM.kortTal(lo)} lågt och ${SIM.kortTal(hi)} högt`, ratt]);
    }
    // lägena: stegen om 0,25 och namnen på delarna av skalan
    const u = SIM.PABUD.utfarder;
    ut.push([`steget närmast 0,3 är 0,25 och närmast −0,9 är −1 (${SIM.pabudSteg(u, 0.3)}, ${SIM.pabudSteg(u, -0.9)})`, SIM.pabudSteg(u, 0.3) === 0.25 && SIM.pabudSteg(u, -0.9) === -1]);
    ut.push([`lägena för Utfärder: ${[-1, 0, 1].map(v => SIM.pabudLage(u, v)).join(', ')}`, SIM.pabudLage(u, -1) === 'Håll er hemma' && SIM.pabudLage(u, 0) === 'Ingen hållning' && SIM.pabudLage(u, 1) === 'Utfärder är viktiga']);
    return ut;
  },
};

SCENARIER.framlaggare = {
  text: 'Steg 15.4.1: det som raden i framläggarnas register säger läggs bara fram av ledaren och de namngivna ministrarna (Förråden av ledaren och förvaltaren), förslaget är steget närmast åsikten, och ett nedröstat steg kommer inte tillbaka nästa kväll',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.5);
    const st = SIM.styreAv(s), forv = vuxna.find(p => p !== l)!, annan = vuxna.find(p => p !== l && p !== forv)!;
    st.ministrar = { forvaltare: forv.id };
    // förvaltarens andra tal i Förråden gäller redan, så att bara maten skiljer
    for (const k of SIM.pabudFraga('forrad')!.tal) st.pabud![k] = SIM.pabudSteg(SIM.PABUD[k], SIM.pabudAsikt(s, forv, k));
    st.pabud!.matlager = 0;
    // förvaltaren vill ha större matlager, alla andra vill ha det som det är
    const d = SIM.PABUD.matlager, orig = d.asikt;
    d.asikt = (_b, p) => p.id === forv.id ? 0.6 : 0;
    try {
      const forslag = (p: Person) => pabudLista(s, p).filter(f => f.fr.d.k === 'forrad' && typeof f.fr.d.matlager === 'number');
      const fv = forslag(forv), an = (() => { d.asikt = () => 0.6; const x = forslag(annan); d.asikt = (_b, p) => p.id === forv.id ? 0.6 : 0; return x; })();
      // det andra som någon vill lägga fram tas inte upp i det här provet
      for (const p of SIM.framlaggare(s)) for (const r of SIM.TAS_UPP) for (const f of r.lista(s, p)) if (f.fr.fram !== forv.id || f.fr.f !== 'pabud') st.nedrostat![f.fr.f + ':' + JSON.stringify(f.fr.d)] = s.now + 99 * SIM.DAY;
      const steg = fv[0]?.fr.d.matlager;
      const kv1 = SIM.tasUppKvall(s), o1 = st.roster?.at(-1);
      const nej = !!o1 && o1.f === 'pabud' && !o1.gick;
      s.now += SIM.DAY;
      const fore = st.roster?.length ?? 0, kv2 = SIM.tasUppKvall(s), igen = (st.roster?.length ?? 0) > fore && st.roster!.at(-1)!.namn === o1?.namn;
      // utan förvaltare får hen inte längre lägga fram Förråden
      delete st.ministrar.forvaltare;
      const utan = forslag(forv);
      return [
        [`förvaltaren lägger fram Förråden (${fv.length} förslag)`, fv.length === 1],
        [`förslaget är steget närmast åsikten 0,6: ${steg}`, steg === 0.5],
        [`prioriteten är stegets längd gånger allvaret 1 (${SIM.kortTal(fv[0]?.prio ?? 0)})`, Math.abs((fv[0]?.prio ?? 0) - 0.5) < 1e-9],
        [`den som inte är ledare eller förvaltare lägger inte fram Förråden (${an.length})`, an.length === 0],
        [`förslaget röstades ned första kvällen (${o1?.namn ?? '—'}: ${o1?.gick ? 'ja' : 'nej'})`, kv1 && nej],
        [`det nedröstade steget kommer inte tillbaka nästa kväll`, !igen && !kv2],
        [`utan förvaltare lägger hen inte fram Förråden (${utan.length})`, utan.length === 0],
        ['lagarna kan alla i styret lägga fram', SIM.farLaggaFram(s, annan, SIM.LAGAR.stoldforbud.fram)],
      ];
    } finally { d.asikt = orig; }
  },
};
