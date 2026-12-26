// Scenarier för fas 15, grupp 17 (steg 15.1.161–15.1.170).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, kor, medBank, nyInvanare, setMat, styreTimme, tandEld, testBy, utanWebblasare } from './hjalp';
import { foretagBy } from './fas14';
import { hus as husFlik } from '../../ui/flikar/hus';
import { setByn, ui } from '../../ui/lage';
import { hasIcon } from '../../ikoner';
import { hjalpKlick, stangAllaHjalp } from '../../ui/hjalp';

SCENARIER.latrinko = {
  text: 'Steg 15.1.162: kön till latrinen är ingen brist. Den som väntar på en upptagen latrin köar eller går till en annan, och hur många latriner byn behöver räknas över dygnet (SMUTS.latrinPer): en grävd latrin räknas efter hur stor del av dygnets besök den rymmer, så en by med 18 invånare har högst fyra latriner på 20 dygn. Kön ger ingen brist, och väntan förlänger bara besöket',
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 8);
    while (SIM.living(s).length < 18) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 25);
    const folk = SIM.living(s), per = SIM.latrinBesokDygn(folk.length) / 144;
    // byn gräver en ny latrin när bristen säger det, och den är klar en timme senare (en i taget, som ett projekt)
    let mest = 0, besok = 0, n = 0, grav: number | undefined;
    for (let i = 0; i < 20 * 144; i++) {
      s.now += 10 * SIM.MIN;
      if (grav !== undefined && s.now >= grav) { const t = medBank(s, 'latrin'); t.klar = s.now; grav = undefined; }
      if (grav === undefined && SIM.latrinBrist(s) > 0) grav = s.now + SIM.HOUR;
      for (besok += per; besok >= 1; besok--) {
        const p = folk[n++ % folk.length]!, l = SIM.latrinFor(s, p);
        if (l) { p.x = l.x + 0.5; p.y = l.y + 0.5; } SIM.toaBesok(s, p, l?.id);
      }
      mest = Math.max(mest, SIM.latriner(s).length + (grav !== undefined ? 1 : 0));
    }
    // kön: två väntar vid samma latrin, och bristen är densamma som utan kön
    const l = SIM.latriner(s).find(SIM.isKlar) ?? medBank(s, 'latrin'), [a, b] = folk as [SIM.Person, SIM.Person];
    const fore = SIM.latrinBrist(s);
    for (const q of [a, b]) Object.assign(q, { x: l.x + 0.5, y: l.y + 0.5, task: { act: 'toa', phase: 'do', tx: l.x + 0.5, ty: l.y + 0.5, until: s.now + 10 * SIM.MIN, carry: 0, why: '', ref: l.id } });
    a.task!.prog = 0;
    const iKo = SIM.latrinUpptagen(s, l, b), med = SIM.latrinBrist(s);
    return [
      [`byn med ${folk.length} invånare har högst fyra latriner på 20 dygn (som mest ${mest}, byn vill ha ${Math.ceil(folk.length / SIM.SMUTS.latrinPer)} i bruk)`, mest <= 4 && mest >= 3],
      [`${s.stat?.latrinbesok ?? 0} besök i latrinerna, och fläckar bara innan den första var grävd (${s.stat?.['toafläckar'] ?? 0})`, (s.stat?.latrinbesok ?? 0) > 900 && (s.stat?.['toafläckar'] ?? 0) <= 5],
      [`den som köar ger ingen brist (${SIM.kortTal(fore)} utan kön, ${SIM.kortTal(med)} med)`, iKo && med === fore],
    ];
  },
};

SCENARIER.bjorngris = {
  text: 'Steg 15.1.166: björnen tar grisar. En gris som går lös nära björnen, utan någon vaken bredvid, tas med en chans per tid (samma prov som vargen, vaktat i tamdjur.ts); en gris i fähuset tas inte, och inte en med en vaken bredvid',
  kor: () => {
    const prova = (hur: 'ute' | 'fahus' | 'vaken') => {
      const s = SIM.createState(6, START);
      let t0: number | undefined;
      for (let t = s.now; t < s.now + 60 * SIM.DAY && t0 === undefined; t += 20 * SIM.MIN) if (SIM.bjornarOf(s, t).some(d => d.art === 'bjorn')) t0 = t;
      if (t0 === undefined) return undefined;
      s.now = t0;
      const folk = SIM.living(s), vakt = folk[0]!;
      for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 30 * SIM.HOUR, carry: 0 };
      const b0 = SIM.bjornarOf(s).find(d => d.art === 'bjorn')!, g = SIM.nyttTamdjur(s, 'gris', b0.x + 1.5, b0.y);
      let min = 0, bjornNara = 0;
      for (; min < 24 * 60 && SIM.tamdjurOf(s).includes(g); min++) {
        s.now += SIM.MIN;
        const b = SIM.bjornarOf(s).find(d => d.art === 'bjorn');
        if (!b) continue;
        bjornNara++;
        g.x = b.x + 1.5; g.y = b.y; if (hur === 'fahus') g.fahus = 1;
        if (hur === 'vaken') { vakt.task = undefined; vakt.x = g.x + 1; vakt.y = g.y + 1; const ar = SIM.yearNo(s, s.now); if (s.bjornMott?.ar !== ar) s.bjornMott = { ar, ids: [] }; if (!s.bjornMott.ids.includes(vakt.id)) s.bjornMott.ids.push(vakt.id); }
        SIM.bjornSteg(s, 60);
      }
      return { tagen: !SIM.tamdjurOf(s).includes(g), min, bjornNara, stat: s.stat?.bjornTogGris ?? 0 };
    };
    const ute = prova('ute'), inne = prova('fahus'), vaken = prova('vaken');
    if (!ute || !inne || !vaken) return [['ett ögonblick med björnen', false]];
    return [
      [`björnen tar grisen som går lös nära den inom ett dygn (efter ${ute.min} minuter, björnen nära i ${ute.bjornNara})`, ute.tagen && ute.stat === 1],
      [`grisen i fähuset tas inte (björnen nära i ${inne.bjornNara} minuter)`, !inne.tagen && inne.bjornNara > 60],
      [`grisen med en vaken bredvid tas inte (björnen nära i ${vaken.bjornNara} minuter)`, !vaken.tagen && vaken.bjornNara > 60],
    ];
  },
};

SCENARIER.hundvarg = {
  text: 'Steg 15.1.168: vakthunden skrämmer vargarna. En lojal hund nära djuret räknas som en vaken vakt för flocken, på dubbla avståndet (VAKTHUND.skrammer × VARG.vaken), så en hungrig flock tar inte ett får med en lojal hund bredvid men tar ett utan',
  kor: () => {
    const varg = (hund: number | undefined) => {
      const s = SIM.createState(3, START); klockan(s, 2); s.kal = SIM.nyKalender(s.now, SIM.ISTID);
      const folk = SIM.living(s);
      for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 20 * SIM.HOUR, carry: 0 };
      const c = SIM.bynsMitt(s), d = SIM.nyttTamdjur(s, 'far', c.x + 12, c.y);
      if (hund !== undefined) { const h = SIM.nyttTamdjur(s, 'hund', d.x + 1, d.y + 1, folk[0]!.id); h.lojal = hund; }
      const f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: d.x + 10, y: d.y, mx: d.x + 10, my: d.y, gar: s.now + 48 * SIM.HOUR, hunger: 0.9, gor: 'stryker', sedd: s.now };
      (s.vargar ??= []).push(f);
      let i = 0, valde = 0; // så många slag flockens mål var fåret (steg 15.1.201)
      for (; i < 1500 && SIM.tamdjurOf(s).includes(d); i++) { SIM.taktRader(s, ['vargarnas timme', 'vargarna'], 10); if (Math.hypot(f.mx - d.x, f.my - d.y) < 0.01 || f.tam === d.id) valde++; }
      return { tagen: !SIM.tamdjurOf(s).includes(d), min: Math.round(i / 6), valde };
    };
    const utan = varg(undefined), med = varg(0.9), olojal = varg(0.3);
    return [
      [`flocken tar fåret utan hund (efter ${utan.min} minuter)`, utan.tagen],
      ['flocken tar inte fåret med en lojal hund bredvid på fyra timmar', !med.tagen],
      [`steg 15.1.201: flocken väljer inte fåret som en hund står bredvid (målet ${med.valde} slag, utan hund ${utan.valde})`, med.valde === 0 && utan.valde > 0],
      [`en hund som inte är lojal skyddar inte fåret (${olojal.tagen ? 'taget' : 'kvar'})`, olojal.tagen],
    ];
  },
};

SCENARIER.viltbestand = {
  text: 'Steg 15.1.169: viltet kan jagas ut. Rådjurens och vildsvinens bestånd kring byn minskar med varje fällt djur och växer tillbaka per tid (raden viltet i TAKTER), och flockens storlek följer beståndet: en by som fäller många rådjur ser mindre flockar efter tio dygn, och de växer till igen när jakten slutar',
  kor: () => {
    const flockar = (s: SIM.State) => SIM.radjurGrupper(s).reduce((a, g) => a + g.n, 0);
    const kor10 = (s: SIM.State, jaga: boolean, dygn = 10) => {
      let falld = 0;
      for (let i = 0; i < dygn * 144; i++) {
        s.now += 10 * SIM.MIN; SIM.viltSteg(s, 600);
        if (jaga && i % 36 === 0) { const d = SIM.radjurOf(s)[0]; if (d) { SIM.dodaDjur(s, d.id); falld++; } } // ett rådjur var sjätte timme
      }
      return falld;
    };
    const jagad = SIM.createState(3, START), fri = SIM.cloneState(jagad);
    const fore = flockar(jagad), falld = kor10(jagad, true); kor10(fri, false);
    const efter = flockar(jagad), friN = flockar(fri), bJ = SIM.viltBestand(jagad, 'radjur'), bF = SIM.viltBestand(fri, 'radjur');
    kor10(jagad, false, 20);
    const igen = SIM.viltBestand(jagad, 'radjur');
    return [
      [`byn fällde ${falld} rådjur på tio dygn, och beståndet sjönk (${SIM.kortTal(bJ)} mot ${SIM.kortTal(bF)} utan jakt)`, falld >= 5 && bJ < 0.6],
      [`flockarna är mindre där byn jagar (${efter} rådjur mot ${friN} utan jakt, ${fore} när byn grundades)`, efter < friN && efter < fore],
      [`där ingen jagar växer beståndet till sig (${SIM.kortTal(bF)})`, bF > 1.05],
      [`när jakten slutar växer beståndet till igen på tjugo dygn (${SIM.kortTal(bJ)} till ${SIM.kortTal(igen)})`, igen > bJ + 0.2],
      ['vildsvinen har ett eget bestånd', SIM.viltBestand(jagad, 'vildsvin') > 1],
    ];
  },
};

SCENARIER.stallfoder = {
  text: 'Steg 15.1.170: riddjuret behöver foder. En gäst med riddjur köper foder i stallet, och det födda riddjuret bär hen hem i ryttarens fart; en gäst vars riddjur inte får foder blir missnöjd, som av en måltid hen inte fick. Andelen gäster med riddjur är ett tal (FGAST.ridande), som stallet också räknar med',
  kor: () => {
    const { s, p, f, r, disk } = foretagBy(['servering']), W = SIM.W, k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, rad = s.varld!.rader!.find(q => q.nr === k.rad)!;
    for (const q of SIM.living(s)) { q.task = undefined; (q.tek ??= {}).snickarbank = 1; }
    rad.tal.silver = 300; k.inst = 0;
    s.stationer = (s.stationer ?? []).filter(q => !(q.k === 'krubba' && r.tiles.includes(q.y * W + q.x))); SIM.touch(s);
    SIM.utoka(s, f, ['stall']);
    const q = SIM.stationSite(s, 'krubba');
    if (q) { s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'krubba', x: q.x, y: q.y, rot: q.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s); }
    s.finhet = { ...s.finhet, [SIM.rumNyckel(SIM.foretagRum(s, f)[0])]: 0.6 };
    SIM.put(s, 'torrgras', 3, { [p.id]: 3 }); f.pris = { ...f.pris, stall: 0.5 };
    const gast = () => { const g = SIM.nyForetagsgast(s, f, k, 'rik')!; g.gast!.riddjur = 1; g.gast!.varor = { silver: 50 }; const o = SIM.koPlats(s, disk); g.x = o.x; g.y = o.y; g.gast!.fas = 'pratar'; return g; };
    // gästen med riddjur köper foder
    const a = gast(), oppet = SIM.oppna(s, f).includes('stall'), e = SIM.erbjudandet(s, a, 'stall', f);
    const kopt = SIM.iHelaForradet(() => SIM.kopVid(s, f, a, { p: a.id, v: 'stall', k: 'djurvard', n: 1, t: s.now }, p)), fodd = a.gast!.rodd === 1 && a.gast!.riddjur === undefined;
    // den vars riddjur inte får foder: stallet har inget foder kvar, och hen har redan köpt allt hen ville
    SIM.put(s, 'torrgras', -SIM.ownsId(s, p.id, 'torrgras'), { [p.id]: -SIM.ownsId(s, p.id, 'torrgras') });
    const b = gast(); b.gast!.gjort = 1; b.gast!.varor = {}; b.gast!.bemott = { v: 0.5, n: 1 };
    const u0 = s.stat?.riddjurUtanFoder ?? 0; SIM.foretagsgastSteg(s, 1);
    const missnojd = (b.gast!.bemott?.v ?? 0) / (b.gast!.bemott?.n ?? 1) < 0.5 && (s.stat?.riddjurUtanFoder ?? 0) === u0 + 1 && b.gast!.fas === 'gar';
    // på väg hem: den med fött riddjur går fortare
    a.gast!.fas = 'gar'; a.gast!.gor = undefined; a.x = b.x; a.y = b.y; a.task = undefined;
    for (const g of [a, b]) g.gast!.mat = SIM.gastMat(g) + SIM.gastSaknas(s, g); // båda har mat nog för vägen hem, så att de går (steg 16.3.558): här prövas farten
    // sträckan de gått, steg för steg: vägen hem slingrar sig, så avståndet från starten säger inte hur fort de gick
    let da = 0, db = 0;
    for (let i = 0; i < 20; i++) { const ax = a.x, ay = a.y, bx = b.x, by = b.y; s.now += 1000; SIM.foretagsgastSteg(s, 1); da += Math.hypot(a.x - ax, a.y - ay); db += Math.hypot(b.x - bx, b.y - by); }
    return [
      [`stallet har öppet (${oppet}), och gästen med riddjur vill köpa foder (${e?.k ?? 'inget'})`, oppet && e?.k === 'djurvard'],
      [`hen köper, och riddjuret är fött (${kopt}, ${fodd})`, kopt && fodd],
      [`gästen vars riddjur inte fick foder blir missnöjd (${SIM.kortTal((b.gast!.bemott?.v ?? 0) / (b.gast!.bemott?.n ?? 1))}) och går hem`, missnojd],
      [`det födda riddjuret bär gästen hem fortare (${SIM.kortTal(da)} mot ${SIM.kortTal(db)} rutor på 20 sekunder)`, da > db * 1.3],
      [`stallet räknar med samma andel ridande som gästerna kommer med (${SIM.FGAST.ridande})`, !('ridande' in SIM.VERK)],
    ];
  },
};

SCENARIER.hovarde = {
  lang: true,
  text: 'Steg 15.1.165: vattenhon och skäran väger det som står på spel. Projektet ärver värdet av det som hänger på det (spel i ProjektDef, registret SPEL i projekt.ts): vattenhon djuren som väntar på vatten, mer ju törstigare de är, och skäran betesdjuren som inte klarar vintern utan höet som saknas. En by med törstiga får i en hage utan vatten bygger vattenhon inom ett dygn, och en by med äng och för lite hö gör en skära inom några timmar',
  kor: () => {
    // en testby med får i en hage som inte når vattnet (som hageUtanVatten i fas10.ts, men i en by med alla sina projekt)
    const hageBy = () => {
      const b = SIM.cloneState(testBy(15, x => SIM.living(x).length >= 10 && SIM.temperature(x) > 8)); klockan(b, 8);
      const p = SIM.living(b).filter(r => SIM.ageOf(r, b.now) >= SIM.ALDER.vuxen)[0]!;
      SIM.setAmount(b, 'levfar', 3); SIM.stepBoskap(b);
      for (const q of SIM.living(b)) (q.tek ??= {}).staket = 1;
      SIM.setAmount(b, 'grenar', 400); SIM.setAmount(b, 'rep', 4);
      const mat = SIM.hageUppgift(b, p); if (mat?.ref === -1) SIM.hageKlar(b, p, -1);
      for (let v = SIM.hageVal(b, p), n = 0; v && n < 200; v = SIM.hageVal(b, p), n++) SIM.hageKlar(b, p, v.i);
      const h = SIM.hagarOf(b)[0];
      // hagen har ingen ho: en sparad testby kan redan ha byggt en där (vattenhon prövas från en hage utan)
      if (h) { b.stationer = SIM.stationerOf(b).filter(t => !(t.k === 'vattenho' && t.x >= h.x && t.x < h.x + h.w && t.y >= h.y && t.y < h.y + h.h)); SIM.touch(b); }
      if (h) for (const d of SIM.tamdjurOf(b)) if (SIM.tamArt(d.art).bete) { d.hage = h.id; d.x = h.x + 1.5; d.y = h.y + 1.5; }
      return { b, h };
    };
    const SKARA_TIM = 4; // skäran görs inom några timmar (ett par månader i spelet); platsen i listan över projekt beror på allt annat byn saknar
    // vattenhon
    const { b, h } = hageBy();
    if (!h || SIM.hageVidVatten(b, h)) return [['en testby med får i en hage utan vatten', false]];
    const torst = (t: number, tim: number) => { for (const d of SIM.tamdjurOf(b)) { d.torst = t; d.torstTim = tim; } return SIM.hoSpel(b); };
    const spelLite = torst(0.5, 0), spel0 = torst(1, 6);
    // testbyn bygger hus som tar virket (Faars hus), så att virke finns över till hon också medan de byggs
    SIM.setAmount(b, 'virke', Math.max(SIM.amountOf(b, 'virke'), 40));
    let tim = 0;
    for (; tim < 24 && !SIM.hoarOf(b).some(SIM.isKlar); tim++) kor(b, 1);
    // skäran
    const s = hageBy().b, c = SIM.bynsMitt(s);
    s.angar = [{ id: 1, x: Math.floor(c.x) + 8, y: Math.floor(c.y) + 8, w: 4, h: 4 }]; SIM.setAmount(s, 'torrgras', 0);
    // ingen skära och ingen lie (järnsaken i samma grupp, som en sparad testby kan ha köpt)
    s.ting = SIM.tingOf(s).filter(t => SIM.gruppOf(t.k) !== 'skara'); SIM.setAmount(s, 'flinta', Math.max(SIM.amountOf(s, 'flinta'), 4));
    for (const q of SIM.living(s)) (q.tek ??= {}).kniv = 1;
    const spel = SIM.hoFattas(s);
    let st = 0;
    for (; st < SKARA_TIM && !SIM.tingOf(s).some(t => SIM.GORS.skara?.includes(t.k)); st++) kor(s, 1);
    return [
      [`fåren som törstar står på spel, mer ju törstigare de är (${SIM.kortTal(spelLite)} silver halvtörstiga, ${SIM.kortTal(spel0)} när de törstat i sex timmar)`, spelLite > 0 && spel0 > spelLite],
      [`vattenhon byggs inom ett dygn (${tim} timmar)`, SIM.hoarOf(b).some(SIM.isKlar) && tim < 24],
      [`höet som saknas med äng står på spel (${SIM.kortTal(spel)} silver)`, spel > 0],
      [`en skära görs inom några timmar (${st} av högst ${SKARA_TIM} timmar)`, SIM.tingOf(s).some(t => SIM.GORS.skara?.includes(t.k))],
    ];
  },
};

SCENARIER.affarruta = {
  text: 'Steg 15.1.163: affärens ruta visar vad den gör. Husets ruta för en affär visar med symboler om varje verksamhet har öppet, vad den säljer, priset i silver och kön (platshållarna sym_oppet, sym_stangt och sym_ko), och texten kommer fram när man trycker',
  kor: () => {
    const { s, p, f } = foretagBy(['servering']);
    const g = SIM.living(s).find(q => q !== p && !SIM.familjOf(s, p.id).includes(q) && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    (f.ko ??= []).push({ p: g.id, v: 'servering', k: SIM.FOOD.find(k => SIM.ownsId(s, p.id, k) >= 1)!, n: 1, t: s.now });
    utanWebblasare(); setByn(s); ui.husId = f.hus!;
    const html = husFlik.html!(), a = SIM.affarLage(s, f), namn = SIM.VERKSAMHETER.servering!.namn;
    hjalpKlick({ closest: () => ({ dataset: { hjalp: `affar-${f.hus}` } }) } as unknown as HTMLElement); // trycket på frågetecknet
    const tryckt = husFlik.html!(); stangAllaHjalp();
    // stängt: utan disk
    const d = SIM.diskarAv(s, f)[0]!; s.stationer = s.stationer!.filter(t => t !== d); SIM.touch(s);
    const stangd = husFlik.html!();
    return [
      [`rutan visar att serveringen har öppet (${a.verk.map(r => `${r.v}: ${r.oppet}`).join(', ')})`, html.includes(`aria-label="${namn}: öppet"`) && hasIcon('sym_oppet')],
      [`och kön med en som väntar (${a.ko})`, html.includes('aria-label="1 i kön"') && hasIcon('sym_ko')],
      [`varorna med priset i silver (${a.verk[0]?.varor.map(w => `${w.k} ${w.pris}`).join(', ')})`, (a.verk[0]?.varor.length ?? 0) > 0 && a.verk[0]!.varor.every(w => w.pris >= 1) && hasIcon('silver')],
      ['texten om affären kommer fram först när man trycker', /Vad affären gör/.test(html) && !html.includes(`${namn}: öppet, säljer`) && tryckt.includes(`${namn}: öppet, säljer`) && tryckt.includes('väntar i kön')],
      ['utan disk är den stängd', stangd.includes(`aria-label="${namn}: stängt"`) && hasIcon('sym_stangt')],
    ];
  },
};

SCENARIER.jaktsamling = {
  lang: true,
  text: 'Steg 15.1.167: jägarna samlas före djuret, om det behövs. Mätningen: hur ofta den som kallar till jakt möter djuret ensam, mot vargflocken och mot björnen. Den som kallar går före, men väntar vid djuret in de andra (jaktSamlas, VARG.samlasTim och BJORNJAKT.samlasTim), och flocken anfaller inte den som har jägare nära. Den som kallar möter djuret ensam i högst en av tio jakter. Mätt i steget: ingen av åtta vargjakter och ingen av tio björnjakter, så inget byggdes',
  kor: () => {
    // den första striden med djuret: hur många människor som var med, och om den som kallade var ensam
    const forsta = (s: SIM.State, art: string, kallar: number, timmar: number, slut: () => boolean) => {
      for (let i = 0; i < timmar * 360 && !slut(); i++) {
        SIM.step(s, 10); // striden kan börja och sluta inom fem minuter
        const g = SIM.kartStrider(s).find(x => x.djur?.some(d => d.art === art));
        if (g) { const folk = g.st.kampar.filter(k => k.pid !== undefined).map(k => k.pid!); return { n: folk.length, ensam: folk.length === 1 && folk[0] === kallar }; }
      }
      return undefined;
    };
    // vargarna: en by i istiden med fem vuxna med spjut och en flock på två som just setts
    const varg: { n: number; ensam: boolean }[] = [], vargUtan: string[] = [], bjornUtan: string[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const s = SIM.createState(seed, START); s.kal = SIM.nyKalender(s.now, 0); klockan(s, 10); tandEld(s);
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 60, bar: 60 });
      for (const q of SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= 18 && SIM.ageOf(q, s.now) < 55)) { SIM.addTool(s, 'flintspjut', q).hos = q.id; q.pot.mod = 14; }
      const c = SIM.bynsMitt(s), id = s.vargNr = 1;
      const f: SIM.Vargflock = { id, vargar: [10_000_008, 10_000_009], x: c.x + 14, y: c.y, mx: c.x + 14, my: c.y, gar: s.now + 48 * SIM.HOUR, hunger: 0.5, gor: 'stryker', sedd: s.now };
      (s.vargar ??= []).push(f);
      for (let i = 0; i < 40 && !f.jagare; i++) SIM.jaktBeslut(s, f, SIM.living(s));
      const k = f.jagare?.map(i => SIM.byId(s, i)!).find(q => q.task?.why === 'Kallar till vargjakt');
      if (!k) continue;
      const r = forsta(s, 'varg', k.id, 4, () => !f.jagare && !SIM.kartStrider(s).length && f.gor === 'flyr');
      if (r) varg.push(r); else vargUtan.push(`${f.gor}/${s.stat?.vargjaktFlydde ?? 0}/${s.stat?.vargstrid ?? 0}`);
    }
    // björnen: som i scenariot bjornjakt, sex vuxna med spjut och en björn som just setts
    const bjorn: { n: number; ensam: boolean }[] = [];
    const s0 = SIM.createState(6, START);
    let t0: number | undefined;
    for (let t = s0.now; t < s0.now + 60 * SIM.DAY && t0 === undefined; t += 20 * SIM.MIN) { const b = SIM.bjornarOf(s0, t); if (b.length === 1 && SIM.isLight(t) && SIM.isLight(t + 4 * SIM.HOUR)) t0 = t; }
    const json = JSON.stringify(s0);
    for (let f = 0; f < 10 && t0 !== undefined; f++) {
      const s = SIM.migrate(JSON.parse(json)); s.now = t0 + f * 7 * SIM.MIN;
      for (let r = 0; r < f * 13; r++) SIM.rnd(s, 'bjorn');
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40], ['k', 33]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 30, bar: 30 });
      const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= 18 && SIM.ageOf(q, s.now) < 50);
      for (const q of vuxna) { SIM.addTool(s, 'flintspjut', q).hos = q.id; SIM.addTool(s, 'kniv', q).hos = q.id; q.pot.mod = 18; q.pot.styrka = 16; }
      s.bjornJakt = { ar: SIM.yearNo(s, s.now), sedd: s.now, sag: vuxna[0]!.id };
      for (let i = 0; i < 30 && !s.bjornJakt?.jagare; i++) { SIM.bjornjaktTimme(s, 3600); }
      const kallar = s.bjornJakt?.kallare;
      if (kallar === undefined) continue;
      const r = forsta(s, 'bjorn', kallar, 5, () => (s.stat?.bjornjaktGick ?? 0) > 0);
      if (r) bjorn.push(r); else bjornUtan.push(`${s.stat?.bjornjaktGick ?? 0}/${s.stat?.bjornstrid ?? 0}`);
    }
    const ensamV = varg.filter(r => r.ensam).length, ensamB = bjorn.filter(r => r.ensam).length;
    const snitt = (l: { n: number }[]) => l.length ? SIM.kortTal(l.reduce((a, r) => a + r.n, 0) / l.length) : '–';
    return [
      [`vargjakter med strid: ${varg.length}, den som kallade var ensam i ${ensamV} (i snitt ${snitt(varg)} jägare i striden; utan strid ${vargUtan.join(' ')})`, varg.length >= 5 && ensamV * 10 <= varg.length],
      [`björnjakter med strid: ${bjorn.length}, den som kallade var ensam i ${ensamB} (i snitt ${snitt(bjorn)} jägare i striden; utan strid ${bjornUtan.join(' ')})`, bjorn.length >= 3 && ensamB * 10 <= bjorn.length],
    ];
  },
};

SCENARIER.motkraft = {
  text: 'Steg 15.1.161: styret och tron står inte still. Ledaren bär missnöjet av det som gått dåligt medan hen styrt (döda av svält, kyla, vargar, rövare och farsoter, förlorade strider mot rövarna), och missnöjet drar legitimiteten (LED.wMiss). En bön i nöd som inte hjälpte gör tron svagare hos den som bad och de andra troende som delade nöden, och den vars tro blir för svag lämnar den (KULT.bonTapp, bonTvivel, lamna)',
  kor: () => {
    // ledaren och svälten
    const by = () => {
      const s = SIM.createState(11, START); klockan(s, 11);
      for (const [x, a] of [['m', 33], ['k', 29], ['m', 26], ['k', 31], ['m', 40]] as const) nyInvanare(s, x, a);
      const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), l = vuxna[0]!;
      (l.tek ??= {}).ledarskap = 1;
      for (const q of vuxna) if (q !== l) SIM.getRel(s, l, q).op = 40;
      styreTimme(s);
      return { s, l, vuxna };
    };
    const a = by(), leg0 = SIM.legitimitet(a.s).v;
    const offer = a.vuxna.filter(q => q !== a.l).slice(0, 2);
    for (const q of offer) SIM.die(a.s, q, 'svalt');
    for (const q of SIM.living(a.s)) q.hunger = 0.05; SIM.missnojeTimme(a.s, 6); // de andra svälter några timmar
    const leg1 = SIM.legitimitet(a.s).v, miss = SIM.legitimitet(a.s).miss ?? 0;
    // de som dör av ålderdom ger inget missnöje
    const b = by(), legB0 = SIM.legitimitet(b.s).v;
    for (const q of b.vuxna.filter(q => q !== b.l).slice(0, 2)) SIM.die(b.s, q, 'alderdom');
    const legB1 = SIM.legitimitet(b.s).v;
    // tron och sjukdomen: den andliga ber för sitt sjuka barn, barnet dör, och tron tappar tilltro hos de troende i familjen
    const t = SIM.createState(5, START); klockan(t, 11);
    const vux = SIM.living(t).filter(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen), mor = vux[0]!;
    mor.andlig = 90; SIM.grunda(t, mor, 'drom');
    const tro = mor.tro!;
    const barn = nyInvanare(t, 'k', 6); barn.mother = mor.id;
    const far = vux.find(q => q !== mor)!; mor.partner = far.id; far.partner = mor.id; barn.father = far.id;
    for (const q of [far, ...vux.filter(q => q !== mor && q !== far)]) { q.tro = tro; q.troStyrka = 20; }
    const fore = SIM.living(t).filter(q => q.tro === tro).length;
    for (let i = 0; i < 3; i++) { // tre gånger: barnet blir sjukt, mor ber, och barnet dör
      const c = i ? nyInvanare(t, 'k', 6) : barn; c.mother = mor.id; c.father = far.id;
      mor.troStyrka = Math.max(mor.troStyrka ?? 0, SIM.KULT.nodTro); mor.bonNodD = undefined;
      mor.bonVan = { t: t.now, o: 'nara', vem: c.id, x: Math.floor(mor.x), y: Math.floor(mor.y) };
      SIM.die(t, c, 'sjukdom'); t.now += SIM.HOUR; SIM.kultTimme(t);
    }
    const efter = SIM.living(t).filter(q => q.tro === tro).length;
    return [
      [`ledaren tappar legitimitet när två svälter ihjäl och de andra svälter (${SIM.kortTal(leg0)} till ${SIM.kortTal(leg1)}, missnöjet ${SIM.kortTal(miss)})`, leg1 < leg0 - 0.05 && miss > 0],
      [`två som dör av ålderdom ger inget missnöje (${SIM.kortTal(legB0)} till ${SIM.kortTal(legB1)})`, Math.abs(legB1 - legB0) < 0.02],
      [`tron vars böner inte hjälpte under sjukdomen tappar troende (${fore} till ${efter}, ${t.stat?.tro_lamnade ?? 0} lämnade)`, efter < fore && (t.stat?.tro_lamnade ?? 0) > 0],
      [`den som bad tror svagare (${SIM.kortTal(mor.troStyrka ?? 0)})`, (mor.troStyrka ?? 0) < SIM.KULT.nodTro],
    ];
  },
};
