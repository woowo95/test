// Sjukdomarna (steg 9.5.1–9.5.2): registret SJUKDOMAR och sjukdomen mot motståndet
import { createState, living, DAY, type Person } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, kor, korHogst, vardPa } from './hjalp';

SCENARIER.sjukdom = {
  text: 'Steg 9.5.1–9.5.2 och 10.10.12: varje sjukdom är en rad i SJUKDOMAR med orsak, smitta, inkubation, längd, stadier, följder, vård, dödlighet per ålder (barn under fem som små barn, steg 15.1.196) och immunitet. Sjukdomen och motståndet växer båda; vinner sjukdomen dör man av den, annars blir man frisk, och immun efter mässlingen och kopporna. Den som förlorar mot förkylningen får lunginflammation i stället för att dö',
  kor: () => {
    const { SJUKDOMAR, SJUK_IDS, insjukna, sjukSteg, isSick, sjukText } = SIM;
    const s = createState(3, START), s0 = s, mall = living(s).find(p => SIM.ageOf(p, s.now) >= 20 && SIM.ageOf(p, s.now) < 40)!;
    const ratt = SJUK_IDS.length === 8 && SJUK_IDS.every(k => { const d = SJUKDOMAR[k]; return d.namn && d.orsak.length && d.inkubation[1] >= d.inkubation[0] && d.langd[1] >= d.langd[0] && d.stadier.length && d.vard.length && 'barn' in d.dod; });
    // en person av en viss ålder, mätt, varm och utvilad, som går igenom sjukdomen: sover en tredjedel av dygnet, annars vilar hen
    // naring: näringsvärdena (steg 15.1.107), annars alla fulla
    const prov = (k: SIM.SjukId, alder: number, n: number, naring?: Partial<Record<SIM.Naring, number>>, b?: SIM.State, sammaAlder = false) => { // sammaAlder: hen åldras inte under sjukdomen (ett dygn är ett år), och var och en insjuknar vid en annan tid på dygnet
      const s = b ?? s0;
      let dog = 0, frisk = 0, dygn = 0;
      for (let i = 0; i < n; i++) {
        const nv = { ...Object.fromEntries(SIM.NARINGAR.map(x => [x, 1])), ...naring } as Record<SIM.Naring, number>;
        const p: Person = { ...mall, id: 9000 + i, born: s.now - alder * DAY, sjuk: undefined, immun: undefined, rngs: undefined, naring: nv, hunger: SIM.mattnad(nv), warm: 1 };
        const t0 = s.now;
        insjukna(s, p, k);
        let tid = 0;
        while (p.sjuk && tid < 40 * DAY) { s.now += 600e3; tid += 600e3; if (sammaAlder) p.born = s.now - alder * DAY; if (sjukSteg(s, p, 600, (tid / 3600e3 + (sammaAlder ? i * 7 : 0)) % 24 < 8, false)) { dog++; break; } }
        if (!p.sjuk && !(dog > 0 && i === dog - 1)) { frisk++; dygn += (s.now - t0) / DAY; }
        s.now = t0;
      }
      return { dog: dog / n, frisk, dygn: frisk ? dygn / frisk : 0 };
    };
    // förkylningen blir lunginflammation för den som förlorar (steg 10.10.12): förkylda som fryser och arbetar utan att sova, mot
    // lika många som vilar varma
    const forlorar = (fryser: boolean, n: number) => {
      let lung = 0, dodFork = 0;
      for (let i = 0; i < n; i++) {
        const p: Person = { ...mall, id: 9500 + i, born: s.now - 30 * DAY, sjuk: undefined, immun: undefined, hunger: 1, warm: fryser ? 0 : 1 };
        const t0 = s.now;
        insjukna(s, p, 'forkylning');
        let tid = 0;
        while (p.sjuk?.k === 'forkylning' && tid < 20 * DAY) { s.now += 600e3; tid += 600e3; if (sjukSteg(s, p, 600, !fryser && (tid / 3600e3) % 24 < 8, fryser) === 'forkylning') dodFork++; }
        if (p.sjuk?.k === 'lunginflammation') lung++;
        s.now = t0;
      }
      return { lung, dodFork };
    };
    const kall = forlorar(true, 40), varm = forlorar(false, 40);
    const lungNotis = (s.notiser?.lista ?? []).some(n => n.id === 'sjuk' && n.rader.some(r => r.includes('lunginflammation efter en förkylning')));
    const fork = prov('forkylning', 30, 40), koppVux = prov('koppor', 30, 60), lungGam = prov('lunginflammation', 70, 60), lungVux = prov('lunginflammation', 30, 60);
    // motståndet följer protein och vitaminer, inte mättnaden (steg 15.1.107)
    const lika = SIM.cloneState(s); // samma slump för den mätta och den hungriga
    const lungMatt = prov('lunginflammation', 30, 300, undefined, SIM.cloneState(lika)), lungUtan = prov('lunginflammation', 30, 300, { protein: 0 });
    const lungHungrig = prov('lunginflammation', 30, 300, { energi: 0.05, fett: 0.05, mineral: 0.05, protein: 0.2, vitamin: 0.2 }, SIM.cloneState(lika));
    // barnens svaghet räknas på ett ställe (steg 15.1.196): 300 välnärda tvååringar dör i tabellens andel
    const barnen = SJUK_IDS.filter(k => !SJUKDOMAR[k].blir).map(k => ({ k, vill: SJUKDOMAR[k].dod.barn, fick: prov(k, 2, 300, undefined, SIM.cloneState(lika), true).dog }));
    // inkubationen döljer sjukdomen, och stadiet står i kortet
    const q: Person = { ...mall, id: 9999, sjuk: undefined, immun: undefined };
    insjukna(s, q, 'massling');
    const dold = !isSick(q, s.now) && isSick(q, q.sjuk!.tecken + 1);
    const text = sjukText(q).startsWith('Mässlingen');
    // immun efter mässlingen: blir inte sjuk igen
    q.sjuk = undefined; q.immun = { massling: 1 };
    const immun = !insjukna(s, q, 'massling');
    // notisen slutar inte på ett adjektiv (steg 16.1.25): varje stadium har en verbfras, och förkylningens första stadium ger "och är snuvig"
    const fraser = SJUK_IDS.flatMap(k => SJUKDOMAR[k].stadier.map(st => st.fras)), forkTxt = (() => { const r = { ...mall, sjuk: { k: 'forkylning', grad: 0, tecken: 0 } } as unknown as SIM.Person; return `${r.name} har insjuknat i ${SJUKDOMAR.forkylning.bf}${SIM.symtomFras(r)}.`; })();
    const hf = SIM.husFalt('Rages vattensäckar'), hf1 = SIM.husFalt('Förrådshus 2'), hf2 = SIM.husFalt('Hydda');
    return [
      [`notisen om en sjukdom slutar på en verbfras: ${forkTxt}`, fraser.every(f => /^(är|har|mår|hostar)\b/.test(f)) && / och är snuvig\.$/.test(forkTxt)],
      [`husets ord böjs efter namnet: ${hf.hus} är ${hf.klart} (${hf.det}, ${hf.sin}); ${hf1.hus} är ${hf1.klart}; ${hf2.hus} är ${hf2.klart}`, hf.klart === 'färdiga' && hf.det === 'dem' && hf.sin === 'sina' && hf1.klart === 'färdigt' && hf1.det === 'det' && hf2.klart === 'färdig' && hf2.det === 'den'],
      [`registret har åtta sjukdomar (bolmörtsförgiftningen sedan steg 15.6.2) med alla delar (${SJUK_IDS.join(', ')})`, ratt],
      [`en frisk vuxen blir frisk från förkylningen och dör inte (${fork.frisk} av 40 friska, i snitt ${fork.dygn.toFixed(1)} dygn, ${Math.round(fork.dog * 100)} % döda)`, fork.dog === 0 && fork.frisk === 40 && fork.dygn > 1 && fork.dygn < 4],
      [`kopporna dödar ungefär var tredje vuxen, färre när hen vilar (${Math.round(koppVux.dog * 100)} %)`, koppVux.dog > 0.05 && koppVux.dog < 0.45],
      [`lunginflammationen dödar fler gamla än vuxna (${Math.round(lungGam.dog * 100)} % mot ${Math.round(lungVux.dog * 100)} %)`, lungGam.dog > lungVux.dog],
      [`en mätt och vilad vuxen dör i lunginflammation i ungefär 2 % av fallen (${(lungMatt.dog * 100).toFixed(1)} %)`, lungMatt.dog < 0.06],
      [`samma vuxen utan protein dör oftare (${(lungUtan.dog * 100).toFixed(1)} %)`, lungUtan.dog > lungMatt.dog + 0.05],
      [`hungern spelar ingen roll när protein och vitaminer är minst 0,2 (${(lungHungrig.dog * 100).toFixed(1)} % mot ${(lungMatt.dog * 100).toFixed(1)} %)`, lungHungrig.dog === lungMatt.dog],
      [`av 40 förkylda som fryser och arbetar får en del lunginflammation (${kall.lung}), av 40 som vilar varma ingen (${varm.lung}), och ingen dör av förkylning (${kall.dodFork + varm.dodFork})`, kall.lung > 0 && kall.lung < 40 && varm.lung === 0 && kall.dodFork + varm.dodFork === 0],
      [`notisen säger att hen fått lunginflammation efter förkylningen (${lungNotis ? 'ja' : 'nej'})`, lungNotis],
      ...barnen.map(b => [`300 välnärda tvååringar dör i ${SJUKDOMAR[b.k].namn.toLowerCase()} i tabellens andel ± 5 procentenheter (${(b.fick * 100).toFixed(1)} % mot ${Math.round(b.vill * 100)} %)`, Math.abs(b.fick - b.vill) <= 0.05] as [string, boolean]),
      ['inkubationen döljer sjukdomen, och kortet säger stadiet', dold && text],
      ['den som haft mässlingen blir inte sjuk i den igen', immun],
    ];
  },
};

SCENARIER.smitta = {
  lang: true,
  text: 'Steg 9.5.3: varje timme prövas de som står bredvid en sjuk, är i samma rum eller sitter vid samma eld med sjukdomens smitta. Inkubationen döljer sjukdomen så att den hinner spridas, den som är immun smittas inte, och det som inte smittar sprids inte',
  kor: () => {
    const { insjukna } = SIM;
    // en by där en vuxen får mässlingen; en annan är immun. Byn följs i två dygn (två år i spelet)
    const s = createState(5, START), folk = living(s), [p, imm] = folk.filter(q => SIM.ageOf(q, s.now) >= 18);
    imm.immun = { massling: 1 };
    insjukna(s, p, 'massling');
    let doldSmittad = 0;
    kor(s, 48, () => { for (const q of living(s)) if (q.sjuk?.av !== undefined && !SIM.isSick(q, s.now)) doldSmittad = Math.max(doldSmittad, 1); });
    const smittade = Number(s.stat?.smittad_massling ?? 0);
    const immunFri = imm.sjuk?.k !== 'massling';
    // matförgiftningen smittar inte
    const m = createState(5, START), [mp] = living(m).filter(q => SIM.ageOf(q, m.now) >= 18);
    insjukna(m, mp, 'matforgiftning');
    kor(m, 24);
    const ingen = (m.stat?.smittad_matforgiftning ?? 0) === 0;
    return [
      [`mässlingen sprids i byn (${smittade} smittade, ${folk.length} i byn från början)`, smittade >= 2],
      ['den som smittats har först inga tecken (inkubationen)', doldSmittad > 0],
      ['den som är immun smittas inte', immunFri],
      ['matförgiftningen smittar inte', ingen],
    ];
  },
};
// kör byn h timmar, med fn efter varje timme

SCENARIER.sjukfoljd = {
  text: 'Steg 9.5.4: febern sänker medvetandet, hostan orken och diarrén ökar törsten; den sjuke vilar när tecknen är tydliga och lägger sig med hög feber; kortet säger stadiet, notiserna följer insjuknandet, när det blir sämre och när hen blir frisk, och kopporna lämnar ärr. Steg 16.3.110: det sjukdomen lämnar står i radens fält efter',
  kor: () => {
    const { insjukna, sjukSteg, medvetande, torstDelar, sjukOrkar, ligger } = SIM;
    const s = createState(3, START), [p] = living(s).filter(q => SIM.ageOf(q, s.now) >= 20);
    const med0 = medvetande(p), torst0 = torstDelar(p).takt, ork0 = sjukOrkar(p, s.now);
    // lunginflammation: feber och hosta. Tecknen kommer, och sjukdomen förs fram till mitten
    insjukna(s, p, 'lunginflammation');
    s.now = p.sjuk!.tecken + 1; sjukSteg(s, p, 1, false, false); p.sjuk!.grad = 0.6;
    const med1 = medvetande(p), ork1 = sjukOrkar(p, s.now), lagg = ligger(p, s.now);
    p.sjuk = undefined;
    // magsjuka: diarré
    insjukna(s, p, 'magsjuka'); s.now = p.sjuk!.tecken + 1; sjukSteg(s, p, 1, false, false); p.sjuk!.grad = 0.6;
    const torst1 = torstDelar(p).takt;
    p.sjuk = undefined;
    const notiser = (s.notiser?.lista ?? []).filter(n => n.id === 'sjuk' || n.id === 'smitta').reduce((a, n) => a + n.n, 0); // raderna: notiser av samma slag slås ihop
    // kopporna: den som blir frisk får ärr
    const q = living(s).filter(x => x !== p && SIM.ageOf(x, s.now) >= 20)[0];
    insjukna(s, q, 'koppor'); s.now = q.sjuk!.tecken + 1; sjukSteg(s, q, 1, false, false); q.sjuk!.mot = 0.999; q.sjuk!.grad = 0;
    sjukSteg(s, q, 3600, true, false);
    const arr = !q.sjuk && !!q.arr?.some(a => a.d === 'huvud') && !!q.immun?.koppor;
    // följderna står på raden (steg 16.3.110): en annan rad med fältet efter lämnar sina ärr och sin förlorade del, och kopporna
    // med chansen 1 tar ett öga; utan fältet lämnar sjukdomen inget
    const { SJUKDOMAR } = SIM, frisk = (x: Person, k: 'massling' | 'koppor') => { x.immun = undefined; insjukna(s, x, k); s.now = x.sjuk!.tecken + 1; sjukSteg(s, x, 1, false, false); x.sjuk!.mot = 0.999; x.sjuk!.grad = 0; sjukSteg(s, x, 3600, true, false); };
    const u = p, v = p, w = q; // samma två vuxna som ovan: p har inga ärr, q har koppornas
    const mEfter = SJUKDOMAR.massling.efter, kEfter = SJUKDOMAR.koppor.efter!;
    let utan = false, annan = false, oga = false;
    try {
      const u0 = u.arr?.length ?? 0; frisk(u, 'massling'); utan = (u.arr?.length ?? 0) === u0 && !u.saknas?.length;
      SJUKDOMAR.massling.efter = { arr: [{ d: 'armV', n: 2 }], forlorar: { delar: ['handV'], andel: 1 } };
      frisk(v, 'massling'); annan = !!v.arr?.some(a => a.d === 'armV') && !!v.saknas?.includes('handV') && !v.arr?.some(a => a.d === 'huvud');
      SJUKDOMAR.koppor.efter = { ...kEfter, forlorar: { ...kEfter.forlorar!, andel: 1 } };
      w.saknas?.splice(0); const w0 = w.arr?.length ?? 0;
      frisk(w, 'koppor'); oga = !!w.saknas?.some(d => kEfter.forlorar!.delar.includes(d)) && (w.arr?.length ?? 0) > w0 && !!w.arr?.some(a => a.d === 'huvud');
    } finally { SJUKDOMAR.massling.efter = mEfter; SJUKDOMAR.koppor.efter = kEfter; }
    return [
      [`febern sänker medvetandet (${med0.toFixed(2)} → ${med1.toFixed(2)}) och hostan orken (${ork0.toFixed(2)} → ${ork1.toFixed(2)})`, med1 < med0 - 0.05 && ork1 < ork0],
      ['med hög feber lägger hen sig', lagg],
      [`diarrén ökar törsten (${torst0.toFixed(3)} → ${torst1.toFixed(3)} i timmen)`, torst1 > torst0 * 1.2],
      [`notiserna följer sjukdomen (${notiser})`, notiser >= 2],
      ['den som överlevt kopporna har ärr och är immun', arr],
      ['mässlingen utan fältet efter lämnar inga ärr', utan],
      ['en rad med fältet efter lämnar sina ärr och sin förlorade del (påhittad på mässlingen)', annan],
      ['kopporna med chansen 1 tar ett öga och lämnar ärr i ansiktet', oga],
    ];
  },
};

SCENARIER.epidemi = {
  lang: true,
  text: 'Steg 9.5.5: mässlingen och kopporna kommer bara utifrån, med handlare och främlingar (några procent per besök, mässlingen vanligast). Kopporna följs genom samma by med och utan kunskapen Smittan: den som kan den håller sig undan och lägger de sjuka för sig, så färre blir sjuka. Kunskapen lärs när flera i samma hus blir sjuka, och krönikan skriver om epidemin',
  kor: () => {
    const { insjukna, barSmitta } = SIM;
    // risken utifrån
    const r = createState(9, START); let bar = 0, mass = 0;
    for (let i = 0; i < 4000; i++) { const k = barSmitta(r); if (k) { bar++; if (k === 'massling') mass++; } }
    // samma byar utan och med kunskapen i två dygn (två år i spelet); sju byar, eftersom en by skiljer sig med en sjuk hit eller dit
    const kor1 = (vet: boolean, seed: number) => {
      const s = createState(seed, START);
      if (vet) for (const q of living(s)) SIM.learnK(q, 'smitta', 1, s.now);
      const [p] = living(s).filter(q => SIM.ageOf(q, s.now) >= 18);
      insjukna(s, p, 'koppor');
      // smittade räknas efter två dygn: efter sex har nästan alla i en liten by haft kopporna med eller utan kunskapen, och utan den
      // dör fler, så att färre finns kvar att smitta. Kunskapen syns i hur fort det sprids
      for (let i = 0; i < 2 * 24 * 12; i++) SIM.step(s, 300);
      return { s, smittade: Number(s.stat?.smittad_koppor ?? 0) };
    };
    const byar = (vet: boolean) => { const r = [21, 22, 23, 24, 25, 26, 27].map(seed => kor1(vet, seed)); return { r, smittade: r.reduce((a, x) => a + x.smittade, 0) }; };
    const utan = byar(false), med = byar(true);
    // byarna utan kunskapen fortsätter en efter en, högst fyra dygn till var, tills någon lärt sig Smittan eller krönikan skrivit om epidemin
    const larde = (s: SIM.State) => Number(s.stat?.larSmittan ?? 0), epidemi = (s: SIM.State) => (s.hist?.kronika ?? []).some(([, t, slag]) => slag === 'k_epidemiBorjar' && /kopporna/i.test(t));
    const klart = () => utan.r.some(x => larde(x.s) > 0 || epidemi(x.s));
    for (const x of utan.r) korHogst(x.s, 4 * 24, klart);
    const lart = utan.r.reduce((a, x) => a + larde(x.s), 0), skrivet = utan.r.some(x => epidemi(x.s));
    return [
      [`en handlare eller främling bär ibland en sjukdom (${(bar / 40).toFixed(1)} % av besöken, ${Math.round(mass / Math.max(1, bar) * 100)} % mässlingen)`, bar > 40 && bar < 250 && mass > bar / 2],
      [`med kunskapen Smittan blir färre sjuka de två första dygnen (${med.smittade} mot ${utan.smittade} utan, sju byar)`, med.smittade < utan.smittade],
      [`utan kunskapen lär sig byn den när flera i samma hus blir sjuka, eller krönikan skriver om epidemin (lärde ${lart}, epidemin ${skrivet ? 'ja' : 'nej'})`, lart > 0 || skrivet],
    ];
  },
};

SCENARIER.lakekonst = {
  text: 'Steg 9.5.7: Läkekonst är en färdighet som växer när man vårdar en skadad, och den skicklige håller ett rengjort sår rent längre. En äldre sparning får färdigheten med noll',
  kor: () => {
    const s = createState(4, START), [p, q] = living(s).filter(x => SIM.ageOf(x, s.now) >= 20);
    const iReg = SIM.SKILLS.includes('lakekonst') && SIM.SKILL_NAMES.lakekonst === 'Läkekonst';
    const fore = p.skill.lakekonst;
    const sar = (inf: number): SIM.Skada => ({ d: 'armV' as SIM.Kroppsdel, k: 'skarsar' as SIM.SkadaTyp, g: 0.5, b: 0, inf });
    q.x = p.x; q.y = p.y;
    q.skador = [sar(0.1)];
    vardPa(s, p, q, false);
    const ren0 = (q.skador[0].ren ?? s.now) - s.now, efter = p.skill.lakekonst, vaxte = efter > fore;
    p.skill.lakekonst = 16; q.skador = [sar(0.1)];
    vardPa(s, p, q, false);
    const ren1 = (q.skador[0].ren ?? s.now) - s.now;
    // en äldre sparning utan färdigheten
    const g = SIM.cloneState(s); g.v = 25; for (const x of g.people) delete (x.skill as Partial<Record<string, number>>).lakekonst; // sparad före uppgradering 26
    const m = SIM.migrate(JSON.parse(SIM.serialize(g)));
    const noll = m.people.every(x => x.skill.lakekonst === 0);
    return [
      ['Läkekonst finns i registret över färdigheter', iReg],
      [`den som vårdar får mer läkekonst (${fore.toFixed(2)} → ${efter.toFixed(2)})`, vaxte],
      [`den skicklige håller såret rent längre (${(ren0 / 3600e3).toFixed(1)} mot ${(ren1 / 3600e3).toFixed(1)} timmar)`, ren1 > ren0],
      ['en äldre sparning får läkekonsten med noll', noll],
    ];
  },
};

SCENARIER.vardratt = {
  text: 'Steg 9.5.9 och 16.3.112: rätten till vård. Vårdaren väljer i en by med två skadade släktingen först under Självförsörjning och den svårast skadade under Sammanhållning. Vid Sammanhållning vårdas alla lika, vid Självförsörjning vårdar släkten sina egna först, vid Envälde går ledaren och hens släkt före, och vid Ättens växt barnen',
  kor: () => {
    const { vardRatt } = SIM;
    const s = createState(6, START), p = living(s).find(x => SIM.ageOf(x, s.now) >= 20)!;
    // en främling, en syster och ett barn (påhittade, bara för räkningen)
    const frammande: Person = { ...p, id: 99990, mother: -1, father: -2, partner: undefined, born: s.now - 30 * DAY };
    const syster: Person = { ...frammande, id: 99991, mother: p.mother ?? -5 };
    if (p.mother === undefined) p.mother = -5;
    const barn: Person = { ...frammande, id: 99992, born: s.now - 5 * DAY };
    const sed = (k: SIM.Sed, v: number) => { for (const x of SIM.SED_LIST) s.seder.v[x] = 0; s.seder.v[k] = v; };
    sed('gemenskap', 1); const lika = vardRatt(s, p, frammande) === 1 && vardRatt(s, p, syster) === 1;
    sed('gemenskap', -1); const egen = vardRatt(s, p, syster) > vardRatt(s, p, frammande);
    sed('barn', 1); const barnFore = vardRatt(s, p, barn) > vardRatt(s, p, frammande);
    // en ledare som inte är släkt med den som vårdar
    const l = living(s).find(x => x !== p && SIM.ageOf(x, s.now) >= 20)!;
    s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Hövding', fran: s.now }], oppna: ['rang'], ledare: l.id, sedan: s.now, titel: 'Hövding', satt: 1 };
    sed('rang', 1); const ledareFore = vardRatt(s, p, l) > vardRatt(s, p, frammande);
    // Vårdordningen (steg 15.4.6): kämpen är den vars sår kom ur en strid för byn, ett fält på dödsorsaken (kampe i DODSORSAKER, steg 16.3.111)
    sed('gemenskap', 1); s.styre.pabud = { vard_kampe: 1 }; s.styre.andel = 1;
    const sarad = (o: SIM.Dodsorsak): Person => ({ ...frammande, skador: [{ d: 'armV', k: 'skarsar', g: 0.3, b: 0, o }] });
    const kampar = (['rovare', 'varg', 'bjorn'] as const).map(o => vardRatt(s, p, sarad(o))), olycka = vardRatt(s, p, sarad('olycka'));
    const kampeFore = kampar.every(x => x > olycka) && Object.values(SIM.DODSORSAKER).filter(d => d.kampe).length === 3;
    // valet i en by (steg 16.3.112, fynd 6F10): två skadade lika långt från vårdaren, en släkting med ett litet blödande sår och
    // mycket tid kvar, och en annan som blöder mer och har en halvtimme kvar till förblödningen. Vårdaren väljer med vardVal, så
    // avståndet, brådskan och rätten vägs ihop
    const b = createState(7, START), vuxna = living(b).filter(x => SIM.ageOf(x, b.now) >= SIM.ALDER.vuxen);
    const ar = (x: Person, y: Person) => x.partner === y.id || SIM.isParent(x, y) || SIM.isParent(y, x) || (x.mother !== undefined && x.mother === y.mother);
    const g = vuxna.find(x => vuxna.some(y => y !== x && ar(x, y)) && vuxna.some(y => y !== x && !ar(x, y)))!;
    const slakting = vuxna.find(y => y !== g && ar(g, y))!, annan = vuxna.find(y => y !== g && !ar(g, y))!;
    slakting.x = g.x + 4; slakting.y = g.y; slakting.skador = [{ d: 'armV', k: 'skarsar', g: 0.2, b: 1 }];
    annan.x = g.x - 4; annan.y = g.y; annan.skador = [{ d: 'bal', k: 'sticksar', g: 0.6, b: 1 }];
    annan.blod = SIM.HALSA.blodDod + 0.5 * SIM.HALSA.kortTim * SIM.blodning(annan);
    const sed2 = (v: number) => { for (const x of SIM.SED_LIST) b.seder.v[x] = 0; b.seder.v.gemenskap = v; };
    sed2(-1); const sjalvVal = SIM.vardVal(b, g, false);
    sed2(1); const samVal = SIM.vardVal(b, g, false);
    const namn = (v?: { ref: number }) => v ? SIM.byId(b, v.ref)?.name ?? '?' : 'ingen';
    return [
      [`i byn under Självförsörjning går ${g.name} till släktingen ${slakting.name} först, fast ${annan.name} blöder mer (${namn(sjalvVal)})`, sjalvVal?.ref === slakting.id],
      [`i byn under Sammanhållning går ${g.name} till den som är svårast skadad, ${annan.name} (${namn(samVal)})`, samVal?.ref === annan.id],
      ['vid Sammanhållning vårdas alla lika', lika],
      ['vid Självförsörjning vårdas släkten först', egen],
      ['vid Ättens växt vårdas barnen först', barnFore],
      ['vid Envälde vårdas ledaren först', ledareFore],
      [`Vårdordningen sätter kämparna först: den som skadats av rövare, vargar eller en björn före den som skadats i en olycka (${kampar.map(x => x.toFixed(2)).join(', ')} mot ${olycka.toFixed(2)})`, kampeFore],
    ];
  },
};
