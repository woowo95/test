// Scenarier för fas 15, grupp 44: rånen och luranden i lagarna, lotten om vem som lägger fram och rösten (steg 15.3.8–15.4.13).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, klockan, nyInvanare } from './hjalp';

// en by med en ledare som kan ledarskap och lagar (som medLedare i kultur.ts)
const medLedare = (seed = 6) => {
  const s = SIM.createState(seed, START), v = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), l = v[0]!;
  for (const p of v) { (p.tek ??= {}).ledarskap = 1; p.tek.lag = 1; }
  s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Ålderman', fran: s.now }], oppna: ['rang'], ledare: l.id, sedan: s.now, titel: 'Ålderman', satt: 1, pabud: {} as never };
  return { s, v, l };
};
const kvall = (s: SIM.State) => { s.now = s.now - (s.now % SIM.DAY) + SIM.DAY + 20 * SIM.HOUR; }; // nästa kväll, så att tinget hålls igen
// ledaren l har sett q göra h mot d; tinget på kvällen dömer. Svarar rättegången
function domFor(s: SIM.State, l: SIM.Person, q: SIM.Person, d: SIM.Person | undefined, h: SIM.HandelseTyp, sak = 'en yxa') {
  s.styre!.ratt = []; s.styre!.domt = []; l.intryck = []; kvall(s); // bara det här brottet
  l.intryck.push({ om: q.id, namn: q.name, k: SIM.HANDELSER[h].i, v: 1, c: 1, t: s.now, bev: [{ h, t: s.now, ...(d ? { mot: d.id, motNamn: d.name } : {}), sak, sett: true }] });
  SIM.styretsKvall(s); // bara kvällens ting: ledaren är satt av scenariot
  return s.styre!.ratt?.[0];
}

SCENARIER.ranlag = {
  env: { BALANS: 'lag.bas=2' }, // lagen efterlevs alltid: här prövas domen
  text: 'Steg 15.3.8: lagen mot stöld känner också igen rån med våld och gravrån. Flera rån väcker lagen fast ingen stulit, och ledaren dömer rånen efter lagen, ett steg hårdare än en stöld. Utan lagen dömer ledaren rånet av sig själv, som en stöld, och lagen gör straffet hårdare (steg 16.1.76)',
  kor: () => {
    // flera rån och inga stölder väcker lagen
    const a = medLedare(); a.s.seder.v.rang = 1; a.l.pot.empati = 16;
    (a.s.stat ??= {}).rykte_ran = 6;
    const forslag = SIM.TAS_UPP.find(r => r.id === 'nylag')!.lista(a.s, a.l).find(f => f.fr.d.id === 'stoldforbud');
    for (let i = 0; i < 8 && !SIM.lagGaller(a.s, 'stoldforbud'); i++) SIM.tasUppKvall(a.s);
    // domen: en stöld, ett rån och ett gravrån under lagen
    const { s, v, l } = medLedare(), q = v[1]!, d = v[2]!;
    klockan(s); s.seder.v.rang = 1;
    const utanLag = domFor(s, l, q, d, 'ran'), utanStold = domFor(s, l, q, d, 'stold'); // utan lagen dömer ledaren rånet av sig själv, som en stöld (steg 16.1.76)
    // lagen med Böter före varje dom: kvällens omröstning kan annars ha ändrat straffet i lagen (FRAGOR.lagstraff) mellan domarna
    const lagen = () => { s.styre!.lagar = [{ id: 'stoldforbud', t: s.now, straff: 4, av: l.id, om: '' }]; };
    lagen(); const stold = domFor(s, l, q, d, 'stold');
    lagen(); const ran = domFor(s, l, q, d, 'ran');
    lagen(); const grav = domFor(s, l, q, undefined, 'gravran', 'Ask');
    const namn = (r?: { steg: number }) => r ? SIM.STRAFF_NAMN[r.steg] : 'ingen dom';
    const hardare = (r?: { steg: number }) => !!r && !!stold && SIM.straffSteg(s, stold.steg, 1) === r.steg;
    return [
      [`flera rån väcker lagen mot stöld (prioritet ${forslag?.prio.toFixed(2) ?? '-'}), och den stiftas`, (forslag?.prio ?? 0) >= SIM.LAG.troskel && SIM.lagGaller(a.s, 'stoldforbud')],
      [`utan lagen dömer ledaren rånet av sig själv (${namn(utanLag)})`, !!utanLag],
      [`utan lagen döms rånet som en stöld (${namn(utanLag)}, stölden ${namn(utanStold)})`, !!utanLag && utanLag.steg === utanStold?.steg],
      [`stölden döms efter lagen (${namn(stold)})`, stold?.steg === 4],
      [`rånet döms efter lagen, ett steg hårdare (${namn(ran)})`, hardare(ran)],
      [`gravrånet döms efter lagen, ett steg hårdare (${namn(grav)})`, hardare(grav)],
    ];
  },
};

SCENARIER.lurlag = {
  env: { BALANS: 'lag.bas=2' }, // lagen efterlevs alltid: här prövas domen
  text: 'Steg 15.3.9: lagen mot att lura i byten läggs fram när någon lurat andra flera gånger (händelsen lurade, intrycket Lurendrejare), och ledaren dömer luranden efter lagen. Utan lagen döms ingen för att lura. En skicklig handlare med låg empati röstar emot lagen (steg 16.1.72)',
  kor: () => {
    const a = medLedare(); a.s.seder.v.rang = 1; a.l.pot.empati = 16;
    const fore = SIM.TAS_UPP.find(r => r.id === 'nylag')!.lista(a.s, a.l).find(f => f.fr.d.id === 'lurforbud');
    (a.s.stat ??= {}).rykte_lurade = 6;
    const forslag = SIM.TAS_UPP.find(r => r.id === 'nylag')!.lista(a.s, a.l).find(f => f.fr.d.id === 'lurforbud');
    for (let i = 0; i < 8 && !SIM.lagGaller(a.s, 'lurforbud'); i++) SIM.tasUppKvall(a.s);
    const { s, v, l } = medLedare(), q = v[1]!, d = v[2]!;
    klockan(s); s.seder.v.rang = 1;
    const utanLag = domFor(s, l, q, d, 'lurade');
    s.styre!.lagar = [{ id: 'lurforbud', t: s.now, straff: 4, av: l.id, om: '' }];
    const dom = domFor(s, l, q, d, 'lurade');
    // rösten (steg 16.1.72): en skicklig handlare med låg empati röstar nej, en ovan röstar ja
    const rost = SIM.LAGAR.lurforbud.rost!, h = q, o = d; // domen är klar: samma två prövas
    h.skill.handel = 12; h.pot.empati = 7; o.skill.handel = 2; o.pot.empati = 7;
    const rh = rost(s, h), ro = rost(s, o);
    return [
      [`handlaren med handel 12 och låg empati röstar nej (${SIM.kortTal(rh.v)}: ${rh.why})`, rh.v < 0 && rh.why === 'Vill göra goda byten'],
      [`den med handel 2 röstar ja (${SIM.kortTal(ro.v)}: ${ro.why})`, ro.v > 0],
      [`lurendrejaren är ett intryck och luranden en händelse som ger det (${SIM.HANDELSER.lurade.i})`, SIM.HANDELSER.lurade.i === 'lurendrejare' && !!SIM.INTRYCK.lurendrejare],
      [`utan lurade byten väcks lagen inte (${fore?.prio.toFixed(2) ?? '-'})`, (fore?.prio ?? 0) < SIM.LAG.troskel],
      [`flera lurade byten väcker lagen (${forslag?.prio.toFixed(2) ?? '-'}: ${forslag?.varfor ?? ''}), och den stiftas`, (forslag?.prio ?? 0) >= SIM.LAG.troskel && SIM.lagGaller(a.s, 'lurforbud')],
      [`utan lagen döms ingen för att lura (${utanLag ? SIM.STRAFF_NAMN[utanLag.steg] : 'ingen dom'})`, !utanLag],
      [`med lagen döms luranden efter lagen (${dom ? SIM.STRAFF_NAMN[dom.steg] : 'ingen dom'})`, dom?.steg === 4],
    ];
  },
};

SCENARIER.framlotten = {
  text: 'Steg 15.4.10: varje kväll lottas vem som lägger fram bland framläggarna som har något över tröskeln, vägd med var och ens vikt i styret, och den som lottas lägger fram det hen själv vill mest. Vid Envälde lägger ledaren fram nästan alla kvällar, i mitten lägger ministrarna fram oftare med mer Sammanhållning, och vid Allmogen lägger flera olika fram',
  kor: () => {
    const { s, v, l } = medLedare(), m1 = v[1]!, m2 = v[2]!;
    klockan(s);
    for (const p of v) p.pot.empati = 16; // alla vill ha lagen mot stöld
    (s.stat ??= {}).rykte_stold = 10;
    s.styre!.ministrar = { domare: m1.id, krigshovding: m2.id };
    const lotta = (n = 200) => { const c = new Map<number, number>(); for (let i = 0; i < n; i++) { const f = SIM.lottaFram(s); if (f?.fr.fram !== undefined) c.set(f.fr.fram, (c.get(f.fr.fram) ?? 0) + 1); } return c; };
    const andelAv = (c: Map<number, number>, ids: number[]) => ids.reduce((a, id) => a + (c.get(id) ?? 0), 0) / Math.max(1, [...c.values()].reduce((a, x) => a + x, 0));
    s.seder.v.rang = 1; const envalde = andelAv(lotta(), [l.id]);
    s.seder.v.rang = 0; s.seder.v.gemenskap = -0.5; s.now += SIM.HOUR; const lag = andelAv(lotta(), [m1.id, m2.id]);
    s.seder.v.gemenskap = 1; s.now += SIM.HOUR; const hog = andelAv(lotta(), [m1.id, m2.id]);
    s.seder.v.rang = -0.6; s.seder.v.gemenskap = 0; s.now += SIM.HOUR; const allmoge = lotta();
    const ett = SIM.lottaFram(s), egen = ett && SIM.egetForslag(s, SIM.byId(s, ett.fr.fram!)!);
    const pct = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`vid Envälde lägger ledaren fram nästan alla kvällar (${pct(envalde)})`, envalde >= 0.95],
      [`i mitten lägger ministrarna fram oftare med mer Sammanhållning (${pct(lag)} → ${pct(hog)})`, hog > lag + 0.1 && lag > 0],
      [`vid Allmogen lägger flera olika fram (${allmoge.size} personer)`, allmoge.size >= 3],
      [`den som lottas lägger fram det hen själv vill mest (${ett?.varfor ?? '-'})`, !!ett && !!egen && SIM.nyckelFor(ett.fr) === SIM.nyckelFor(egen.fr)],
    ];
  },
};

SCENARIER.gillar = {
  text: 'Steg 15.4.11: det man tycker om den som lägger fram väger högst ROST.gillar (0,1) i rösten, i byns frågor och i trons. Det avgör bara när man inte bryr sig mycket om frågan: en nära vän till den som lägger fram röstar nej när hen är tydligt emot, och ja när hen inte bryr sig',
  kor: () => {
    const { s, v } = medLedare(), fram = v[1]!, emot = v[2]!, likgiltig = v[3]!, framling = nyInvanare(s, 'k', 30);
    s.seder.v.rang = -0.5;
    emot.pot.empati = 0; likgiltig.pot.empati = 4; framling.pot.empati = 4; // lagen mot stöld: tydligt emot (−0,2) och likgiltig (0)
    for (const p of [emot, likgiltig]) SIM.getRel(s, p, fram).op = 100;
    SIM.getRel(s, framling, fram).op = 0;
    const fr: SIM.Fraga = { f: 'nylag', d: { id: 'stoldforbud' }, fram: fram.id };
    const e = SIM.rostAv(s, emot, fr), l = SIM.rostAv(s, likgiltig, fr), f = SIM.rostAv(s, framling, fr);
    SIM.rostaOm(s, fr);
    const o = s.styre!.roster!.at(-1)!, rost = (p: SIM.Person) => o.roster.find(r => r.id === p.id);
    return [
      [`gillandet väger ${SIM.ROST.gillar}`, SIM.ROST.gillar === 0.1],
      [`vännen som är tydligt emot röstar nej (${e.v.toFixed(2)}: ${e.why})`, !e.ja && rost(emot)?.ja === false],
      [`vännen som inte bryr sig röstar ja för vänskapens skull (${l.v.toFixed(2)}: ${l.why})`, l.ja && /Litar på/.test(l.why) && rost(likgiltig)?.ja === true],
      [`den som inte känner hen och inte bryr sig röstar nej (${f.v.toFixed(2)}: ${f.why})`, !f.ja],
    ];
  },
};

SCENARIER.erfarenhet = {
  text: 'Steg 15.4.12: den som själv drabbats av det en lag kom ur röstar mer för lagen och mer emot att den tas bort: den bestulna för lagen mot stöld, den som förlorat någon nära i svälten för arbetsplikten. Erfarenheten läses ur intrycken och sorgen, raden i LAGAR säger vilka händelser som räknas, och skälet blir "Har själv blivit bestulen"',
  kor: () => {
    const { s, v } = medLedare(), tjuv = v[1]!, bestulen = v[2]!, annan = v[3]!, ankling = nyInvanare(s, 'k', 30), kontroll = nyInvanare(s, 'm', 30), partner = nyInvanare(s, 'm', 30);
    for (const p of [bestulen, annan]) p.pot.empati = 2; // lite emot lagen mot stöld (−0,1)
    SIM.handelse(s, tjuv, 'stold', bestulen, 'en yxa', bestulen);
    const ny: SIM.Fraga = { f: 'nylag', d: { id: 'stoldforbud' }, fram: tjuv.id }, bort: SIM.Fraga = { f: 'bortlag', d: { id: 'stoldforbud' }, fram: tjuv.id };
    const b = SIM.rostAv(s, bestulen, ny), a = SIM.rostAv(s, annan, ny);
    s.styre!.lagar = [{ id: 'stoldforbud', t: s.now, straff: 4, av: tjuv.id, om: '' }];
    const bb = SIM.rostAv(s, bestulen, bort);
    // svälten: änkan efter en som svalt ihjäl röstar för arbetsplikten
    SIM.pair(s, ankling, partner, true);
    for (const p of [ankling, kontroll]) p.pot.flit = 8; // lite emot arbetsplikten (−0,2)
    SIM.die(s, partner, 'svalt');
    const arb: SIM.Fraga = { f: 'nylag', d: { id: 'arbetsplikt' }, fram: tjuv.id };
    const e = SIM.rostAv(s, ankling, arb), k = SIM.rostAv(s, kontroll, arb);
    return [
      [`den bestulna röstar för lagen mot stöld (${b.v.toFixed(2)}: ${b.why})`, b.ja && b.why === 'Har själv blivit bestulen'],
      [`en annan med samma åsikt röstar emot (${a.v.toFixed(2)}: ${a.why})`, !a.ja],
      [`den bestulna röstar emot att lagen tas bort (${bb.v.toFixed(2)}: ${bb.why})`, !bb.ja && bb.why === 'Har själv blivit bestulen'],
      [`den som förlorat sin man i svälten röstar för arbetsplikten (${e.v.toFixed(2)}: ${e.why})`, e.ja && e.why === 'Har förlorat någon nära i svälten'],
      [`en annan med samma flit röstar emot (${k.v.toFixed(2)}: ${k.why})`, !k.ja],
    ];
  },
};

SCENARIER.lojalrost = {
  text: 'Steg 15.4.13: när ledaren lägger fram röstar den missnöjda emot, mest den som är med i fraktionen, och den lojala (som gillar ledaren minst MISS.lojal) för, vad frågan än gäller. Fraktionens medlemmar röstar nej till ett förslag av ledaren som de annars skulle säga ja till',
  kor: () => {
    const { s, v, l } = medLedare(), a = v[1]!, b = v[2]!, lojal = v[3]!, annan = nyInvanare(s, 'k', 30);
    for (const p of [a, b]) { p.pot.empati = 10; SIM.getRel(s, p, l).op = 0; } // för lagen mot stöld (0,3)
    lojal.pot.empati = 2; SIM.getRel(s, lojal, l).op = SIM.MISS.lojal + 10; // lite emot lagen (−0,1), men lojal
    SIM.getRel(s, annan, l).op = 0;
    const avLedaren: SIM.Fraga = { f: 'nylag', d: { id: 'stoldforbud' }, fram: l.id }, avAnnan: SIM.Fraga = { ...avLedaren, fram: annan.id };
    const fore = SIM.rostAv(s, a, avLedaren);
    for (const p of [a, b]) p.missnoje = 0.6;
    s.styre!.frak = { led: a.id, med: [a.id, b.id] };
    const frak = SIM.rostAv(s, a, avLedaren), frakB = SIM.rostAv(s, b, avLedaren), frakAnnan = SIM.rostAv(s, a, avAnnan);
    const loj = SIM.rostAv(s, lojal, avLedaren), lojAnnan = SIM.rostAv(s, lojal, avAnnan);
    return [
      [`utan missnöje röstar ${a.name} ja till ledarens förslag (${fore.v.toFixed(2)}: ${fore.why})`, fore.ja],
      [`i fraktionen röstar ${a.name} och ${b.name} nej till samma förslag (${frak.v.toFixed(2)}: ${frak.why}; ${frakB.v.toFixed(2)})`, !frak.ja && !frakB.ja && /fraktionen/.test(frak.why)],
      [`samma förslag av någon annan än ledaren får fraktionens ja (${frakAnnan.v.toFixed(2)}: ${frakAnnan.why})`, frakAnnan.ja],
      [`den lojala röstar ja till ledarens förslag fast hen är lite emot (${loj.v.toFixed(2)}: ${loj.why}), men nej när någon annan lägger fram det (${lojAnnan.v.toFixed(2)})`, loj.ja && /sida/.test(loj.why) && !lojAnnan.ja],
    ];
  },
};
