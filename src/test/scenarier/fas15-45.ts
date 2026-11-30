// Scenarier för fas 15, grupp 45 (system 15.5: träningen, vapenstället, hirdhuset, stridsvanan och hirden).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, medBank, setMat, tandEld, tandOchFlinta } from './hjalp';

type Rum = SIM.Rum;
// ett rum på stationens rutor, för att se vad stationen räknas som i rummet
const rumPa = (t: SIM.Station): Rum => { const { w, h } = SIM.storlekAv(t), tiles: number[] = []; for (let y = t.y; y < t.y + h; y++) for (let x = t.x; x < t.x + w; x++) tiles.push(y * SIM.W + x); return { id: -1, tiles } as unknown as Rum; };
// p tränar vid stationen t i så många timmar, som i spelet: passet stegas (MEDAN) och räknas när det är slut (KLAR)
const tranaTimmar = (s: SIM.State, p: SIM.Person, t: SIM.Station, timmar: number) => {
  for (let i = 0; i < timmar * 2; i++) {
    const tk: SIM.Task = { act: 'trana', phase: 'do', tx: p.x, ty: p.y, until: s.now + 30 * SIM.MIN, carry: 0, ref: t.id };
    p.task = tk; p.rest = 1;
    SIM.tranaSteg(s, p, tk, 30 * 60); s.now += 30 * SIM.MIN; SIM.tranaKlar(s, p);
  }
  p.task = undefined;
};

SCENARIER.ovning = {
  text: 'Steg 15.5.1: träningsdockan och bågmålet är stationer under tekniken Träna strid, och att träna är ett arbete i ARBETEN. Närstrid 5 blir ungefär 7 efter 10 timmars träning (ungefär fem månader i spelet), pilarna minskar i hela pilar, och scenen och torkställningen ger samma taggar i rummet som förut',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
    const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!;
    const docka = medBank(s, 'docka'), bagmal = medBank(s, 'bagmal');
    // Närstrid 5 efter 10 timmar vid dockan
    p.skill.narstrid = 5; p.upp = undefined;
    tranaTimmar(s, p, docka, 10);
    const efter10 = p.skill.narstrid;
    // vid bågmålet: pilarna går förlorade i hela pilar, 0,4 per timme
    const q = vuxna[1]!, bage = SIM.addTool(s, 'bage', q); bage.hos = q.id;
    SIM.setAmount(s, 'pilar', 10);
    const traff0 = q.skill.traff;
    tranaTimmar(s, q, bagmal, 10);
    const pilar = SIM.amountOf(s, 'pilar');
    // vad stationerna räknas som i rummet: dockan är ingen arbetsbänk, scenen och torkställningen som förut
    const info = (k: string) => { const t = medBank(s, k), i = SIM.rumInfo(s, rumPa(t), true); s.stationer = s.stationer!.filter(x => x !== t); SIM.touch(s); return i; };
    const iDocka = info('docka'), iScen = info('scen'), iTork = info('tork'), iSlakt = info('slaktbank');
    s.seder.v.fejd = -1;
    const lustFred = SIM.tranaLust(s); s.seder.v.fejd = 1; const lustFejd = SIM.tranaLust(s);
    // i spelet: en by med dockan och Fejd tränar, och färdigheten växer
    const b = SIM.createState(7, START); klockan(b, 9); tandEld(b, 8); SIM.setAmount(b, 'ved', 200); tandOchFlinta(b); setMat(b, { torrkott: 400 }); medBank(b, 'docka'); b.seder.v.fejd = 1;
    const ns0 = SIM.living(b).reduce((a, r) => a + r.skill.narstrid, 0);
    const tranade = new Set<number>(); let vidPlatser = 0;
    kor(b, 8, x => { const n = SIM.living(x).filter(r => r.task?.act === 'trana' && r.task.phase === 'do'); for (const r of n) tranade.add(r.id); vidPlatser = Math.max(vidPlatser, n.length); });
    const tim = b.stat?.tranaTim ?? 0, ns1 = SIM.living(b).reduce((a, r) => a + r.skill.narstrid, 0);
    return [
      [`Närstrid 5 blir ungefär 7 efter 10 timmar vid dockan (${efter10.toFixed(2)})`, efter10 > 6.5 && efter10 < 7.3],
      [`träffsäkerheten växer vid bågmålet (${traff0.toFixed(2)} → ${q.skill.traff.toFixed(2)})`, q.skill.traff > traff0 + 1],
      [`pilarna minskar i hela pilar, 4 av 10 på 10 timmar (${pilar} kvar)`, pilar === 6 && Number.isInteger(pilar)],
      [`dockan räknas som en övningsplats, inte en arbetsbänk (övning ${iDocka.ovning ?? 0}, arbete ${iDocka.arbete})`, (iDocka.ovning ?? 0) === 1 && iDocka.arbete === 0],
      [`scenen ger en scen och ingen arbetsbänk (${iScen.scen}, ${iScen.arbete})`, iScen.scen === 1 && iScen.arbete === 0],
      [`torkställningen ger en torkställning och ingen arbetsbänk (${iTork.tork}, ${iTork.arbete})`, iTork.tork === 1 && iTork.arbete === 0],
      [`slaktbänken ger ett slakteri och en arbetsbänk som förut (${iSlakt.slakt}, ${iSlakt.arbete})`, iSlakt.slakt === 1 && iSlakt.arbete === 1],
      [`lusten att träna är större med Fejd (${lustFred.toFixed(2)} → ${lustFejd.toFixed(2)})`, lustFejd > lustFred + 0.25],
      [`med Fejd och en docka tränar flera (${tranade.size}, högst ${vidPlatser} samtidigt)`, tranade.size >= 2],
      [`i spelet tränar byn och närstriden växer (${tim.toFixed(1)} timmar, ${ns0.toFixed(1)} → ${ns1.toFixed(1)})`, tim > 0.5 && ns1 > ns0],
    ];
  },
};
