// Scenarier för fas 15, grupp 21 av system 15.1 (klorna mot kläderna, stenarna vid larmet, vårdplatsen, vargarna och hunden, vakten som fryser, ringbrynjan i mittenstriden).
import * as SIM from '../../sim';
import { SCENARIER, klockan, kor, rovarGang, tandOchFlinta } from './hjalp';
import { START } from '../kor';

type K = SIM.Uppstallning['kampar'][number];
// en kämpe i arenan
const kampe = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x, y, ...o });

SCENARIER.klorskydd = {
  text: 'Steg 15.1.177: kläderna skyddar mot klorna som mot ett hugg. Björnens klor skadar den med ringbrynja mycket mindre än den utan, rocken tar lite, och plagget räknas bara som att det tog slaget när det skyddar mot det',
  kor: () => {
    // samma riv mot bålen många gånger: summan av graden på såren
    const riv = (klader: string[], sl: 'riv' | 'bett' = 'riv', del: SIM.Kroppsdel = 'bal') => {
      let sum = 0, kl = 0;
      SIM.TRAFFDEL_PROV.del = del;
      for (let i = 0; i < 200; i++) {
        const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, hinder: [], kampar: [kampe(1, 0, 'bjornram', 9, 5), kampe(2, 1, 'hand', 10, 5, { klader })] }, 100 + i);
        const b = st.kampar[1], n = st.logg.length; SIM.traffa(st, st.kampar[0], b, 0.4, sl);
        sum += b.skador.reduce((a, x) => a + x.g, 0);
        if (st.logg.slice(n).some(r => (r as { kl?: string }).kl)) kl++;
      }
      SIM.TRAFFDEL_PROV.del = undefined;
      return { sum, kl };
    };
    const utan = riv([]), rock = riv(['rock_vargskinn']), brynja = riv(['ringbrynja_jarn']);
    const bettHjalm = riv(['jarnhjalm_jarn'], 'bett', 'huvud'); // järnhjälmen skyddar inte mot bett
    const kvot = (x: number) => (x / Math.max(1e-9, utan.sum)).toFixed(2);
    return [
      [`ringbrynjan tar det mesta av klorna (${kvot(brynja.sum)} av skadan utan)`, brynja.sum < 0.3 * utan.sum],
      [`rocken tar lite (${kvot(rock.sum)} av skadan utan)`, rock.sum < utan.sum && rock.sum > brynja.sum],
      [`brynjan räknas som att den tog klorna (${brynja.kl} av 200)`, brynja.kl > 150],
      [`järnhjälmen, som inte skyddar mot bett, räknas inte som att den tog ett bett (${bettHjalm.kl} gånger)`, bettHjalm.kl === 0],
      [`utan plagg tar inget plagg slaget (${utan.kl} gånger)`, utan.kl === 0],
    ];
  },
};

SCENARIER.mittenstrid = {
  text: 'Steg 15.1.220: ringbrynjan i mittenstriden. Målet att slagen tar rent genom ringbrynjan (ett sår på minst 0,2 på en del brynjan täcker) högst 0,3 % av träffarna går före stridens längd, så striden får bli kortare; längden skrivs bara som information',
  kor: () => {
    // en strid mitt i byn: två bybor i ringbrynja mot två rövare med vapnen rövarna har, till slutet
    const VAP: SIM.Vapen[] = ['kniv', 'yxa', 'flintspjut', 'jarnspjut', 'svard', 'jarnyxa', 'jarnkniv'];
    let genom = 0, alla = 0, sek = 0, n = 0;
    for (let i = 0; i < 60; i++) {
      const v = VAP[i % VAP.length], br = ['ringbrynja_jarn'];
      const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, kampar: [
        kampe(1, 0, 'yxa', 8, 4, { klader: br }, { mod: 18 }), kampe(2, 0, 'yxa', 8, 6, { klader: br }, { mod: 18 }),
        kampe(3, 1, v, 11, 4, {}, { mod: 18 }), kampe(4, 1, v, 11, 6, {}, { mod: 18 }),
      ] }, i * 7919 + 17));
      for (const r of st.logg) if ((r.b === 1 || r.b === 2) && r.sl && (r.h === 'traff' || r.h === 'tog') && r.d && SIM.SKYDD.ringbrynja_jarn!.delar.includes(r.d)) { alla++; if (r.h === 'traff' && (r.g ?? 0) >= 0.2) genom++; }
      sek += st.t; n++;
    }
    const andel = genom / Math.max(1, alla);
    return [
      [`slagen tar rent genom brynjan i ${(100 * andel).toFixed(2)} % av träffarna på den (${genom} av ${alla}), högst 0,3 %`, alla > 200 && andel <= 0.003],
      [`striden varar i snitt ${(sek / Math.max(1, n)).toFixed(0)} s (bara information: längden är inget krav)`, true],
    ];
  },
};

SCENARIER.vaktbyte = {
  text: 'Steg 15.1.222: en ny vakt när vakten fryser. När nattens enda vakt fryser och går in väljs en ny vakt bland de lediga, så byn står inte utan vakt; den som gick in tar passet igen när hen är varm, och rövarna syns innan de anfaller',
  kor: () => {
    const s = SIM.createState(5, START); s.kal = SIM.nyKalender(s.now, SIM.HOST); klockan(s, 23); // en kall höstnatt
    Object.assign(s.fire, { lit: false, fuel: 0, emberUntil: undefined, ring: true }); tandOchFlinta(s); SIM.setAmount(s, 'ved', 40);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!, e = SIM.eldPlats(s);
    for (const q of SIM.living(s)) if (q !== p) { Object.assign(q, { warm: 1, rest: 0.3 }); q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 7 * SIM.HOUR, carry: 0, dark: true, why: 'Sover' }; } // de andra sover: de är lediga
    Object.assign(p, { x: e.x + 1.5, y: e.y + 0.5, hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, health: 1, warm: SIM.KROPP.kallt - 0.03 });
    p.task = { act: 'vakt', phase: 'do', tx: p.x, ty: p.y, until: s.now + 6 * SIM.HOUR, carry: 0, dark: true, why: 'Håller vakt i natt' };
    p.guardDay = s.lastGuardDay = SIM.yearNo(s, s.now - SIM.VAL.vaktByte * SIM.HOUR); // nattens enda vakt
    for (const q of vuxna) if (q !== p) q.guardDay = undefined;
    const dag = p.guardDay;
    let gick: number | undefined, ny: SIM.Person | undefined, utan = 0, tillbaka = false;
    kor(s, 3, () => {
      const pa = SIM.living(s).filter(q => q.task?.act === 'vakt');
      if (gick === undefined && p.task?.act !== 'vakt') gick = s.now;
      if (gick !== undefined && !ny) ny = SIM.living(s).find(q => q !== p && q.guardDay === dag);
      if (gick !== undefined && s.now - gick > 10 * SIM.MIN && !pa.length) utan++; // minuter utan vakt efter bytet
      if (gick !== undefined && p.task?.act === 'vakt' && s.now - gick > SIM.MIN) tillbaka = true;
    });
    // rövarna kommer medan den nya vakten går: de syns innan de anfaller
    const z = SIM.zoneOf(s)!, f = rovarGang(s, 2, { x: Math.min(SIM.W - 3, z.x + z.w + 25), y: z.y + z.h / 2 });
    let sedd: number | undefined, anfall: number | undefined;
    kor(s, 3, () => { if (sedd === undefined && f.sedd !== undefined) sedd = s.now; if (anfall === undefined && f.anfaller) anfall = s.now; });
    return [
      [`den första vakten fryser och går in (${gick !== undefined ? 'ja' : 'nej'})`, gick !== undefined],
      [`en ny vakt väljs bland de lediga (${ny?.name ?? 'ingen'})`, !!ny],
      [`byn står inte utan vakt efter bytet (${utan} slag utan vakt)`, utan === 0],
      [`den som gick in tar passet igen när hen är varm (${tillbaka ? 'ja' : 'nej'})`, tillbaka],
      [`rövarna syns innan de anfaller (sedda ${sedd !== undefined ? 'ja' : 'nej'}, anfall ${anfall !== undefined ? 'ja' : 'nej'})`, sedd !== undefined && (anfall === undefined || sedd <= anfall)],
    ];
  },
};

SCENARIER.hundvakt = {
  text: 'Steg 15.1.226: vakthunden väger var den behövs. En poäng avgör var hunden står: att följa ägaren väger lojaliteten, och att stanna vid djuren väger faran efter vargspåren hunden vädrar och rykten om vargar. Med vargspår nära hagen stannar hunden vid fåren, och utan dem går den med ägaren',
  kor: () => {
    const prov = (vargar: boolean) => {
      const s = SIM.createState(3, START); klockan(s, 12);
      const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, c = SIM.bynsMitt(s);
      const far = SIM.nyttTamdjur(s, 'far', c.x + 12, c.y), hund = SIM.nyttTamdjur(s, 'hund', far.x + 1, far.y, p.id); hund.lojal = 0.9;
      Object.assign(p, SIM.freeNear(s, c.x - 10, c.y)); // ägaren är på andra sidan byn
      if (vargar) (s.vargar ??= []).push({ id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: far.x + 15, y: far.y, mx: far.x + 15, my: far.y, gar: s.now + 48 * SIM.HOUR, hunger: 0.2, gor: 'stryker' } as SIM.Vargflock);
      let vidFar = 0, vidAgare = 0;
      for (let i = 0; i < 60; i++) { SIM.stepHund(s, hund, 1 / 6); if (Math.hypot(hund.x - far.x, hund.y - far.y) < 2) vidFar++; if (Math.hypot(hund.x - p.x, hund.y - p.y) <= SIM.HUND.folj + 0.01) vidAgare++; }
      return { vidFar, vidAgare, fara: SIM.hundFara(s, far) };
    };
    const med = prov(true), utan = prov(false);
    return [
      [`med vargspår nära hagen (faran ${med.fara.toFixed(2)}) stannar hunden vid fåret (${med.vidFar} av 60 gånger, hos ägaren ${med.vidAgare})`, med.vidFar >= 55],
      [`utan vargspår (faran ${utan.fara.toFixed(2)}) går hunden med ägaren (${utan.vidAgare} av 60 gånger, vid fåret ${utan.vidFar})`, utan.vidAgare >= 40 && utan.vidFar <= 5],
    ];
  },
};
