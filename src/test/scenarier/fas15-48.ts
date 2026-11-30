// Scenarier för fas 15, grupp 48: rus och syner (steg 15.6.1–15.6.7).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER } from './hjalp';
import type { Person, State } from '../../sim';

// p tar rusmedlet n gånger, från början varje gång (frisk, nykter och med kunskapen kan): svarar med hur ofta hen förgiftades
function prova(s: State, p: Person, id: SIM.RusmedelId, k: string, kan: number, n: number) {
  let gift = 0, syn = 0;
  for (let i = 0; i < n; i++) {
    Object.assign(p, { sjuk: undefined, syn: undefined, health: 1, poisonUntil: undefined, kunskap: kan ? { [(SIM.RUSMEDEL[id] as SIM.Rusmedel).kunskap!]: { v: kan, t: s.now } } : undefined });
    SIM.setAmount(s, 'torrflugsvamp', k === 'torrflugsvamp' ? 5 : 0); SIM.setAmount(s, 'flugsvamp', k === 'flugsvamp' ? 5 : 0);
    const r = SIM.taRusmedel(s, p, id);
    if (r?.gift) gift++;
    syn += SIM.synAv(p);
  }
  return { gift: gift / n, syn: syn / n };
}

SCENARIER.flugsvamp = {
  text: 'Steg 15.6.1: flugsvampen växer i skogen på hösten och torkas på torkställningen. Rå förgiftar den, torkad berusar den, och den som lärt sig torka den förgiftas sällan. Den förgiftade lär sig',
  kor: () => {
    const s = SIM.createState(6, START);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    let host = SIM.cloneState(s); for (let i = 0; i < 40 && SIM.ageIndex(host) !== SIM.HOST; i++) host.now += SIM.DAY;
    let rutor = 0; for (let i = 0; i < SIM.W * SIM.H; i++) if (SIM.vaxerAt(host, 'flugsvamp', i) > 0) rutor++;
    let istid = SIM.cloneState(s); for (let i = 0; i < 40 && SIM.ageIndex(istid) !== SIM.ISTID; i++) istid.now += SIM.DAY;
    let rutorIs = 0; for (let i = 0; i < SIM.W * SIM.H; i++) if (SIM.vaxerAt(istid, 'flugsvamp', i) > 0) rutorIs++;
    const ra = prova(s, p, 'flugsvamp', 'flugsvamp', 0, 60), okunnig = prova(s, p, 'flugsvamp', 'torrflugsvamp', 0, 60), kunnig = prova(s, p, 'flugsvamp', 'torrflugsvamp', 1, 60);
    // den som förgiftas lär sig
    Object.assign(p, { sjuk: undefined, syn: undefined, kunskap: undefined }); SIM.setAmount(s, 'flugsvamp', 20);
    for (let i = 0; i < 20 && SIM.kn(p, 'flugsvamp') === 0; i++) { p.sjuk = undefined; SIM.taRusmedel(s, p, 'flugsvamp'); }
    const larde = SIM.kn(p, 'flugsvamp');
    // den som kan tar aldrig den råa
    Object.assign(p, { kunskap: { flugsvamp: { v: 1, t: s.now } } }); SIM.setAmount(s, 'torrflugsvamp', 0); SIM.setAmount(s, 'flugsvamp', 5);
    const kunnigRa = SIM.rusmedelFor(s, p, 'flugsvamp');
    Object.assign(p, { syn: 1 }); const faktor = SIM.rusFaktor(p);
    return [
      [`flugsvampen växer på hösten (${rutor} rutor) men inte i istiden (${rutorIs})`, rutor > 20 && rutorIs === 0],
      ['flugsvampen torkas på torkställningen', SIM.TORKAS.some(r => r.ra === 'flugsvamp' && r.blir === 'torrflugsvamp')],
      [`rå förgiftar den oftast (${SIM.kortTal(ra.gift * 100)} %)`, ra.gift > 0.6],
      [`torkad berusar den (ruset ${SIM.kortTal(okunnig.syn)}) och förgiftar den okunnige ibland (${SIM.kortTal(okunnig.gift * 100)} %)`, okunnig.syn > 0.3 && okunnig.gift > 0.1 && okunnig.gift < ra.gift],
      [`den som kan förgiftas sällan (${SIM.kortTal(kunnig.gift * 100)} %)`, kunnig.gift < 0.1],
      [`den förgiftade lär sig (kunskapen ${SIM.kortTal(larde)})`, larde > 0],
      [`den som kan tar inte den råa (${kunnigRa ?? 'inget'})`, kunnigRa === undefined],
      [`ruset sänker förmågorna (${SIM.kortTal(faktor)})`, faktor < 0.8],
    ];
  },
};

SCENARIER.bolmort = {
  text: 'Steg 15.6.2: bolmörten växer på öppen mark nära husen på sommaren, samlas eller odlas i krukan, och fröna kokas i örtköket till en dryck i en lerkruka eller läggs i ölet. Den ger kraftiga syner och är farlig i för stor mängd',
  kor: () => {
    const s = SIM.createState(6, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const sommar = SIM.cloneState(s); for (let i = 0; i < 40 && SIM.ageIndex(sommar) !== SIM.SOMMAR; i++) sommar.now += SIM.DAY;
    const e = SIM.eldPlats(s); let nara = 0, langt = 0;
    for (let i = 0; i < SIM.W * SIM.H; i++) if (SIM.vaxerAt(sommar, 'bolmort', i) > 0) { if (Math.hypot(i % SIM.W - e.x, Math.floor(i / SIM.W) - e.y) <= SIM.FANGST.bolmortR) nara++; else langt++; }
    // kokningen i örtköket: utan en liten lerkruka ingen dryck, med en hamnar drycken i den
    const koka = () => { SIM.setAmount(s, 'bolmort', 4); const sack = SIM.addTool(s, 'vattensack', p); sack.hos = undefined; SIM.fyllVatska(s, 'vatten', 5, sack); SIM.KLAR_FOR.koka_bolmort!(s, p, { act: 'koka_bolmort', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' }, 0); };
    koka(); const utan = SIM.vatskaAv(s, 'bolmortsdryck');
    const k = SIM.addTool(s, 'lerkruka_liten', p); k.hos = undefined; koka();
    const med = k.inne?.v === 'bolmortsdryck' ? k.inne.n : 0, kvar = SIM.amountOf(s, 'bolmort');
    // en dos ger kraftiga syner, och den andra på en gång förgiftar oftare
    const dos = (n: number) => { let gift = 0; for (let i = 0; i < 40; i++) { Object.assign(p, { sjuk: undefined, syn: undefined, health: 1 }); for (let j = 0; j < n; j++) { SIM.fyllVatska(s, 'bolmortsdryck', 1, k); const r = SIM.taRusmedel(s, p, 'bolmort'); if (j === n - 1 && r?.gift) gift++; } } return gift / 40; };
    const en = dos(1), syn1 = SIM.synAv(p), tva = dos(2);
    // ölet med bolmört ger syner utöver ruset
    Object.assign(p, { syn: undefined, rus: undefined }); const kar = SIM.addTool(s, 'lerkruka_stor', p); kar.hos = undefined; SIM.fyllVatska(s, 'bolmortsol', 2, kar);
    SIM.drickAlkohol(s, p, 'bolmortsol');
    return [
      [`bolmörten växer nära byn på sommaren (${nara} rutor) och inte långt bort (${langt})`, nara > 5 && langt === 0],
      [`den odlas i krukan som röllekan`, (SIM.GRODOR as Record<string, SIM.GrodaDef>).bolmort?.plats === 'kruka'],
      [`den kokas i örtköket (${SIM.STATIONER.ortkok.gor.includes('koka_bolmort') ? 'ja' : 'nej'})`, SIM.STATIONER.ortkok.gor.includes('koka_bolmort')],
      [`utan en ledig liten lerkruka blir ingen dryck (${utan}), med en hamnar drycken i den (${med}) och två bolmörter går åt (${kvar} kvar av 4)`, utan === 0 && med === 1 && kvar === 2],
      [`en dos ger kraftiga syner (${SIM.kortTal(syn1)}) och förgiftar sällan (${SIM.kortTal(en * 100)} %)`, syn1 >= 0.8 && en < 0.15],
      [`två doser på en gång förgiftar oftare (${SIM.kortTal(tva * 100)} %)`, tva > en + 0.2],
      [`bolmörtsölet bryggs i karet och ger både rus och syner (rus ${SIM.kortTal(SIM.rusAv(p))}, syner ${SIM.kortTal(SIM.synAv(p))})`, !!SIM.BRYGD.bolmortsol && SIM.rusAv(p) > 0 && SIM.synAv(p) > 0],
    ];
  },
};
