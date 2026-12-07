// Scenarier för fas 15, grupp 11, andra omgången (resorna i världen, steg 15.1.85–15.1.95).
import * as SIM from '../../sim';
import { SCENARIER, testBy } from './hjalp';
import { paVagen, utanHandelser } from './fas15-11';

SCENARIER.samresa = {
  text: 'Steg 15.1.85 och 16.1.60: alla resor i ett system. En färd från en by i världen går som huvudbyns sällskap: ruta för ruta längs vägen i dagsljuset, i samma fart, och rastar på natten. Den kommer fram när gången når målet. En färd och ett sällskap från huvudbyn på samma väg går lika fort, står still på natten och kommer fram samtidigt. Fodret till packdjuren kommer ur byns förråd, högst det hö byn har',
  kor: () => {
    // den närmaste grannen minst ett dygn bort, så att resan har en natt på vägen (vägen till testbyns första granne kan vara några timmar)
    const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!, hb = SIM.byPlats(vl0, vl0.huvud!)!, mal = [...hb.grannar!].sort((a, b) => a.dygn - b.dygn).find(g => g.dygn >= 1) ?? hb.grannar![0]!;
    const malBy = SIM.varldPlatsNr(vl0, mal.nr)!.by!;
    const vuxna = SIM.living(s0).filter(q => SIM.ageOf(q, s0.now) >= 20 && SIM.ageOf(q, s0.now) < 50 && SIM.personFart(s0, q) === 1);
    const x = paVagen(s0, [vuxna[0]!.id, vuxna[1]!.id], mal.nr), s = x.s, vl = s.varld!;
    x.sl.pack = {}; x.sl.letaNasta = Infinity; // ingen last som bromsar och inget letande: det har bara sällskapet (steg 15.1.90)
    // en färd med ett bud från huvudbyns rad till samma by, på samma väg, som ger sig av samtidigt
    const f: SIM.RadFard = { id: 99999, fran: vl.huvud!, till: malBy, g: 'mat', n: 0, t0: s.now, t1: s.now + mal.dygn * SIM.DAY, besked: 'besked', gar: 'ut', vg: { ruta: x.sl.ruta, vag: { ...x.sl.vag! }, pos: 0, gang: 0 } };
    (vl.farder ??= []).push(f);
    const fart = { sl: SIM.sallskapFart(s, x.sl), f: SIM.fardFart(s) };
    let natt = 0, nattStill = true, slFram = 0, fFram = 0, fNatt = true;
    utanHandelser(() => {
      for (let m = 0; m < 20 * 24 * 6 && (!slFram || !fFram); m++) {
        // mitt i natten (världens timme räknas i efterhand) står båda still
        const p0 = x.sl.pos, q0 = f.vg?.pos, g0 = f.vg?.gang;
        x.sl.behov = { matt: 1, vatska: 1, ork: 1, fulla: 0, foder: 0 }; // mätta och utvilade: färdens behov kommer med packningen (15.1.86)
        s.now += 10 * SIM.MIN; SIM.resaBehov(s, 10 * SIM.MIN); SIM.varldTill(s, s.now);
        if (!SIM.isLight(s.now) && !SIM.isLight(s.now - 2 * SIM.HOUR)) { natt++; if (x.sl.pos !== p0 && x.sl.skede === 'ute') nattStill = false; if (f.gar === 'ut' && (f.vg?.pos !== q0 || f.vg?.gang !== g0)) fNatt = false; }
        if (!slFram && x.sl.skede !== 'ute') slFram = s.now;
        if (!fFram && f.gar !== 'ut') fFram = s.now;
      }
    });
    // steg 16.1.60: fodret till en handlare med packdjur kommer ur byns förråd. En by utan hö packar inget hö och får inte mer hem
    // än den hade, och en by med hö packar det och har mindre kvar (i en vinter utan bete på vägen)
    const ho = (utan: boolean, nr?: number) => {
      const y = SIM.cloneState(testBy(3)), yl = y.varld!;
      const r = yl.rader!.find(q => q.nr !== yl.huvud && SIM.lever(yl, q) && q.tal.folk >= 4 && (nr === undefined || q.nr === nr))!, g = SIM.gruppAv('torrgras')!;
      SIM.radVaror(r)[g] = utan ? 0 : 50 * SIM.grundvarde('torrgras');
      const har = () => Math.floor(SIM.radHar(r, g) / SIM.grundvarde('torrgras') + 1e-9), fore = har();
      const f: SIM.RadFard = { id: 99991, fran: r.nr, till: yl.huvud!, g: 'mat', n: 0, t0: y.now, t1: y.now + SIM.DAY, handlare: true, last: { varor: [], silver: 0, sort: 'vandrande', djur: 'hast' }, folk: ['A'] };
      (yl.farder ??= []).push(f); SIM.packaFard(y, yl, f, SIM.fardFart(y));
      const pack = f.pack?.torrgras ?? 0, efterPack = har();
      SIM.packaUr(r, f);
      return { nr: r.nr, fore, pack, efterPack, hem: har() };
    };
    // en by vars väg till huvudbyn går över mark utan bete, så att djuren behöver foder
    const ss = testBy(3), kand = ss.varld!.rader!.filter(q => q.nr !== ss.varld!.huvud && SIM.lever(ss.varld!, q) && q.tal.folk >= 4).map(q => q.nr);
    let medHo = ho(false, kand[0]);
    for (const nr of kand) { const x = ho(false, nr); if (x.pack > medHo.pack) medHo = x; } // den väg som behöver mest foder
    const utanHo = ho(true, medHo.nr);
    const dygn = (t: number) => ((t - s0.now) / SIM.DAY).toFixed(2), skillnad = Math.abs(slFram - fFram) / SIM.HOUR;
    return [
      [`samma fart: sällskapet ${fart.sl.toFixed(2)}, färden ${fart.f.toFixed(2)}`, Math.abs(fart.sl - fart.f) < 1e-9],
      [`båda står still på natten (${natt} nattbitar)`, natt > 0 && nattStill && fNatt],
      [`och kommer fram samtidigt (sällskapet ${dygn(slFram)}, färden ${dygn(fFram)} dygn; ${skillnad.toFixed(2)} timmar isär)`, slFram > 0 && fFram > 0 && skillnad <= 1],
      [`färden kom fram när gången nådde målet, och går nu hem (${f.gar})`, f.gar === 'hem' || !vl.farder!.includes(f)],
      [`en by utan hö packar inget hö (${utanHo.pack}) och har inte mer hö när packningen kommit hem (${utanHo.fore} → ${utanHo.hem})`, utanHo.pack === 0 && utanHo.hem <= utanHo.fore],
      [`en by med hö packar det (${medHo.pack}) och har mindre kvar (${medHo.fore} → ${medHo.efterPack})`, medHo.pack > 0 && medHo.efterPack < medHo.fore],
      [`färden står på sin ruta på kartan (${JSON.stringify(SIM.fardLage(vl, f, s.now, SIM.varldMark(s)!.w))})`, !f.gar || SIM.fardLage(vl, f, s.now, SIM.varldMark(s)!.w)?.x === (f.vg!.ruta! % SIM.varldMark(s)!.w)],
    ];
  },
};

SCENARIER.serlangs = {
  lang: true,
  text: 'Steg 15.1.91 (landmärkena): sällskapet ser landmärkena på och bredvid rutorna det går över, och de blir kunskap (och hemma ett rykte genom samtalen); en hemlig plats ses bara med en chans per tid efter den bästa spårarens färdighet',
  kor: () => {
    const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!, hb = SIM.byPlats(vl0, vl0.huvud!)!; let mal = hb.grannar![0]!.nr;
    const vuxna = SIM.living(s0).filter(q => SIM.ageOf(q, s0.now) >= 20 && SIM.ageOf(q, s0.now) < 50 && SIM.personFart(s0, q) === 1);
    const resa = (jakt: number, k = 0) => {
      const x = paVagen(s0, [vuxna[0]!.id, vuxna[1]!.id], mal), s = x.s, vl = s.varld!, v = SIM.varldMark(s)!, r = SIM.vagenRutor(s, x.sl);
      s.now += k * 3 * SIM.HOUR; // resan börjar vid olika tider
      for (let i = 0; i < k * 97; i++) SIM.rnd(s, 'resa'); // och med olika slumptal: resornas följd beror inte på tiden, så varje resa prövar chansen på nytt
      for (const p of x.folk) p.skill.jakt = jakt;
      x.sl.pack = {}; x.sl.letaNasta = Infinity;
      // en gömma bredvid vägen (hemlig), och landmärkena som ligger på eller bredvid den
      // mitt på vägen, eller vid den ruta närmast mitten där det finns plats för den på eller bredvid vägen (ingen i sällskapet lade den)
      const bredvid = (q: SIM.VarldPlats) => r.some(i => Math.max(Math.abs(i % v.w - q.x), Math.abs(Math.floor(i / v.w) - q.y)) <= 1);
      let g: SIM.VarldPlats | undefined;
      for (let d = 0; !g && d < r.length; d++) for (const j of [Math.floor(r.length / 2) + d, Math.floor(r.length / 2) - d]) {
        if (g || j <= 0 || j >= r.length - 1) continue;
        const q = SIM.laggGomma(s, { ...x.sl, medl: [], ruta: r[j] }, { skinn: 2 }, s.now);
        if (q && bredvid(q)) g = q; else if (q) vl.platser = vl.platser!.filter(p => p !== q);
      }
      const nara = new Set<number>();
      for (const i of r) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const p of SIM.varldPlatserPa(vl, i % v.w + dx, Math.floor(i / v.w) + dy)) if (p.k !== 'by' && p.k !== 'gomma') nara.add(p.nr);
      const visste = [...nara].filter(nr => (SIM.findL(x.folk[0]!, 'ort', nr)?.v ?? -1) >= SIM.O_KANT).length;
      utanHandelser(() => { for (let m = 0; m < 20 * 24 * 6 && x.sl.skede === 'ute'; m++) { x.sl.behov = { matt: 1, vatska: 1, ork: 1, fulla: 0, foder: 0 }; s.now += 10 * SIM.MIN; SIM.resaBehov(s, 10 * SIM.MIN); } });
      const vet = [...nara].filter(nr => (SIM.findL(x.folk[0]!, 'ort', nr)?.v ?? -1) >= SIM.O_KANT).length;
      return { nara: nara.size, visste, vet, gomma: !!g && (SIM.findL(x.folk[0]!, 'ort', g.nr)?.v ?? -1) >= SIM.O_KANT, skede: x.sl.skede };
    };
    // grannen dit vägen går förbi landmärken som resenärerna inte redan vet om (testbyarna ändras med facit, och vägen till den
    // första grannen kan sakna dem eller bara ha sådana de redan känner)
    for (const g of hb.grannar!) { mal = g.nr; const r0 = resa(0); if (r0.nara > r0.visste) break; }
    // att se det hemliga är en chans per tid: 32 resor med spåraren och 32 utan (gömman ligger nära vägen bara en kort stund)
    const med = Array.from({ length: 32 }, (_, k) => resa(20, k)), sparare = med[0]!, utan8 = Array.from({ length: 32 }, (_, k) => resa(0, k));
    const sag = med.filter(x => x.gomma).length, sagUtan = utan8.filter(x => x.gomma).length;
    return [
      [`resenärerna vet var landmärkena längs vägen ligger (${sparare.vet} av ${sparare.nara}, förut ${sparare.visste}; ${sparare.skede})`, sparare.nara > 0 && sparare.vet === sparare.nara && sparare.vet > sparare.visste],
      [`den bästa spåraren fick syn på gömman bredvid vägen (${sag} av 32 resor)`, sag > 0],
      [`utan spårare syns den inte (${sagUtan} av 32)`, sagUtan === 0],
    ];
  },
};
