// Scenarier för fas 15, grupp 26 (steg 15.1.210–15.1.216 och 15.1.229).
import * as SIM from '../../sim';
import { START } from '../kor';
import { froPlock, SCENARIER, klockan, kor, medBank, medVatska, tandEld, testBy } from './hjalp';

SCENARIER.utsadesbruk = {
  lang: true,
  env: { BALANS: 'bjorn.chans=0' }, // ingen björn: den dödade familjen innan fältet var lagt (björnen prövas i sina egna scenarier)
  text: 'Steg 15.1.210: utsädet räcker till ett fält och säljs inte. Fröna till fälten har sin rad i BRUK, och en familj utan fält behåller ett minsta fält av sin sort. En familj med byns första frön (16 ärtfrön) byter inte bort dem, ingen av de vanliga grannarna stjäl dem fast alla kan odla (steg 16.3.543), och familjen sår dem själv',
  kor: () => {
    const DYGN = 5; // högst fem dygn (fem år i spelet): var och en väljer själv mellan fältet och allt annat, så när det blir av skiljer mellan byarna
    const byar = [1, 2, 3, 4, 5].map(fro => {
      const s = SIM.createState(fro, START); s.kal = SIM.nyKalender(s.now, 1); klockan(s, 7); tandEld(s);
      for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 0);
      const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      for (const q of SIM.living(s)) { q.tek = { ...q.tek, odling: 1 }; q.pot.empati = 10; } // alla kan odla, och alla är vanliga människor
      SIM.put(s, 'artfron', 16, { [p.id]: 16 });
      const rad = SIM.brukAv('artfron').id, behall = SIM.utsadeBehall(s, p, 'artfron'), betalar = SIM.payable(s, p, []).some(v => v.k === 'artfron');
      const vill = SIM.utsade(s, 'artfron'), krukan = SIM.utsade(s, 'rolleka'), brist = SIM.froBrist(s);
      const fam = SIM.familjOf(s, p.id).map(q => q.id); // familjen räknas från början: den som äger fröna kan dö innan fältet är sått
      const rakna = Math.max(...SIM.living(s).filter(q => !fam.includes(q.id)).map(q => SIM.getableHela(s, q, 'artfron'))); // det en granne räknar med att få när hen väljer arbete
      const sadda = () => SIM.faltOf(s).filter(f => fam.includes(f.agare!)).reduce((n, f) => n + (f.r ?? []).filter(r => r.st === 'vaxer' && r.g === 'arter').length, 0);
      for (let h = 0; h < DYGN * 24 && !sadda(); h++) kor(s, 1);
      return { rad, behall, betalar, vill, krukan, brist, rakna, sadda: sadda(), stulna: s.stat?.stold_artfron ?? 0 };
    });
    const { rad, behall, betalar, vill, krukan, brist } = byar[0], sar = byar.filter(b => b.sadda > 0).length;
    return [
      [`ärtfröna har raden utsäde i BRUK (${rad})`, rad === 'utsade'],
      [`familjen behåller ett minsta fält av ärtfrön (${behall} av ${SIM.ODLING.faltMin})`, behall === SIM.ODLING.faltMin * SIM.ODLING.froPerRuta],
      ['ärtfröna finns inte bland det familjen kan betala med', !betalar],
      [`byns utsäde av ärtfrön är ett minsta fält per familj utan fält (${vill}), och krukans frön sparas inte (${krukan})`, vill >= SIM.ODLING.faltMin && krukan === 0],
      [`bristen är den största över sorterna, och familjens ärtfrön räknas (${SIM.kortTal(brist)})`, brist >= 0 && brist < 1],
      [`grannarna, vanliga människor som kan odla, räknar inte med familjens frön när de väljer arbete (${byar.map(b => b.rakna).join(', ')}) och stjäl inga (${byar.map(b => b.stulna).join(', ')})`, byar.every(b => !b.rakna && !b.stulna)],
      [`familjen med byns första frön sår dem själv inom ${DYGN} dygn i de flesta byarna (${byar.map(b => `${b.sadda} rutor`).join(', ')})`, sar > byar.length / 2],
    ];
  },
};

SCENARIER.utsadeplock = {
  lang: true,
  text: 'Utsädet räknas på ett ställe (granskaren efter 16.3, utsadeBehall och froFynd i odling.ts): frön som plockats åt en annan familjs fält är inte plockarens överflöd så länge byn saknar dem, och den som plockar tar bara med sig de sorter som fattas',
  kor: () => {
    const s = SIM.createState(6, START); s.kal = SIM.nyKalender(s.now, 1); klockan(s, 7); tandEld(s);
    for (const q of SIM.living(s)) q.tek = { ...q.tek, odling: 1 };
    for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 0);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !q.gast);
    const a = vuxna[0], b = vuxna.find(q => !SIM.familjOf(s, a.id).includes(q));
    if (!b) return [['två familjer', false]];
    SIM.put(s, 'rovfron', 20, { [a.id]: 20 }); SIM.put(s, 'artfron', 4, { [b.id]: 4 }); SIM.put(s, 'artfron', 8, { [a.id]: 8 }); SIM.touch(s);
    const behall = SIM.utsadeBehall(s, a, 'artfron'), betalar = SIM.payable(s, a, []).some(v => v.k === 'artfron'), vill = SIM.utsade(s, 'artfron');
    // när ingen sort fattas tar den som plockar inga frön med sig
    for (const k of SIM.FALTFRO) SIM.setAmount(s, k, 500); SIM.touch(s);
    const vilda = Object.keys(SIM.VILDA) as SIM.Lager[];
    let tom = true, provat = false;
    for (let y = 0; y < SIM.H && !provat; y += 3) for (let x = 0; x < SIM.W && !provat; x += 3) if (vilda.some(k => SIM.richness(s, k, x + 0.5, y + 0.5) > 0)) {
      const ut = froPlock(s, a, { act: 'samla', phase: 'do', tx: x + 0.5, ty: y + 0.5, until: s.now + SIM.HOUR } as SIM.Task, 200);
      tom = !SIM.FALTFRO.some(k => (ut[k] ?? 0) > 0); provat = true;
    }
    return [
      [`den som plockat ärtfrön åt en annan familj behåller dem medan byn saknar dem (${behall} av 8, byns utsäde ${vill})`, behall >= 8],
      ['och kan inte betala med dem', !betalar],
      ['när inget utsäde fattas tar den som plockar inga frön med sig', provat && tom],
    ];
  },
};

SCENARIER.matandel = {
  text: 'Steg 15.1.211: byns rad för mat vägs efter hur stor del av fångsten som går till byn (wFood = wBy × andelen + wEgen × resten). I en by med fulla familjeförråd och utan flinta samlar klart färre för byn när andelen är 0,06 än när allt går till byn, och de andra letar flintan eller gör annat',
  kor: () => {
    const by = (andel: number) => {
      // en by med minst sex vuxna, så att fler än en väljer mellan matens rad och annat: i en liten by har matens rad sina arbetare
      // efter den förste, och den andre väljer efter annat än andelen (steg 15.1.212: fisket väger inte längre upp raden)
      const s = SIM.cloneState(testBy(10, v => SIM.living(v).filter(p => SIM.ageOf(p, v.now) >= SIM.ALDER.vuxen && !p.gast).length >= 6)); klockan(s, 10);
      const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && !p.gast);
      for (const k of SIM.FOOD) SIM.setAmount(s, k, 0); // byn äger nästan ingen mat (som i 4634, där byn ägde 1 %) ...
      for (const p of vuxna) SIM.put(s, 'torrkott', 150, { [p.id]: 150 }); // ... och familjernas förråd är fulla
      SIM.put(s, 'torrkott', 2);
      // byns egen ved räcker över bufferten, så att veden inte väljs i stället för maten (bufferten per jag för veden, steg 16.3.91)
      SIM.put(s, 'ved', Math.ceil(SIM.vedPerDygn(s) * SIM.buffert(s, 'ved') * 1.5));
      for (const a of SIM.stacksOf(s)) if (!SIM.isStored(s, a.x, a.y)) a.n = 0; // inget ligger bredvid lagret och väntar
      s.falt = []; // inget fält är moget: skörden väljs utan att andelen spelar in
      SIM.setAmount(s, 'flinta', 0); // ett annat behov på samma nivå, som andelen inte spelar in i: utan det väljer alla som arbetar maten, hur lite den än väger
      SIM.touch(s); s.delning = { andel };
      // var och en väljer för sig, medan de andra vilar, med samma slump i båda byarna: annars följer de varandra till en brottning, och valen
      // skiljer sig efter vem som råkar bjuda in
      let mat = 0, annat = 0; const VARV = 6, strommar = Object.keys(SIM.STROMMAR);
      const vila = (q: SIM.Person) => { q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: '', dark: false } as SIM.Task; };
      for (let n = 0; n < VARV; n++) {
        const b = SIM.cloneState(s); for (const q of SIM.living(b)) vila(q);
        for (const { id } of vuxna) {
          const p = b.people.find(q => q.id === id)!;
          p.rngs = Object.fromEntries(strommar.map((k, i) => [k, Math.imul(n * 1009 + i + 1 + 100 * id, 0x9e3779b1) | 0]));
          Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined;
          SIM.tidyTools(b); SIM.chooseTask(b, p);
          const tk = p.task as SIM.Task | undefined;
          if (/^(Byn behöver mat|Mer mat till förrådet)/.test(tk?.why ?? '')) mat++; else if (tk) annat++;
          vila(p);
        }
      }
      return { mat, annat };
    };
    const lite = by(0.06), allt = by(1);
    return [
      [`med andelen 0,06 samlar klart färre för byn (${lite.mat} val) än när allt går till byn (${allt.mat})`, lite.mat < allt.mat * 0.8],
      [`de andra valen är annat arbete (${lite.annat} val)`, lite.annat > 0],
    ];
  },
};

SCENARIER.receptvatten = {
  lang: true,
  text: 'Steg 15.1.214: vatten hämtas till alla recept som tar vatten. En by med ett bryggkar, bär och en som kan vinet hämtar vatten och brygger',
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 9); tandEld(s); SIM.setAmount(s, 'ved', 100);
    const vuxna = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    for (const q of vuxna) q.tek = { bryggkar: 1 }; // inget annat recept med vatten (krukan skulle koka vatten)
    const kar = medBank(s, 'bryggkar');
    SIM.setAmount(s, 'bar', 30); SIM.setAmount(s, 'torrkott', 400); // maten räcker över bufferten, så bären får bryggas
    const sack = SIM.addTool(s, 'vattensack', vuxna[0]!); sack.hos = undefined; // en tom vattensäck
    const p = vuxna[0]!, fore = SIM.bryggVal(s, p), med = SIM.vattenVal(s, p, 'odla');
    const krokar = SIM.receptVattenKrok.vill.splice(0), utan = SIM.vattenVal(s, p, 'odla'); SIM.receptVattenKrok.vill.push(...krokar);
    kor(s, 30);
    const fyllt = s.stat?.['sack fylld'] ?? 0, brygt = s.stat?.brygt_vin ?? 0;
    return [
      [`utan vatten brygger ingen (${fore?.act ?? 'inget'}), men bryggningen vill ha vatten: ${med?.why ?? 'inget'}`, fore?.act !== 'brygga' && !!med],
      [`utan bryggningens fråga hämtas inget vatten (${utan?.why ?? 'inget'})`, !utan],
      [`någon fyller säcken (${fyllt} gånger)`, fyllt > 0],
      [`vinet bryggs (${brygt} satser, ${kar.sats?.v ?? 'ingen sats'} i karet)`, brygt > 0],
    ];
  },
};

SCENARIER.bryggbrist = {
  text: 'Steg 15.1.215: bryggningens poäng på Förbättra följer bristen: VAL.forbBrygga × brist × brus, där bristen är 1 − det byn har av drycken mot det den vill ha. Utan vin är bristen hel, med vin nära målet liten, och att tappa en klar sats är hela bristen',
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 9);
    const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    p.tek = { ...(p.tek ?? {}), bryggkar: 1, kruka: 1 };
    const kar = medBank(s, 'bryggkar');
    SIM.setAmount(s, 'bar', 30); SIM.setAmount(s, 'torrkott', 400);
    medVatska(s, p, 'vattensack', 'vatten', 1);
    const b0 = SIM.bryggVal(s, p), tom = b0 ? SIM.bryggBrist(s, b0) : -1;
    const mal = SIM.villHaAv(s, 'vin' as SIM.Materialslag);
    medVatska(s, p, 'lerkruka_stor', 'vin', mal); // så mycket vin som byn vill ha
    const nara = SIM.bryggBrist(s, { act: 'brygga', kar, v: 'vin' }), b1 = SIM.bryggVal(s, p);
    kar.sats = { v: 'vin', n: 5, jas: 0, dygn: 3, klar: 1 };
    const ny = SIM.addTool(s, 'lerkruka_stor', p); ny.hos = undefined; // en tom kruka att tappa i
    const b2 = SIM.bryggVal(s, p), tappa = b2 ? SIM.bryggBrist(s, b2) : -1;
    return [
      [`utan vin brygger byn med hela bristen (${b0?.act}, ${SIM.kortTal(tom)})`, b0?.act === 'brygga' && tom === 1],
      [`med så mycket vin som byn vill ha (${SIM.vatskaAv(s, 'vin')} av ${mal}) är bristen noll (${SIM.kortTal(nara)}), och inget vin bryggs (${b1?.act ?? 'inget'})`, nara === 0 && b1?.act !== 'brygga'],
      [`att tappa en klar sats är hela bristen (${b2?.act}, ${SIM.kortTal(tappa)})`, b2?.act !== 'tappa' || tappa === 1],
    ];
  },
};

SCENARIER.forsokbrist = {
  lang: true,
  text: 'Steg 15.1.216: materialet till ett öppet försök räknas som projektets brist. En by med en grill, inget rep och en kock med matlagning 4 skaffar rep och prövar torkställningen',
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 8); tandEld(s); SIM.setAmount(s, 'ved', 150); SIM.setAmount(s, 'torrkott', 300);
    const vuxna = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen);
    for (const q of vuxna) q.tek = { ...(q.tek ?? {}), rep: 1, grill: 1 };
    medBank(s, 'grill');
    SIM.setAmount(s, 'rep', 0);
    const kock = vuxna[0]!; kock.skill.matlagning = 4;
    SIM.projektSaknarRakna(s);
    const saknas = s.projektSaknar?.rep, kanFore = !!SIM.forsokVal(s, kock);
    let rep = 0, forsok = 0;
    kor(s, 48, b => { rep = Math.max(rep, SIM.amountOf(b, 'rep')); if (SIM.living(b).some(q => q.task?.act === 'forsok' && q.task.tool === 'tork')) forsok++; });
    const tankt = s.people.some(q => q.died === undefined && (q.tek?.tork ?? 0) > 0) /* också den som gett sig ut på en resa sedan */, tim = s.stat?.forsokTim ?? 0, gjorda = s.stat?.forsok_tork ?? 0;
    return [
      [`repet till försöket är projektens brist (${saknas ? `${saknas.n} rep, bristen ${SIM.kortTal(saknas.b)}` : 'inget'}), och utan rep kan ingen pröva (${kanFore ? 'kan' : 'kan inte'})`, !!saknas && saknas.n >= 1 && !kanFore],
      [`byn skaffar rep (som mest ${rep})`, rep >= 1],
      [`någon prövar torkställningen (${forsok} slag, ${gjorda} försök, ${SIM.kortTal(tim)} timmar) och kommer närmare den (${tankt ? 'ja' : 'nej'})`, forsok > 0 && tankt],
    ];
  },
};

SCENARIER.dryckvin = {
  text: 'Steg 15.1.229: vin och öl mot törsten. De har ett värde mot törsten som är lägre än vattnets: en törstig hemma dricker vin när det finns och vattnet saknas, eller när smaken drar, men tar vattnet först, och den som följer Inget rus dricker inget vin',
  kor: () => {
    const s = SIM.createState(61, START); klockan(s, 12);
    const folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), p = folk[0]!, q = folk[1]!;
    SIM.grunda(s, q, 'blixt');
    const tr = SIM.troOf(s, q.tro!)!; tr.bud = [{ id: 'ingetRus', t: s.now }]; q.troStyrka = 80; p.tro = undefined;
    medVatska(s, p, 'lerkruka_stor', 'vin', 5);
    const bara = SIM.dryckFor(s, p), bud = SIM.dryckFor(s, q);
    p.torst = 0.2; const vin0 = SIM.vatskaAv(s, 'vin'); SIM.drickHemma(s, p); const drack = vin0 - SIM.vatskaAv(s, 'vin');
    const kr = medVatska(s, p, 'lerkruka_mellan', 'vatten', 3);
    const medVatten = SIM.dryckFor(s, p);
    p.smak = { ...(p.smak ?? {}), 'm:vin': 1 }; const smak = SIM.dryckFor(s, p);
    return [
      [`vin och öl har ett värde mot törsten under vattnets (${SIM.dryckAv('vin')?.torst}, ${SIM.dryckAv('ol')?.torst} mot ${SIM.dryckAv('vatten')?.torst})`, (SIM.dryckAv('vin')?.torst ?? 9) < SIM.dryckAv('vatten')!.torst! && (SIM.dryckAv('ol')?.torst ?? 9) < SIM.dryckAv('vatten')!.torst!],
      [`utan vatten väljer den törstige vinet (${bara}) och dricker (${drack} del), och törsten släcks (${SIM.kortTal(p.torst)})`, bara === 'vin' && drack === 1 && p.torst > 0.2],
      [`den som följer Inget rus tar inget vin (${bud ?? 'inget'})`, bud !== 'vin'],
      [`med vatten i en kruka tas vattnet först (${medVatten}), men den som gillar vin tar vinet (${smak})`, medVatten === 'vatten' && smak === 'vin' && !!kr],
    ];
  },
};
