// Scenarier för fas 15, grupp 41 (steg 15.3.7–15.3.13).
import * as SIM from '../../sim';
import { BEAT, START } from '../kor';
import { SCENARIER, klockan, medBank, nyInvanare, setFood, testBy } from './hjalp';
import { begravHela, medTro } from './kultur';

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

// fas 13:s saker i handeln (steg 15.3.11)
const slump = (frö: number) => () => { frö = (frö + 0x6D2B79F5) | 0; let t = Math.imul(frö ^ (frö >>> 15), 1 | frö); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
SCENARIER.nyavaror = {
  text: 'Steg 15.3.11: läder, stövlar, färgade plagg, cider i en stor kruka och surkål är rader i HANDLARVAROR och har pris i en varugrupp; en by som kan göra dem skickar dem med sin handlare, en by utan teknikerna inte, plagget har sin färg och krukan är full, och färgen och cidern räknas i värdet och följer med i bytet',
  kor: () => {
    const nya = ['lader', 'stovlar_lader', 'skjorta_lintyg', 'tunika_lintyg', 'sjal_ylle', 'lerkruka_stor', 'surkal'];
    const rader = nya.every(k => SIM.HANDLARVAROR.some(v => v.k === k)), grupper = nya.every(k => SIM.gruppAv(k));
    const s = SIM.cloneState(testBy(10)), vl = s.varld!, r = vl.rader!.find(x => x.nr !== vl.huvud && SIM.lever(vl, x))!;
    const sett = new Set<string>(), fel: string[] = []; let farg = 0, cider = 0;
    const kan = ['garvning', 'fargning', 'bryggkar', 'syrning', 'skinnklader', 'vavstol', 'kruka'];
    for (let i = 0; i < 400; i++) {
      const rr = { ...r, tek: [...new Set([...r.tek, ...kan])], varor: undefined, hus: undefined, tal: { ...r.tal, rikedom: 1e5, silver: 50 } } as SIM.VarldRad;
      for (const w of SIM.packaRad(rr, slump(i + 1), () => 1e5).varor) {
        if (!nya.includes(w.k)) continue;
        sett.add(w.k);
        if (/lintyg|ylle/.test(w.k)) { if (w.farg && SIM.FARG_LIST.includes(w.farg as SIM.FargId)) farg++; else fel.push(`${w.k} utan färg`); }
        if (w.k === 'lerkruka_stor') { if (w.inne?.v === 'cider' && w.inne.n === SIM.karRymmer({ k: w.k } as SIM.Ting)) cider++; else fel.push('krukan är inte full av cider'); }
      }
    }
    let utan = 0;
    for (let i = 0; i < 200; i++) {
      const rr = { ...r, tek: r.tek.filter(t => !kan.includes(t)), varor: undefined, hus: undefined, tal: { ...r.tal, rikedom: 1e5, silver: 50 } } as SIM.VarldRad;
      utan += SIM.packaRad(rr, slump(i + 1), () => 1e5).varor.filter(w => nya.includes(w.k)).length;
    }
    // värdet: den färgade tunikan och den fulla krukan är värda mer än utan
    const tom = SIM.vardeOf({ k: 'lerkruka_stor', n: 1 }), full = SIM.vardeOf({ k: 'lerkruka_stor', n: 1, inne: { v: 'cider', n: 4 } });
    const vit = SIM.vardeOf({ k: 'tunika_lintyg', n: 1 }), bla = SIM.vardeOf({ k: 'tunika_lintyg', n: 1, farg: 'blatt' });
    // bytet: en bybo köper en blå tunika och en kruka cider av handlaren och får dem som de var, och säljer dem tillbaka
    const b = SIM.createState(6, START); SIM.handlarFram(b, (SIM.handlarKlan(b) ?? SIM.handlarKlan(b, true))!.klan.rad!);
    for (let i = 0; i < 60 && !b.handlare; i++) SIM.step(b, BEAT);
    const h = b.handlare, p = SIM.living(b).find(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen)!;
    let kopt = false, salt = false;
    if (h) {
      SIM.put(b, 'silver', 2000, { [p.id]: 2000 });
      const varor = [{ k: 'tunika_lintyg', n: 1, q: 2, farg: 'blatt' }, { k: 'lerkruka_stor', n: 1, q: 2, inne: { v: 'cider' as SIM.VatskaId, n: 4 } }];
      const sarskilda = () => h.varor.filter(w => w.farg === 'blatt' || w.inne?.v === 'cider').length;
      h.varor.push(...varor.map(w => ({ ...w, inne: w.inne && { ...w.inne } })));
      const fore = sarskilda();
      SIM.genomfor(b, SIM.personPart(b, p, true), SIM.handlarPart(b, h), varor, [{ k: 'silver', n: 300 }], 'handel'); // p får varorna och ger silvret
      const tun = SIM.tingOf(b).find(t => t.agare === p.id && t.k === 'tunika_lintyg' && t.farg === 'blatt'), kr = SIM.tingOf(b).find(t => t.agare === p.id && t.k === 'lerkruka_stor' && t.inne?.v === 'cider' && t.inne.n === 4);
      kopt = !!tun && !!kr && sarskilda() === fore - 2;
      if (tun && kr) {
        SIM.genomfor(b, SIM.handlarPart(b, h), SIM.personPart(b, p, true), [{ k: tun.k, n: 1, t: tun }, { k: kr.k, n: 1, t: kr }], [{ k: 'silver', n: 1 }], 'handel');
        salt = sarskilda() === fore && !SIM.tingOf(b).includes(tun) && !SIM.tingOf(b).includes(kr);
      }
    }
    const f = (x: number) => x.toFixed(1);
    return [
      [`raderna finns i HANDLARVAROR (${rader}) och har en varugrupp, så att grannbyarna har ett pris (${grupper})`, rader && grupper],
      [`en by som kan göra dem skickar alla med sin handlare (${[...sett].join(', ')})`, sett.size === nya.length],
      [`plaggen har en färg (${farg}) och krukan är full av cider (${cider})${fel.length ? `: ${fel.slice(0, 3).join(', ')}` : ''}`, farg > 0 && cider > 0 && !fel.length],
      [`en by utan teknikerna skickar inga (${utan})`, utan === 0],
      [`den fulla krukan är värd mer än den tomma (${f(full)} mot ${f(tom)}) och den blå tunikan mer än den ofärgade (${f(bla)} mot ${f(vit)})`, full > tom && bla > vit],
      [`den som köper den blå tunikan och krukan med cider får dem som de var (${kopt})`, kopt],
      [`och handlaren som köper dem tillbaka har dem så (${salt})`, salt],
    ];
  },
};

// kläderna i graven (steg 15.3.12)
SCENARIER.gravklader = {
  text: 'Steg 15.3.12: stövlarna och plaggen av lin och ylle, de som kan färgas, har gravgava i SAKER (plagg av skinn inte), så att den döda i en tro med budet Gravgåvor kan få sina bästa kläder med sig: den färgade tunikan följer med i graven och behåller sin färg, också när den tas ur graven',
  kor: () => {
    const sak = (k: string) => !!SIM.SAKER[k]?.gravgava;
    const kolumn = sak('stovlar_lader') && ['tunika_lintyg', 'skjorta_ylle', 'mantel_ylle', 'kappa_ylle', 'sjal_ylle'].every(sak) && !sak('mantel_vargskinn') && !sak('rock_vargskinn');
    const { s, v, tr } = medTro(6, 3);
    tr.bud = [{ id: 'gravgava', t: s.now }];
    klockan(s, 10); setFood(s, 200);
    const d = v.find(p => SIM.ageOf(p, s.now) >= 20)!, p = v.find(q => q !== d)!;
    for (const t of SIM.tingOf(s).filter(t => t.bar === d.id)) t.bar = undefined;
    const tun = SIM.newTing(s, 'tunika_ylle', 1, d.id); tun.bar = d.id; tun.farg = 'rott';
    const kniv = SIM.newTing(s, 'kniv', 1, d.id); kniv.bar = d.id;
    const g = begravHela(s, p, d).g!;
    const iGraven = g.saker?.find(a => a.k === 'tunika_ylle');
    // graven växer igen: tunikan blir byns på rutan, fortfarande röd
    g.t = s.now - 200 * SIM.DAY; g.lagad = undefined; SIM.gravDygn(s);
    const kvar = SIM.tingOf(s).find(t => t.k === 'tunika_ylle' && t.agare === SIM.BYN);
    return [
      [`stövlarna och plaggen av lin och ylle har gravgava, plagg av skinn inte (${kolumn})`, kolumn],
      [`den röda tunikan följer den döda i graven framför kniven (${iGraven ? `${iGraven.k}, ${iGraven.farg}` : g.saker?.map(a => a.k).join(', ') || 'inget'})`, !!iGraven && iGraven.farg === 'rott'],
      [`när graven tas bort ligger den kvar och är fortfarande röd (${kvar?.farg ?? 'ingen'})`, kvar?.farg === 'rott'],
    ];
  },
};

// rövarna och affärerna (steg 15.3.13)
SCENARIER.rovaraffar = {
  text: 'Steg 15.3.13: varubordet i en affär är en plats bland de andra som rövarna väljer mellan efter värdet, som förrådet och gravarna: de väljer ett rikt varubord framför en fattig hög i förrådet och en fattig grav, tar järnet där och lämnar graven. Företaget har ingen kassa: ägarens silver ligger i förrådet, och är det värt mer än varubordet går rövaren dit (steg 16.1.70)',
  kor: () => {
    const s = SIM.createState(4, START); for (let i = 0; i < 12; i++) SIM.step(s, 300);
    s.stackar = []; s.ting = (s.ting ?? []).filter(t => t.bar !== undefined || t.hos !== undefined);
    const bord = medBank(s, 'varubord'), ag = SIM.living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!;
    s.stackar.push({ k: 'jarn', n: 10, c: 1, x: bord.x, y: bord.y, ag: { [ag.id]: 10 } });
    const p0 = SIM.living(s)[0], fattig = { x: Math.floor(p0.x) - 2, y: Math.floor(p0.y), t: s.now, vem: 9002, namn: 'Fattig', stil: 'jord', saker: [{ k: 'rolleka', n: 1, c: 1, t: s.now }] } as SIM.Grav;
    const z = SIM.zonesOf(s)[0]; s.stackar.push({ k: 'rep', n: 2, c: 1, x: z.x, y: z.y }); // en fattig hög i förrådet
    s.gravar = [fattig]; SIM.touch(s);
    SIM.skickaRovare(s, 2);
    const f = s.rovare!;
    const sover = () => { for (const p of SIM.living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: 'prov' }; };
    const bx = bord.x + (bord.rot ? 0.5 : 1), by = bord.y + (bord.rot ? 1 : 0.5);
    let valtBord = false;
    for (let i = 0; i < 1500 && s.rovare; i++) { sover(); SIM.step(s, 2); if (s.rovare && SIM.rovarna(s, f).some(r => r.gast?.plats && Math.hypot(r.gast.plats.x - bx, r.gast.plats.y - by) < 0.01)) valtBord = true; }
    const kvar = s.stackar.filter(a => a.k === 'jarn' && a.x === bord.x && a.y === bord.y).reduce((n, a) => n + a.n, 0);
    // ägarens silver ligger i förrådet, inte i någon kassa (steg 16.1.70): är det värt mer än varubordet går rövaren dit
    const s2 = SIM.createState(4, START); for (let i = 0; i < 12; i++) SIM.step(s2, 300);
    s2.stackar = []; s2.ting = (s2.ting ?? []).filter(t => t.bar !== undefined || t.hos !== undefined); s2.gravar = [];
    const bord2 = medBank(s2, 'varubord'), ag2 = SIM.living(s2).find(p => SIM.ageOf(p, s2.now) >= SIM.ALDER.vuxen)!;
    s2.stackar.push({ k: 'rep', n: 2, c: 1, x: bord2.x, y: bord2.y, ag: { [ag2.id]: 2 } }); // ett fattigt varubord
    const z2 = SIM.zonesOf(s2)[0]; s2.stackar.push({ k: 'silver', n: 60, c: 1, x: z2.x, y: z2.y, ag: { [ag2.id]: 60 } }); // ägarens silver i förrådet
    SIM.touch(s2); SIM.skickaRovare(s2, 2);
    const f2 = s2.rovare!, zx = z2.x + z2.w / 2, zy = z2.y + z2.h / 2, b2x = bord2.x + (bord2.rot ? 0.5 : 1), b2y = bord2.y + (bord2.rot ? 1 : 0.5);
    let valtForrad = false, valtBord2 = false;
    for (let i = 0; i < 1500 && s2.rovare && !valtForrad; i++) {
      for (const p of SIM.living(s2)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s2.now + SIM.HOUR, carry: 0, why: 'prov' };
      SIM.step(s2, 2);
      for (const r of s2.rovare ? SIM.rovarna(s2, f2) : []) { const pl = r.gast?.plats; if (pl && Math.hypot(pl.x - zx, pl.y - zy) < 0.01) valtForrad = true; if (pl && Math.hypot(pl.x - b2x, pl.y - b2y) < 0.01) valtBord2 = true; }
    }
    return [
      [`rövarna väljer varubordet som plats att plundra (${valtBord})`, valtBord],
      [`med ägarens silver i förrådet, värt mer än varubordet, går rövaren till förrådet (${valtForrad}, varubordet ${valtBord2})`, valtForrad && !valtBord2],
      [`rövarna tog järnet från varubordet (${JSON.stringify(f.tagit ?? {})}, ${kvar} av 10 kvar på bordet)`, (f.tagit?.jarn ?? 0) >= 1 && kvar < 10],
      ['och lämnade den fattiga graven', !!fattig.saker?.some(a => a.k === 'rolleka')],
    ];
  },
};
