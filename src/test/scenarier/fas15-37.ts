// Scenarier för fas 15 (grupp 37: 15.2.15 och 15.2.8).
import * as SIM from '../../sim';
import { SCENARIER, kor, klockan, naraGranne, testBy } from './hjalp';

SCENARIER.grannmarknad = {
  lang: true,
  text: 'Steg 15.2.15 och 16.1.68: en marknad i en by med en granne nära får gäster från grannbyn: handelslusten räknar med dem, de kommer från kartans kant, står på marknaden (paMarknaden) och byter med byborna, och går hem med det de fått, och antalet ute går tillbaka till noll. En ovänby skickar ingen',
  kor: () => {
    const s = SIM.cloneState(testBy(25, b => naraGranne(b, 1.5)));
    s.marknad = undefined; klockan(s, 7);
    const folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.hjalper), ks = SIM.klanerOf(s);
    const summa = (l: Map<number, number>) => [...l.values()].reduce((a, b) => a + b, 0);
    // utan gäster: alla grannbyar är ovänner
    const inst = ks.map(k => k.inst);
    for (const k of ks) k.inst = SIM.KLAN.handelMin - 1;
    const utanG = SIM.marknadKrok.gaster(s, folk, new Map()), lUtan = summa(SIM.handelslust(s));
    ks.forEach((k, i) => { k.inst = inst[i]; });
    // med gäster: den närmaste grannbyn är vänlig
    const nara = ks.filter(k => SIM.kantMot(s, k.id)).sort((a, b) => (a.dygn ?? 9) - (b.dygn ?? 9))[0]!;
    nara.inst = Math.max(nara.inst, 40);
    const lMed = summa(SIM.handelslust(s)), ut = new Map<number, number>(), gaster = SIM.marknadKrok.gaster(s, folk, ut), vNara = gaster[nara.id] ?? 0;
    // avståndet för sig: samma grannby, med samma varor och samma inställning, tre gånger så långt bort (hur många som kommer följer också vad de vinner)
    const langt = SIM.cloneState(s), lk = SIM.klanById(langt, nara.id)!; lk.dygn = (nara.dygn ?? 1) * 3;
    const vLangt = SIM.marknadKrok.gaster(langt, SIM.living(langt).filter(p => SIM.ageOf(p, langt.now) >= SIM.ALDER.hjalper), new Map())[nara.id] ?? 0;
    // marknaden öppnar om två timmar på byns mitt, och från den närmaste kommer minst en
    const m = SIM.bynsMitt(s), t = s.now + 2 * SIM.HOUR;
    s.marknad = { x: m.x, y: m.y, t, slut: t + SIM.MARKNAD.timmar * SIM.HOUR, lust: Object.fromEntries(SIM.handelslust(s)), byten: 0, gaster: { ...gaster, [nara.id]: Math.max(1, vNara) } };
    // de vuxna i byn saknar det gästerna på torget bär med sig (som i grannmarknadlust): så finns det något att byta, och provet
    // hänger inte på att den som råkar gå till marknaden saknar just det grannbyn packade
    const saknar = (x: SIM.State) => {
      const t = Math.floor(x.now / SIM.HOUR), ks = [...new Set(x.people.filter(q => q.gast?.sort === 'torg').flatMap(q => Object.keys(q.gast!.varor ?? {})))];
      for (const p of SIM.living(x)) if (!p.gast && SIM.ageOf(p, x.now) >= SIM.ALDER.vuxen) p.bruk = { t, k: ks.map(k => [0, k] as [number, string]) };
    };
    const s0 = { ...s.stat }, d = (k: string) => (s.stat?.[k] ?? 0) - (s0[k] ?? 0);
    let pa = 0, fran = '', uteMest = 0, uteFel = 0;
    const ute0 = SIM.marknadsgasterUte(s);
    kor(s, 9, x => {
      saknar(x);
      const mm = SIM.marknadOppen(x); if (mm) for (const q of SIM.paMarknaden(x, mm)) if (q.gast?.sort === 'torg') { pa++; fran ||= SIM.klanById(x, q.gast.klan)?.namn ?? ''; }
      const n = SIM.marknadsgasterUte(x), rakna = x.people.filter(q => q.gast?.sort === 'torg' && SIM.gastLever(q)).length; // räkningen följer gästerna (steg 16.1.68)
      uteMest = Math.max(uteMest, n); if (n < rakna) uteFel++;
    });
    const kvar = s.people.filter(q => q.gast?.sort === 'torg' && SIM.gastLever(q)).length, byten = d('marknadGastSalt') + d('marknadGastKopt');
    return [
      [`en ovänby skickar ingen (${Object.keys(utanG).length} grannbyar), och då är lusten bara byns egen (${lUtan.toFixed(1)})`, Object.keys(utanG).length === 0],
      [`gästerna från grannbyarna räknas i handelslusten (${lUtan.toFixed(1)} → ${lMed.toFixed(1)})`, lMed > lUtan],
      [`från den närmaste grannbyn (${nara.namn}, ${nara.dygn?.toFixed(2)} dygns väg) väntas ${vNara.toFixed(3)}, mer än om samma by låg tre gånger så långt bort (${vLangt.toFixed(3)})`, vNara > 0 && vLangt < vNara],
      [`gäster kommer till marknaden (${d('marknadsgast')}) och står där (${pa} slag, från ${fran})`, d('marknadsgast') >= 1 && pa > 0],
      [`de byter med byborna (${d('marknadGastSalt')} sålda, ${d('marknadGastKopt')} köpta)`, byten >= 1],
      [`och går hem när marknaden är slut (${d('marknadsgastHem')} hemma, ${kvar} kvar)`, d('marknadsgastHem') >= 1 && kvar === 0],
      [`antalet gäster som är ute följer dem: ${ute0} före, högst ${uteMest} under marknaden, ${SIM.marknadsgasterUte(s)} efter, aldrig färre än gästerna (${uteFel} fel)`, ute0 === 0 && uteMest >= 1 && SIM.marknadsgasterUte(s) === 0 && uteFel === 0],
    ];
  },
};

SCENARIER.marknadssten = {
  text: 'Steg 15.2.8 och 16.1.67: en marknad med många från grannbyarna blir en bedrift för den som kallade (händelsen marknad) och ett motiv i BILDMOTIV, så att hen kan resa en bildsten om den. En marknad med få gäster blir ingen bedrift, och inte heller en vanlig marknad i en by vars marknader alltid har många gäster: en stor marknad har minst MGAST.storMer gånger byns glidande medel',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), vux = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), [a, b, c, d] = vux;
    const ks = SIM.klanerOf(s), m = SIM.bynsMitt(s);
    for (const p of [a, b, c, d]) p.bedrift = undefined;
    s.marknadGaster = undefined;
    const slut = (vem: SIM.Person, fram: number) => {
      s.marknad = { x: m.x, y: m.y, t: s.now - 8 * SIM.HOUR, slut: s.now - 3 * SIM.HOUR, lust: {}, byten: 0, vem: vem.id, fram, fran: ks.slice(0, 2).map(k => k.id) };
      SIM.marknadDygn(s);
    };
    slut(b, SIM.MGAST.manga - 1); const fa = b.bedrift;
    slut(a, SIM.MGAST.manga + 1); const bed = a.bedrift;
    // en by vars marknader alltid har många gäster (steg 16.1.67): en vanlig marknad där blir ingen bedrift, en dubbelt så stor blir det
    s.marknadGaster = 6; slut(c, 6); const vanlig = c.bedrift, medel = s.marknadGaster;
    slut(d, Math.ceil(SIM.MGAST.storMer * medel)); const stor = d.bedrift;
    const h = SIM.bildHandelser(s, a, () => false).find(x => x.motiv === 'marknad');
    const text = h ? SIM.bildText(s, a, h, 1) : '';
    return [
      [`en marknad med ${SIM.MGAST.manga - 1} gäster är ingen bedrift (${fa?.h ?? 'ingen'})`, !fa],
      [`en med ${SIM.MGAST.manga + 1} från ${ks.slice(0, 2).map(k => k.namn).join(' och ')} är det för den som kallade (${bed?.h}: ${bed?.sak})`, bed?.h === 'marknad' && ks.slice(0, 2).every(k => bed.sak?.includes(k.namn))],
      [`i en by vars marknader brukar ha 6 gäster är en marknad med 6 ingen bedrift (${vanlig?.h ?? 'ingen'})`, !vanlig],
      [`men en med ${Math.ceil(SIM.MGAST.storMer * medel)} gäster, minst ${SIM.MGAST.storMer} gånger byns vanliga, är det (${stor?.h ?? 'ingen'})`, stor?.h === 'marknad'],
      [`det är ett motiv på bildstenen (${h?.vad})`, !!h && SIM.BILDMOTIV.marknad.h.includes('marknad')],
      [`stenens bild visar marknaden ("${text.slice(0, 90)}")`, /torget|byter|varorna|korgar/.test(text)],
    ];
  },
};
