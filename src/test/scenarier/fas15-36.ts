// Scenarier för fas 15, grupp 36 (steg 15.1.164 och 15.2.14).
import * as SIM from '../../sim';
import { SCENARIER, rikBy, tandEld } from './hjalp';
import { START } from '../kor';

// en by med två vuxna som inte är osams, a som väver (behöver ull) och b, utan ull och utan djur
function djurBy() {
  const s = SIM.createState(6, START);
  rikBy(s); tandEld(s);
  s.tamdjur = [];
  SIM.setAmount(s, 'ull', 0);
  const vux = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && !p.gast);
  const f = SIM.forByn(s)!, [a, b] = vux.filter(p => p !== f);
  for (const [x, y] of [[a, b], [b, a], [a, f], [f, a], [b, f], [f, b]]) { const r = SIM.getRel(s, x, y); r.op = Math.max(r.op, 30); }
  for (const p of [a, b, f]) { SIM.put(s, 'silver', 80, { [p.id]: 80 }); p.bruk = undefined; p.x = a.x; p.y = a.y; }
  return { s, a, b, f };
}
// a väver ylle (ett recept som behöver ull), de andra gör inget med ull
function vaver<T>(a: SIM.Person, f: () => T): T {
  const r0 = SIM.brukKrok.recept; SIM.brukKrok.recept = (s2, q) => q === a ? [{ ull: 2 }, ...r0(s2, q)] : r0(s2, q);
  try { return f(); } finally { SIM.brukKrok.recept = r0; }
}
const far = (s: SIM.State, ag: number | undefined, n: number) => { for (let i = 0; i < n; i++) { const d = SIM.nyttTamdjur(s, 'far', 10.5, 10.5, ag, s.now - 3 * SIM.DAY); d.hona = i % 2 === 0; } };
const agda = (s: SIM.State, ag: number | undefined) => SIM.tamdjurOf(s).filter(d => d.art === 'far' && d.agare === ag).length;

SCENARIER.djurbyte = {
  text: 'Steg 15.1.164: djuren byts som sakerna. Den som saknar ett får köper det i samtalet av en bybo som har fler än ett par, eller som inte behöver ullen, och av byn när den har fler än ett par; den som bara har det får hen behöver säljer inget',
  kor: () => {
    // b har tre får: ett över utöver paret
    const ett = (() => { const { s, a, b } = djurBy(); far(s, b.id, 3); return vaver(a, () => { const saknar = SIM.saknarNu(s, a).includes('levfar'); SIM.askForGift(s, a, b); return { saknar, a: agda(s, a.id), b: agda(s, b.id), st: s.stat?.djurByte ?? 0 }; }); })();
    // b har ett får och behöver ingen ull: det är över
    const tva = (() => { const { s, a, b } = djurBy(); far(s, b.id, 1); return vaver(a, () => { SIM.askForGift(s, a, b); return { a: agda(s, a.id), b: agda(s, b.id) }; }); })();
    // b väver också och har bara sitt får: inget över
    const tre = (() => { const { s, a, b } = djurBy(); far(s, b.id, 1); const r0 = SIM.brukKrok.recept; SIM.brukKrok.recept = (s2, q) => q === a || q === b ? [{ ull: 2 }, ...r0(s2, q)] : r0(s2, q); try { SIM.askForGift(s, a, b); } finally { SIM.brukKrok.recept = r0; } return { a: agda(s, a.id), b: agda(s, b.id) }; })();
    // byn har tre får, och den som handlar för byn säljer ett
    const fyra = (() => { const { s, a, f } = djurBy(); far(s, undefined, 3); return vaver(a, () => { SIM.askForGift(s, a, f); return { a: agda(s, a.id), byn: agda(s, undefined), st: s.stat?.djurAvByn ?? 0 }; }); })();
    // byn har bara ett par: säljer inget
    const fem = (() => { const { s, a, f } = djurBy(); far(s, undefined, 2); return vaver(a, () => { SIM.askForGift(s, a, f); return { a: agda(s, a.id), byn: agda(s, undefined) }; }); })();
    return [
      [`den som väver saknar ett får (${ett.saknar})`, ett.saknar],
      [`hen köper det fjärde fåret av grannen med tre (${ett.a} och ${ett.b}, ${ett.st} djurbyten)`, ett.a === 1 && ett.b === 2 && ett.st === 1],
      [`grannen som inte behöver ull säljer eller ger sitt enda får (${tva.a} och ${tva.b})`, tva.a === 1 && tva.b === 0],
      [`grannen som själv behöver ullen behåller sitt får (${tre.a} och ${tre.b})`, tre.a === 0 && tre.b === 1],
      [`byn med tre får säljer ett (${fyra.a}, byn ${fyra.byn}, ${fyra.st})`, fyra.a === 1 && fyra.byn === 2 && fyra.st === 1],
      [`byn med ett par säljer inget (${fem.a}, byn ${fem.byn})`, fem.a === 0 && fem.byn === 2],
    ];
  },
};
