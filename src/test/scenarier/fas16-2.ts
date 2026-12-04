// Scenarier för fas 16.2: arbetet, jakten och kläderna i början (steg 16.2.1–16.2.15).
import * as SIM from '../../sim';
import { SCENARIER, byggare, klockan, setFood, testBy } from './hjalp';

const { living, ageOf, ALDER } = SIM;
// fritiden: handlingarna i FRITID som inte är arbete för byn
const FRITIDSAKT = new Set(SIM.FRITID.flatMap(r => r.akt));
const arArbete = (a: SIM.Act) => !!SIM.ACTS[a]?.arbete || a === 'bygga';

// en by mitt på dagen med mat och ved över bufferten, alla vuxna byggare och ett planerat hus med materialet framme
function byggBy() {
  const s = testBy(10); klockan(s, 10);
  byggare(s); s.byggSok = undefined;
  // lagret är redan ordnat: ingen sorterar om det medan valen prövas (lager.flyttMarg i env)
  for (const z of SIM.zonesOf(s)) { if (z.slag !== 'utlager') z.slag = undefined; z.bara = undefined; }
  SIM.planBuild(s);
  const h = SIM.housesOf(s).find(q => !q.klar);
  if (h) for (const b of SIM.bitsOf(s)) if (b.hus === h.id) b.mat = SIM.MATERIAL[b.m]?.n ?? 0;
  setFood(s, 50 * living(s).length); SIM.touch(s);
  return { s, h };
}

SCENARIER.arbetsam = {
  text: 'Steg 16.2.1: hur akut byn behöver arbete räknas ur allt arbete som väntar (vantar i arbBehov): projekten, flintan, fröna, kolet och bygget, inte bara maten och veden. Ett hus med väggar kvar gör vantar minst FORRAD.behovTomt × husets akut, och fler väljer arbete och färre fritid på dagen när det väntar arbete',
  env: { BALANS: 'lager.flyttMarg=1000000' },
  kor: () => {
    // en by utan yxor där alla vuxna kan göra yxor och väva, och sängarna saknar kuddar
    const t = testBy(10); byggare(t);
    t.ting = SIM.tingOf(t).filter(x => x.k !== 'yxa' && x.k !== 'jarnyxa');
    for (const p of living(t)) (p.tek ??= {}).vavstol = 1;
    const p0 = SIM.projektAkut(t, {}), py = SIM.projektAkut(t, { yxa: 1 }), pk = SIM.projektAkut(t, { kudde: 1 });
    const { s, h } = byggBy();
    SIM.arbetsTimme(s);
    const akut = h ? SIM.clamp(SIM.fnOf(h).akut?.(s).v ?? 0, 0, 1) : 0, vantar = s.arbBehov?.vantar ?? 0;
    const val = (v: number) => {
      const k = SIM.cloneState(s); SIM.arbetsTimme(k); k.arbBehov!.vantar = v;
      const vuxna = living(k).filter(p => !p.gast && ageOf(p, k.now) >= ALDER.vuxen);
      let arb = 0, fri = 0;
      for (let i = 0; i < 200; i++) {
        const p = vuxna[i % vuxna.length]; p.task = undefined; p.hunger = p.rest = p.social = 1;
        SIM.chooseTask(k, p);
        const a = (p.task as SIM.Task | undefined)?.act; if (!a) continue;
        if (arArbete(a)) arb++; else if (FRITIDSAKT.has(a)) fri++;
      }
      return { arb, fri };
    };
    const med = val(SIM.FORRAD.behovTomt), utan = val(0);
    return [
      [`projektAkut är 0 för en tom brist (${p0})`, p0 === 0],
      [`projektAkut är 1 för en yxa som saknas (${py})`, py === 1],
      [`projektAkut är 0,3 för en kudde som saknas (${pk})`, Math.abs(pk - 0.3) < 1e-9],
      [`ett hus med väggar kvar och materialet framme (akut ${akut.toFixed(2)}) gör vantar minst ${SIM.FORRAD.behovTomt} × akut (${vantar})`, !!h && akut > 0 && vantar >= SIM.r3(SIM.FORRAD.behovTomt * akut) - 1e-9],
      [`fler arbetar och färre har fritid av 200 val när arbete väntar (arbete ${med.arb} mot ${utan.arb}, fritid ${med.fri} mot ${utan.fri})`, med.arb > utan.arb && med.fri < utan.fri],
    ];
  },
};
