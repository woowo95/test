// Scenarier för fas 15, grupp 46 (steg 15.5.6–15.5.10: slagen i ANFALL, från sidan och bakifrån, hersiren ger mod).
import * as SIM from '../../sim';
import { SCENARIER } from './hjalp';
import { START } from '../kor';

type K = SIM.Uppstallning['kampar'][number];
// en kämpe i arenan: lika kroppar om inget annat sägs
const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 20, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
const kor = (avsikt: SIM.Avsikt, k: K[], n: number, fro = 5) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt, w: 20, h: 14, kampar: k }, i * 7919 + fro)));
const rader = (sts: SIM.Strid[], h: SIM.StridRad['h'], f: (r: SIM.StridRad) => boolean = () => true) => sts.reduce((a, st) => a + st.logg.filter(r => r.h === h && f(r)).length, 0);
const texter = (sts: SIM.Strid[]) => sts.every(st => st.logg.every(r => { const t = SIM.stridText(st, r); return t.length > 5 && !t.includes('undefined'); }));

SCENARIER.krokhugg = {
  text: 'Steg 15.5.6: slaget och knuffen är rader i ANFALL, som lottas med en enda dragning. Krokhugget med järnyxans skägg drar ner skölden i 2 sekunder: järnskölden tar färre slag när den som slår kan krokhugget, och mot den som saknar sköld blir striden densamma slag för slag med och utan kunskapen. Kunskapen sprids inte i samtal',
  kor: () => {
    const skold = (kan?: number) => kor('skada', [m(1, 0, 'jarnyxa', kan ? { kan: { krok: kan } } : {}), m(2, 1, 'kniv', { skold: true, skoldJarn: true })], 100);
    const utan = skold(), med = skold(1);
    // skölden tog slaget: 'parera' från den med skölden som inte var en parering med kniven räknas inte isär, så andelen av slagen mot hen
    const tog = (sts: SIM.Strid[]) => rader(sts, 'parera', r => r.a === 2) / Math.max(1, sts.reduce((a, st) => a + st.logg.filter(r => r.sl && (r.a === 1 || r.b === 1) && r.h !== 'krok').filter(r => (r.a === 1 && r.h !== 'parera' && r.h !== 'duck') || (r.b === 1 && (r.h === 'parera' || r.h === 'duck'))).length, 0));
    const krokar = rader(med, 'krok');
    // utan sköld: kunskapen ändrar ingenting
    const a = kor('skada', [m(1, 0, 'jarnyxa'), m(2, 1, 'kniv')], 40), b = kor('skada', [m(1, 0, 'jarnyxa', { kan: { krok: 1 } }), m(2, 1, 'kniv')], 40);
    const lika = a.every((st, i) => JSON.stringify(st.logg) === JSON.stringify(b[i].logg));
    // flintyxan har inget skägg
    const flinta = rader(kor('skada', [m(1, 0, 'yxa', { kan: { krok: 1 } }), m(2, 1, 'kniv', { skold: true })], 40), 'krok');
    // i samtalet lärs krokhugget inte ut
    const s = SIM.createState(3, START);
    const [p, q] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    SIM.learnK(p, 'krok', 1, s.now);
    for (let i = 0; i < 300; i++) SIM.share(s, p, q, SIM.getRel(s, p, q), Object.values(SIM.SAMTALSSLAG)[0]);
    // personens kunskap följer med in i striden
    const kampe = SIM.personKampe(s, p, 1, 0, 0, 0);
    return [
      [`krokhuggen syns i striden (${krokar} gånger på 100 strider)`, krokar > 50],
      [`järnskölden tar färre slag när den som slår kan krokhugget (${Math.round(tog(med) * 100)} % mot ${Math.round(tog(utan) * 100)} %)`, tog(med) < tog(utan) - 0.03],
      ['mot den som saknar sköld blir striden densamma slag för slag med och utan kunskapen', lika],
      [`flintyxan har inget skägg att kroka med (${flinta} krokhugg)`, flinta === 0],
      [`krokhugget sprids inte i samtal (${SIM.kn(q, 'krok')})`, SIM.kn(q, 'krok') === 0],
      [`personens kunskap följer med in i striden (${kampe.kan?.krok})`, kampe.kan?.krok === 1],
      ['varje ny rad i loggen blir en mening', texter(med)],
    ];
  },
};
