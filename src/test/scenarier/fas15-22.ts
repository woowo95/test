// Scenarier för fas 15, grupp 22 (steg 15.1.191–15.1.194 och 15.1.202).
import * as SIM from '../../sim';
import { SCENARIER, testBy } from './hjalp';

// två vuxna i en testby: a har benspadar över, och b saknar en
function marknadsPar() {
  const s = SIM.cloneState(testBy(25)), folk = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
  const a = folk[0], b = folk.find(q => q !== a && !SIM.familjOf(s, a.id).includes(q))!;
  s.people = s.people.filter(q => q === a || q === b); s.marknad = undefined; s.foretag = [];
  b.habit = { samla: 1000 } as never; a.habit = { vakt: 1000 } as never;
  for (const q of [a, b]) { q.task = undefined; q.bruk = undefined; }
  s.ting = s.ting!.filter(t => t.k !== 'benspade');
  for (let i = 0; i < 12; i++) SIM.addTool(s, 'benspade', a);
  return { s, a, b };
}
const pa = (s: SIM.State, q: SIM.Person, m: SIM.Marknad, dx: number) => {
  q.x = m.x + dx; q.y = m.y;
  q.task = { act: 'marknad', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.MARKNAD.besok * SIM.MIN, carry: 0, why: '' } as never;
  SIM.iRackhall(q.x, q.y, () => SIM.startWork(s, q, q.task!));
};

SCENARIER.marknadmote = {
  text: 'Steg 15.1.191: den som inte fått byta på marknaden kommer tillbaka. Två bybor kommer till marknaden med en timmes mellanrum; den som kom först har lusten kvar tills den andra är där, och då byter de',
  kor: () => {
    const { s, a, b } = marknadsPar();
    const spadar = () => SIM.tingOf(s).filter(t => t.agare === b.id && t.k === 'benspade').length, s0 = spadar();
    SIM.marknadDygn(s); const m = s.marknad as SIM.Marknad | undefined;
    if (!m) return [['någon kallar till marknad', false]];
    s.now = m.t + SIM.MIN; const v0 = SIM.marknadVikt(s, b);
    // b kommer först och står ensam hela besöket
    pa(s, b, m, -1); s.now += SIM.MARKNAD.besok * SIM.MIN;
    SIM.iRackhall(b.x, b.y, () => SIM.marknadKlar(s, b, b.task)); b.task = undefined;
    const ensam = spadar(), v1 = SIM.marknadVikt(s, b);
    // en timme senare kommer a, och b väljer marknaden igen
    s.now = m.t + SIM.HOUR + SIM.MIN;
    const vb = SIM.marknadVikt(s, b), val = SIM.marknadVal(s, b);
    pa(s, a, m, 1); pa(s, b, m, -1);
    s.now += SIM.MARKNAD.besok * SIM.MIN;
    SIM.iRackhall(b.x, b.y, () => SIM.marknadKlar(s, b, b.task)); const prog = (b.task as SIM.Task | undefined)?.prog ?? 0;
    SIM.iRackhall(a.x, a.y, () => SIM.marknadKlar(s, a, a.task));
    const efter = spadar(), v2 = SIM.marknadVikt(s, b);
    return [
      [`b vill till marknaden (${v0.toFixed(2)}) och står där ensam utan att byta (${s0} → ${ensam} benspadar)`, v0 > 0 && ensam === s0],
      [`lusten är kvar när inget byttes (${v0.toFixed(2)} → ${v1.toFixed(2)})`, v1 === v0],
      [`en timme senare väljer b marknaden igen (${vb.toFixed(2)}, ${val ? 'ett val' : 'inget val'})`, vb > 0 && !!val],
      [`när a är där byter de (${ensam} → ${efter} benspadar, ${m.byten} byten)`, efter > ensam && m.byten >= 1],
      [`lusten minskar med det som byttes (${prog} av ${SIM.MARKNAD.byten}: ${v1.toFixed(2)} → ${v2.toFixed(2)})`, Math.abs(v2 - v1 * Math.max(0, 1 - prog / SIM.MARKNAD.byten)) < 1e-9 && v2 < v1],
    ];
  },
};
