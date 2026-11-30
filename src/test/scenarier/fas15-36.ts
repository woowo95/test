// Scenarier för fas 15, grupp 36 (steg 15.1.164 och 15.2.14).
import * as SIM from '../../sim';
import { SCENARIER, rikBy, tandEld, testBy } from './hjalp';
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

SCENARIER.fardrisk = {
  text: 'Steg 15.2.14: beräkningen av resan räknar som resan går. Floden är frusen bara i istiden, och den som går när isen gått tar längre tid; natten är kallare än dagen och regnet väntas; vargarnas mat tas på en gång, så att den ensamma med knapp mat väntas kunna dö; och den som hungrar längre än kroppen klarar väntas dö',
  kor: () => {
    const s = SIM.cloneState(testBy(1)), vl = s.varld!, v = SIM.varldMark(s)!;
    const i = [...v.flod.keys()].find(j => v.flod[j] && isFinite(SIM.kostnader(vl, v, 'fots', false)[j]!))!;
    const fr = SIM.kostnader(vl, v, 'fots', true)[i]!, tin = SIM.kostnader(vl, v, 'fots', false)[i]!;
    // istidens sista timme och tre dygn in i den
    let slut = s.now; for (let t = s.now; t < s.now + 60 * SIM.DAY; t += SIM.HOUR) if (SIM.iIstiden(SIM.ageIndex(s, t)) && !SIM.iIstiden(SIM.ageIndex(s, t + SIM.HOUR))) { slut = t; break; }
    const rutor = [i, i, i, i, i, i, i, i], resa = (t0: number) => SIM.vattenLangsVagen(s, { rutor, t0, fart: 1, n: 1, klunkar: 1e6, utan: 0 }).tim;
    const isen = resa(slut - 3 * SIM.DAY), tinar = resa(slut - SIM.HOUR);
    const natt = Math.floor(s.now / SIM.DAY) * SIM.DAY + 3 * SIM.HOUR, dag = natt + 12 * SIM.HOUR, regn = SIM.vantadRegn(s, dag);
    // en ensam med mat för resan och lite till: utan vägens händelser ingen skada, med vargarna en väntad död
    const slatt = [...v.mark.keys()].find(j => !v.flod[j] && SIM.kostnader(vl, v, 'fots', false)[j]! <= 1 + 1e-9)!, langt = Array(30).fill(slatt) as number[];
    const o = { rutor: langt, t0: s.now, fart: 1, n: 1, klunkar: 1e6, utan: 0, hem: false, matHall: [[14, 60]] as [number, number][] };
    const utan = SIM.vattenLangsVagen(s, o), med = SIM.vagSkada(s, o, { per: [{ id: 'rovdjur', dygn: 0.3, tim: 0, mat: 6, sak: 0 }] });
    const l = { n: 1, kvar: 2, hem: 2, hk: 5, varde: 0, leta: 0 } as SIM.MatLage;
    return [
      [`floden kostar mindre när den är frusen (${fr} mot ${tin})`, fr < tin],
      [`den som går när isen går tar längre tid än på isen (${tinar} mot ${isen} timmar)`, tinar > isen],
      [`natten väntas kallare än dagen (${SIM.vantadTemp(s, natt).toFixed(1)} mot ${SIM.vantadTemp(s, dag).toFixed(1)}), och lite regn väntas (${regn.toFixed(3)})`, SIM.vantadTemp(s, natt) < SIM.vantadTemp(s, dag) - 1 && regn > 0 && regn < 1],
      [`utan händelser räcker maten (${utan.skada}, ${(utan.tim / 24).toFixed(1)} dygn), med vargarna väntas en död (${med.toFixed(2)})`, utan.skada === 0 && med > 0.05],
      [`sex timmar utan mat skadar inte (${SIM.svaltDod(0.25)}), ett halvt dygn skadar (${SIM.svaltDod(0.5).toFixed(2)}) och två dygn dödar (${SIM.svaltDod(2)})`, SIM.svaltDod(0.25) === 0 && SIM.svaltDod(0.5) > 0 && SIM.svaltDod(0.5) < 1 && SIM.svaltDod(2) === 1],
      [`att hungra två dygn kostar döden, inte bara hungern (${SIM.MATSLUT.hungra!.sc(l)})`, SIM.MATSLUT.hungra!.sc(l) <= -(2 * 5 + SIM.RESA.lamnaKost) + 1e-9],
    ];
  },
};
