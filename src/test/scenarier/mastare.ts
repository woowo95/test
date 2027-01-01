// Scenarier. Experten och mästarkunskapen (fas 4.2): experimenten vid försöksplatsen, mästarna och hur kunskapen sprids efter nivå.
import { createState, Person, State, Task } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, medBank, setFood, utanWebblasare, vidStack } from './hjalp';
import { setByn } from '../../ui/lage';
import { tekInfo, teknik } from '../../ui/flikar/teknik';

// en vuxen som kan kraven till skinnfällen (skinnkläderna och halmbädden, steg B.72; garvningen också, så att fällen är det enda nya), med skickligheten i hantverk h, och en slöjdbänk med skinn och rep i lagret
export function experten(seed = 3, h = 6): { s: State; p: Person } {
  const s = createState(seed, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= 20)!;
  for (const q of SIM.living(s)) q.tek = {};
  p.tek = { rep: 1, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1, halmbadd: 1, garvning: 1 };
  p.skill.hantverk = h; for (const k of SIM.HANT_SKILLS) p.skill[k] = h; // skicklig i hantverkets alla färdigheter (steg 13.9.7)
  p.pot.nyfikenhet = p.pot.intelligens = 12;
  medBank(s, 'flatarbank');
  SIM.setAmount(s, 'skinn', 20); SIM.setAmount(s, 'rep', 10);
  return { s, p };
}
const forsokTask = (s: State, id: string, min: number): Task => ({ act: 'forsok', phase: 'do', tx: 0, ty: 0, until: s.now + min * SIM.MIN, carry: 0, tool: id });

SCENARIER.forsok = {
  text: 'Försöksplatsen (steg 4.2.1.1 och 16.2.14): en skicklig person som kan kraven prövar sig fram vid en station tidigare i kedjan, och en timme försök för lika långt som TEKTAL.forsokFart timmar på det passiva sättet. Försöket väljs av den som inget bättre har för sig: arbetet där en teknik kommer passivt går före, och försöket före fritiden. Försöket tar en hel sak av materialet och ger ingenting',
  kor: () => {
    const alla = SIM.TEKNIK.filter(t => t.niva >= 4 && !SIM.tillfalle(t)), medPlats = alla.every(t => t.forsok);
    const lagre = SIM.TEKNIK.filter(t => t.niva < 3).every(t => !t.forsok);
    // vanligt hantverk i tio timmar för inte närmare skinnfällen
    const { s, p } = experten();
    p.tek!.bikupa = 1; // bikupan prövas också vid slöjdbänken sedan den inte väntar på honungen (steg 16.2.11): hen kan den redan
    SIM.thinkWhileWorking(s, p, 'hantverk', 10 * 3600);
    const vanligt = (p.tek!.skinnfall ?? 0) === 0;
    // men att sy en rock gör det (skinnfällens tid-sätt, steg 16.2.13)
    const sy = SIM.cloneState(s), q = SIM.living(sy).find(r => r.id === p.id)!; SIM.thinkWhileWorking(sy, q, 'rock', 3600);
    const rock = q.tek?.skinnfall ?? 0;
    // tio minuter försök för lika långt som forsokFart gånger tio minuter att sy en rock (skinnfällens passiva sätt), och räknas i forsokTim, inte i tekTim_
    const fa = SIM.cloneState(s), fp = SIM.living(fa).find(r => r.id === p.id)!; vidStack(fa, fp, 'skinn');
    SIM.forsokSteg(fa, fp, forsokTask(fa, 'skinnfall', 60), 600); // tio minuter, så att ingen av dem når 1
    const pa = SIM.cloneState(s), pp = SIM.living(pa).find(r => r.id === p.id)!; SIM.thinkWhileWorking(pa, pp, 'rock', SIM.TEKTAL.forsokFart * 600);
    const viaForsok = fp.tek?.skinnfall ?? 0, viaRock = pp.tek?.skinnfall ?? 0;
    const tim = (fa.stat?.forsokTim ?? 0) - (s.stat?.forsokTim ?? 0), tekTim = (fa.stat?.tekTim_skinnfall ?? 0) - (s.stat?.tekTim_skinnfall ?? 0);
    // valet på Förbättra: arbetet där en teknik kommer passivt före försöket, och försöket före fritiden när byn har ett överskott och nyfikenheten är 10
    const timmar = (b: SIM.State, q: SIM.Person) => Array.from({ length: 6 }, () => { b.now += 3600; SIM.touch(b); const k = SIM.forbattraKandidater(b, q); return (id: string) => k.find(x => x.id === id)?.sc ?? -1; });
    const va = experten(); va.p.pot.nyfikenhet = 10; va.p.tek!.bikupa = 1; va.s.seder.v.nyfikenhet = 0;
    const tekForst = timmar(va.s, va.p).every(sc => sc('tekArbete') > sc('forsok') && sc('forsok') > 0);
    const fr = experten(); fr.p.pot.nyfikenhet = 10; fr.p.tek!.bikupa = 1; fr.s.seder.v.nyfikenhet = 0; SIM.setAmount(fr.s, 'ved', 300); setFood(fr.s, 600); SIM.touch(fr.s); // så mycket att allt får plats: det som hamnar utanför förrådet räknas inte (steg 16.3.661)
    const fritidSist = timmar(fr.s, fr.p).every(sc => sc('forsok') > sc('fritidHellre') && sc('fritidHellre') > 0);
    const { VAL } = SIM, bMin = VAL.brusMin, bMax = VAL.brusMin + VAL.brusSpann;
    const vikter = VAL.forbTek * bMin > VAL.forbForsok * bMax && VAL.forbForsok * bMin > VAL.forbFritid * bMax;
    // den skicklige prövar sig fram vid slöjdbänken
    const v = SIM.forsokVal(s, p), bank = SIM.stationerOf(s).find(t => t.k === 'flatarbank')!, at = SIM.vidStation(bank);
    const vidBank = !!v?.spot && Math.hypot(v.spot.x - at.x, v.spot.y - at.y) < 0.5;
    const fore = SIM.amountOf(s, 'skinn') + SIM.amountOf(s, 'rep');
    const tk = forsokTask(s, 'skinnfall', v?.min ?? 90);
    let n = 0; vidStack(s, p, 'skinn'); // den som prövar sig fram når materialet (steg 11.1.74)
    while (!SIM.knows(p, 'skinnfall') && n < 200) { SIM.forsokSteg(s, p, tk, 3600); SIM.forsokKlar(s, p, tk); n++; }
    const efter = SIM.amountOf(s, 'skinn') + SIM.amountOf(s, 'rep');
    const hela = Number.isInteger(efter) && fore - efter === Math.min(n, fore);
    // den som inte är skicklig nog prövar inte; inte heller utan bänken eller utan material
    const ovan = experten(3, SIM.TEKTAL.forsokSkill - 1), utanSkill = !SIM.forsokVal(ovan.s, ovan.p);
    const tom = experten(); SIM.setAmount(tom.s, 'skinn', 0); const utanMat = !SIM.forsokVal(tom.s, tom.p);
    const ingen = experten(); ingen.s.stationer = []; SIM.touch(ingen.s); const utanBank = !SIM.forsokVal(ingen.s, ingen.p);
    utanWebblasare(); setByn(s);
    const info = tekInfo(SIM.living(s), 'skinnfall'), vanlig = tekInfo(SIM.living(s), 'yxa');
    return [
      ['teknikträdet säger att man prövar sig fram vid slöjdbänken, och för yxan som förut', info.includes('pröva sig fram till det vid') && info.includes('slöjdbänk') && !vanlig.includes('pröva sig fram')],
      [`alla ${alla.length} tekniker på nivå 4–5 utan eget tillfälle har en försöksplats, och inga med eget tillfälle (fynd 277)`, medPlats && SIM.TEKNIK.every(t => !SIM.tillfalle(t) || !t.forsok)],
      [`kortet säger vad den som prövar sig fram försöker komma på (steg 9.2.106): "${SIM.taskName({ act: 'forsok', phase: 'do', tx: 0, ty: 0, until: 0, carry: 0, tool: 'mjarde' })}"`, SIM.taskName({ act: 'forsok', phase: 'do', tx: 0, ty: 0, until: 0, carry: 0, tool: 'mjarde' }) === 'Försöker komma på hur man flätar en mjärde' && alla.every(t => t.forsok?.vad.startsWith('hur'))],
      ['vanligt hantverk för inte närmare skinnfällen', vanligt],
      [`tio minuter försök för lika långt som ${SIM.TEKTAL.forsokFart} × tio minuter att sy en rock (${viaForsok.toFixed(3)} och ${viaRock.toFixed(3)})`, viaForsok > 0 && viaForsok < 1 && Math.abs(viaForsok - viaRock) < 1e-9],
      [`försöket räknas i forsokTim (${tim.toFixed(3)}) men inte i tekTim_ (${tekTim})`, Math.abs(tim - 1 / 6) < 1e-9 && tekTim === 0],
      [`ingen teknik under nivå 3 har en försöksplats`, lagre],
      ['arbetet där en teknik kommer passivt väljs före försöket, varje timme', tekForst],
      ['med ett överskott och nyfikenheten 10 väljs försöket före fritiden, varje timme', fritidSist],
      [`vikterna: forbTek ${VAL.forbTek} > forbForsok ${VAL.forbForsok} > forbFritid ${VAL.forbFritid}, också efter bruset`, vikter],
      [`men en timme att sy en rock gör det (${rock.toFixed(3)})`, rock > 0],
      [`den skicklige prövar sig fram till ${v ? SIM.TEK[v.id].namn.toLowerCase() : 'ingenting'} vid slöjdbänken`, v?.id === 'skinnfall' && vidBank],
      [`efter ${n} försök kan hen sy en skinnfäll`, SIM.knows(p, 'skinnfall')],
      [`varje försök tog en hel sak av materialet (${fore} → ${efter})`, hela],
      ['den som inte är skicklig nog prövar inte', utanSkill],
      ['utan skinn prövar ingen', utanMat],
      ['utan slöjdbänken prövar ingen', utanBank],
    ];
  },
};

SCENARIER.forsoklust = {
  text: 'Hur ofta experten prövar sig fram (steg 4.2.1.2): seden Förnyelse – Tradition och personens nyfikenhet, och mer ju större överskott byn har av mat och ved',
  kor: () => {
    const { s, p } = experten();
    const c = () => SIM.forsokChans(s, p, SIM.TROSKEL.forsokMat + 1, SIM.TROSKEL.forsokVed + 1);
    s.seder.v.nyfikenhet = 0; p.pot.nyfikenhet = 10; const mitt = c();
    p.pot.nyfikenhet = 18; const nyfiken = c();
    p.pot.nyfikenhet = 10; s.seder.v.nyfikenhet = 1; const fornyelse = c();
    s.seder.v.nyfikenhet = -1; const tradition = c();
    s.seder.v.nyfikenhet = 0;
    // överskottet är en faktor (steg 10.2.43): utan mat eller ved prövar ingen, med lite prövar man mindre än med ett fullt överskott
    const full = SIM.forsokChans(s, p, SIM.TROSKEL.forsokMat + 1, SIM.TROSKEL.forsokVed + 1), utanMat = SIM.forsokChans(s, p, 0, SIM.TROSKEL.forsokVed + 1), utanVed = SIM.forsokChans(s, p, SIM.TROSKEL.forsokMat + 1, 0), halvt = SIM.forsokChans(s, p, SIM.TROSKEL.forsokMat / 2, SIM.TROSKEL.forsokVed + 1);
    const f = (x: number) => x.toFixed(2);
    return [
      [`den nyfikne prövar oftare (${f(nyfiken)} mot ${f(mitt)})`, nyfiken > mitt * 1.5],
      [`i en by med Förnyelse oftare, med Tradition mer sällan (${f(fornyelse)}, ${f(mitt)}, ${f(tradition)})`, fornyelse > mitt && tradition < mitt],
      [`ingen prövar utan mat eller ved, och med halva överskottet prövar man mindre (${halvt.toFixed(4)} mot ${full.toFixed(4)})`, utanMat === 0 && utanVed === 0 && halvt > 0 && halvt < full],
    ];
  },
};

SCENARIER.episk = {
  text: 'Det episka ögonblicket (steg 4.2.1.3): när den första i byn kommer på en teknik på nivå 4–5 skrivs teknikens egen rad i krönikan, med uppfinnarens namn',
  kor: () => {
    const alla = SIM.TEKNIK.filter(t => t.niva >= 4).every(t => t.episk && t.episk.toLowerCase().includes('{namn}'));
    const { s, p } = experten(), tk = forsokTask(s, 'skinnfall', 90);
    for (let n = 0; n < 200 && !SIM.knows(p, 'skinnfall'); n++) { SIM.forsokSteg(s, p, tk, 3600); SIM.forsokKlar(s, p, tk); }
    const rader = (s.hist?.kronika ?? []).filter(r => r[2] === 'episk'), rad = rader[0]?.[1] ?? '';
    // den andra som kommer på det får ingen ny rad
    const q = SIM.living(s).find(x => x !== p && SIM.ageOf(x, s.now) >= 20)!; q.tek = { ...p.tek, skinnfall: 0 }; q.skill.hantverk = 6; q.pot.nyfikenhet = q.pot.intelligens = 12;
    for (let n = 0; n < 200 && !SIM.knows(q, 'skinnfall'); n++) { SIM.forsokSteg(s, q, tk, 3600); SIM.forsokKlar(s, q, tk); }
    const enRad = (s.hist?.kronika ?? []).filter(r => r[2] === 'episk').length === 1;
    return [
      ['varje teknik på nivå 4–5 har en egen rad med uppfinnarens namn', alla],
      [`krönikan: "${rad}"`, rader.length === 1 && rad.includes(p.name) && !rad.includes('{')],
      ['den som kommer på det sedan får ingen ny rad', SIM.knows(q, 'skinnfall') && enRad],
    ];
  },
};

SCENARIER.doltrad = {
  text: 'Teknikträdet (steg 4.2.2.2): det som ligger längre fram syns först när någon i byn kan något av det som krävs; resten räknas som okända',
  kor: () => {
    utanWebblasare();
    const s = createState(3, START); for (const q of SIM.living(s)) q.tek = {};
    setByn(s);
    const fore = teknik.html(), syns = (h: string, id: string) => h.includes(`data-tek="${id}"`);
    const p = SIM.living(s)[0]; p.tek = { rep: 1, kniv: 1, flatarbank: 1, bensyl: 1 };
    const efter = teknik.html();
    return [
      ['i en ny by syns grunden (yxan, repet) men inte skinnkläderna eller bensylen', syns(fore, 'yxa') && syns(fore, 'rep') && !syns(fore, 'skinnklader') && !syns(fore, 'bensyl') && /\+\d+ okända/.test(fore)],
      ['när någon kan bensylen syns skinnkläderna, men inte vattensäcken som kräver dem', syns(efter, 'skinnklader') && !syns(efter, 'vattensack')],
    ];
  },
};

SCENARIER.mastartitel = {
  text: 'Mästaren (steg 4.2.2.3–4.2.2.4): den som prövar sig fram mycket kallas mästare; yrket växer fram ur vanorna som de andra',
  kor: () => {
    const { s, p } = experten();
    for (const q of SIM.living(s)) { q.habit = { samla: 30, hantverk: 10 }; q.tag = undefined; }
    // en fjärdedel av tiden till försöken är 6 gånger Mästarens gräns, och resten 5 gånger Hantverkarens (steg 16.3.399)
    p.habit = { hantverk: 30, forsok: 10 };
    SIM.updateTags(s);
    const ingen = SIM.living(s).filter(q => q !== p).every(q => q.tag !== 'Mästare');
    // byns första mästare utropas en gång per färdighet, också när den förra mästaren rensats bort ur byn (fynd 313)
    const m = experten(); const [a, b, c] = vuxna(m.s);
    const forsta = () => (m.s.notiser?.lista ?? []).flatMap(n => n.rader).filter(r => String(r).includes('första mästare')).length;
    SIM.blevMastare(m.s, a, 'samla'); const ett = forsta();
    SIM.blevMastare(m.s, b, 'samla');
    m.s.people = m.s.people.filter(q => q !== a && q !== b); // de döda utöver de senaste rensas bort
    SIM.blevMastare(m.s, c, 'samla');
    return [
      [`byns första mästare i samlande utropas en gång, också när den förra rensats bort (${forsta()} notiser)`, ett === 1 && forsta() === 1],
      [`den som prövat sig fram mycket kallas ${p.tag?.toLowerCase() ?? 'ingenting'}`, p.tag === 'Mästare'],
      ['de andra kallas inte mästare', ingen],
    ];
  },
};

// två vuxna som gör handarbete på samma plats (eller långt ifrån varandra); a kan det som b lär sig
const hantverk = (s: State, p: Person, x: number, y: number) => { p.x = x; p.y = y; p.task = { act: 'hantverk', phase: 'do', tx: x, ty: y, until: s.now + 8 * SIM.HOUR, carry: 0 }; return p.task; };
const vuxna = (s: State) => SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= 20);

SCENARIER.nivaprat = {
  text: 'Spridningen efter nivå (steg 4.2.3.1): i samtal lärs bara nivå 1–2 ut, som förut; det svårare lär man sig inte i prat',
  kor: () => {
    const { s, p } = experten(); const [a, b] = [p, vuxna(s).find(q => q !== p)!];
    a.tek = { rep: 1, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1, halmbadd: 1, skinnfall: 1, metspo: 1, fiskespjut: 1 };
    b.tek = { rep: 1, kniv: 1, flatarbank: 1, fiskespjut: 1 };
    for (let i = 0; i < 300; i++) SIM.teach(s, a, b, SIM.SAMTALSSLAG['berättelse'], 3);
    const n = (id: string) => SIM.TEK[id].niva;
    return [
      [`nivå 2 (metspö, nivå ${n('metspo')}) lärs ut i samtal`, SIM.knows(b, 'metspo')],
      [`nivå 3 (bensyl) och nivå 5 (skinnfäll) lärs inte ut i samtal`, n('bensyl') === 3 && (b.tek!.bensyl ?? 0) === 0 && (b.tek!.skinnfall ?? 0) === 0],
    ];
  },
};

SCENARIER.bredvid = {
  text: 'Att arbeta bredvid (steg 4.2.3.2): nivå 3 lär man sig av den som kan och gör samma slags arbete nära en, inte långt bort',
  kor: () => {
    const { s, p } = experten(); const [a, b, c] = [p, ...vuxna(s).filter(q => q !== p)];
    for (const q of [b, c]) { q.tek = { rep: 1, kniv: 1, flatarbank: 1 }; q.pot.intelligens = 10; }
    hantverk(s, a, 50, 50); const tb = hantverk(s, b, 51, 50), tc = hantverk(s, c, 80, 80);
    let tim = 0;
    while (!SIM.knows(b, 'bensyl') && tim < 100) { SIM.arbetaBredvid(s, b, tb, 3600); SIM.arbetaBredvid(s, c, tc, 3600); tim++; }
    // den som inte arbetar lär inte ut
    const { s: s2, p: a2 } = experten(); const b2 = vuxna(s2).find(q => q !== a2)!; b2.tek = { rep: 1, kniv: 1, flatarbank: 1 };
    hantverk(s2, a2, 50, 50); a2.task = undefined; const tb2 = hantverk(s2, b2, 51, 50);
    for (let i = 0; i < 50; i++) SIM.arbetaBredvid(s2, b2, tb2, 3600);
    return [
      [`efter ${tim} timmar bredvid den som kan bensyl kan hen det`, SIM.knows(b, 'bensyl') && tim > 2],
      ['den som arbetar långt bort lär sig inget', (c.tek!.bensyl ?? 0) === 0],
      ['bredvid den som inte arbetar lär man sig inget', (b2.tek!.bensyl ?? 0) === 0],
    ];
  },
};

SCENARIER.larling = {
  text: 'Lärlingen (steg 4.2.3.3): nivå 4–5 lärs bara som lärling; den som kom på tekniken är den första mästaren, och en mästare har en lärling i taget',
  kor: () => {
    const { s, p } = experten(); const m = p; m.tek!.skinnfall = 1;
    const andra = vuxna(s).filter(q => q !== m); for (const q of andra) q.tek = { rep: 1, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1, halmbadd: 1, garvning: 1 };
    // utan att vara lärling lär man sig inte nivå 5 bredvid mästaren
    const [x] = andra; hantverk(s, m, 50, 50); const tx = hantverk(s, x, 51, 50);
    for (let i = 0; i < 40; i++) SIM.arbetaBredvid(s, x, tx, 3600);
    const utan = (x.tek!.skinnfall ?? 0) === 0;
    SIM.stepLarlingar(s); SIM.stepLarlingar(s);
    const larl = SIM.living(s).filter(q => q.lar?.av === m.id), l = larl[0];
    let tim = 0;
    if (l) { const tl = hantverk(s, l, 51, 50); while (!SIM.knows(l, 'skinnfall') && tim < 300) { SIM.arbetaBredvid(s, l, tl, 3600); tim++; } }
    const klar = !!l && SIM.knows(l, 'skinnfall') && !l.lar;
    SIM.stepLarlingar(s);
    const nya = SIM.living(s).filter(q => q.lar?.tek === 'skinnfall');
    // öl, mjöd och gödsel kommer genom en händelse (nar), men den som fått kraven senare lär sig dem som lärling (fynd 277), och ingen prövar sig fram till dem
    const b = experten(); const bm = b.p; bm.tek = { kruka: 1, bryggkar: 1, odling: 1, sadesodling: 1, ol: 1 }; bm.skill.matlagning = 8;
    const bl = vuxna(b.s).find(q => q !== bm)!; for (const q of vuxna(b.s).filter(q => q !== bm)) q.tek = { kruka: 1, bryggkar: 1, odling: 1, sadesodling: 1 };
    SIM.stepLarlingar(b.s);
    const olL = vuxna(b.s).find(q => q.lar?.av === bm.id);
    let olTim = 0;
    if (olL) { olL.x = 50; olL.y = 50; const tb: Task = { act: 'brygga', phase: 'do', tx: 50, ty: 50, until: b.s.now + 8 * SIM.HOUR, carry: 0 }; olL.task = tb; while (!SIM.knows(olL, 'ol') && olTim < 300) { SIM.arbetaBredvid(b.s, olL, tb, 3600); olTim++; } }
    bl.skill.matlagning = 10; SIM.setAmount(b.s, 'korn', 20);
    const ingetForsok = SIM.forsokVal(b.s, bl)?.id !== 'ol';
    // "går i lära" ger framsteg också i en teknik utanför hantverket, som buren i jakten (fynd 298; snaran är nivå 2 sedan steg 16.2.3 och lärs utan mästare)
    const j = experten(); const jm = j.p; jm.tek = { fangstbank: 1, rep: 1, snara: 1, bur: 1 };
    const jl = vuxna(j.s).find(q => q !== jm)!; jl.tek = { fangstbank: 1, rep: 1, snara: 1 }; jl.lar = { av: jm.id, tek: 'bur' };
    const tj: Task = { act: 'lara', phase: 'do', tx: 50, ty: 50, until: j.s.now + 2 * SIM.HOUR, carry: 0 }; jl.task = tj;
    SIM.arbetaBredvid(j.s, jl, tj, 3600);
    const snaraFram = jl.tek.bur ?? 0;
    return [
      [`den som går i lära hos jägaren kommer framåt mot buren (${snaraFram.toFixed(3)}, fynd 298)`, snaraFram > 0],
      [`lärlingen ${olL?.name ?? '(ingen)'} lär sig brygga öl hos mästaren på ${olTim} timmar (fynd 277)`, olL?.lar === undefined && !!olL && SIM.knows(olL, 'ol') && olTim < 300],
      ['ingen prövar sig fram till ölet, som byn kommer på genom en händelse', ingetForsok],
      ['den som inte är lärling lär sig inte skinnfällen bredvid mästaren', utan],
      [`mästaren ${m.name} tar en lärling, och bara en (${larl.map(q => q.name).join(', ')})`, larl.length === 1],
      [`efter ${tim} timmars arbete kan lärlingen det, och är inte lärling längre`, klar && tim >= SIM.TEKTAL.larlingTim * 0.5],
      ['nu har både mästaren och den förra lärlingen var sin ny lärling', nya.length === 2 && new Set(nya.map(q => q.lar!.av)).size === 2],
    ];
  },
};

SCENARIER.forlust = {
  text: 'Förlusten (steg 4.2.3.4): dör mästaren innan lärlingen lärt sig klart blir det ett halvminne; krönikan skriver att konsten dog, och teknikträdet varnar när bara en kan något',
  kor: () => {
    utanWebblasare();
    const { s, p } = experten(); const m = p; m.tek!.skinnfall = 1;
    for (const q of vuxna(s).filter(q => q !== m)) q.tek = { rep: 1, kniv: 1, flatarbank: 1, bensyl: 1, skinnklader: 1, halmbadd: 1, garvning: 1 };
    setByn(s);
    const varning = tekInfo(SIM.living(s), 'skinnfall').includes('Bara ' + m.name) && teknik.html().includes('antal ensam');
    SIM.stepLarlingar(s);
    const l = SIM.living(s).find(q => q.lar?.av === m.id)!; l.tek!.skinnfall = 0.4;
    SIM.die(s, m, 'alderdom');
    const rad = (s.hist?.kronika ?? []).filter(r => r[2] === 'k_konstDog').map(r => r[1])[0] ?? '';
    const halv = !l.lar && l.halvminne?.includes('skinnfall') && l.tek!.skinnfall === 0.4;
    const info = tekInfo(SIM.living(s), 'skinnfall');
    return [
      ['teknikträdet varnar när bara mästaren kan det', varning],
      [`lärlingen ${l.name} har det hen lärt sig kvar som ett halvminne`, !!halv && info.includes('halvminne')],
      [`krönikan: "${rad}"`, rad.includes(m.name) && /skinnfäll/.test(rad) && rad.includes(l.name)],
    ];
  },
};
