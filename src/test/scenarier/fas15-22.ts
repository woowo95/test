// Scenarier för fas 15, grupp 22 (steg 15.1.191–15.1.194 och 15.1.202).
import * as SIM from '../../sim';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { SCENARIER, testBy } from './hjalp';
import { flyttaUt } from '../../sim/humor';
import { fardFramme } from '../../sim/byhandling';
import { foretagBy } from './fas14';

// två vuxna i en testby: a har benspadar över, och b saknar en
function marknadsPar() {
  const s = SIM.cloneState(testBy(25)), folk = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
  const a = folk[0], b = folk.find(q => q !== a && !SIM.familjOf(s, a.id).includes(q) && !SIM.osams(s, a, q) && !SIM.osams(s, q, a))!; // osams byter inte (testbyn kan ha ovänner)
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

// allt silver i världen: radernas (huvudbyns rad räknas inte, byn har sitt eget), färdernas, och byns med gästerna och handlarna
function varldSilver(s: SIM.State) {
  const vl = s.varld!;
  const rader = (vl.rader ?? []).filter(r => r.nr !== vl.huvud).reduce((a, r) => a + r.tal.silver, 0);
  const farder = (vl.farder ?? []).reduce((a, f) => a + (f.silver ?? 0) + (f.last?.silver ?? 0) + (f.hem ?? []).filter(w => w.k === 'silver').reduce((b, w) => b + w.n, 0), 0);
  const handlare = SIM.antalI(s.handlare?.varor ?? [], 'silver');
  return rader + farder + handlare + SIM.amountOf(s, 'silver');
}
SCENARIER.utflyttsilver = {
  text: 'Steg 15.1.192: det man bär följer med när man flyttar. Summan av silver i världen (rader, färder, byn, gäster och handlare) är densamma före och efter att en bybo med 40 silver flyttat, med och utan ett mål, och framme ligger silvret i målets förråd',
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,rovarlager.chans=0' }, // ingen slår läger: provet gäller flytten till en by och flytten utan mål
  kor: () => {
    const flytt = (utanMal: boolean) => {
      // en vuxen utan partner och utan små barn, i den första sparade testbyn där det finns en (testbyarna ändras med facit)
      const ok = (s: SIM.State) => { const folk = SIM.living(s); return folk.find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !folk.some(o => o.id === q.partner) && !folk.some(c => SIM.isParent(q, c) && SIM.ageOf(c, s.now) < SIM.ALDER.vuxen)); };
      const s = SIM.cloneState([10, 20, 30, 40].map(d => testBy(d)).find(b => ok(b))!), vl = s.varld!;
      if (utanMal) for (const q of vl.platser ?? []) if (q.by === vl.huvud) q.grannar = [];
      const p = ok(s)!;
      SIM.laggIn(s, 'silver', 40, p.id);
      const fore = varldSilver(s), farder0 = (vl.farder ?? []).length, i0 = SIM.amountOf(s, 'silver');
      const gick = flyttaUt(s, p);
      const efter = varldSilver(s), f = (vl.farder ?? []).find(x => x.flytt && x.fran === vl.huvud);
      let framme = efter, iMal = 0;
      if (f) { const mal = SIM.radNr(vl, f.till)!, m0 = mal.tal.silver, sv = f.silver ?? 0; fardFramme(s, vl, f, s.now); framme = varldSilver(s); iMal = mal.tal.silver - m0; void sv; }
      return { gick, fore, efter, framme, f, fs: f?.silver ?? 0, iMal, farder: (vl.farder ?? []).length - farder0, iByn: SIM.amountOf(s, 'silver') - i0 };
    };
    const a = flytt(false), b = flytt(true);
    return [
      [`bybon flyttar ut (${a.gick}, ${b.gick})`, a.gick && b.gick],
      [`med mål: en flyttfärd bär det silver hen orkar bära (${a.fs}; resten blir kvar i byn)`, !!a.f && a.fs > 0],
      [`silvret i världen är detsamma före och efter (${a.fore} → ${a.efter})`, a.fore === a.efter],
      [`framme ligger silvret i målets förråd (+${a.iMal}), och summan är densamma (${a.framme})`, a.iMal === a.fs && a.framme === a.fore],
      [`utan mål: ingen flyttfärd (${b.farder}), och silvret blir kvar i byn (${b.iByn >= 0 ? '+' : ''}${b.iByn})`, !b.f && b.iByn === 0],
      [`silvret i världen är detsamma utan mål (${b.fore} → ${b.efter})`, b.fore === b.efter],
    ];
  },
};

SCENARIER.foretagkop = {
  text: 'Steg 15.1.194: den som köper ett företag ser vad just det företaget sålt. Ett företag som varit öppet i tio dygn utan att sälja något får inget bud, fast byn tänker sig kunder; samma företag med det det sålt räknas med det',
  kor: () => {
    const { s, f, h } = foretagBy(['servering'], 400);
    f.salu = s.now; f.resultat = -1;
    const kopare = SIM.living(s).filter(q => !q.gast && q.id !== f.ag && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !SIM.foretagOf(s).some(x => x.ag === q.id));
    const hogst = () => Math.max(0, ...kopare.map(q => SIM.foretagHogst(s, f, q.id)));
    const otankt = hogst(); // inte prövat: byns tänkta efterfrågan
    f.oppnat = s.now - 10 * SIM.DAY; f.salt = {}; // öppet i tio dygn (tio år i spelet) utan att sälja något
    const tomt = hogst(), bud = SIM.foretagKopare(s, f, h);
    f.salt = { servering: 1000 }; // samma företag, som sålt mer än byn tänker sig
    const salde = hogst();
    return [
      [`ett företag som inte sålt något på tio dygn får inget bud (högst ${tomt.toFixed(0)} mot ${otankt.toFixed(0)} utan prov, köpare ${bud?.name ?? "ingen"})`, tomt === 0 && !bud && otankt > 0],
      [`det som inte prövats räknas med byns tänkta efterfrågan (${otankt.toFixed(0)}), och det som sålt räknas med det, högst den tänkta (${salde.toFixed(0)})`, salde >= tomt && Math.abs(salde - otankt) < 1e-6],
    ];
  },
};

// länkarna i grannätet som bara går åt ena hållet
function ensidiga(vl: SIM.Varlden | undefined) {
  const byar = new Map((vl?.platser ?? []).filter(q => q.k === 'by').map(q => [q.nr, q] as const));
  let n = 0;
  for (const p of byar.values()) for (const g of p.grannar ?? []) { const q = byar.get(g.nr); if (q && !q.grannar?.some(x => x.nr === p.nr)) n++; }
  return n;
}
SCENARIER.grannatspar = {
  text: 'Steg 15.1.202: grannätet åt båda hållen gäller också sparade världar. En sparad by (1511-15) vars grannät bara går åt ena hållet har inga ensidiga länkar efter att den lästs in',
  kor: () => {
    const fil = fileURLToPath(new URL('../../../test/facit-byar/1511-15.json.gz', import.meta.url));
    const ra = JSON.parse(gunzipSync(readFileSync(fil)).toString('utf8')) as SIM.State, v = ra.v ?? 1;
    // som en värld sparad före steg 15.1.142: länkarna baklänges finns inte, och byn är sparad före uppgraderingen
    for (const q of ra.varld?.platser ?? []) if (q.grannar) q.grannar = q.grannar.filter(g => !g.bak);
    ra.v = Math.min(v, 71);
    const fore = ensidiga(ra.varld);
    const s = SIM.migrate(ra), efter = ensidiga(s.varld), byar = (s.varld?.platser ?? []).filter(q => q.k === 'by').length;
    return [
      [`den sparade världen har byar i grannätet (${byar}; ${fore} ensidiga länkar när den sparades)`, byar > 1 && fore > 0],
      [`efter inläsningen är inga länkar ensidiga (${efter})`, efter === 0],
    ];
  },
};
