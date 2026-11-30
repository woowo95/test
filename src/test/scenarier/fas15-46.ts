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

SCENARIER.avvapna = {
  text: 'Steg 15.5.7: avväpna och sköldstöten är rader i ANFALL. Båda som slår kan avväpna, och motståndaren tappar vapnet oftare mot den med närstrid 12 än mot den med 6; mot den som slåss med händerna används avväpna aldrig. Sköldstöten fäller lättare än knuffen, och den som står kvar kan inte parera eller ducka på en sekund',
  kor: () => {
    const sk = (narstrid: number) => 5 + narstrid / 2; // skickligheten i striden (personKampe)
    // den som avväpnar (id 1) har närstrid 12 eller 6, motståndaren (id 2) 9; båda kan avväpna
    const strid = (n: number) => kor('skada', [m(1, 0, 'kniv', { kan: { avvapna: 1 } }, { skicklighet: sk(n) }), m(2, 1, 'yxa', { kan: { avvapna: 1 } }, { skicklighet: sk(9) })], 150);
    const tappat = (sts: SIM.Strid[]) => { let n = 0, f = 0; for (const st of sts) st.logg.forEach((r, i) => { if (r.h === 'avvapna' && r.a === 1) { n++; if (st.logg[i + 1]?.h === 'tappar' && st.logg[i + 1].a === 2) f++; } }); return { n, f, andel: f / Math.max(1, n) }; };
    const hog = tappat(strid(12)), lag = tappat(strid(6));
    const bada = strid(9).some(st => st.logg.some(r => r.h === 'avvapna' && r.a === 1)) && strid(9).some(st => st.logg.some(r => r.h === 'avvapna' && r.a === 2));
    const hand = rader(kor('skada', [m(1, 0, 'kniv', { kan: { avvapna: 1 } }), m(2, 1, 'hand')], 80), 'avvapna');
    // utan kunskapen avväpnar ingen
    const utan = rader(kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'yxa')], 60), 'avvapna');
    // sköldstöten: fäller lättare än knuffen, och den som står kvar varken parerar eller duckar på en sekund
    const sst = kor('skada', [m(1, 0, 'kniv', { skold: true }), m(2, 1, 'kniv')], 200);
    const fallStot = rader(sst, 'omkull', r => r.a === 1) , stod = rader(sst, 'stot');
    const fallKnuff = (() => { const k = kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'kniv')], 200); return { f: rader(k, 'omkull', r => r.a === 1), n: rader(k, 'knuff', r => r.a === 1) + rader(k, 'omkull', r => r.a === 1) }; })();
    const forsvarEfter = sst.some(st => st.logg.some((r, i) => r.h === 'stot' && st.logg.slice(i + 1).some(q => q.t < r.t + 1 - 1e-9 && (q.h === 'parera' || q.h === 'duck') && q.a === r.b)));
    const lek = rader(kor('lek', [m(1, 0, 'hand', { skold: true, kan: { avvapna: 1 } }), m(2, 1, 'hand')], 60), 'stot');
    return [
      [`motståndaren tappar vapnet oftare mot närstrid 12 (${hog.f} av ${hog.n} träffar) än mot 6 (${lag.f} av ${lag.n})`, hog.andel > lag.andel && hog.f > 0],
      ['båda som slår kan avväpna', bada],
      [`mot den som slåss med händerna används avväpna aldrig (${hand})`, hand === 0],
      [`den som inte kan slaget avväpnar inte (${utan})`, utan === 0],
      [`sköldstöten fäller lättare (${Math.round(fallStot / Math.max(1, fallStot + stod) * 100)} % av ${fallStot + stod}) än knuffen (${Math.round(fallKnuff.f / Math.max(1, fallKnuff.n) * 100)} % av ${fallKnuff.n})`, fallStot / Math.max(1, fallStot + stod) > fallKnuff.f / Math.max(1, fallKnuff.n) && stod > 0],
      ['den som står kvar efter sköldstöten varken parerar eller duckar på en sekund', !forsvarEfter],
      [`i leken slåss man med händerna: ingen sköldstöt (${lek})`, lek === 0],
      ['varje ny rad i loggen blir en mening', texter([...strid(12), ...sst])],
    ];
  },
};
