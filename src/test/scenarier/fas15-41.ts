// Scenarier för fas 15, grupp 41 (steg 15.3.7–15.3.13).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, medBank, nyInvanare, testBy } from './hjalp';

// en tro med namn och en gud för området omr, bekräftad för länge sedan
const troMedGud = (s: SIM.State, grundare: SIM.Person, omr: SIM.GudOmr) => {
  const tr = { id: (s.tron ??= []).length + 1, grundare: grundare.id, gnamn: grundare.name, t: 0, ar: 0, k: 'blixt', bakom: '', vill: '', svek: '', natur: 50, manga: 20, bekr: 0, namn: 'Provets tro',
    gudar: [{ omr: [omr], namn: 'Provguden', form: 'gud', t: 0, ar: 0, bekr: 0, ber: '' }] } as SIM.Tro;
  s.tron.push(tr); grundare.tro = tr.id;
  return tr;
};

// järnet som tecken (steg 15.3.7)
SCENARIER.jarnsaktecken = {
  text: 'Steg 15.3.7: en smidd järnsak av högsta kvalitet är tecknet jarnsak (en rad i TECKEN) för smeden och den som ser det, och kan tolkas till en egen tro på hantverket; det första järnet ur ugnen och den första smidda saken bekräftar en gud för hantverket eller elden i en tro som redan finns (gudHandelse med flera områden)',
  kor: () => {
    let masterverk = 0, sett = 0, tro = 0;
    for (let f = 1; f <= 12; f++) {
      const s = SIM.createState(f, START); klockan(s, 10);
      const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0];
      const ser = nyInvanare(s, 'k', 30); ser.x = p.x + 1; ser.y = p.y; ser.task = undefined; ser.andlig = 100; ser.tro = undefined;
      Object.assign((p.tek ??= {}), { smedja: 1, yxa: 1 }); p.skill.smide = 100; p.skill.hantverk = 100;
      const t = medBank(s, 'smedja');
      for (let i = 0; i < 30 && !(s.stat?.tecken_jarnsak); i++) {
        SIM.setStock(s, { jarn: 6, grenar: 6, kol: 4 });
        const tk = { act: 'smida', phase: 'do', tx: t.x, ty: t.y, until: s.now, carry: 0, why: '', tool: 'jarnyxa', ref: t.id } as SIM.Task;
        p.task = tk; SIM.smidaKlar(s, p, tk); p.task = undefined;
      }
      if (SIM.tingOf(s).some(q => q.k === 'jarnyxa' && SIM.kvOf(q) >= SIM.MASTERVERK)) masterverk++;
      if ((s.stat?.tecken_jarnsak as number ?? 0) >= 2) sett++; // smeden och den som såg
      if (SIM.troOf(s, ser.tro)?.k === 'jarnsak' || SIM.troOf(s, p.tro)?.k === 'jarnsak') tro++;
    }
    // det första smidet bekräftar eldens gud, och det första järnet ur ugnen hantverkets
    const s = SIM.createState(2, START); klockan(s, 10);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0];
    Object.assign((p.tek ??= {}), { smedja: 1, yxa: 1, blasterugn: 1 });
    const eld = troMedGud(s, vuxna[1], 'elden'), hant = troMedGud(s, vuxna[2], 'hantverk');
    s.now += 5 * SIM.DAY;
    const t = medBank(s, 'smedja');
    SIM.setStock(s, { jarn: 6, grenar: 6, kol: 4 });
    const tk = { act: 'smida', phase: 'do', tx: t.x, ty: t.y, until: s.now, carry: 0, why: '', tool: 'jarnyxa', ref: t.id } as SIM.Task;
    p.task = tk; SIM.smidaKlar(s, p, tk); p.task = undefined;
    const eldBekr = eld.gudar![0].bekr === s.now, hantBekr1 = hant.gudar![0].bekr === s.now;
    const eldGudar = eld.gudar!.length;
    // ett andra smide är inte det första
    s.now += SIM.DAY; eld.gudar![0].bekr = 0;
    SIM.setStock(s, { jarn: 6, grenar: 6, kol: 4 });
    p.task = tk; SIM.smidaKlar(s, p, { ...tk, until: s.now }); p.task = undefined;
    const andra = eld.gudar![0].bekr === 0 || SIM.kvOf(SIM.tingOf(s).filter(q => q.k === 'jarnyxa').at(-1)) >= SIM.MASTERVERK;
    // det första järnet ur ugnen
    s.now += SIM.DAY; hant.gudar![0].bekr = 0;
    const ugn = medBank(s, 'blasterugn'), d = SIM.BRANNINGAR.blasterugn;
    SIM.setStock(s, { malm: d.in.malm, kol: d.in.kol });
    const bt = () => ({ act: 'blasa', phase: 'do', tx: ugn.x, ty: ugn.y, until: s.now, carry: 0, why: '', ref: ugn.id } as SIM.Task);
    SIM.branningKlar(s, p, bt());
    const b = SIM.branningI(s, ugn)!; b.sedd = 99; s.now = b.slut;
    SIM.branningKlar(s, p, bt());
    const hantBekr = hant.gudar![0].bekr === s.now;
    return [
      [`TECKEN har raden jarnsak på hantverkets område med en chans att tolka den (${SIM.TECKENTAL.jarnsak})`, SIM.TECKEN.jarnsak.omr === 'hantverk' && SIM.TECKENTAL.jarnsak > 0],
      [`en mästersmed gör ett mästerverk (${masterverk} av 12 byar)`, masterverk >= 10],
      [`smeden och den som står bredvid är med om tecknet (${sett} av ${masterverk})`, masterverk > 0 && sett === masterverk],
      [`det blir ibland en tro av det (${tro} av 12)`, tro >= 1],
      [`den första smidda saken bekräftar eldens gud i en tro utan hantverkets (${eldBekr}), utan att en ny gud föds (${eldGudar})`, eldBekr && eldGudar === 1],
      [`och hantverkets gud i en tro som har den (${hantBekr1})`, hantBekr1],
      ['nästa smide bekräftar inget (om det inte är ett mästerverk)', andra],
      [`det första järnet ur ugnen bekräftar hantverkets gud (${hantBekr})`, hantBekr],
    ];
  },
};

// varugruppen Metall (steg 15.3.10)
SCENARIER.metall = {
  text: 'Steg 15.3.10: malmen, järnet, skrotet och låset hör till varugruppen Metall (en rad i VARUGRUPPER) men behåller mappen Sten, så att järnyxan är värd mer än flintyxan; myren ger järn och malm (vanligt i VARLDMARK), så att järnet är billigare i en by på myren och en sådan by gör mer i gruppen',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!, v = SIM.varldMark(s)!;
    const metall = ['malm', 'jarn', 'jarnskrot', 'las'].every(k => SIM.gruppAv(k) === 'metall');
    const sten = ['malm', 'jarn', 'jarnskrot'].every(k => SIM.SAKER[k]?.mapp === 'Sten') && SIM.gruppAv('flinta') === 'sten';
    // två byar med samma förråd, den ena på myren och den andra på slätten
    const [a, b] = vl.rader!.filter(x => x.nr !== vl.huvud && SIM.lever(vl, x));
    const ruta = (m: string) => { const i = v.mark.findIndex(x => SIM.MARK_IDS[x] === m); return { x: i % v.w, y: Math.floor(i / v.w) }; };
    Object.assign(a, ruta('myr')); Object.assign(b, ruta('slatt'));
    SIM.radVaror(a); b.varor = { ...a.varor }; b.hus = a.hus; b.tal = { ...b.tal, rikedom: a.tal.rikedom, folk: a.tal.folk, mat: a.tal.mat };
    delete a.egen; delete b.egen;
    const pa = SIM.radPaslag(s, a, 'jarn'), pb = SIM.radPaslag(s, b, 'jarn'), flA = SIM.radPaslag(s, a, 'flinta'), flB = SIM.radPaslag(s, b, 'flinta');
    const ga = SIM.markGrupp(s, a, 'metall'), gb = SIM.markGrupp(s, b, 'metall');
    const f = (x: number) => x.toFixed(2);
    return [
      [`malmen, järnet, skrotet och låset är Metall (${SIM.VARUGRUPPER.metall.namn})`, metall],
      ['de behåller mappen Sten, och flintan är kvar i Sten och flinta', sten],
      [`järnyxan är värd mer än flintyxan (${f(SIM.grundvarde('jarnyxa'))} mot ${f(SIM.grundvarde('yxa'))}), och järnet mer än flintan (${f(SIM.grundvarde('jarn'))} mot ${f(SIM.grundvarde('flinta'))})`, SIM.grundvarde('jarnyxa') > SIM.grundvarde('yxa') && SIM.grundvarde('jarn') > SIM.grundvarde('flinta')],
      [`järnet är billigare i byn på myren (${f(pa)} mot ${f(pb)} på slätten)`, pa < pb],
      [`men inte flintan (${f(flA)} mot ${f(flB)})`, Math.abs(flA - flB) < 1e-9],
      [`byn på myren gör mer i gruppen Metall (${f(ga)} mot ${f(gb)})`, ga > gb],
    ];
  },
};
