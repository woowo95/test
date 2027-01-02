import { yearNo } from '../../sim/tid';
// Scenarier. Folket: befolkning, faror, seder, samtal, liv och utflyttning.
import * as BILD from '../../ui/stridbild';
import { Person, createState, tidyTools, addTool, getRel, step, living, temperature, coldOf, emigrationRate, birthWish, immigrationRate, ageStart, amountOf, isLight, ageOf, DAY, HOUR, State, findL, areaOf, stat, hoped, gain, ownedSum, setAmount, setStock, tingOf, planBuild, regulate, ACTS } from '../../sim';
import * as SIM from '../../sim';
import { STRIDANSIKTE, stridAnsikte } from '../../ui/stridansikte';
import { byId, isSocial, TalkEvent } from '../../sim';
import { BEAT, START, STEG_DYGN, STEG_TIM } from '../kor';
import * as SLAGLANGD from '../slaglangd';
import { hasIcon } from '../../ikoner';
import { tvaVarianter, medTal, testBy, stridIByn, rovarGang, korTills, setFood, kor, korHogst, klockan, tandEld, byggare, SCENARIER, pct, grenarUte, barGrenar, nyInvanare, valjer, MATARBETE, TRAARBETE, REDSKAPSARBETE, FORBATTRING, MATMEDREDSKAP, rikBy, medHus, medBank, utanWebblasare, styreTimme } from './hjalp';
import { type BildSteg, bildSteg, garNu, simPlats, stalle, sittande, vidArbetet, vidStationen } from '../../ui/stalle';
import { styre as styreFlikF } from '../../ui/flikar/styre';
import { setByn, ui as uiLage } from '../../ui/lage';
import { hjalpKlick } from '../../ui/hjalp';
import { person as personFlik } from '../../ui/flikar/person';
import { rackerTid } from '../../sim/ord';

// by 4 efter den första timmen (timmar), innan rövarna skickas
const rovarBy = (timmar = 1) => { const s = createState(4, START); for (let i = 0; i < timmar * 12; i++) step(s, 300); return s; };

SCENARIER.befolkning = {
  lang: true,
  text: 'En stor by blir trång och folk flyttar, en liten by får nybyggare, och en tom by grundas på nytt',
  kor: () => {
    const s = createState(9, START);
    for (const p of s.people) p.died = s.now; // alla dör på en gång
    kor(s, 1);
    const ny = living(s).length;
    korHogst(s, 10 * 24, b => (b.stat?.atergrundad ?? 0) >= 1);
    // nybyggare kommer slumpvis (regulate i liv.ts): räkna i åtta små byar som just grundats på
    // nytt och i åtta stora byar (LIV.nybyggareUnder + 2 invånare) under samma tid, tio dygn, så att slumpen inte avgör. Byarna
    // räknar bara flytten och nybyggarna (regulate en gång i timmen, som i fas13), så att det går fort; den som grundade byn på
    // nytt räknas inte
    const nybyggare = (b: State) => (b.stat?.invandrade ?? 0) - (b.stat?.atergrundad ?? 0);
    const tioDygn = (b: State) => { const n0 = nybyggare(b); for (let i = 0; i < 10 * 24; i++) { b.now += HOUR; regulate(b, 3600); } return nybyggare(b) - n0; };
    let inv = 0, invStor = 0, liten = 0, storN = 0;
    for (const seed of [10, 11, 12, 13, 14, 15, 16, 17]) {
      const b = createState(seed, START); for (const p of b.people) p.died = b.now; kor(b, 1); liten += living(b).length; inv += tioDygn(b);
      const st = createState(seed, START); for (let i = 0; i < 40 && living(st).length < SIM.LIV.nybyggareUnder + 2; i++) SIM.immigrate(st, false);
      storN += living(st).length; invStor += tioDygn(st);
    }
    return [
      [`en vandrare grundar byn på nytt (${s.stat?.atergrundad ?? 0} gång)`, ny >= 1 && (s.stat?.atergrundad ?? 0) >= 1],
      [`fler nybyggare kommer till den lilla byn (${inv} på tio dygn i åtta byar med ${(liten / 8).toFixed(1)} invånare, ${invStor} i åtta byar med ${(storN / 8).toFixed(1)}; i den nya byn ${nybyggare(s)})`, inv > invStor],
      ['en trång by vill ha färre barn, en liten fler', birthWish(40) < 0.6 && birthWish(4) > 1 && birthWish(22) === 1],
      ['trängsel får folk att flytta, mer om de är missnöjda', emigrationRate(10, 0.6) === 0 && emigrationRate(40, 0.65) > 0.2 && emigrationRate(40, 0.4) > emigrationRate(40, 0.65) * 3],
      ['humöret betyder mindre i en liten by', emigrationRate(8, 0.4) < emigrationRate(36, 0.4) / 5],
      ['att hålla nere är starkare än att höja', 1 - birthWish(46) > birthWish(0) - 1 && immigrationRate(12) === 0],
    ];
  },
};

SCENARIER.faror = {
  text: 'Faror går före förbättringar: när maten tryter väljer de vuxna mat i stället för bygge, hantverk och fritid, och när kylan är en fara (istiden, elden släckt) går tiden mest till trä, och nya redskap och bygge väger mindre (steg 10.2.6). När byn svälter letas ingen flinta, och maten bärs in först (steg 2.12.3)',
  kor: () => {
    // en by som kan bygga och göra korgar, spjut, metspön och knivar, med en planerad stuga. ai = tidsåldern (0 = istiden)
    const by = (ai?: number) => {
      const s = createState(6, START);
      if (ai !== undefined) s.now = ageStart(s, ai) + 30 * HOUR;
      klockan(s, 11); byggare(s); tandEld(s);
      for (const p of living(s)) Object.assign((p.tek ??= {}), { korg: 1, fiskespjut: 1, metspo: 1, kniv: 1 });
      setStock(s, { ved: 200, grenar: 20, torrgras: 40, flinta: 3, ben: 2, rep: 2 }); setAmount(s, 'yxa', 1); setFood(s, 0); setAmount(s, 'torrkott', 300); setAmount(s, 'virke', 12); /* virket till timmerväggarna (steg 10.2.70) */ // torkat kött: bufferten är drygt sju dygn och taket sexton (9.9.4), och bär ruttnar långt innan dess
      s.delning = { andel: 1 }; // byn delar all mat, så att familjerna inte fyller sin egen del av bufferten (steg 6.2.20)
      planBuild(s);
      return s;
    };
    const rik = valjer(by());
    const sv = by(); setFood(sv, 0.3);
    const svFd = SIM.foodDays(sv), svalt = valjer(sv);
    // istiden: elden släckt utan glöd och nästan inget trä. Den hungriga byn har trä men elden är ändå släckt (kylan är
    // en fara), så några samlar mat, och då är det korgen som inte får göras. Samma hungriga by med elden tänd är kontrollen: där får man göra redskap
    const kall = (lit: boolean, hungrig = false, ved = 1) => {
      const s = by(0);
      if (!lit) Object.assign(s.fire, { lit: false, fuel: 0, emberUntil: undefined });
      setAmount(s, 'ved', ved);
      if (hungrig) { setFood(s, 0.3); (s.stat ??= {}).fiskeForsok = 1; } // har byn fiskat vill den ha spjut (spearsWanted i redskap.ts)
      return s;
    };
    const k0 = kall(false), kyla = { ljust: isLight(k0.now), kallt: coldOf(temperature(k0)) > 0, ...valjer(k0) };
    const kylaSvalt = valjer(kall(false, true, 200)), varmt = valjer(kall(true, true, 200));
    // korgen, spjutet, metspöet och yxan (axeTask i skog.ts) görs i withTools (val.ts) och kniven i craft: alla frågar dangers(s)
    const SKYDDADE = REDSKAPSARBETE;
    const tillv = (v: typeof rik, ks = SKYDDADE) => ks.filter(k => v.n[k]).map(k => `${k} ${v.n[k]}`).join(', ') || 'inga';
    const tillvAndel = (v: typeof rik) => v.andel(SKYDDADE);
    // den svältande byn utan flinta letar ändå inte vid stenarna, och när den svälter bärs bara maten in (steg 2.12.3)
    const utanFlinta = by(); setFood(utanFlinta, 0.3); setAmount(utanFlinta, 'flinta', 0); const svaltFlinta = valjer(utanFlinta);
    const ute = by(); setFood(ute, 0.3); const c = SIM.bynsMitt(ute);
    (ute.stackar ??= []).push({ k: 'grenar', n: 5, c: 1, x: Math.floor(c.x) + 9, y: Math.floor(c.y) });
    const barGren = SIM.haulJob(ute, undefined, true), barGrenRik = SIM.haulJob(ute);
    ute.stackar.push({ k: 'bar', n: 3, c: 1, x: Math.floor(c.x) - 9, y: Math.floor(c.y) }); SIM.touch(ute); // bärlistan räknas en gång i timmen (steg 6.2.21): räkna om den nu
    const barBar = SIM.haulJob(ute, undefined, true);
    return [
      [`rik by: bygge, hantverk och fritid ${pct(rik.andel(FORBATTRING))} av valen (${rik.topp})`, rik.andel(FORBATTRING) > 0.3],
      [`svältande by (mat för ${rackerTid(svFd)}): bygge, hantverk och fritid ${pct(svalt.andel(FORBATTRING))}, klart lägre än i den rika byn (${svalt.topp})`, svFd < 1 && svalt.andel(FORBATTRING) < rik.andel(FORBATTRING) / 3],
      [`svältande by: matarbete och redskap till maten ${pct(svalt.andel(MATMEDREDSKAP))} av valen (i den rika byn ${pct(rik.andel(MATMEDREDSKAP))})`, svalt.andel(MATMEDREDSKAP) > 0.5 && svalt.andel(MATMEDREDSKAP) > 2 * rik.andel(MATMEDREDSKAP)],
      [`istiden med elden släckt (${kyla.ljust ? 'ljust' : 'mörkt'}, ${kyla.kallt ? 'kallt' : 'inte kallt'}): trä ${pct(kyla.andel(TRAARBETE))}, bygge ${pct(kyla.andel(['bygga']))} (${kyla.topp})`, kyla.ljust && kyla.kallt && kyla.andel(TRAARBETE) > 0.4 && kyla.andel(TRAARBETE) > kyla.andel(['bygga'])],
      // kylan väger i poängen (steg 10.2.6): redskapen görs inte oftare i kylan än med elden tänd. Spjutet och metspöet till maten är matarbete
      // och görs lika ofta (steg 13.8.5: tändmaterialet vägs efter det som fattas av det, inte gånger matens behov, och tar inte längre deras plats)
      [`istiden med elden släckt: korgar, spjut, metspön, yxor och knivar görs mer sällan än med elden tänd (${tillv(kyla)}; hungrig ${tillv(kylaSvalt)} ${pct(tillvAndel(kylaSvalt))}, där ${pct(kylaSvalt.andel(MATARBETE))} matarbete, ${kylaSvalt.topp}; med elden tänd ${tillv(varmt)} ${pct(tillvAndel(varmt))})`, tillvAndel(kyla) < kyla.andel(TRAARBETE) && tillvAndel(kylaSvalt) <= tillvAndel(varmt) + 0.05 && kylaSvalt.andel(MATARBETE) > tillvAndel(kylaSvalt) * 0.5],
      [`när kylan är en fara byggs sällan (${kyla.n.bygga ?? 0} av ${kyla.tot} val)`, (kyla.n.bygga ?? 0) <= kyla.tot * 0.1],
      [`den svältande byn letar inte flinta vid stenarna, inte heller när den saknar flinta till elden (${svalt.sok + svaltFlinta.sok} av ${svalt.tot + svaltFlinta.tot} val)`, svalt.sok + svaltFlinta.sok === 0],
      // vid svält bärs maten först (steg 10.2.6): det andra väger som om det låg längre bort
      [`när byn svälter bärs maten på marken in före grenarna (${barBar && barBar.x < c.x ? 'maten' : 'grenarna'} först)`, !!barGren && !!barGrenRik && !!barBar && barBar.x < c.x],
    ];
  },
};

SCENARIER.seder = {
  lang: true,
  text: 'Sederna håller sig mellan -1 och 1 och rör sig mot det invånarna drar åt: en flitig by drar Plikt uppåt och får högre pliktkänsla än en lat. Yrket kommer av vanan',
  kor: () => {
    const s = createState(4, START);
    kor(s, 3 * 24);
    const inom = (q: State) => Object.values(q.seder.v).every(v => v >= -1 && v <= 1);
    const vuxna = (q: State) => living(q).filter(p => ageOf(p, q.now) >= SIM.ALDER.vuxen);
    // två kopior av byn där alla är flitiga (flit 20) eller lata (1). Sederna rör sig i två dygn (två år i spelet)
    // följderna av det byn redan upplevt (överflödet drar mot Vila, steg 16.3.319) tas bort i båda, så att bara fliten mäts
    const med = (flit: number) => { const q = SIM.cloneState(s); for (const p of living(q)) { p.pot.flit = flit; p.foljd = undefined; } return q; };
    const fl = med(20), la = med(1), mal = (q: State) => SIM.sederTarget(q).arbete;
    const fore = [fl, la].map(q => ({ v: q.seder.v.arbete, mal: mal(q) }));
    for (const q of [fl, la]) { SIM.stepSeder(q); q.now += 2 * DAY; SIM.stepSeder(q); }
    const narmare = [fl, la].every((q, i) => Math.abs(mal(q) - q.seder.v.arbete) < Math.abs(fore[i].mal - fore[i].v) - 0.05);
    const lang = SIM.cloneState(fl); lang.now += 40 * DAY; SIM.stepSeder(lang); // länge i ett svep: aldrig över 1
    // pliktkänslan: samma person i båda byarna, och samma by med seden Plikt på 1 och -1
    const p = vuxna(fl)[0]!, q = vuxna(la).find(x => x.id === p.id)!, pf = SIM.duty(fl, p), pl = SIM.duty(la, q);
    const sed = (v: number) => { const t = SIM.cloneState(s); t.seder.v.arbete = v; return SIM.duty(t, vuxna(t)[0]!); };
    // yrket kommer av vanan: 20 timmars jakt ger Jägare, och att fälla och hugga ger Trähuggare
    const t = SIM.cloneState(s), [j, h, ...ovriga] = vuxna(t);
    for (const x of vuxna(t)) { x.tag = undefined; x.kallad = undefined; x.habit = { samla: 6, ved: 4, vila: 2 }; }
    j.habit = { jakt: 20, samla: 2 }; h.habit = { hugga: 12, falla: 8, samla: 2 };
    SIM.updateTags(t);
    // sederna formas av upplevelserna (steg 4.5.4.9): alla vuxna minns att de var nära att svälta, och när de dör är det borta
    // det byn redan upplevt de tre dygnen (egna tekniker) tas bort först, så att bara svälten mäts
    // (och följderna av det, som sedan steg 16.3.324 är en egen rad)
    const svalt = SIM.cloneState(s); for (const x of living(svalt)) { x.upp = []; x.foljd = undefined; }
    const svaltFore = SIM.sederTarget(svalt).forsiktighet;
    for (const x of vuxna(svalt)) x.upp = [{ k: 'svalt', a: 20, e: {}, v: 1, t: svalt.now }];
    const svaltEfter = SIM.sederTarget(svalt), drag = SIM.sedDrag(svalt)[0];
    for (const x of vuxna(svalt)) x.died = svalt.now;
    const ingaKvar = !SIM.sedDrag(svalt).some(r => r.k === 'svalt');
    const okanda = [...SIM.TAGS.flatMap(g => g.acts).filter(a => !(a in ACTS)), ...SIM.TAGS.filter(g => !g.acts.length).map(g => g.tag)];
    return [
      [`de som var nära att svälta drar Förutseende från ${svaltFore.toFixed(2)} till ${svaltEfter.forsiktighet.toFixed(2)} (och Plikt), det som format sederna visar det först (${drag?.k}), och när de dött är det borta`, svaltEfter.forsiktighet > Math.min(svaltFore + 0.2, 0.99) && drag?.k === 'svalt' && drag.n === vuxna(s).length && ingaKvar],
      [`sederna ligger mellan -1 och 1 efter tre dygn (tre år i spelet) och efter 40 dygn i ett svep`, inom(s) && inom(fl) && inom(la) && inom(lang)],
      [`en flitig by drar Plikt mot ${fore[0].mal.toFixed(2)} och en lat mot ${fore[1].mal.toFixed(2)}`, fore[0].mal > 0.5 && fore[1].mal < -0.5],
      [`efter två dygn har Plikt rört sig mot målet: flitig ${fore[0].v.toFixed(2)} → ${fl.seder.v.arbete.toFixed(2)}, lat ${fore[1].v.toFixed(2)} → ${la.seder.v.arbete.toFixed(2)}`, narmare && fl.seder.v.arbete > la.seder.v.arbete + 0.5],
      [`pliktkänslan är högre i den flitiga byn (${pf.toFixed(2)} mot ${pl.toFixed(2)}) och högre med seden Plikt (${sed(1).toFixed(2)} mot ${sed(-1).toFixed(2)}), alltid mellan ${SIM.SED.pliktMin} och ${SIM.SED.pliktMax}`,
        pf > pl && sed(1) > sed(-1) && [pf, pl, sed(1), sed(-1)].every(v => v >= SIM.SED.pliktMin && v <= SIM.SED.pliktMax)],
      [`vanan ger yrket: ${j.name} (jakt 20 timmar) kallas ${j.tag ?? 'inget'}, ${h.name} (fälla och hugga) ${h.tag ?? 'inget'}${ovriga.length ? `, de andra ${ovriga.map(x => x.tag ?? 'inget').join(', ')}` : ''}`,
        j.tag === 'Jägare' && !!j.kallad?.includes('Jägare') && h.tag === 'Trähuggare' && !ovriga.some(x => x.tag === 'Jägare' || x.tag === 'Trähuggare')],
      [`yrkena räknar bara handlingar som finns${okanda.length ? ` (okända: ${okanda.join(', ')})` : ''}`, !okanda.length],
    ];
  },
};

SCENARIER.samtal = {
  text: 'Samtalen ändrar relationerna: varje samtal räknas och fyller på umgänget, osams grälar, ett par som blivit ovänner går isär, två förälskade blir ett par, och en lärdom sprids utan att platsen räknas som nyss sedd',
  kor: () => {
    const s = createState(3, START); klockan(s, 12);
    const ny = (sex: 'm' | 'k', alder: number) => nyInvanare(s, sex, alder);
    const prata = (a: Person, b: Person, n: number) => { const ev: SIM.TalkEvent[] = []; for (let i = 0; i < n; i++) SIM.converse(s, a, [b], ev); return ev; };
    // två bekanta män pratar tio gånger
    const [a, b] = [ny('m', 25), ny('m', 30)], r1 = getRel(s, a, b);
    r1.op = 10; a.social = b.social = 0.3;
    const ev1 = prata(a, b, 10);
    // två som är osams grälar ibland (sällan sedan steg 2.12.6, så att det inte blir en spiral), och ett gräl gör dem mer osams
    const [c, d] = [ny('k', 27), ny('k', 33)], r2 = getRel(s, c, d);
    let gral = 0, gralSanker = true;
    for (let n = 0; n < 200; n++) { r2.op = -60; const ev = prata(c, d, 1); if (ev[0].kind === 'gräl') { gral++; if (r2.op >= -60) gralSanker = false; } }
    // ett par som blivit ovänner går isär
    const [e, f] = [ny('m', 28), ny('k', 26)], r3 = getRel(s, e, f);
    e.partner = f.id; f.partner = e.id; r3.op = -60;
    prata(e, f, 1);
    // två förälskade goda vänner utan partner blir ett par
    const [g, h] = [ny('m', 24), ny('k', 23)], r4 = getRel(s, g, h);
    r4.op = 80; r4.rom = 99;
    prata(g, h, 1);
    // en lärdom om en plockad plats (sedd för tio timmar sedan, hoppas växa tillbaka) berättas tills den andra kan den
    const [i, j] = [ny('k', 40), ny('m', 35)], area = areaOf(i.x, i.y), t0 = s.now - 10 * HOUR;
    i.lardomar = [{ k: 'samla', a: area, v: 0.2, g: 3, c: 1, t: t0, led: 0 }]; j.lardomar = [];
    getRel(s, i, j).op = 50;
    const l = i.lardomar[0]!, hopp0 = hoped(s, l);
    let samtal = 0;
    while (!findL(j, 'samla', area) && samtal < 300) { prata(i, j, 1); samtal++; }
    const fick = findL(j, 'samla', area);
    return [
      [`tio samtal räknas (${r1.talks}), umgänget fylls på (${a.social.toFixed(2)}) och vänskapen ändras (10 → ${r1.op.toFixed(1)}, ${ev1.filter(x => x.good).length} av 10 gick bra)`, r1.talks === 10 && ev1.length === 10 && a.social > 0.8 && b.social > 0.8 && r1.op !== 10],
      [`två som är osams grälar ibland (${gral} av 200 samtal)${gralSanker ? '' : ', men ett gräl gjorde dem inte mer osams'}`, gral >= 3 && gral <= 60 && gralSanker],
      [`ett par som blivit ovänner går isär${e.partner === undefined && f.partner === undefined ? '' : ' (de är kvar som par)'}`, e.partner === undefined && f.partner === undefined && r3.rom === SIM.SAMTAL.skiltRom],
      [`två förälskade goda vänner blir ett par${g.partner === h.id && h.partner === g.id ? '' : ' (de blev det inte)'}`, g.partner === h.id && h.partner === g.id],
      [`en lärdom sprids i ett samtal: ${j.name} kan platsen efter ${samtal} samtal${fick ? ` (${fick.led} led från källan)` : ''}`, !!fick && fick.src === i.id],
      [`att berätta om platsen gör den inte nyss sedd: berättarens tid flyttades ${((l.t - t0) / HOUR).toFixed(0)} timmar, hoppet om återväxt ${hopp0.toFixed(2)} → ${hoped(s, l).toFixed(2)}, och den som lyssnade fick ${fick?.t === t0 ? 'samma tid' : 'en annan tid'}`, !(fick && (l.t !== t0 || fick.t !== t0))],
    ];
  },
};

SCENARIER.charmvikt = {
  text: 'Karisman väger tyngst i vänskapen och skönheten i förälskelsen (steg 16.3.338): tre lika personer med samma kemi, likhet och empati pratar lika mycket med samma person. Den karismatiska (17 och 3) får den starkaste vänskapen och den vackra (3 och 17) den starkaste förälskelsen, och den som har 17 i båda ligger högst i båda. Handlaren tycker om dem med samma vikter som vänskapen',
  kor: () => {
    const SAMTAL_N = 20, OMG = 60, van = [0, 0, 0], rom = [0, 0, 0], prat = [0, 0, 0];
    const slag: [karisma: number, skonhet: number][] = [[17, 3], [3, 17], [17, 17]];
    let par = 0;
    const by = createState(1, START); klockan(by, 12);
    for (let i = 0; i < OMG; i++) slag.forEach(([karisma, skonhet], j) => {
      // samma by, samma två och samma slump för alla tre; bara den andras karisma och skönhet skiljer
      const s = SIM.cloneState(by);
      const a = nyInvanare(s, 'm', 25), b = nyInvanare(s, 'k', 25);
      for (const p of [a, b]) for (const k of SIM.STATS) p.pot[k] = 10;
      Object.assign(b.pot, { karisma, skonhet });
      a.rngs = { samtal: i * 7919 }; // en egen slump i varje omgång, samma för alla tre
      const r = getRel(s, a, b); r.chem = 0; r.op = 0; r.rom = 0;
      for (let n = 0; n < SAMTAL_N; n++) SIM.converse(s, a, [b]);
      van[j] += r.op / OMG; rom[j] += r.rom / OMG; prat[j] += r.talks;
      if (a.partner !== undefined) par++;
    });
    // handlaren: samma bybo med de tre sorternas egenskaper
    const s = createState(6, START); rikBy(s); SIM.skickaHandlare(s);
    const h = s.handlare!, p = living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const tycke = slag.map(([karisma, skonhet]) => { Object.assign(p.pot, { karisma, skonhet }); return SIM.gillar(s, h, p); });
    const f = (l: number[], d = 1) => `karismatisk ${l[0].toFixed(d)}, vacker ${l[1].toFixed(d)}, båda ${l[2].toFixed(d)}`;
    return [
      [`alla har pratat lika mycket (${prat.join(', ')} samtal), och inga blev ett par under tiden (${par})`, prat.every(n => n === SAMTAL_N * OMG) && par === 0],
      [`den karismatiska har starkare vänskap än den vackra, och den med båda starkast (${f(van)})`, van[0] > van[1] && van[2] > van[0]],
      [`den vackra har starkare förälskelse än den karismatiska, och den med båda starkast (${f(rom)})`, rom[1] > rom[0] && rom[2] > rom[1]],
      [`handlaren tycker mer om den karismatiska än om den vackra, och mest om den med båda (${f(tycke, 2)})`, tycke[0] > tycke[1] && tycke[2] > tycke[0]],
    ];
  },
};

SCENARIER.flirtkarisma = {
  text: 'Den karismatiska flirtar oftare (steg 16.3.342): två ensamma vuxna i samma by har samma kemi till samma person och pratar lika många gånger med hen. Den med karisma 17 flirtar oftare än den med karisma 4, och den med karisma 10 hamnar emellan. Den som redan har en partner flirtar inte med någon annan, hur karismatisk hen än är',
  kor: () => {
    const N = 1500, slag = [17, 10, 4], s = createState(1, START); klockan(s, 12);
    const b = nyInvanare(s, 'k', 25), fru = nyInvanare(s, 'k', 25);
    const prova = (karisma: number, partner?: Person) => {
      const a = nyInvanare(s, 'm', 25), ev: TalkEvent[] = [];
      for (const k of SIM.STATS) a.pot[k] = 10;
      a.pot.karisma = karisma;
      if (partner) { a.partner = partner.id; partner.partner = a.id; }
      a.rngs = { samtal: 7919 }; // samma slump för alla
      const r = getRel(s, a, b);
      // varje samtal börjar från samma relation, så att det som räknas är valet och inte hur det gick förra gången
      for (let n = 0; n < N; n++) { r.chem = 0.2; r.op = 0; r.rom = 0; SIM.converse(s, a, [b], ev); }
      return { flirt: ev.filter(e => e.kind === 'flirt').length, prat: ev.length };
    };
    const [hog, mitt, lag] = slag.map(k => prova(k)), gift = prova(17, fru);
    return [
      [`alla har pratat lika mycket (${[hog, mitt, lag, gift].map(x => x.prat).join(', ')} samtal), och ingen blev ett par med henne`, [hog, mitt, lag, gift].every(x => x.prat === N) && b.partner === undefined],
      [`den med karisma 17 flirtar oftare än den med karisma 4 (${hog.flirt} mot ${lag.flirt} av ${N} samtal)`, hog.flirt > lag.flirt * 1.3],
      [`den med karisma 10 flirtar mer än den med 4 och mindre än den med 17 (${mitt.flirt})`, mitt.flirt > lag.flirt && mitt.flirt < hog.flirt],
      [`den som har en partner flirtar inte med någon annan (${gift.flirt})`, gift.flirt === 0],
    ];
  },
};

SCENARIER.likasinnade = {
  text: 'Likheten räknar också värderingar och intressen (steg 16.3.346): av två par med samma kemi och samma egenskaper blir paret med samma tro, samma åsikter och samma yrke bättre vänner än paret som skiljer sig i allt tre. Värderingarna och intressena drar var för sig, skalan går från ungefär -0,9 till 1, det ett barn saknar räknas inte in, och likheten räknas om högst en gång per timme och par',
  kor: () => {
    const s = createState(3, START); klockan(s, 12);
    const asikter = { arbete: 0.7, gemenskap: 0.7, barn: 0.7, nyfikenhet: 0.7, forsiktighet: 0.7 }; // sederna som är öppna från början
    // sex par med samma egenskaper och samma kemi; det enda som skiljer är åsikterna, tron, yrket och fritiden
    const ny = (sida: 1 | -1, varde: boolean, intresse: boolean, alder = 25) => {
      const p = nyInvanare(s, 'm', alder); for (const k of SIM.STATS) p.pot[k] = 10;
      p.andlig = 50; p.tro = p.tag = undefined; p.habit = {};
      if (varde) { p.sedTal = { v: Object.fromEntries(Object.entries(asikter).map(([k, v]) => [k, v * sida])), t: s.now }; p.tro = sida > 0 ? 1 : 2; }
      if (intresse) { p.tag = sida > 0 ? 'Jägare' : 'Odlare'; p.habit = sida > 0 ? { sport: 6, leka: 2, sova: 20 } : { lasa: 6, strand: 2, sova: 20 }; }
      return p;
    };
    const par = (olika: boolean, varde = true, intresse = true) => [ny(1, varde, intresse), ny(olika ? -1 : 1, varde, intresse)] as const;
    const lika = par(false), skilda = par(true), vLika = par(false, true, false), vSkilda = par(true, true, false), iLika = par(false, false, true), iSkilda = par(true, false, true);
    const lik = ([a, b]: readonly [Person, Person], t = s) => SIM.likhetNu(t, a, b);
    // samtalen: samma par i många kopior av byn, tjugo samtal i varje med tio minuter emellan, med samma slump för paren
    const vanskap = ([a0, b0]: readonly [Person, Person]) => {
      let sum = 0;
      for (let i = 0; i < 40; i++) {
        const t = SIM.cloneState(s), a = byId(t, a0.id)!, b = byId(t, b0.id)!, r = getRel(t, a, b);
        r.chem = 0; r.op = 0; a.rngs = { samtal: i * 7919 }; b.rngs = { samtal: i * 104729 };
        for (let n = 0; n < 20; n++) { for (const p of [a, b]) p.hunger = p.warm = p.health = p.rest = p.social = 1; t.now += 10 * SIM.MIN; SIM.converse(t, a, [b]); }
        sum += r.op;
      }
      return sum / 40;
    };
    const [vanL, vanS, vanVL, vanVS, vanIL, vanIS] = [lika, skilda, vLika, vSkilda, iLika, iSkilda].map(vanskap);
    // ytterligheterna och barnet
    const [x, y] = par(true); for (const k of SIM.STATS) { x.pot[k] = 20; y.pot[k] = 1; }
    for (const [p, v] of [[x, 5], [y, -5]] as const) p.sedTal = { v: Object.fromEntries(SIM.SED_LIST.map(k => [k, v])), t: s.now };
    const barn = ny(1, false, false, 4), vuxen = ny(1, false, false); vuxen.tro = 1; vuxen.tag = 'Jägare'; vuxen.habit = { sport: 6 };
    const likBarn = lik([barn, vuxen]); // samma egenskaper och samma dragning: bara det som finns hos båda, alltså helt lika
    // en gång per timme och par: ett byte av tro märks först nästa timme, från båda hållen
    const t = SIM.cloneState(s); t.now = Math.ceil(t.now / HOUR) * HOUR + 60 * SIM.SEC;
    const [ta, tb] = lika.map(p => byId(t, p.id)!), samtal = (a: Person, b: Person, i = t) => SIM.simulera(() => SIM.similarity(i, a, b)) /* som i samtalen: klockan räknar */, f1 = samtal(ta, tb); tb.tro = 2;
    const f2 = samtal(tb, ta), over = SIM.franOverlamning(SIM.overlamna(t)), f3 = samtal(byId(over, ta.id)!, byId(over, tb.id)!, over);
    t.now += HOUR; const f4 = samtal(ta, tb);
    // likheten i byn som lever av sig själv håller sig på skalan
    const by = createState(6, START); kor(by, 12);
    const v = living(by), alla = v.flatMap((p, i) => v.slice(i + 1).map(q => SIM.likhetNu(by, p, q)));
    return [
      [`paret som delar tro, åsikter och yrke blir bättre vänner än paret som skiljer sig i allt tre (${vanL.toFixed(1)} mot ${vanS.toFixed(1)}, likheten ${lik(lika).toFixed(2)} mot ${lik(skilda).toFixed(2)})`, vanL > vanS + 5],
      [`samma åsikter och tro räcker (${vanVL.toFixed(1)} mot ${vanVS.toFixed(1)})`, vanVL > vanVS && lik(vLika) > lik(vSkilda)],
      [`samma yrke och fritid räcker (${vanIL.toFixed(1)} mot ${vanIS.toFixed(1)})`, vanIL > vanIS && lik(iLika) > lik(iSkilda)],
      [`skalan är som förut: ${lik([x, y]).toFixed(2)} för två som skiljer sig i allt, ${lik(lika).toFixed(2)} för två som är lika i allt`, Math.abs(lik([x, y]) + 0.9) < 1e-9 && Math.abs(lik(lika) - 1) < 1e-9],
      [`ett barn utan tro, yrke och vanor är inte olik den vuxna för det (${likBarn.toFixed(2)})`, Math.abs(likBarn - 1) < 0.02],
      [`likheten räknas en gång per timme och par (${f1.toFixed(2)}, ${f2.toFixed(2)}, i arbetaren ${f3.toFixed(2)}, nästa timme ${f4.toFixed(2)})`, f1 === f2 && f3 === f1 && f4 < f1],
      [`i en by som lever av sig själv skiljer paren sig, på samma skala (${Math.min(...alla).toFixed(2)} till ${Math.max(...alla).toFixed(2)}, ${alla.length} par)`, alla.length > 0 && alla.every(q => q >= -0.9 && q <= 1) && Math.max(...alla) - Math.min(...alla) > 0.2],
    ];
  },
};

SCENARIER.samtalslogg = {
  text: 'Relationen minns samtalen som formade den (steg 16.3.344): efter många småprat, ett stort gräl och en försoning finns det första samtalet, grälet och försoningen kvar, resten är de som ändrade tycket mest, och listan är aldrig längre än taket. Ett tryck på relationen i relationsfliken visar dem i tidsordning med ämnets symbol och en pil upp eller ner. I en by som lever av sig själv får de som pratat med varandra sin lista',
  kor: () => {
    utanWebblasare();
    const s = createState(3, START); klockan(s, 12); setByn(s);
    const a = nyInvanare(s, 'm', 25), b = nyInvanare(s, 'm', 30), r = getRel(s, a, b);
    r.chem = 0; r.op = 0;
    // varje samtal skrivs upp här bredvid: listan ska vara det första och de som ändrade mest av just dem
    const alla: { t: number; slag: string; d: number }[] = []; let langst = 0;
    const prata = (op: number) => {
      for (const p of [a, b]) p.hunger = p.warm = p.health = p.rest = 1;
      s.now += 10 * SIM.MIN; r.op = op;
      const ev: SIM.TalkEvent[] = []; SIM.converse(s, a, [b], ev);
      alla.push({ t: s.now, slag: ev[0].kind, d: r.op - op }); langst = Math.max(langst, r.logg!.length);
      return ev[0].kind;
    };
    const till = (slag: string, op: number) => { for (let i = 0; i < 3000; i++) if (prata(op) === slag) return alla[alla.length - 1]; return undefined; };
    prata(0); const forst = alla[0];
    for (let i = 0; i < 60; i++) prata(0);
    const gral = till('gräl', -60);
    const forson = till('försoning', -30);
    for (let i = 0; i < 60; i++) prata(0);
    const logg = r.logg!, finns = (x?: { t: number; slag: string }) => !!x && logg.some(l => l.t === x.t && l.slag === x.slag);
    const kvar = alla.slice(1).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, SIM.REL.loggMax - 1), minst = Math.min(...logg.slice(1).map(l => Math.abs(l.d)));
    // rutan: stängd visar den inget, och ett tryck visar posterna
    uiLage.selected = a.id; uiLage.personDel = 'rel';
    const del = () => /<div class="[^"]*samlogg">.*?<\/div>/s.exec(personFlik.html())?.[0] ?? '', stangd = del();
    hjalpKlick({ closest: () => ({ dataset: { hjalp: `rt-${a.id}-${b.id}-mer` } }) } as unknown as HTMLElement);
    const oppen = del(), pilar = [...oppen.matchAll(/class="trend (up|down)"/g)].map(x => x[1]), ord = [...oppen.matchAll(/<span>([^<,]+)[^<]*<\/span><span>År/g)].map(x => x[1].toLowerCase());
    // en by som lever av sig själv i ett halvt dygn
    const by = createState(6, START); kor(by, 12);
    const pratat = Object.entries(by.rels).filter(([k, x]) => x.talks > 0 && !k.startsWith('-')).map(([, x]) => x), med = pratat.filter(x => { const n = x.logg?.length ?? 0; return n > 0 && n <= Math.min(x.talks, SIM.REL.loggMax); }); // gästerna har negativa id
    return [
      [`efter ${alla.length} samtal finns det första kvar, fast det bara ändrade ${forst.d.toFixed(2)} (${logg[0].slag})`, logg[0].t === forst.t && logg[0].slag === forst.slag],
      [`det stora grälet (${gral?.d.toFixed(1)}) och försoningen (${forson?.d.toFixed(1)}) finns kvar`, finns(gral) && finns(forson) && gral!.d < 0 && forson!.d > 0],
      [`resten är de som ändrade tycket mest: det minsta som är kvar ändrade ${minst.toFixed(2)}, och alla ${kvar.length} största finns`, kvar.length === SIM.REL.loggMax - 1 && kvar.every(finns)],
      [`varje post har tiden, slaget, ämnet och ändringen, i tidsordning`, logg.every((l, i) => !!SIM.AMNEN[l.k] && alla.some(x => x.t === l.t && x.slag === l.slag && x.d === l.d) && (!i || l.t > logg[i - 1].t))],
      [`listan är aldrig längre än taket (${langst} av ${SIM.REL.loggMax})`, langst === SIM.REL.loggMax],
      [`stängd visar relationen inga samtal, och ett tryck visar alla i ordning (${ord.join(', ')})`, stangd === '' && ord.join() === logg.map(l => l.slag).join()],
      [`med ämnets symbol och en pil åt rätt håll (${pilar.map(x => x === 'up' ? '▲' : '▼').join('')})`, (oppen.match(/<img class="ikon"/g) ?? []).length === logg.length && pilar.join() === logg.map(l => l.d > 0 ? 'up' : 'down').join()],
      [`i en by som lever av sig själv har de som pratat sin lista (${med.length} av ${pratat.length} par)`, pratat.length > 0 && med.length === pratat.length],
    ];
  },
};

SCENARIER.deladnod = {
  text: 'De som gått igenom något svårt ihop kommer varandra närmare (steg 16.3.343): två som båda svalt samma vinter har bättre relation efteråt än samma två i en by där bara den ena svalt, också när svälten inte fastnade som en upplevelse. Samma svält räknas en gång per par, en ny svält långt senare räknas igen, och två som svalt med flera år emellan har inte gått igenom den ihop. En hård vinter binder hälften så mycket, och en händelse som inte är en motgång inget alls. Relationens text berättar vad de gått igenom',
  kor: () => {
    const by = createState(1, START); klockan(by, 12);
    const a0 = nyInvanare(by, 'm', 25), b0 = nyInvanare(by, 'k', 25), barn0 = nyInvanare(by, 'k', 1);
    for (const p of living(by)) p.hunger = p.warm = p.health = 1;
    { const r = getRel(by, a0, b0); r.chem = 0; r.op = 0; }
    SIM.stepUppvaxt(by);
    // samma by varje gång; det enda som skiljer är vem som svälter, och när
    const prova = () => {
      const s = SIM.cloneState(by), a = byId(s, a0.id)!, b = byId(s, b0.id)!, r = getRel(s, a, b);
      const timme = (h = 1) => { s.now += h * HOUR; SIM.stepUppvaxt(s); };
      const svalt = (p: Person, h = 1) => { p.hunger = 0; p.health = SIM.UPPV.naraHalsa - 0.1; timme(h); p.hunger = p.health = 1; timme(); };
      return { s, a, b, r, svalt, text: () => SIM.relationText(s, a, b, r).join(' ') };
    };
    const ihop = prova(), ensam = prova(), isar = prova(), DYGN = DAY / HOUR;
    ihop.svalt(ihop.a); ihop.svalt(ihop.b);
    ensam.svalt(ensam.a); ensam.svalt(ensam.a);
    const op1 = ihop.r.op, minne = [ihop.a, ihop.b].filter(p => p.upp?.some(u => u.k === 'svalt')).length;
    // samma svält slår till igen, för båda och två gånger
    ihop.svalt(ihop.a, 6); ihop.svalt(ihop.b, 6); ihop.svalt(ihop.a, 6);
    const op2 = ihop.r.op, n2 = ihop.r.minns?.delat;
    // en ny svält många år senare
    ihop.svalt(ihop.a, (SIM.UPPV.bandDygn + 3) * DYGN); const op3a = ihop.r.op; ihop.svalt(ihop.b); const op3 = ihop.r.op;
    isar.svalt(isar.a); isar.svalt(isar.b, (SIM.UPPV.bandDygn + 1) * DYGN);
    // i tjugo byar med olika slump: de som ingen av dem minns som en upplevelse kommer ändå närmare
    let glomda = 0, narmareGlomda = 0;
    for (let i = 0; i < 20; i++) {
      const x = prova(); x.a.rngs = { uppvaxt: i * 7919 }; x.b.rngs = { uppvaxt: i * 104729 };
      x.svalt(x.a); x.svalt(x.b);
      if (![x.a, x.b].some(p => p.upp?.some(u => u.k === 'svalt'))) { glomda++; if (x.r.op === op1) narmareGlomda++; }
    }
    // hela byn är med om en hård vinter, som när motgången börjar (motgang.ts); och om något som inte är en motgång
    const vinter = prova(), teknik = prova(), relBarn = () => vinter.s.rels[SIM.relKey(vinter.a.id, barn0.id)]?.minns?.delat ?? 0;
    SIM.allaBarn(vinter.s, 'hardVinter'); SIM.allaBarn(teknik.s, 'uppfinning', 'lärde sig fläta korgar');
    const opV = vinter.r.op; vinter.svalt(vinter.a); vinter.svalt(vinter.b);
    return [
      [`två som svalt samma vinter står varandra närmare än samma två när bara den ena svalt (${op1} mot ${ensam.r.op})`, op1 > ensam.r.op && ensam.r.op === 0],
      [`samma svält räknas en gång per par, också när de svälter flera gånger under den (${op2}, ${n2} gång)`, op2 === op1 && n2 === 1],
      [`en ny svält senare räknas först när båda svälter (${op3a}), och då en gång till (${op3})`, op3a === op1 && op3 > op1 && ihop.r.minns?.delat === 2],
      [`två som svalt med ${SIM.UPPV.bandDygn + 1} år emellan har inte gått igenom det ihop (${isar.r.op})`, isar.r.op === 0],
      [`de kommer närmare också när svälten inte fastnade hos någon av dem (${narmareGlomda} av ${glomda} par; i den första byn minns ${minne} av 2 den)`, glomda > 0 && narmareGlomda === glomda],
      [`en hård vinter binder hälften så mycket som svälten (${opV} mot ${op1}), och den som är för liten för att minnas den binds inte`, opV * 2 === op1 && relBarn() === 0],
      [`något som inte är en motgång binder ingen (${teknik.r.op})`, teknik.r.op === 0],
      [`relationens text säger vad de gått igenom: "${/De har gått[^.]*\./.exec(vinter.text())?.[0] ?? ''}", och inget för de andra`, vinter.text().includes('De har gått igenom en hård vinter och en svält ihop.') && !ensam.text().includes('gått igenom')],
    ];
  },
};

SCENARIER.liv = {
  lang: true,
  text: 'Födsel och åldrande: ett par får ett barn med rätt mor och far, barnets far är den hon blev gravid med, en mor som dör i barnsäng gör inget mer, och styrkan växer upp i åren och avtar på äldre dagar (att trängsel leder till flytt prövas i utflyttning)',
  // varje mor dör i barnsäng (annars några procent, FORLOPP i forlossning.ts), och paret blir gravida inom någon timme i stället för inom ett par dygn
  env: { BALANS: 'forlossning.morRisk=10000,forlossning.barnRisk=0,steg.chans=30' },
  kor: () => {
    // födseln prövas: dör modern av något annat innan barnet fötts (en olycka på jakten), prövas nästa by
    const prova = (fro: number) => {
      const s = createState(fro, START);
      for (const p of living(s)) p.partner = undefined; // inga andra par
      const m = nyInvanare(s, 'm', 26), w = nyInvanare(s, 'k', 24);
      m.partner = w.id; w.partner = m.id;
      let gravidMed: number | undefined, efter: string | undefined, steg = 0;
      for (; steg < 3 * STEG_DYGN && w.died === undefined; steg++) {
        step(s, BEAT);
        if (gravidMed === undefined && w.pregnantSince !== undefined) gravidMed = w.pregnantBy;
        if (w.died !== undefined) efter = w.task ? `${w.task.act} (${w.task.why ?? ''})` : '';
      }
      return { s, m, w, gravidMed, efter, steg };
    };
    let f = prova(9);
    for (let fro = 10; fro < 14 && f.w.died !== undefined && f.w.cause !== 'i barnsäng'; fro++) f = prova(fro);
    const { s, m, w, gravidMed, efter, steg } = f;
    const barn = s.people.find(c => c.mother === w.id);
    // hon blev gravid med en, och har en annan partner när barnet föds
    const w2 = nyInvanare(s, 'k', 25), m1 = nyInvanare(s, 'm', 27), m2 = nyInvanare(s, 'm', 29);
    w2.partner = m2.id; m2.partner = w2.id; w2.pregnantSince = s.now - DAY; w2.pregnantBy = m1.id;
    SIM.birth(s, w2);
    const barn2 = s.people.find(c => c.mother === w2.id);
    // styrkan efter åldern: ett barn, en vuxen och en gammal (samma person)
    const st = (alder: number) => stat(m, 'styrka', m.born + alder * DAY);
    return [
      [`${w.name} blev gravid med sin partner ${m.name}`, gravidMed === m.id],
      [`ett barn föddes efter ${(steg / STEG_DYGN).toFixed(1)} dygn (år i spelet)${barn ? `: ${barn.name}, med rätt mor och far` : ''}, och byn räknade det (${s.stat?.fodda ?? 0})`, !!barn && barn.father === m.id && (s.stat?.fodda ?? 0) >= 1],
      [`modern dog i barnsäng (${w.cause ?? 'lever'}) och är inte längre bland de levande`, w.cause === 'i barnsäng' && !living(s).includes(w)],
      [`en mor som dör i barnsäng får ingen ny uppgift i samma steg${efter ? ` (${w.name} fick ${efter})` : ''}`, !efter],
      [`ett barn som föds medan modern har en ny partner får sin mor och den far hon blev gravid med${barn2 && barn2.father !== m1.id ? ` (fadern blev ${barn2.father === m2.id ? 'moderns partner när barnet föddes' : `nr ${barn2.father}`})` : ''}`, !!barn2 && barn2.mother === w2.id && barn2.father === m1.id],
      [`styrkan växer upp i åren och avtar på äldre dagar: ${st(5).toFixed(1)} vid 5 år, ${st(30).toFixed(1)} vid 30 och ${st(75).toFixed(1)} vid 75`, st(5) < st(30) && st(75) < st(30)],
      [`åldern följer tiden: ${m.name} är ${ageOf(m, s.now).toFixed(1)} år efter ${(steg / STEG_DYGN).toFixed(1)} dygn`, Math.abs(ageOf(m, s.now) - (26 + steg / STEG_DYGN)) < 1e-3], // (klockan kan ligga en bit av ett slag efter: s.skuld, steg 10.2.14)
    ];
  },
};

SCENARIER.utflyttning = {
  text: 'Utflyttning: ur en trång och missnöjd by flyttar ett ungt par med sina barn under 14 år. De tar med sig det de orkar bära av sitt, resten blir byns, och det de bar på läggs ner. Finns inget ungt par ger sig en ensam ung vuxen av, och tar med sina barn under 14 år',
  kor: () => {
    // kolonisterna och 22 till är 50–56 år och för gamla för att flytta, ett par på 45 och 46 också. Det unga paret a och b har
    // barnen litet (5 år), mellan (8,5) och stor (15,5, vuxen). Alla tänker att det är trångt, och maten räcker länge
    const ny = () => {
      const s = createState(6, START); rikBy(s); setFood(s, 300); s.ting = [];
      for (const q of living(s)) { q.mother = q.father = q.partner = undefined; q.born = s.now - 52 * DAY; }
      for (let i = 0; i < 22; i++) nyInvanare(s, i % 2 ? 'm' : 'k', 50 + (i % 7));
      const c = nyInvanare(s, 'm', 46), d = nyInvanare(s, 'k', 45); c.partner = d.id; d.partner = c.id;
      const a = nyInvanare(s, 'm', 26), b = nyInvanare(s, 'k', 25); a.partner = b.id; b.partner = a.id;
      const barnet = (alder: number) => { const x = nyInvanare(s, alder > 10 ? 'm' : 'k', alder); x.mother = b.id; x.father = a.id; return x; };
      const litet = barnet(5), mellan = barnet(8.5), stor = barnet(15.5);
      for (const q of living(s)) SIM.think(q, 'Trångt', -0.6, s.now, 30 * DAY);
      gain(s, a, 'kott', 20); gain(s, b, 'kott', 20); gain(s, litet, 'bar', 10); addTool(s, 'kniv', a);
      barGrenar(s, a);
      return { s, a, b, c, d, litet, mellan, stor };
    };
    // regulate (befolkning.ts) som en gång i timmen i step, och tidyTools som i slutet av varje steg: det gör ett redskap som en utflyttad ägde till byns
    const flytta = (s: State) => { for (let i = 0; i < 500 && !s.stat?.utvandrade; i++) { regulate(s, 3600); tidyTools(s); s.now += HOUR; } };
    const { s, a, b, c, d, litet, mellan, stor } = ny();
    const kott0 = amountOf(s, 'kott'), grenar0 = grenarUte(s), pop0 = living(s).length;
    flytta(s);
    const grupp = [a, b, litet, mellan], kvar = living(s);
    const tog = kott0 - amountOf(s, 'kott');
    const agt = grupp.filter(q => Object.values(SIM.ownedAll(s, q.id)).some(v => v > 1e-9) || tingOf(s).some(t => t.agare === q.id)).map(q => q.name);
    const lagdaGrenar = grenarUte(s) - grenar0;
    // inget ungt par: en ensam ung vuxen ger sig av
    const e = ny();
    e.a.partner = e.b.partner = undefined;
    flytta(e.s);
    const gick = e.s.people.filter(q => q.left !== undefined);
    const vuxna = gick.filter(q => ageOf(q, q.left!) >= SIM.ALDER.vuxen);
    // den som utvisas lämnar ensam: partnern som blir kvar släpper hen, som när någon dör (kodgenomgången 3.10.25)
    const u = ny(); SIM.leave(u.s, u.c);
    return [
      [`byn är trång (${pop0} invånare) och missnöjd, och efter ${((s.now - START) / HOUR).toFixed(0)} timmar flyttade ${s.stat?.utvandrade ?? 0}`, (s.stat?.utvandrade ?? 0) > 0],
      [`det unga paret flyttade med sina två barn under 14 år (${grupp.filter(q => q.left !== undefined).length} av 4), och barnet på 15,5 år och det äldre paret blev kvar`, grupp.every(q => q.left !== undefined && !kvar.includes(q)) && s.stat?.utvandrade === 4 && kvar.includes(stor) && kvar.includes(c) && kvar.includes(d) && kvar.length === pop0 - 4],
      [`de som flyttade har ingen uppgift kvar`, grupp.every(q => q.task === undefined)],
      [`det de bar på lades ner: ${a.name} bar två grenar, och ${lagdaGrenar.toFixed(2)} grenar till ligger på marken och i förrådet`, Math.abs(lagdaGrenar - 2) <= 1e-6],
      [`de tog med sig ${tog.toFixed(1)} av sitt eget kött (de ägde 40), resten blev byns${agt.length ? ` (äger fortfarande: ${agt.join(', ')})` : ''}`, tog > 0 && tog <= 40 + 1e-6 && !agt.length && ownedSum(s, 'kott') < 1e-9 && ownedSum(s, 'bar') < 1e-9],
      [`utan ungt par gav sig en ensam ung vuxen av, med sina barn under 14 år (${gick.map(q => `${q.name}, ${ageOf(q, q.left!).toFixed(1)} år`).join('; ') || 'ingen'})`, vuxna.length === 1 && vuxna[0]!.partner === undefined && ageOf(vuxna[0]!, vuxna[0]!.left!) >= 16 && ageOf(vuxna[0]!, vuxna[0]!.left!) < 40 && gick.every(q => q === vuxna[0] || SIM.isParent(vuxna[0]!, q) && ageOf(q, q.left!) < SIM.ALDER.vuxen) && e.s.stat?.utvandrade === gick.length && !living(e.s).some(q => SIM.isParent(vuxna[0]!, q) && ageOf(q, e.s.now) < SIM.ALDER.vuxen)],
      [`paret som flyttade tillsammans är fortfarande ett par, och den som blir kvar när partnern utvisas släpper hen (${u.d.partner === undefined ? 'släppte' : 'har kvar ' + u.c.name})`, a.partner === b.id && b.partner === a.id && u.d.partner === undefined],
    ];
  },
};

SCENARIER.flyttskal = {
  text: 'Skälet att lämna byn (B.42): den som går väljs efter hur hen mår och banden till byn, och skälet, det som tyngde hen mest och byns skäl, står i krönikan, notisen och personen',
  kor: () => {
    const ny = () => {
      const s = createState(6, START); rikBy(s); setFood(s, 300); s.styre = undefined;
      for (const q of living(s)) { q.mother = q.father = q.partner = undefined; q.born = s.now - 25 * DAY; }
      for (let i = 0; i < 26; i++) nyInvanare(s, i % 2 ? 'm' : 'k', 25);
      for (const q of living(s)) SIM.think(q, 'Trångt', -0.2, s.now, 30 * DAY);
      const arg = living(s)[3];
      SIM.tanke(arg, 'gralade', s.now, { namn: living(s)[4].name, v: -0.5, tid: 30 * DAY });
      return { s, arg };
    };
    const { s, arg } = ny(), hus = living(s)[5];
    const v0 = SIM.flyttVikt(s, hus), vArg = SIM.flyttVikt(s, arg);
    for (const i of [6, 7, 8]) getRel(s, hus, living(s)[i]).op = 90;
    const barn = nyInvanare(s, 'm', 5); barn.mother = hus.id;
    const vBand = SIM.flyttVikt(s, hus);
    // den som går för att hen inte står ut: raden säger tanken
    SIM.flyttaUt(s, arg);
    const rad = s.hist!.kronika.find(k => k[2] === 'k_flytt')?.[1] ?? '', not = JSON.stringify((s.notiser?.lista ?? []).filter(n => n.id === 'utflytt'));
    // ur en trång by: skälet är tanken och byns
    const t = ny();
    for (let i = 0; i < 500 && !t.s.stat?.utvandrade; i++) { regulate(t.s, 3600); t.s.now += HOUR; }
    const gick = t.s.people.find(q => q.left !== undefined && q.flyttSkal), rad2 = t.s.hist!.kronika.find(k => k[2] === 'k_flytt')?.[1] ?? '';
    const st = ny(); st.s.styre = { historia: [], ledare: st.arg.id } as never; SIM.flyttaUt(st.s, st.arg); SIM.slutarStyre(st.s, 'lämnade byn');
    const slut = st.s.hist!.kronika.find(k => k[2] === 'k_ledareFlyttade')?.[1] ?? '';
    return [
      [`den som mår sämst går oftare (${vArg.toFixed(2)} mot ${v0.toFixed(2)})`, vArg > v0],
      [`den med vänner och barn i byn går mer sällan (${vBand.toFixed(2)})`, vBand < v0 * 0.6],
      [`raden i krönikan nämner tanken (${rad})`, rad.includes(arg.name) && !!arg.flyttSkal?.tanke && rad.includes(arg.flyttSkal.tanke)],
      [`notisen säger samma sak (${not.slice(0, 80)})`, not.includes(arg.flyttSkal?.tanke ?? '?')],
      [`ur den trånga byn står tanken och byns skäl (${rad2} ${JSON.stringify(gick?.flyttSkal)} ${gick?.name})`, !!gick && rad2.includes(gick.flyttSkal!.tanke!) && !!gick.flyttSkal!.byn && rad2.includes(gick.flyttSkal!.text!)],
      [`raden om ledaren som slutade säger skälet (${slut})`, slut.includes(st.arg.flyttSkal?.tanke ?? '?')],
    ];
  },
};

SCENARIER.personlighet = {
  text: 'Utpräglade personligheter: de flesta egenskaper är tydligt låga eller höga, balanserade personer är ovanliga, och barnen ärver egenskaperna utan att de drar mot mitten (steg 2.3.11)',
  kor: () => {
    const s = createState(1, START);
    const ps = Array.from({ length: 400 }, () => SIM.newPerson(s, 'm', s.now));
    const alla = ps.flatMap(p => SIM.STATS.map(k => p.pot[k]));
    const langtUt = (v: number) => Math.abs(v - 10) > 5;
    const utprag = alla.filter(langtUt).length / alla.length;
    const balans = ps.filter(p => SIM.STATS.every(k => Math.abs(p.pot[k] - 10) <= 4)).length / ps.length;
    // barn i tre släktled: varje par får två barn, och barnen paras med grannparets (inte med sitt syskon)
    let led = ps.slice(0, 200);
    for (let g = 0; g < 3; g++) {
      const nya: Person[] = [];
      for (let i = 0; i + 1 < led.length; i += 2) for (let b = 0; b < 2; b++) nya.push(SIM.newPerson(s, b ? 'k' : 'm', s.now, led[i], led[(i + 3) % led.length]));
      led = nya;
    }
    const barn = led.flatMap(p => SIM.STATS.map(k => p.pot[k]));
    const barnUtprag = barn.filter(langtUt).length / barn.length;
    return [
      [`${pct(utprag)} av egenskaperna är mer än 5 från mitten (förr ungefär 4 %)`, utprag > 0.45],
      [`${pct(balans)} är balanserade, med alla egenskaper inom 4 från mitten (förr ungefär en tredjedel)`, balans > 0.02 && balans < 0.15],
      [`efter tre släktled är ${pct(barnUtprag)} av barnens egenskaper mer än 5 från mitten`, barnUtprag > 0.4],
    ];
  },
};

SCENARIER.relationer = {
  text: 'Relationstyperna (steg 3.1.1): ett par som varit tillsammans i 14 dygn och är goda vänner gifter sig, ett gift par håller mer, två som tycker mycket om varandra blir bästa vänner och delar som släkt, den man hatar mest blir ärkefiende som man aldrig ger något, två med samma yrke som inte är vänner blir rivaler och arbetar lite hårdare, och en vuxen som lärt en ung mycket blir hens mentor. Allt skrivs i loggen och räknas',
  kor: () => {
    const s = createState(9, START);
    for (const p of living(s)) p.partner = undefined;
    const ny = (sex: 'm' | 'k', a: number) => { const p = nyInvanare(s, sex, a); for (const q of living(s)) if (q !== p) getRel(s, p, q).op = 0; return p; };
    const m = ny('m', 30), k = ny('k', 28), m2 = ny('m', 32), k2 = ny('k', 29);
    SIM.pair(s, m, k); SIM.pair(s, m2, k2);
    const r = getRel(s, m, k), r2 = getRel(s, m2, k2);
    r.op = 50; r.par = s.now - 15 * DAY; // tillsammans i 15 dygn och goda vänner
    r2.op = 10; r2.par = s.now - 15 * DAY; // ... men inte längre goda vänner
    const a = ny('m', 35), b = ny('m', 33), c = ny('k', 40), d = ny('k', 38);
    getRel(s, a, b).op = 85; // bästa vänner
    getRel(s, c, d).op = -90; // ärkefiender
    const j1 = ny('m', 25), j2 = ny('m', 27);
    j1.tag = 'Jägare'; j2.tag = 'Jägare'; getRel(s, j1, j2).op = 0; // samma yrke, inte vänner
    const lar = ny('k', 40), ung = ny('m', 12);
    lar.skill.hantverk = 12; ung.skill.hantverk = 2; const rl = getRel(s, lar, ung); rl.op = 45; rl.lart = 10;
    const fore = { ...s.stat };
    const rateFore = SIM.workRate(s, j1, 'jakt');
    SIM.stepRelationer(s);
    const st = (n: string) => (s.stat?.[n] ?? 0) - (fore[n] ?? 0), loggat = (t: string) => s.log.some(l => l.text.includes(t) || l.m === t);
    const typ = (p: Person, q: Person) => SIM.relTyper(s, p, q).map(t => t.namn);
    // ett gift par skiljer sig först under RELT.skiljGift, ett ogift redan under REL.gral
    const haller = SIM.skiljGrans(r) < SIM.skiljGrans(r2);
    // den bästa vännen räknas som familjen när man delar: man ger allt utom en portion och kan väcka hen (behov.ts)
    const somFamilj = SIM.isFamily(a, b) && !SIM.isFamily(j1, j2);
    // den bästa vännen som fäller eller hugger räknas som vedarbete när man väljer arbete (kodgenomgången 3.10.25)
    const vedVan = (['ved', 'falla', 'hugga'] as const).map(act => { b.task = { act, phase: 'do', tx: b.x, ty: b.y, until: s.now + HOUR, carry: 0 }; return SIM.bredvidVikt(s, a, 'ved', [a, b]); });
    b.task = undefined;
    return [
      [`paret som varit tillsammans i 15 dygn och är goda vänner gifter sig (${typ(m, k).join(', ')})`, r.gift !== undefined && st('gift') === 1 && loggat(`${m.name} och ${k.name} har gift sig`)],
      ['paret som inte längre är goda vänner gifter sig inte', r2.gift === undefined],
      ['ett gift par håller mer än ett ogift', haller],
      [`två som tycker mycket om varandra blir bästa vänner (${typ(a, b).join(', ')})`, a.bast === b.id && b.bast === a.id && st('bastaVan') === 1 && loggat('l_bastaVanner')],
      ['den bästa vännen delar som släkt', somFamilj],
      [`att den bästa vännen arbetar med trä lockar till vedarbetet, också när hen fäller eller hugger (${vedVan.map(x => x.toFixed(2)).join(', ')})`, vedVan.every(x => x === SIM.RELT.bastArbete)],
      [`den man hatar mest blir ärkefiende, och man ger hen aldrig något (${typ(c, d).join(', ')})`, c.arke === d.id && d.arke === c.id && st('arkefiende') === 2 && SIM.willing(s, c, d) === 0],
      [`två jägare som inte är vänner blir rivaler och jagar lite hårdare (${typ(j1, j2).join(', ')})`, !!j1.rivaler?.includes(j2.id) && j1.rivalom === 'Jägare' && SIM.workRate(s, j1, 'jakt') > rateFore && loggat('l_rivaler')],
      [`den vuxna som lärt den unga mycket blir mentor (${typ(lar, ung).join(', ')} / ${typ(ung, lar).join(', ')})`, ung.mentor === lar.id && ung.mentorSk === 'hantverk' && st('mentor') === 1],
    ];
  },
};

SCENARIER.rivaltext = {
  text: 'Rivalernas text säger rätt (steg 16.3.345): två rivaler i samma yrke får texten om att de arbetar lite hårdare, och de gör det. Två som är förälskade i samma person får den inte, varken när de har olika yrken, när de går utan arbete eller när en av dem har en annan rival i sitt yrke. Texten syns när man trycker på symbolen i relationsfliken',
  kor: () => {
    utanWebblasare();
    const s = createState(9, START); setByn(s);
    const ny = (sex: 'm' | 'k', tag?: string) => { const p = nyInvanare(s, sex, 25); p.tag = tag; for (const q of living(s)) if (q !== p) { const r = getRel(s, p, q); r.op = 0; r.rom = 0; } return p; };
    for (const p of living(s)) p.tag = undefined;
    const kara = (par: Person[], till: Person) => { for (const p of par) getRel(s, p, till).rom = SIM.RELT.rivalRom + 20; };
    const [j1, j2] = [ny('m', 'Jägare'), ny('m', 'Jägare')]; // samma yrke
    const [f1, h1] = [ny('m', 'Fiskare'), ny('m', 'Hantverkare')]; kara([f1, h1], ny('k')); // olika yrken, samma person
    const [d1, d2] = [ny('m', 'Dagdrivare'), ny('m', 'Dagdrivare')]; kara([d1, d2], ny('k')); // utan arbete, samma person
    const b = ny('m', 'Byggare'); kara([j1, b], ny('k')); // jägaren har en rival i yrket och en annan om en person
    const par: [Person, Person][] = [[j1, j2], [f1, h1], [d1, d2], [j1, b]];
    const flit = (p: Person, act: 'jakt' | 'fiske') => { const om = p.rivalom, med = SIM.workRate(s, p, act); p.rivalom = undefined; const utan = SIM.workRate(s, p, act); p.rivalom = om; return med / utan; };
    SIM.stepRelationer(s);
    // det spelaren läser när hen trycker på symbolen, från båda hållen
    uiLage.personDel = 'rel';
    const ruta = (p: Person, q: Person) => {
      uiLage.selected = p.id; const id = `rt-${p.id}-${q.id}-rival`, tryck = () => hjalpKlick({ closest: () => ({ dataset: { hjalp: id } }) } as unknown as HTMLElement);
      tryck(); const text = /<b>Rival<\/b>: ([^<]*)/.exec(personFlik.html())?.[1] ?? ''; tryck();
      return text;
    };
    const texter = par.map(([p, q]) => [ruta(p, q), ruta(q, p)]);
    const hardare = (i: number) => texter[i].every(t => t.includes('arbetar lite hårdare')), person = (i: number) => texter[i].every(t => t.startsWith('De vill ha samma person') && !t.includes('arbetar'));
    return [
      ['alla fyra paren är rivaler', par.every(([p, q]) => SIM.arRivaler(p, q) && SIM.arRivaler(q, p))],
      [`två jägare får texten om arbetet: "${texter[0][0]}"`, hardare(0) && texter[0].every(t => t.startsWith('Båda är jägare'))],
      [`och de jagar hårdare (${flit(j1, 'jakt').toFixed(2)} och ${flit(j2, 'jakt').toFixed(2)} gånger)`, [j1, j2].every(p => Math.abs(flit(p, 'jakt') - 1 - SIM.RELT.rivalFlit) < 1e-9)],
      [`två som är förälskade i samma person får den inte: "${texter[1][0]}"`, person(1)],
      [`och fiskaren av dem fiskar inte hårdare (${flit(f1, 'fiske').toFixed(2)} gånger)`, flit(f1, 'fiske') === 1],
      [`två utan arbete som vill ha samma person tävlar inte i det: "${texter[2][0]}"`, person(2)],
      [`jägaren och byggaren som vill ha samma person får den inte, fast jägaren har en rival i sitt yrke: "${texter[3][0]}"`, person(3)],
      ['alla rivaler grälar oftare och ger varandra mindre', texter.flat().every(t => t.includes('grälar oftare och ger varandra mindre'))],
    ];
  },
};

SCENARIER.uppvaxt = {
  text: 'Uppväxten (steg 3.1.2): ett barn som mister sina föräldrar minns det och blir föräldralöst, en vuxen minns det också men blir inte föräldralös (steg 4.1.1.2), samma slag fastnar bara en gång, högst UPPV.max upplevelser och högst UPPV.tak åt varje håll, nära svält blir ett minne, egenskaperna är anlagen plus upplevelserna, och barnen ärver anlagen, inte det föräldrarna varit med om',
  kor: () => {
    const s = createState(9, START);
    return medTal(SIM.UPPLEVELSER, 'chans', 3, () => { // allt fastnar, också för en vuxen (en tredjedel av chansen), så att provet inte beror på slumpen
      const mor = nyInvanare(s, 'k', 35), far = nyInvanare(s, 'm', 37), barn = nyInvanare(s, 'm', 8), vuxen = nyInvanare(s, 'k', 20);
      barn.mother = mor.id; barn.father = far.id; vuxen.mother = mor.id; vuxen.father = far.id;
      const fore = { ...barn.pot };
      SIM.die(s, mor, 'olycka'); SIM.die(s, far, 'olycka');
      const har = (p: Person, k: string) => !!p.upp?.some(u => u.k === k);
      const foralder = barn.upp?.find(u => u.k === 'foralder');
      const flyttad = !!foralder && (Object.entries(foralder.e) as [SIM.Stat, number][]).every(([k, v]) => Math.abs(barn.pot[k] - SIM.clamp(fore[k] + SIM.uppEffekt(barn, k), 1, 20)) < 1e-9 && v !== 0);
      // samma slag en gång: två svåra skador ger ett minne
      SIM.skada(s, barn, 'benV', 'benbrott', 0.9, 'olycka', 'när ett träd föll'); SIM.skada(s, barn, 'benH', 'benbrott', 0.9, 'olycka', 'när ett träd föll');
      const skador = barn.upp?.filter(u => u.k === 'skadad').length ?? 0;
      // nära svält en timme
      const hungrig = nyInvanare(s, 'k', 9); hungrig.hunger = 0; hungrig.health = 0.4;
      SIM.stepUppvaxt(s);
      // många slag: högst UPPV.max, och högst UPPV.tak åt varje håll
      const manga = nyInvanare(s, 'm', 10);
      for (const k of Object.keys(SIM.UPPLEVELSER) as SIM.UpplevelseTyp[]) SIM.upplev(s, manga, k, 'någon');
      const tak = SIM.STATS.every(k => Math.abs(SIM.uppEffekt(manga, k)) <= SIM.UPPV.tak);
      // en vuxen (steg 4.1.1.2): bara raderna för vuxna och båda, högst UPPV.vuxenMax och UPPV.vuxenTak, och mindre effekt
      const mangaV = nyInvanare(s, 'k', 30);
      for (const k of Object.keys(SIM.UPPLEVELSER) as SIM.UpplevelseTyp[]) SIM.upplev(s, mangaV, k, 'någon');
      const vuxenRader = (mangaV.upp ?? []).every(u => u.v === 1 && SIM.UPPLEVELSER[u.k].vem !== 'barn');
      const takV = SIM.STATS.every(k => Math.abs(SIM.uppEffekt(mangaV, k)) <= SIM.UPPV.vuxenTak);
      const sv = nyInvanare(s, 'm', 30), sb = nyInvanare(s, 'm', 9); SIM.upplev(s, sv, 'foralder', 'x'); SIM.upplev(s, sb, 'foralder', 'x');
      const mindre = (u?: SIM.Upplevelse) => Object.values(u?.e ?? {}).reduce((a, v) => a + Math.abs(v ?? 0), 0);
      // barnen ärver anlagen: föräldrar med anlagen 10 som upplevelserna flyttat till 20
      const fa = nyInvanare(s, 'm', 30), mo = nyInvanare(s, 'k', 30);
      for (const p of [fa, mo]) { p.anlag = {} as Record<SIM.Stat, number>; for (const k of SIM.STATS) { p.anlag[k] = 10; p.pot[k] = 20; } }
      let summa = 0, n = 0;
      for (let i = 0; i < 20; i++) { const c = SIM.newPerson(s, 'k', s.now, mo, fa); for (const k of SIM.STATS) { summa += c.pot[k]; n++; } }
      const medel = summa / n;
      return [
        [`barnet (8 år) som miste sina föräldrar minns det och blev föräldralöst (${(barn.upp ?? []).map(SIM.upplevelseText).join('; ')})`, har(barn, 'foralder') && har(barn, 'foraldralos') && s.log.some(l => /blev föräldralös/i.test(l.text))],
        [`egenskaperna är anlagen plus upplevelserna, och anlagen sparas (${!!barn.anlag})`, flyttad && !!barn.anlag],
        [`den vuxna (20 år) minns föräldrarnas död men blev inte föräldralös (${(vuxen.upp ?? []).map(SIM.upplevelseText).join('; ')})`, har(vuxen, 'foralder') && !har(vuxen, 'foraldralos') && !!vuxen.upp?.every(u => u.v === 1)],
        [`två svåra skador ger ett minne (${skador}): ${SIM.upplevelseText(barn.upp!.find(u => u.k === 'skadad')!)}`, skador === 1],
        [`ett barn nära svält minns det (${(hungrig.upp ?? []).map(u => u.k).join(', ')})`, har(hungrig, 'svalt')],
        [`högst ${SIM.UPPV.max} upplevelser (${manga.upp?.length}) och högst ${SIM.UPPV.tak} åt varje håll`, manga.upp?.length === SIM.UPPV.max && tak],
        [`en vuxen: bara rader för vuxna och båda, högst ${SIM.UPPV.vuxenMax} (${mangaV.upp?.length}) och högst ${SIM.UPPV.vuxenTak} åt varje håll`, vuxenRader && mangaV.upp?.length === SIM.UPPV.vuxenMax && takV],
        [`att mista en förälder formar en vuxen mindre än ett barn (${mindre(sv.upp?.[0])} mot ${mindre(sb.upp?.[0])})`, mindre(sv.upp?.[0]) > 0 && mindre(sv.upp?.[0]) < mindre(sb.upp?.[0])],
        [`barnen ärver anlagen (10), inte det upplevelserna gjort (20): medel ${medel.toFixed(1)}`, medel < 13],
      ];
    });
  },
};

SCENARIER.humor = {
  text: 'Förväntningarna (steg 3.2.1): den som blir rik blir gladare, vänjer sig efter några dygn och kräver sedan mer, den som blir fattig blir ledsnare och vänjer sig, och ett barn räknar med föräldrarnas rikedom',
  kor: () => {
    const s = createState(9, START);
    const rik = nyInvanare(s, 'm', 30), fattig = nyInvanare(s, 'k', 30), barn = nyInvanare(s, 'k', 6);
    barn.mother = rik.id;
    const verktyg: SIM.Ting[] = [];
    for (let i = 0; i < 10; i++) verktyg.push(SIM.newTing(s, 'yxa', 1, fattig.id));
    const timmar = (n: number) => { for (let i = 0; i < n; i++) SIM.stepHumor(s); };
    const delar = (p: Person) => { const u: { namn: string; v: number }[] = []; SIM.moodOf(p, s.now, u); return u; };
    const har = (p: Person, namn: string) => delar(p).find(u => u.namn === namn)?.v ?? 0;
    timmar(1); // alla vänjer sig vid det de har
    const fore = SIM.moodOf(rik, s.now);
    for (let i = 0; i < 100; i++) SIM.newTing(s, 'yxa', 1, rik.id); // rik blir rik på en gång ...
    for (const t of verktyg) t.agare = SIM.BYN; // ... och fattig förlorar sina redskap
    timmar(1);
    const glad = har(rik, 'Rikare än förut'), ledsen = har(fattig, 'Fattigare än förut'), barnGlad = har(barn, 'Rikare än förut'), efter = SIM.moodOf(rik, s.now);
    timmar(30 * 24); // 30 dygn (30 år i spelet)
    const vant = har(rik, 'Rikare än förut'), mer = har(rik, 'Van vid mer'), vantF = har(fattig, 'Fattigare än förut');
    return [
      [`den som blir rik blir gladare (Rikare än förut ${glad.toFixed(2)}, humöret ${fore.toFixed(2)} → ${efter.toFixed(2)})`, glad > 0.05 && efter > fore],
      [`den som förlorar sitt blir ledsnare (Fattigare än förut ${ledsen.toFixed(2)})`, ledsen < -0.03],
      [`barnet räknar med förälderns rikedom (${barnGlad.toFixed(2)})`, barnGlad > 0.05],
      [`efter 30 dygn har den rika vant sig (${vant.toFixed(3)}) och kräver mer (Van vid mer ${mer.toFixed(2)})`, Math.abs(vant) < 0.01 && mer < -0.02],
      [`den fattiga har vant sig (${vantF.toFixed(3)})`, Math.abs(vantF) < 0.01],
    ];
  },
};

SCENARIER.utbrott = {
  text: 'Utbrotten (steg 3.2.2): den som mår mycket dåligt brister ut, behoven går före, den som är elak sänker den andras humör, en sak slås sönder och efteråt mår man lite bättre',
  lang: true,
  kor: () => {
    // en by där alla mår mycket dåligt i åtta dygn (åtta år i spelet)
    // (med ved och en flinta i förrådet och elden tänd: utan dem frös flera ihjäl första natten, steg 5.1.4.1 och 6.1.8, och då mäts
    // inte utbrotten. Flintan tar sällan eld, och sedan kylan i steg 12.1.229 hann ingen tända den innan alla frusit ihjäl)
    const s = createState(9, START);
    SIM.setAmount(s, 'ved', 40); SIM.setAmount(s, 'flinta', 1); tandEld(s);
    for (const p of living(s)) SIM.think(p, 'Sorg', -0.6, s.now, 8 * DAY);
    kor(s, 8 * 24);
    const utb = (s.stat?.utbrott as number) ?? 0, slag = Object.keys(s.stat ?? {}).filter(k => k.startsWith('utb_') && !k.startsWith('utb_sonder')).map(k => k.slice(4));
    // ett utbrott som väntar: först behoven, sedan utbrottet
    const t = createState(9, START);
    klockan(t, 11);
    const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30);
    p.x += 12; q.x = p.x + 1; q.y = p.y; // långt från de andra
    p.ubr = { k: 'grata', t: t.now }; p.hunger = 0.05;
    SIM.chooseTask(t, p);
    const hungerForst = p.task?.act !== 'grata' && !!p.ubr;
    p.hunger = 0.9; p.ubr = { k: 'elak', t: t.now };
    const op0 = getRel(t, p, q).op, h0 = SIM.moodOf(q, t.now);
    SIM.chooseTask(t, p);
    const elak = p.task?.act === 'elak', op1 = getRel(t, p, q).op, h1 = SIM.moodOf(q, t.now);
    const yxa = SIM.newTing(t, 'yxa', 1, p.id);
    for (const x of tingOf(t)) if (x !== yxa && x.agare === p.id) x.agare = SIM.BYN;
    p.ubr = { k: 'krossa', t: t.now };
    SIM.chooseTask(t, p);
    const krossa = p.task?.act === 'krossa' && p.task.ref === yxa.id;
    p.thoughts = p.thoughts.filter(x => x.k !== 'fickUr'); // lättnaden efter det elaka utbrottet nyss, som kommer när det landat (steg 16.3.479): här mäts den efter det här utbrottet
    const m0 = SIM.moodOf(p, t.now);
    SIM.utbrottKlar(t, p, p.task!);
    const borta = !tingOf(t).includes(yxa), m1 = SIM.moodOf(p, t.now);
    p.ubr = { k: 'fly', t: t.now - 7 * HOUR }; // har väntat för länge
    SIM.chooseTask(t, p);
    // relationen går aldrig under -100, också när man är elak mot eller puttar den man redan avskyr (kodgenomgången 3.10.25)
    const golv = (k: SIM.Utbrott) => {
      const u = createState(9, START); klockan(u, 11);
      const a = nyInvanare(u, 'm', 30), b = nyInvanare(u, 'k', 30); a.x += 12; b.x = a.x + 1; b.y = a.y;
      getRel(u, a, b).op = -98;
      SIM.utbrottBorjar(u, a, k, b);
      return getRel(u, a, b).op;
    };
    const golvElak = golv('elak'), golvPutt = golv('puttas');
    // ett utbrott som väntat längre än HUMOR.vantar blir inget, också på natten när man inte väljer något (kodgenomgången 3.10.25)
    const natt = createState(9, START); klockan(natt, 2);
    const n = nyInvanare(natt, 'm', 30); n.ubr = { k: 'grata', t: natt.now - (SIM.HUMOR.vantar + 1) * HOUR };
    SIM.utbrottRisk(natt, n, false);
    const nattBorta = !n.ubr;
    return [
      [`relationen går inte under -100 när den som redan avskys är elak (${golvElak.toFixed(0)}) eller puttar (${golvPutt.toFixed(0)})`, golvElak >= -100 && golvPutt >= -100],
      [`i en by där alla mår mycket dåligt i åtta dygn blir det utbrott (${utb}: ${slag.join(', ')})`, utb >= 3 && slag.length >= 2],
      ['den som är hungrig äter först, och utbrottet väntar', hungerForst],
      [`den som är elak sänker den andras humör (${h0.toFixed(2)} → ${h1.toFixed(2)}) och relationen (${op0.toFixed(0)} → ${op1.toFixed(0)})`, elak && h1 < h0 && op1 < op0],
      ['den som slår sönder något tar sin egen sak, och den är borta efteråt', krossa && borta],
      [`efter utbrottet mår man lite bättre (${m0.toFixed(2)} → ${m1.toFixed(2)})`, m1 > m0],
      ['ett utbrott som väntat för länge blir inget', p.task?.act !== 'fly' && !p.ubr],
      ['ett utbrott som väntat för länge är borta också på natten', nattBorta],
    ];
  },
};

SCENARIER.anger = {
  text: 'Skulden (steg 10.8.1): den som i ett utbrott varit elak mot, gjort slut med, slagit, misshandlat eller dräpt någon bär en skuld. Den tynger humöret mer ju högre empatin är, ju närmare den drabbade står och ju fler i byn som vet, syns i humörlistan och bleknar på några dygn. Gråt ger ingen skuld',
  kor: () => {
    // p och q långt från de andra; w ser det när se är sant
    const by = (emp: number, nara: boolean, se: boolean) => {
      const t = createState(9, START);
      klockan(t, 11);
      const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30), w = nyInvanare(t, 'k', 40);
      p.x += 12; q.x = p.x + 1; q.y = p.y; w.x = se ? p.x + 4 : p.x + 40; w.y = p.y;
      p.pot.empati = emp; if (p.anlag) p.anlag.empati = emp;
      getRel(t, p, q).op = 0;
      if (nara) { p.partner = q.id; q.partner = p.id; }
      return { t, p, q, w };
    };
    const utbrott = (t: State, p: Person, k: string, q?: Person) => { SIM.utbrottBorjar(t, p, k as SIM.Utbrott, q); };
    const v = (x: { p: Person }) => x.p.angr?.[0]?.v ?? 0;
    const a = by(15, false, false); utbrott(a.t, a.p, 'sla', a.q);
    const rad: { namn: string; v: number }[] = []; SIM.moodOf(a.p, a.t.now, rad);
    const text = rad.find(x => /^Ångrar/.test(x.namn))?.namn ?? '';
    const lag = by(3, false, false); utbrott(lag.t, lag.p, 'sla', lag.q);
    const nar = by(15, true, false); utbrott(nar.t, nar.p, 'sla', nar.q);
    const sett = by(15, false, true); utbrott(sett.t, sett.p, 'sla', sett.q);
    const elak = by(15, false, false); utbrott(elak.t, elak.p, 'elak', elak.q);
    const grat = by(15, false, false); utbrott(grat.t, grat.p, 'grata');
    // bleknar: efter ett dygn och efter tre veckor (tre dygn är tre år i spelet)
    const v0 = v(a);
    a.t.now += SIM.DAY; SIM.stepHumor(a.t); const v1 = v(a);
    a.t.now += 20 * SIM.DAY; SIM.stepHumor(a.t); const borta = !a.p.angr;
    // högst tre skulder, och relationen minns hur många gånger
    const m = by(15, false, false);
    for (let i = 0; i < 5; i++) utbrott(m.t, m.p, i % 2 ? 'elak' : 'sla', m.q);
    const illa = getRel(m.t, m.p, m.q).minns?.illa ?? 0;
    return [
      [`den som slog bär en skuld (${v(a).toFixed(3)} före bleknandet ${v0.toFixed(3)}), och humörlistan säger "${text}"`, v0 > 0 && /^Ångrar att han slog /.test(text)],
      [`låg empati ger en lättare skuld (${v(lag).toFixed(3)} mot ${v0.toFixed(3)})`, v(lag) < v0],
      [`mot partnern tyngre (${v(nar).toFixed(3)}) än mot en bekant (${v0.toFixed(3)})`, v(nar) > v0],
      [`när någon såg det tyngre (${v(sett).toFixed(3)}), skammen`, v(sett) > v0],
      [`elakhet är lättare än slag (${v(elak).toFixed(3)})`, v(elak) > 0 && v(elak) < v0],
      [`gråt ger ingen skuld (${grat.p.angr?.length ?? 0})`, !grat.p.angr],
      [`skulden bleknar (${v1.toFixed(3)} efter ett dygn) och är borta efter tre veckor (${borta})`, v1 < v0 && v1 > v0 * 0.6 && borta],
      [`högst tre skulder (${m.p.angr?.length}), och relationen minns ${illa} gånger`, m.p.angr?.length === 3 && illa === 5],
    ];
  },
};
SCENARIER.bot = {
  text: 'Be om förlåtelse (steg 10.8.2): den som bär en skuld väljer hellre den hen gjort illa att samtala med, och i ett samtal som inte är ett gräl ber hen om förlåtelse med en botgåva i hela saker ur det hen har över, värd minst 12 gånger allvaret för den som ger: den billigaste sak som räcker, annars de dyraste först, och den som har för lite ger allt. Den som inget har över ber inte, och en död kan ingen be',
  kor: () => {
    const by = (silver: number, knivar: number) => {
      const t = createState(9, START);
      klockan(t, 11);
      const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30), o = nyInvanare(t, 'k', 30);
      p.x += 12; q.x = p.x + 1; q.y = p.y; o.x = p.x - 1; o.y = p.y;
      p.pot.empati = 15; q.pot.empati = 20; getRel(t, p, q).op = 30; getRel(t, p, o).op = 30;
      for (const x of SIM.tingOf(t)) if (x.agare === p.id) x.agare = SIM.BYN;
      for (const k of SIM.SAK_LIST) { const n = SIM.ownsAmount(t, p, k); if (n > 0) SIM.ownMove(t, k, n, p.id, SIM.BYN); }
      if (silver) SIM.put(t, 'silver', silver, { [p.id]: silver });
      for (let i = 0; i < knivar; i++) SIM.newTing(t, 'kniv', 1, p.id);
      SIM.utbrottBorjar(t, p, 'sla', q);
      return { t, p, q, o };
    };
    const samtal = (x: ReturnType<typeof by>, n: number) => { for (let i = 0; i < n && x.p.angr?.length; i++) { SIM.converse(x.t, x.p, [x.q]); x.t.now += 12 * SIM.HOUR; } };
    // valet: q väljs oftare än o
    const v = by(10, 2), wq = SIM.skuldVal(v.p, v.q), wo = SIM.skuldVal(v.p, v.o);
    // bönen: kniven (3,4) räcker inte ensam för slaget (4,8), så kniven och silver tills kravet är nått
    const a = by(10, 2), silver0 = SIM.ownsAmount(a.t, a.q, 'silver');
    samtal(a, 40);
    const fickSilver = SIM.ownsAmount(a.t, a.q, 'silver') - silver0, fickKniv = SIM.tingOf(a.t).filter(x => x.k === 'kniv' && x.agare === a.q.id).length;
    const tanke = a.q.thoughts.find(x => /som bot$/.test(x.text))?.text ?? '';
    const generos = a.q.intryck?.some(e => e.om === a.p.id && e.k === 'generos') ?? false;
    const varde = fickKniv * SIM.grundvarde('kniv') * SIM.DELA.over + fickSilver * SIM.DELA.over;
    // för lite: allt hen har över
    const b = by(3, 0); samtal(b, 40);
    const alltB = SIM.ownsAmount(b.t, b.p, 'silver'), fickB = SIM.ownsAmount(b.t, b.q, 'silver');
    // inget över: ber inte
    const c = by(0, 0); samtal(c, 40);
    // den drabbade är död
    const d = by(10, 0); SIM.die(d.t, d.q, 'svalt'); samtal(d, 40);
    return [
      [`den som bär skulden väljer hellre den hen slog att samtala med (vikt +${wq} mot +${wo})`, wq > 0 && wo === 0],
      [`botgåvan: ${fickKniv} kniv och ${fickSilver} silver, värt ${varde.toFixed(1)} för den som gav, minst ${(SIM.SKULD.krav * 0.4).toFixed(1)}`, fickKniv === 1 && fickSilver >= 1 && varde >= SIM.SKULD.krav * 0.4 - 1e-9 && varde - SIM.DELA.over < SIM.SKULD.krav * 0.4],
      [`den drabbade tänker "${tanke}", och skulden är borta (${a.p.angr?.length ?? 0})`, new RegExp(`^Fick en ${SIM.SAKER.kniv!.namn.toLowerCase()} och `).test(tanke) && !a.p.angr],
      [`en botgåva ger inte ryktet generös (${generos})`, !generos],
      [`den som har för lite ger allt hen har över (${fickB} silver, ${alltB} kvar)`, fickB === 3 && alltB === 0 && !b.p.angr],
      [`den som inget har över ber inte (skulden finns kvar: ${c.p.angr?.length ?? 0})`, c.p.angr?.length === 1 && !c.p.angr[0]!.bad],
      [`en död kan ingen be (${d.p.angr?.[0]?.bad === undefined ? 'bad inte' : 'bad'})`, d.p.angr?.[0]?.bad === undefined],
    ];
  },
};
SCENARIER.forlatelse = {
  lang: true,
  text: 'Förlåtelsen (steg 10.8.3): den som blir ombedd svarar direkt efter sin empati, relationen innan, allvaret och hur många gånger det hänt förut. Vid ja tar hen emot gåvan, relationen lagas halva vägen tillbaka, skulden försvinner och ryktet om händelsen blir svagare hos hen och hos dem som ser det; misshandel står i krönikan. Vid nej byter inget ägare och skulden sitter kvar',
  kor: () => {
    // q har empatin emp och tyckte op om p innan; p gjorde k mot q, ganger gånger. w står bredvid och ser det
    const by = (seed: number, emp: number, op: number, k: string, ganger = 1) => {
      const t = createState(seed, START);
      klockan(t, 11);
      const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30), w = nyInvanare(t, 'k', 40);
      p.x += 12; q.x = p.x + 1; q.y = p.y; w.x = p.x + 2; w.y = p.y + 1;
      p.pot.empati = 15; q.pot.empati = emp; if (q.anlag) q.anlag.empati = emp;
      for (let i = 0; i < ganger; i++) { getRel(t, p, q).op = op; SIM.utbrottBorjar(t, p, k as SIM.Utbrott, q); if (i < ganger - 1) p.angr = undefined; }
      SIM.put(t, 'silver', 20, { [p.id]: 20 });
      return { t, p, q, w };
    };
    // andelarna: många byar, en bön var
    const andel = (emp: number, op: number, k: string, ganger = 1) => {
      let ja = 0, n = 0;
      for (let i = 0; i < 60; i++) {
        const x = by(100 + i, emp, op, k, ganger);
        if (!x.p.angr?.length) continue;
        n++; SIM.forlatSvar(x.t, x.p, x.q, x.p.angr[0]!);
        if (!x.p.angr) ja++;
      }
      return n ? ja / n : 0;
    };
    const snall = andel(18, 60, 'elak'), hard = andel(3, -20, 'misshandel'), mitt = andel(10, 20, 'sla'), igen = andel(10, 20, 'sla', 3);
    // ett ja: relationen, ryktet, loggen och krönikan
    let jaX: ReturnType<typeof by> | undefined, op1 = 0, op2 = 0, v1 = 0, v2 = 0, silverQ = 0;
    for (let i = 0; i < 40 && !jaX; i++) {
      const x = by(200 + i, 20, 60, 'misshandel'), a = x.p.angr?.[0];
      if (!a) continue;
      op1 = getRel(x.t, x.p, x.q).op; v1 = x.w.intryck?.find(e => e.om === x.p.id)?.v ?? 0;
      SIM.forlatSvar(x.t, x.p, x.q, a);
      if (!x.p.angr) { jaX = x; op2 = getRel(x.t, x.p, x.q).op; v2 = x.w.intryck?.find(e => e.om === x.p.id)?.v ?? 0; silverQ = SIM.ownsAmount(x.t, x.q, 'silver'); }
    }
    const kron = jaX?.t.hist?.kronika?.some(r => r[2] === 'k_forlat') ?? false;
    const plogg = jaX?.p.hand?.some(r => /förlåten/.test(r[2])) ?? false;
    // ett nej
    let nejX: ReturnType<typeof by> | undefined, silverNej = -1;
    for (let i = 0; i < 60 && !nejX; i++) {
      const x = by(300 + i, 2, -40, 'misshandel'), a = x.p.angr?.[0];
      if (!a) continue;
      SIM.forlatSvar(x.t, x.p, x.q, a);
      if (x.p.angr) { nejX = x; silverNej = SIM.ownsAmount(x.t, x.q, 'silver'); }
    }
    const nejTanke = nejX?.p.thoughts.some(t => /förlät mig inte/.test(t.text)) ?? false;
    return [
      [`den empatiska vännen förlåter oftare (${pct(snall)}) än den hårda efter misshandel (${pct(hard)})`, snall > 0.8 && hard < 0.3],
      [`tredje gången förlåts mer sällan (${pct(igen)}) än första (${pct(mitt)})`, igen < mitt],
      [`ett ja lagar relationen halva vägen (${op1.toFixed(0)} → ${op2.toFixed(0)}, innan 60), och den drabbade fick silver (${silverQ})`, !!jaX && Math.abs(op2 - (op1 + (60 - op1) / 2)) < 1 && silverQ > 0],
      [`ryktet blir svagare hos den som såg det (${v1.toFixed(2)} → ${v2.toFixed(2)})`, v1 > 0 && v2 < v1],
      [`misshandel står i krönikan (${kron}) och i personloggen (${plogg})`, kron && plogg],
      [`ett nej: inget byter ägare (${silverNej}), skulden sitter kvar och den som bad tänker på det (${nejTanke})`, !!nejX && silverNej === 0 && nejTanke],
    ];
  },
};
SCENARIER.vald = {
  text: 'De allvarliga utbrotten (steg 3.2.3): ligga kvar i bädden, göra slut, slå (ett barn minns det alltid), misshandel, flytta ut och dråp, och de som ser det ogillar den som slår (steg 3.3.1). Den som slår går fram till den andra först (steg 16.3.186)',
  kor: () => {
    // en vuxen långt från de andra, med en till bredvid sig
    const by = () => {
      const t = createState(9, START);
      klockan(t, 11);
      const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30), r = living(t).find(o => o !== p && o !== q)!, w = nyInvanare(t, 'k', 40);
      p.x += 12; q.x = p.x + 1; q.y = p.y; w.x = p.x + 4; w.y = p.y; // w ser det, r är för långt bort
      return { t, p, q, r, w };
    };
    // den som slår går fram till den andra, och slaget landar först där (steg 16.3.186): byn går tills hen är framme
    const utbrott = (t: State, p: Person, k: string) => { p.ubr = { k, t: t.now }; SIM.chooseTask(t, p); const tk = p.task, act = tk?.act; if (tk && SIM.ACTS[tk.act].foljer) korTills(t, () => p.task !== tk || tk.phase !== 'go', 600); return act; };
    // bädden
    const b = by(), badd = utbrott(b.t, b.p, 'badd') === 'badd';
    // att slå: ett blåmärke, relationen och byn
    const s1 = by(), op0 = getRel(s1.t, s1.p, s1.q).op, by0 = getRel(s1.t, s1.w, s1.p).op, langt0 = getRel(s1.t, s1.r, s1.p).op;
    const sla = utbrott(s1.t, s1.p, 'sla') === 'sla';
    const blamarke = !!s1.q.skador?.some(w => w.k === 'blamarke'), op1 = getRel(s1.t, s1.p, s1.q).op, by1 = getRel(s1.t, s1.w, s1.p).op, langt1 = getRel(s1.t, s1.r, s1.p).op;
    // en förälder slår sitt barn, två gånger
    const s2 = by(), c = nyInvanare(s2.t, 'k', 8);
    c.father = s2.p.id; c.x = s2.p.x + 0.5; c.y = s2.p.y;
    for (const k of SIM.STATS) c.pot[k] = 10; // mitt på skalan, så att inget slår i taket
    utbrott(s2.t, s2.p, 'sla');
    const forst = c.upp?.some(u => u.k === 'slagen') ?? false;
    c.x = s2.p.x + 0.5; c.y = s2.p.y; // barnet står bredvid igen (det kan ha gått undan medan föräldern gick fram, steg 16.3.186)
    utbrott(s2.t, s2.p, 'sla');
    const igen = c.upp?.some(u => u.k === 'slagenIgen') ?? false;
    const flytt = SIM.STATS.reduce((a, k) => a + Math.abs(c.pot[k] - (c.anlag?.[k] ?? c.pot[k])), 0);
    // göra slut: med partnern, och med bästa vännen
    const s3 = by();
    s3.p.partner = s3.q.id; s3.q.partner = s3.p.id;
    utbrott(s3.t, s3.p, 'slut');
    const skilda = s3.p.partner === undefined && s3.q.partner === undefined;
    const s4 = by();
    s4.p.bast = s4.q.id; getRel(s4.t, s4.p, s4.q).op = 85;
    utbrott(s4.t, s4.p, 'slut');
    const bruten = getRel(s4.t, s4.p, s4.q).op;
    // dråp: bara mot ärkefienden, för den med låg empati och flera utbrott nyss; annars misshandel
    // (och med mycket lågt humör, steg 16.3.479: allt på en gång, annars misshandel)
    const uselt = (t: State, p: Person) => SIM.think(p, 'Mår uselt', -1, t.now, DAY);
    const s5 = by(); uselt(s5.t, s5.p);
    s5.p.arke = s5.q.id; s5.p.pot.empati = 2; s5.p.anlag = { ...s5.p.pot }; s5.p.utb = 3;
    const by5 = getRel(s5.t, s5.w, s5.p).op;
    utbrott(s5.t, s5.p, 'drap');
    const drap = s5.q.died !== undefined && s5.q.cause === SIM.DODSORSAKER.drap.text, by6 = getRel(s5.t, s5.w, s5.p).op;
    const s6 = by(); uselt(s6.t, s6.p);
    s6.p.arke = s6.q.id; s6.p.pot.empati = 15; s6.p.anlag = { ...s6.p.pot }; s6.p.utb = 3;
    utbrott(s6.t, s6.p, 'drap');
    const miss = s6.q.died === undefined && (s6.q.skador?.length ?? 0) >= 1;
    // flytta ut: med barnet, men inte från sin partner
    const s7 = by(), c7 = nyInvanare(s7.t, 'm', 6);
    c7.father = s7.p.id;
    const ut = SIM.flyttaUt(s7.t, s7.p) && s7.p.left !== undefined && c7.left !== undefined;
    const s8 = by();
    s8.p.partner = s8.q.id; s8.q.partner = s8.p.id;
    const stannar = !SIM.flyttaUt(s8.t, s8.p) && s8.p.left === undefined;
    return [
      ['den som mår mycket dåligt kan ligga kvar i bädden', badd],
      [`den som slår ger ett blåmärke, relationen sjunker (${op0.toFixed(0)} → ${op1.toFixed(0)}), den som såg det ogillar hen (${by0.toFixed(0)} → ${by1.toFixed(0)}) men inte den som var långt bort (${langt0.toFixed(0)} → ${langt1.toFixed(0)})`, sla && blamarke && op1 < op0 && by1 < by0 && langt1 === langt0],
      [`ett barn som blir slaget av sin förälder minns det alltid, och mer när det händer igen (egenskaperna flyttade ${flytt})`, forst && igen && flytt >= 6],
      ['den som gör slut med sin partner skiljer sig', skilda],
      [`den som bryter med sin bästa vän: relationen 85 → ${bruten.toFixed(0)}`, bruten <= 40],
      [`den med låg empati och många utbrott kan dräpa sin ärkefiende, och den som såg det ogillar hen mycket (${by5.toFixed(0)} → ${by6.toFixed(0)})`, drap && by6 <= by5 - 30],
      ['med mer empati blir det misshandel i stället', miss],
      ['den som flyttar ut tar med sitt barn', ut],
      ['den som har en partner i byn flyttar inte ut', stannar],
    ];
  },
};

SCENARIER.barnutbrott = {
  lang: true,
  text: 'Barnens utbrott (steg 3.2.4): barn som mår mycket dåligt skriker, trotsar, puttas med ett syskon eller springer iväg, mer sällan med en förälder nära och efter lek',
  kor: () => {
    // fem ledsna barn i en by där de vuxna mår bra, tills två utbrott hänt, varav ett av barnens, högst tolv dygn (tolv år i spelet)
    const s = createState(9, START);
    const barn = [nyInvanare(s, 'm', 4), nyInvanare(s, 'k', 5), nyInvanare(s, 'm', 6), nyInvanare(s, 'k', 7), nyInvanare(s, 'm', 8)];
    for (const c of barn) SIM.think(c, 'Sorg', -0.5, s.now, 12 * DAY);
    tandEld(s); // elden brinner från början: scenariot gäller barnen, inte om flintan tar fyr i tid (2,5 % per försök)
    const BARNENS = ['skrika', 'trotsa', 'puttas', 'rymma'];
    korHogst(s, 12 * 24, b => (b.stat?.utbrott as number ?? 0) >= 2 && BARNENS.some(k => !!b.stat?.['utb_' + k]));
    const VUXNAS = Object.keys(SIM.UTBROTT).filter(k => !BARNENS.includes(k));
    const slag = Object.keys(s.stat ?? {}).filter(k => k.startsWith('utb_') && !k.startsWith('utb_sonder') && k !== 'utb_barn').map(k => k.slice(4));
    const barnSlag = slag.filter(k => BARNENS.includes(k)), vuxnaSlag = slag.filter(k => VUXNAS.includes(k));
    // risken: ensam, med en förälder nära och efter lek
    const t = createState(9, START);
    klockan(t, 11);
    const c = nyInvanare(t, 'k', 8), f = nyInvanare(t, 'm', 30);
    c.x += 12; f.x = c.x + 30; f.y = c.y;
    SIM.think(c, 'Sorg', -0.5, t.now, DAY);
    const ensam = SIM.utbrottChans(t, c);
    c.father = f.id; f.x = c.x + 1;
    const nara = SIM.utbrottChans(t, c);
    c.lekt = t.now - HOUR;
    const lekt = SIM.utbrottChans(t, c);
    // att puttas med ett syskon, och att trotsa
    const sy = nyInvanare(t, 'm', 6);
    sy.father = f.id; sy.x = c.x + 0.5; sy.y = c.y;
    const h0 = SIM.moodOf(sy, t.now);
    c.ubr = { k: 'puttas', t: t.now };
    SIM.chooseTask(t, c);
    const puttas = c.task?.act === 'elak' && SIM.moodOf(sy, t.now) < h0;
    SIM.newTing(t, 'yxa', 1, SIM.BYN);
    c.ubr = { k: 'trotsa', t: t.now };
    SIM.chooseTask(t, c);
    const trotsa = c.task?.act === 'krossa';
    return [
      [`ledsna barn brister ut, bara i barnens slag (${barnSlag.join(', ') || 'inga'}; de vuxnas: ${vuxnaSlag.join(', ') || 'inga'})`, barnSlag.length >= 1 && (s.stat?.utbrott as number ?? 0) >= 2],
      [`med en förälder nära är risken mindre (${ensam.toFixed(4)} → ${nara.toFixed(4)}), och efter lek ännu mindre (${lekt.toFixed(4)})`, ensam > 0 && nara < ensam && lekt < nara],
      ['ett barn kan puttas med sitt syskon, som blir ledsnare', puttas],
      ['ett barn kan trotsa och slå sönder något', trotsa],
    ];
  },
};

SCENARIER.rykten = {
  text: 'Rykten (steg 3.3–3.4): det man ser blir intryck med bevis, de sprids svagare i samtal, man tiger om sina vänner, lögnaren ertappas, flitig och lat, avund, tycke och smak, och minnet av en död lever kvar',
  kor: () => {
    const by = () => {
      const t = createState(9, START);
      klockan(t, 11);
      const p = nyInvanare(t, 'm', 30), q = nyInvanare(t, 'k', 30), w = nyInvanare(t, 'k', 40), r = nyInvanare(t, 'm', 35);
      p.x += 12; q.x = p.x + 1; q.y = p.y; w.x = p.x + 4; w.y = p.y; r.x = p.x + 30; r.y = p.y; // w ser, r är långt bort
      return { t, p, q, w, r };
    };
    // att slå: vittnet får intrycket våldsam med beviset, den som var långt bort inget
    const a = by();
    SIM.handelse(a.t, a.p, 'sla', a.q);
    const e = SIM.intryckOm(a.w, a.p.id, 'valdsam'), bort = SIM.intryckOm(a.r, a.p.id);
    const bevis = e?.bev?.[0] ? SIM.bevisText(e.bev[0], a.p.name) : '';
    // vittnet berättar för den som var borta: svagare och mindre säker, ett led
    SIM.beratta(a.t, a.w, a.r, e!, getRel(a.t, a.w, a.r));
    const hort = SIM.intryckOm(a.r, a.p.id, 'valdsam');
    // ryktet om en död berättas vidare med halva styrkan, också när den döda inte längre finns bland folket (kodgenomgången 3.10.25)
    const dodV = (bort: boolean) => {
      const x = by(); SIM.handelse(x.t, x.p, 'sla', x.q); SIM.die(x.t, x.p, 'drap');
      if (bort) x.t.people = x.t.people.filter(y => y !== x.p);
      SIM.beratta(x.t, x.w, x.r, SIM.intryckOm(x.w, x.p.id, 'valdsam')!, getRel(x.t, x.w, x.r));
      return SIM.intryckOm(x.r, x.p.id, 'valdsam')?.v ?? 0;
    };
    const dodKvar = dodV(false), dodBort = dodV(true);
    // hemligheter: partnern berättar inte om det dåliga
    const b = by();
    b.w.partner = b.p.id; b.p.partner = b.w.id;
    SIM.handelse(b.t, b.p, 'sla', b.q);
    let tiger = true;
    for (let i = 0; i < 200; i++) SIM.skvaller(b.t, b.w, b.r, getRel(b.t, b.w, b.r), true);
    if (SIM.intryckOm(b.r, b.p.id)) tiger = false;
    // skitsnack: ett påhittat rykte, och den det sägs ha hänt märker att det är påhittat
    const c = by();
    getRel(c.t, c.p, c.q).op = -60;
    SIM.skitsnack(c.t, c.p, c.w);
    const falsk = SIM.intryckOm(c.w, c.q.id);
    const mot = falsk?.bev?.[0]?.mot !== undefined ? living(c.t).find(o => o.id === falsk.bev![0].mot) : undefined;
    let ertappad = false;
    if (falsk && mot && mot !== c.w) { SIM.beratta(c.t, c.w, mot, falsk, getRel(c.t, c.w, mot)); ertappad = !!SIM.intryckOm(mot, c.w.id, 'logn') && SIM.lognFaktor(mot, c.w) < 1; }
    // stöld: den bestulne vet
    const d = by();
    SIM.stole(d.t, d.p, d.q, 'mat', 2);
    SIM.noticeTheft(d.t, d.q, 'mat');
    const tjuv = SIM.intryckOm(d.q, d.p.id, 'tjuv');
    // mästerverk: imponerad, men rivalen blir avundsjuk
    const m = by();
    m.r.x = m.p.x + 3; m.r.rivaler = [m.p.id]; m.w.pot.empati = 20; // den med låg empati blir avundsjuk i stället
    const imp0 = getRel(m.t, m.w, m.p).op, riv0 = getRel(m.t, m.r, m.p).op;
    SIM.handelse(m.t, m.p, 'masterverk', undefined, 'en yxa');
    const imp1 = getRel(m.t, m.w, m.p).op, riv1 = getRel(m.t, m.r, m.p).op;
    // flitig: den som arbetar mycket mer än de andra
    const f = by();
    for (const o of living(f.t)) o.habit = { samla: 5 };
    f.p.habit = { samla: 40 };
    for (let i = 0; i < 30; i++) SIM.stepRykten(f.t, SIM.moodOf);
    const flitig = SIM.intryckOm(f.q, f.p.id, 'flitig');
    // döden: intrycket lever kvar med de viktigaste bevisen, och bleknar långsammare än om en levande
    const g = by();
    for (const h of ['sla', 'elak', 'misshandel', 'sla'] as const) { g.t.now += 60_000; SIM.handelse(g.t, g.p, h, g.q); }
    const o = by();
    SIM.handelse(o.t, o.p, 'misshandel', o.q);
    SIM.die(g.t, g.p, 'drap');
    const dod = SIM.intryckOm(g.w, g.p.id, 'valdsam');
    const bev = dod?.bev?.length ?? 0;
    SIM.glomRykten(g.t, 5 * 24); SIM.glomRykten(o.t, 5 * 24);
    const cDod = SIM.intryckOm(g.w, g.p.id, 'valdsam')?.c ?? 0, cLev = SIM.intryckOm(o.w, o.p.id, 'valdsam')?.c ?? 0;
    // tycke och smak
    const k = by();
    k.p.smak = { 'a:fiske': 0.8 };
    const drag = SIM.smakDrag(k.p, ['fiske']);
    SIM.smakGift(k.q);
    // en by med en enda vuxen: barnet bredvid som ser föräldern fiska får ändå tycke för fisket (kodgenomgången 3.10.25)
    const en = by(), mor = en.q;
    for (const x of living(en.t)) if (x !== mor && ageOf(x, en.t.now) >= SIM.ALDER.vuxen) x.died = en.t.now;
    const barn = nyInvanare(en.t, 'k', 8); barn.mother = mor.id; barn.x = mor.x + 1; barn.y = mor.y; barn.smak = {};
    mor.task = { act: 'fiske', phase: 'do', tx: mor.x, ty: mor.y, until: en.t.now + HOUR, carry: 0 };
    SIM.stepRykten(en.t, () => 0.5);
    const barnSmak = SIM.smakAv(barn, 'a:fiske');
    // fattigdom sänker anseendet bara lite (steg 4.5.3.7): ett lika starkt intryck fattig väger fattigVikt av lat
    const fv = by(), sett = (k: SIM.IntryckTyp, om: Person) => { fv.w.intryck = [{ om: om.id, namn: om.name, k, v: 1, c: 1, t: fv.t.now }]; return SIM.ryktbarhet(fv.t, om.id).a; };
    const aFattig = sett('fattig', fv.p), aLat = sett('lat', fv.r), fattigLite = aFattig < 0 && Math.abs(aFattig / aLat - SIM.RYKTE.fattigVikt) < 1e-9;
    // välbärgad, rik och fattig mot den mittersta i byn (steg 4.5.4.7): alla står tätt, förmögenheten 10 för de flesta
    const rf = by(), vuxna = living(rf.t).filter(x => ageOf(x, rf.t.now) >= SIM.ALDER.vuxen);
    for (const x of vuxna) { x.forv = { f: 0, w: 10 }; x.x = rf.w.x; x.y = rf.w.y; x.intryck = []; }
    const [pv, pr, pl, pf] = vuxna.filter(x => x !== rf.w);
    pv.forv!.w = 20; pr.forv!.w = 40; pl.forv!.w = 5; pf.forv!.w = 2;
    for (let n = 0; n < 60; n++) SIM.stepRykten(rf.t, () => 0.5);
    const ses = (x: Person) => (['valbargad', 'rik', 'fattig'] as SIM.IntryckTyp[]).filter(k => (SIM.intryckOm(rf.w, x.id, k)?.v ?? 0) > 0.1).join(',') || 'inget';
    const rikNivaer = ses(pv) === 'valbargad' && ses(pr) === 'rik' && ses(pl) === 'inget' && ses(pf) === 'fattig';
    return [
      [`förmögenheten 20, 40, 5 och 2 när de flesta har 10: ${ses(pv)}, ${ses(pr)}, ${ses(pl)} och ${ses(pf)}`, rikNivaer],
      [`fattig sänker anseendet bara lite (${aFattig.toFixed(2)} mot lat ${aLat.toFixed(2)})`, fattigLite],
      [`den som såg slaget tycker att hen är våldsam (${bevis}), den som var långt bort vet inget`, !!e && e.c === 1 && bevis.includes(a.q.name) && !bort],
      [`ryktet sprids svagare och mindre säkert (säkerhet ${e?.c.toFixed(2)} → ${hort?.c.toFixed(2)}, led ${hort?.led})`, !!hort && hort.c < e!.c && hort.led === 1 && hort.src === a.w.id],
      ['partnern tiger om det dåliga', tiger],
      [`skitsnack ger ett påhittat rykte, och den det sägs ha hänt ertappar lögnaren`, !!falsk?.bev?.[0]?.falsk && ertappad],
      ['den bestulne vet att tjuven är tjuv', !!tjuv && tjuv.bev?.[0]?.h === 'stold'],
      [`ett mästerverk gör folk imponerade (${imp0.toFixed(0)} → ${imp1.toFixed(0)}) men rivalen avundsjuk (${riv0.toFixed(0)} → ${riv1.toFixed(0)})`, imp1 > imp0 && riv1 < riv0],
      [`den som arbetar mycket mer än de andra ses som flitig (${flitig?.v.toFixed(2) ?? 'nej'})`, !!flitig && flitig.v > 0.1],
      [`efter döden lever intrycket kvar med de ${bev} viktigaste händelserna, och bleknar långsammare (${cDod.toFixed(2)} mot ${cLev.toFixed(2)})`, !!dod && bev <= SIM.detaljer(dod) && bev >= 1 && cDod > cLev],
      [`smaken drar i valet (${drag.toFixed(2)}) och svampen som förgiftar ger avsmak`, drag > 1 && SIM.smakAv(k.q, 'm:svamp') < 0],
      [`ryktet om en död har samma styrka när den döda finns bland folket som när hen inte gör det (${dodKvar.toFixed(3)} och ${dodBort.toFixed(3)})`, dodKvar > 0 && Math.abs(dodKvar - dodBort) < 1e-9],
      [`i en by med en enda vuxen får barnet tycke för det föräldern arbetar med (${barnSmak.toFixed(3)})`, barnSmak > 0],
    ];
  },
};

SCENARIER.ledare = {
  text: 'Ledarskapet (steg 3.5): bara den som kan tekniken Ledarskap blir ledare, när byn har sex vuxna väljs den mest omtyckta, den första ledaren låser upp seden Envälde, påbuden sätts och drar förråden, och ledaren straffar en tjuv på kvällen: den som skäms håller sig undan elden',
  kor: () => {
    const by = () => {
      const t = createState(11, START);
      klockan(t, 11);
      for (const [x, a] of [['m', 33], ['k', 29], ['m', 26]] as const) nyInvanare(t, x, a);
      const vuxna = living(t).filter(p => ageOf(p, t.now) >= SIM.ALDER.vuxen);
      return { t, vuxna };
    };
    // utan tekniken blir ingen ledare
    const a = by();
    for (let i = 0; i < 5; i++) styreTimme(a.t);
    const ingen = !a.t.styre?.ledare;
    // den som kan tekniken och är omtyckt väljs, och den första ledaren låser upp Envälde
    const b = by(), [l, tjuv, offer] = b.vuxna;
    (l.tek ??= {}).ledarskap = 1;
    for (const q of b.vuxna) if (q !== l) getRel(b.t, l, q).op = 40;
    const rang0 = SIM.sedOppen(b.t, 'rang');
    styreTimme(b.t);
    const vald = SIM.ledareOf(b.t) === l, titel = b.t.styre?.titel, rang1 = SIM.sedOppen(b.t, 'rang');
    const leg = SIM.legitimitet(b.t);
    // Tyngsta röster (steg 4.5.4.10): ledarens extra vikt räknas, störst först, och andelarna blir tillsammans 100 %
    const rost = SIM.roster(b.t), lr = rost.find(x => x.p === l);
    const rostOk = rost.every((x, i) => i === 0 || rost[i - 1].w >= x.w) && Math.abs(rost.reduce((a, x) => a + x.andel, 0) - 1) < 1e-9 && !!lr && lr.andel > 1 / rost.length;
    const harPabud = !!b.t.styre?.pabud && SIM.PABUD_LIST.every(k => b.t.styre!.pabud![k] !== undefined);
    // påbudet blandas med byns egen sed
    b.t.styre!.pabud!.matlager = 1; b.t.seder.v.forsiktighet = 0;
    const drar = SIM.pabud(b.t, 'matlager');
    // ledaren ser en stöld och straffar på kvällen
    for (const q of b.vuxna) { q.x = l.x + 1; q.y = l.y; }
    SIM.handelse(b.t, tjuv, 'stold', offer, 'mat');
    klockan(b.t, SIM.STR.timme);
    styreTimme(b.t);
    const straff = b.t.stat?.straff ?? 0;
    // den som skäms väljer inte samtal vid elden
    tjuv.skam = b.t.now + DAY;
    klockan(b.t, 22);
    let social = 0;
    for (let i = 0; i < 40; i++) { tjuv.task = undefined; Object.assign(tjuv, { hunger: 0.9, rest: 0.9, toa: 0.9, torst: 0.9, warm: 0.9 }); SIM.chooseTask(b.t, tjuv); if (ACTS[tjuv.task!.act].social && !ACTS[tjuv.task!.act].skamfri) social++; }
    // men skammen tar inte bort det som skyddar (kodgenomgången 3.10.25): den som fryser farligt värmer sig vid elden,
    // och den som skäms blir inte nattens vakt
    tandEld(b.t); tjuv.task = undefined; tjuv.warm = SIM.KROPP.farligt / 2; SIM.chooseTask(b.t, tjuv);
    const varmer = tjuv.task!.act;
    // samma natt utan och med skam: den som annars blev vakt blir det inte, och någon annan håller vakt
    let vaktSkams = 0, utanVakt = 0;
    for (let n = 0; n < 6; n++) {
      const natt = (skam?: number) => {
        const v = SIM.cloneState(b.t);
        v.now += n * DAY; klockan(v, 22);
        for (const q of living(v)) { q.task = undefined; q.skam = undefined; q.warm = 0.9; }
        if (skam !== undefined) v.people.find(q => q.id === skam)!.skam = v.now + DAY;
        // nattvakten är ett jobb (steg 16.3.317): var och en väljer om tills någon tar vakten, som under en natt
        for (let r = 0; r < 10 && !living(v).some(q => q.task?.act === 'vakt'); r++) for (const q of living(v)) { q.task = undefined; SIM.chooseTask(v, q); }
        return { v, vakt: living(v).find(q => q.task?.act === 'vakt') };
      };
      const g = natt().vakt;
      if (!g) continue;
      const m = natt(g.id);
      if (m.v.people.find(q => q.id === g.id)!.task?.act === 'vakt') vaktSkams++;
      if (!m.vakt) utanVakt++;
    }
    // ledaren dör: ingen annan kan tekniken, och påbuden upphör
    SIM.die(b.t, l, 'alderdom');
    styreTimme(b.t);
    const slut = !SIM.ledareOf(b.t) && SIM.pabud(b.t, 'matlager') === b.t.seder.v.forsiktighet && b.t.styre!.historia[0].till !== undefined;
    return [
      [`Störst inflytande räknar med ledarens extra vikt (${l.name} ${lr ? Math.round(lr.andel * 100) : 0} %), är sorterad och andelarna blir 100 %`, rostOk],
      ['utan tekniken Ledarskap blir ingen ledare', ingen],
      [`den som kan ledarskap och är omtyckt blir ledare (${titel})`, vald],
      ['den första ledaren låser upp seden Envälde', !rang0 && rang1],
      [`legitimiteten räknas ur stödet, tiden och vintrarna (${leg.v.toFixed(2)}, stöd ${leg.stod.toFixed(2)})`, leg.v > 0 && leg.v <= 1 && leg.stod > 0.5],
      ['ledaren sätter påbuden', harPabud],
      [`påbudet drar byns förråd åt ledarens håll (${drar.toFixed(2)})`, drar > 0 && drar < 1],
      [`ledaren straffar tjuven på kvällen (${straff} straff)`, straff >= 1],
      [`den som skäms håller sig undan elden (${social} av 40 val sociala)`, social === 0],
      [`den som skäms och fryser farligt värmer sig ändå vid elden (${varmer})`, varmer === 'varma'],
      [`den som skäms blir inte nattens vakt, någon annan blir det (${vaktSkams} av 6 nätter vakt ändå, ${utanVakt} utan vakt)`, vaktSkams === 0 && utanVakt === 0],
      ['när ledaren dör och ingen annan kan ledarskap upphör påbuden', slut],
    ];
  },
};

SCENARIER.rattegang = {
  text: 'Rättegångarna (steg 3.10.17): varje dom sparas med brottet, de som såg det och de som hörde det som rykte, hårdheten och dess delar, straffet och vad byn tyckte var lagom, och vädret; berättelsen skrivs ur mallarna r_ratt och r_folk och har en variant för varje slags dom',
  kor: () => {
    const t = createState(11, START);
    klockan(t, 11);
    for (const [x, a] of [['m', 33], ['k', 29], ['m', 26], ['k', 31]] as const) nyInvanare(t, x, a);
    const vuxna = living(t).filter(p => ageOf(p, t.now) >= SIM.ALDER.vuxen), [l, tjuv, offer, langt] = vuxna;
    (l.tek ??= {}).ledarskap = 1;
    for (const q of vuxna) if (q !== l) getRel(t, l, q).op = 40;
    styreTimme(t);
    // ledaren och de flesta ser stölden, en långt bort hör om den som rykte
    for (const q of vuxna) { q.x = l.x + 1; q.y = l.y; }
    langt.x = l.x + 40; langt.y = l.y;
    const t0 = t.now;
    SIM.handelse(t, tjuv, 'stold', offer, 'mat');
    SIM.allmant(t, tjuv, { h: 'stold', t: t0, mot: offer.id, motNamn: offer.name, sak: 'mat' }, 0.5, [langt]);
    klockan(t, SIM.STR.timme);
    styreTimme(t);
    const r = t.styre?.ratt?.[0], x = r && SIM.rattegang(t, r);
    // varje slags dom och väder ger en text (inget villkor lämnar en mall tom)
    let tomma = 0;
    const ja = [false, true];
    for (const oratt of ja) for (const falsk of ja) for (const hard of ja) for (const dog of ja) for (const sjalv of ja) for (const eld of ja) for (const natt of ja) for (const regn of ja) {
      if (!oratt && (falsk || hard)) continue;
      const f = { oratt, falsk, hard, dog, sjalv, eld, natt, regn, sno: !regn && natt, kallt: eld, utvisad: hard && dog, manga: natt };
      for (const m of ['r_ratt', 'r_folk'] as const) if (!SIM.valjVariant(t, m, 3, f, 5)) tomma++;
    }
    // listan har ett tak
    for (let i = 0; i < SIM.STR.sparas + 5; i++) t.styre!.ratt!.push({ ...r! });
    const tak = t.styre!.ratt!.length;
    klockan(t, SIM.STR.timme + 24);
    SIM.handelse(t, tjuv, 'sla', offer);
    klockan(t, SIM.STR.timme + 48);
    styreTimme(t);
    // hårdheten som ett ord, med delarna i förklaringen (steg 11.1.65)
    utanWebblasare(); setByn(t); uiLage.styreDel = 'styre';
    const rid = `ratt-${r?.t}-${r?.om}`;
    hjalpKlick({ closest: () => ({ dataset: { hjalp: rid, hjalpGrupp: 'ratt-' } }) } as unknown as HTMLElement);
    const rattH = styreFlikF.html(); hjalpKlick({ closest: () => ({ dataset: { hjalp: rid, hjalpGrupp: 'ratt-' } }) } as unknown as HTMLElement);
    const hardOrd = /<dt>Hårdheten<\/dt><dd title="Hur hårt ledaren dömer: [^"]*Envälde[^"]*">(mild|lagom|sträng|hård)<\/dd>/.test(rattH);
    return [
      ['rättegångens hårdhet står som ett ord (mild, lagom, sträng, hård), och delarna i förklaringen (steg 11.1.65)', hardOrd],
      [`domen sparas: ${r ? `${r.namn} ${x!.brott}, ${SIM.STRAFF_NAMN[r.steg].toLowerCase()}` : 'ingen'}`, !!r && r.om === tjuv.id && r.led === l.id && r.b.h === 'stold' && r.b.mot === offer.id],
      [`ledaren såg det själv, och de som såg och hörde finns med (såg: ${x?.sett}; hörde: ${x?.hort})`, !!r && !!r.b.sett && r.sett.includes(offer.id) && r.hort.includes(langt.id) && !r.sett.includes(langt.id) && !r.sett.includes(l.id)],
      [`hårdheten och dess delar sparas (${r?.hard.toFixed(2)}: ${[r?.rang, r?.emp, r?.hum, r?.agg].map(v => v?.toFixed(2)).join(', ')})`, !!r && Math.abs(Math.min(SIM.STR.max, Math.max(SIM.STR.min, 1 + r.rang + r.emp + r.hum + r.agg)) - r.hard) < 1e-9],
      [`straffet och det lagom sparas, och om domen var orättvis (${r?.steg}, lagom ${r?.lagom}, ${r?.oratt ? 'orättvis' : 'rättvis'})`, !!r && r.steg >= 0 && r.steg <= 3 && r.lagom >= 0 && !!r.oratt === (r.steg > r.lagom || (!!r.nara && r.steg < r.lagom) || !!r.b.falsk)],
      [`berättelsen nämner den dömda och ledaren: "${x?.berattelse}"`, !!x && x.berattelse.includes(tjuv.name) && x.berattelse.includes(l.name) && !x.berattelse.includes('{')],
      ['varje slags dom och väder har en variant i mallarna', tomma === 0],
      [`högst ${SIM.STR.sparas} rättegångar sparas (${t.styre!.ratt!.length} efter en ny dom, ${tak} före)`, t.styre!.ratt!.length === SIM.STR.sparas],
    ];
  },
};

SCENARIER.titel = {
  text: 'Ledarens titel (steg 3.10.18): raderna i TITLAR prövas i ordning och den första som passar vinner (Kung, Jarl, Järnhanden, Krigshövding, Hövding, Storjägare, Den vise, Byfader, Äldste, Ålderman), titeln ses över varje årstid, ledarens yrke är titeln (steg 3.10.19), och styrelseformen Talesperson heter Folkting',
  kor: () => {
    const t = createState(11, START);
    klockan(t, 11);
    for (const [x, a] of [['m', 33], ['k', 29], ['m', 26], ['k', 41]] as const) nyInvanare(t, x, a);
    const vuxna = living(t).filter(p => ageOf(p, t.now) >= SIM.ALDER.vuxen), l = vuxna[0];
    (l.tek ??= {}).ledarskap = 1;
    for (const q of vuxna) if (q !== l) getRel(t, l, q).op = 40;
    styreTimme(t);
    const vald = SIM.ledareOf(t) === l, forsta = t.styre?.titel;
    const ns = (m: string, k: string) => l.sex === 'k' ? k : m, titel = () => SIM.ledarTitel(t, l);
    const op = (v: number) => { for (const q of living(t)) if (q !== l) getRel(t, l, q).op = v; };
    // utgångsläget: ingenting särskilt
    l.born = t.now - 30 * DAY; Object.assign(l.pot, { empati: 10, aggression: 10, intelligens: 8 }); l.tag = undefined; t.seder.v.rang = 0; op(0);
    const fall: [string, string, string][] = [];
    const prova = (vad: string, vant: string) => fall.push([vad, vant, titel()]);
    prova('ingenting särskilt', ns('Ålderman', 'Ålderkvinna'));
    l.born = t.now - 70 * DAY; prova('äldst bland de vuxna och över 50 år', ns('Äldste', 'Äldsta')); l.born = t.now - 30 * DAY;
    op(80); l.pot.empati = 16; prova('mycket omtyckt och hög empati', ns('Byfader', 'Bymoder'));
    l.pot.intelligens = 16; prova('hög intelligens (före Byfader)', ns('Den vise', 'Den visa'));
    l.tag = 'Jägare'; prova('jägare', 'Storjägare');
    t.seder.v.rang = 0.4; prova('Envälde som ett hövdingadöme', 'Hövding');
    (t.stat ??= {}).vargjakt = (t.stat.vargjakt ?? 0) + SIM.LED.krig; prova('vargjakter under ledarens tid', 'Krigshövding');
    op(-60); Object.assign(l.pot, { empati: 2, aggression: 18 }); prova('dömer hårt och har låg legitimitet', 'Järnhanden');
    while (living(t).length < SIM.LED.jarlFolk) nyInvanare(t, 'm', 25);
    t.seder.v.rang = SIM.LED.jarlRang + 0.05; op(-60); prova('stor by och starkt Envälde', 'Jarl');
    while (living(t).length < SIM.LED.kungFolk) nyInvanare(t, 'k', 25);
    t.seder.v.rang = SIM.LED.kungRang + 0.05; op(-60); prova('mycket stor by och mycket starkt Envälde', ns('Kung', 'Drottning'));
    // titeln ses över när årstiden byts (när påbuden sätts), och den gamla titeln finns kvar i historien
    const fore = t.styre!.titel;
    t.styre!.pabudAi = (SIM.ageIndex(t) + 1) % 4;
    styreTimme(t);
    const h = t.styre!.historia[t.styre!.historia.length - 1];
    const byt = t.styre!.titel === ns('Kung', 'Drottning') && h.titel === t.styre!.titel && !!h.forr?.includes(fore!);
    // en titel som inte längre finns (en sparad by) byts genast och läggs inte i historien
    t.styre!.titel = 'Talesperson'; h.titel = 'Talesperson'; const nForr = h.forr!.length;
    styreTimme(t);
    const gammal = t.styre!.titel === ns('Kung', 'Drottning') && h.forr!.length === nForr;
    // yrket som visas är titeln så länge hen leder, och det gamla yrket kommer tillbaka efteråt (steg 3.10.19)
    const yrkeLed = SIM.yrkeNamn(t, l), annan = vuxna[1], yrkeAnnan = SIM.yrkeNamn(t, annan) === annan.tag;
    t.seder.v.rang = 0;
    const form = SIM.styrelseform(t).namn;
    SIM.leave(t, l); styreTimme(t);
    const yrkeEfter = SIM.yrkeNamn(t, l);
    // titelns text och styrets text säger inte emot varandra (steg 11.1.27): titeln säger hur ledaren fick sin plats och vad folket
    // kallar hen, aldrig vem som bestämmer, och ordet förman finns inte
    const titlar = ['Kung', 'Drottning', 'Jarl', 'Järnhanden', 'Krigshövding', 'Hövding', 'Storjägare', 'Den vise', 'Den visa', 'Byfader', 'Bymoder', 'Äldste', 'Äldsta', 'Ålderman', 'Ålderkvinna'].map(n => SIM.titelOm(n));
    const titelText = titlar.every(x => !!x && !/förman|bestäm|påbud|styr|makt/i.test(x.kort + ' ' + x.om)) && SIM.titelOm('Ålderman')!.kort === 'vald av byn' && /för ordet vid tinget/.test(SIM.titelOm('Ålderman')!.om);
    return [
      ['titelns text säger hur ledaren fick sin plats och vad folket kallar hen, aldrig vem som bestämmer; åldermannen är vald av byn och för ordet vid tinget (steg 11.1.27)', titelText],
      [`den första ledaren får en titel (${forsta})`, vald && !!forsta],
      [`ledarens yrke är titeln (${yrkeLed}), de andras som förut, och efteråt kommer det gamla tillbaka (${yrkeEfter})`, yrkeLed === ns('Kung', 'Drottning') && l.tag === 'Jägare' && yrkeAnnan && yrkeEfter === 'Jägare'],
      ...fall.map(([vad, vant, fick]) => [`${vad}: ${vant} (${fick})`, fick === vant] as [string, boolean]),
      [`titeln ses över när årstiden byts, och den gamla finns kvar i historien (${h.forr?.join(', ')} → ${h.titel})`, byt],
      ['en titel från en äldre sparad by byts genast', gammal],
      [`styrelseformen utan Envälde heter Folkting (${form})`, form === 'Folkting'],
    ];
  },
};

SCENARIER.blockera = {
  lang: true,
  // den som står i öppningen har farten 0 och kan inte kliva tillbaka in i den: utan knuffen och det tunga slaget som trycker
  // tillbaka (steg 15.1.68, som scenariot knuffbak prövar) står hen kvar där scenariot ställt hen
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,strid.knuffBak=0,strid.vacklaBak=0' },
  text: 'Fiender blockerar vägen (steg 3.7.20): i striden går man inte närmare än STRID.kropp en fiende som står, utan runt hen, och inte genom väggar. Den som står i en dörröppning stänger den; när hen fallit går de andra igenom öppningen. Vänner och de som ligger går man igenom',
  kor: () => {
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number, fart = 1) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 14, smidighet: 10, skicklighet: 10 }, vapen, klader: [] as string[], fart, x, y });
    const KR = SIM.STRID.kropp;
    // öppen plan: ingen kliver någonsin närmare än kroppen till en fiende som står (bara bort)
    let steg = 0, nara = 0, runt = 0;
    for (let fro = 1; fro <= 60; fro++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 14, h: 9, kampar: [m(1, 0, 'yxa', 3, 3), m(2, 0, 'kniv', 3, 6), m(3, 0, 'hand', 2, 4.5), m(4, 1, 'yxa', 11, 3), m(5, 1, 'fiskespjut', 11, 6), m(6, 1, 'kniv', 12, 4.5)] }, fro);
      while (!st.slut) {
        const fore = st.kampar.map(k => ({ x: k.x, y: k.y, star: k.lage === 'strid' }));
        SIM.stridSteg(st); steg++;
        for (const [i, k] of st.kampar.entries()) for (const [j, o] of st.kampar.entries()) {
          if (k.sida === o.sida || !fore[i].star || !fore[j].star || k.lage !== 'strid' || o.lage !== 'strid') continue;
          const efter = Math.hypot(k.x - o.x, k.y - o.y), forut = Math.hypot(fore[i].x - fore[j].x, fore[i].y - fore[j].y);
          if (efter < KR - 1e-6 && efter < forut - 0.02) nara++;
        }
      }
    }
    // den som flyr mot kanten går runt fienden som står i vägen (B står stilla mellan A och kanten)
    let borta = false;
    {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 14, h: 9, kampar: [m(1, 0, 'hand', 3, 4.5), m(2, 1, 'hand', 1.5, 4.5, 0), m(3, 1, 'hand', 12, 4.5, 0)] }, 1);
      st.kampar[0].lage = 'flykt';
      for (let i = 0; i < 400 && !st.slut; i++) { SIM.stridSteg(st); if (st.kampar[0].lage === 'flykt') runt = Math.min(runt || 99, Math.hypot(st.kampar[0].x - 1.5, st.kampar[0].y - 4.5)); }
      borta = (st.kampar[0].lage as string) === 'borta';
    }
    // dörröppningen: en vägg tvärs över planen med en öppning på en ruta. D står stilla i öppningen; de tre på andra sidan
    // kommer inte förbi så länge D står, och när D fallit går de genom öppningen till E
    const vagg: SIM.Hinder[] = [{ x: 6.75, y: 0, b: 0.5, h: 4 }, { x: 6.75, y: 5, b: 0.5, h: 4 }];
    let forbi = 0, iVaggen = 0, igenom = 0, utan = 0, n = 0;
    for (let fro = 1; fro <= 40; fro++) {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 14, h: 9, hinder: vagg, kampar: [m(1, 0, 'kniv', 2, 3), m(2, 0, 'kniv', 2, 4.5), m(3, 0, 'kniv', 2, 6), m(4, 1, 'yxa', 7, 4.5, 0), m(5, 1, 'hand', 12, 4.5, 0)] }, fro);
      const D = st.kampar[3]; let slaE = false; n++;
      const sist = new Map<number, number>();
      while (!st.slut) {
        SIM.stridSteg(st);
        for (const k of st.kampar.filter(k => k.sida === 0 && k.lage === 'strid')) {
          if (D.lage === 'strid' && k.x > 7.25) forbi++;
          if (st.hinder!.some(o => k.x > o.x && k.x < o.x + o.b && k.y > o.y && k.y < o.y + o.h)) iVaggen++;
          const fx = sist.get(k.id); if (fx !== undefined && fx <= 7 && k.x > 7 && (k.y < 4 || k.y > 5)) utan++;
          sist.set(k.id, k.x);
        }
        if (st.logg.some(r => r.b === 5 && (r.h === 'traff' || r.h === 'miss'))) slaE = true;
      }
      if (slaE) igenom++;
    }
    // samma dörr som riktiga rutor på kartan (steg 10.1.6, testarenans plats): väggen är rutorna x = 27 utom rutan y = 19, och
    // striden frågar världen om dem (provVarld). Samma sak ska gälla: ingen förbi den som står i öppningen, ingen i en vägg
    const X0 = 20, Y0 = 15, rutor = new Set<number>(); // inne på den minsta kartan (64 × 40 när ingen by är laddad)
    for (let y = -13; y < 22; y++) if (y !== 4) rutor.add((Y0 + y) * SIM.W + X0 + 7); // längre än vägen runt söks: annars går den som inte får plats runt väggen till den bakom (steg B.34)
    const varld = SIM.provVarld(undefined, rutor), iRuta = (x: number, y: number) => rutor.has(Math.floor(y) * SIM.W + Math.floor(x));
    let kForbi = 0, kVagg = 0, kIgenom = 0, kN = 0;
    for (let fro = 1; fro <= 40; fro++) {
      const st = SIM.nyStrid({ karta: true, avsikt: 'skada', w: SIM.W, h: SIM.H, kampar: [m(1, 0, 'kniv', X0 + 2, Y0 + 3), m(2, 0, 'kniv', X0 + 2, Y0 + 4.5), m(3, 0, 'kniv', X0 + 2, Y0 + 6), m(4, 1, 'yxa', X0 + 7.5, Y0 + 4.5, 0), m(5, 1, 'hand', X0 + 12, Y0 + 4.5, 0)].map(k => ({ ...k, fly: { x: k.sida ? X0 + 30 : X0 - 15, y: k.y } })) }, fro);
      const D = st.kampar[3]; let slaE = false; kN++;
      SIM.iVarlden(varld, () => {
        while (!st.slut) {
          SIM.stridSteg(st);
          for (const k of st.kampar.filter(k => k.sida === 0 && k.lage === 'strid')) { if (D.lage === 'strid' && k.x > X0 + 8.25) kForbi++; if (iRuta(k.x, k.y)) kVagg++; }
          if (st.logg.some(r => r.b === 5 && (r.h === 'traff' || r.h === 'miss'))) slaE = true;
        }
      });
      if (slaE) kIgenom++;
    }
    const manga = SIM.korManga({ karta: true, avsikt: 'skada', w: SIM.W, h: SIM.H, kampar: [m(1, 0, 'yxa', X0 + 3, Y0 + 4.5), m(2, 1, 'kniv', X0 + 11, Y0 + 4.5)].map(k => ({ ...k, fly: { x: k.sida ? X0 + 30 : X0 - 15, y: k.y } })) }, 1, 50, varld);
    return [
      [`dörren som riktiga rutor på kartan: ingen kommer förbi den som står i öppningen (${kForbi}) eller står i en vägg (${kVagg}), och när hen fallit går de igenom (${kIgenom} av ${kN})`, kForbi === 0 && kVagg === 0 && kIgenom >= kN * 0.6],
      [`hundra strider i rad går genom samma värld (${manga.n} strider genom dörren, ${manga.vann[0]} mot ${manga.vann[1]}, ${manga.oavgjort} oavgjorda)`, manga.n === 50 && manga.vann[0] + manga.vann[1] > 0],
      [`öppen plan, 60 strider tre mot tre (${steg} steg): ingen kliver närmare än ${KR} rutor till en fiende som står (${nara} gånger)`, steg > 1000 && nara === 0],
      [`den som flyr förbi en fiende som står går runt hen (som närmast ${runt.toFixed(2)} rutor) och kommer undan (${borta ? 'ja' : 'nej'})`, runt >= KR - 1e-6 && runt < 1.2 + SIM.STRID.flyHall - SIM.STRID.kropp && borta],
      [`dörröppningen: ingen kommer förbi den som står i den (${forbi} gånger) eller går genom väggen (${iVaggen}, ${utan} vid sidan av öppningen)`, forbi === 0 && iVaggen === 0 && utan === 0],
      [`när den i öppningen fallit går de andra igenom och slåss med den bakom (${igenom} av ${n} strider)`, igenom >= n * 0.6],
    ];
  },
};

SCENARIER.kryper = {
  text: 'Den svårt skadade kryper (steg 3.7.19): den som inte kan gå (ett ben eller en fot skadad till HALSA.krypFel) reser sig inte i striden utan kryper mot vännerna eller bort mot sin sida, lika långsamt som i byn (steg 6.2.7: 0,3 av gångfarten, ungefär en ruta på två sekunder), och den som kravlar i byn med ett blödande sår lämnar ett släpspår',
  kor: () => {
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen, klader: [] as string[], fart: 1, x, y });
    let kropp = 0, flyttade = 0, reste = 0, slog = 0, forFort = 0, nara = 0;
    const fart = SIM.STRID.fart * SIM.GANG.krypFart; // rutor per sekund på klockan
    let sjalv = 0; // hur ofta det händer av sig självt, med yxor (bara information)
    for (let fro = 1; fro <= 200; fro++) sjalv += SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'yxa', 8, 6), m(2, 0, 'kniv', 7, 8), m(3, 1, 'yxa', 12, 7)] }, fro)).logg.filter(r => r.h === 'kryper').length;
    for (let fro = 1; fro <= 100; fro++) {
      // K1 har redan ett brutet ben när striden börjar; nästa träff fäller hen, och hen kan inte resa sig
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'yxa', 8, 6), m(2, 0, 'kniv', 7, 8), m(3, 1, 'yxa', 12, 7)] }, fro);
      st.kampar[0].skador.push({ d: 'benH', k: 'benbrott', g: 0.7, ny: 0 });
      SIM.traffa(st, st.kampar[2], st.kampar[0], 0.15, 'slag');
      SIM.stridTillSlut(st);
      for (const r of st.logg.filter(r => r.h === 'kryper')) {
        const k = st.kampar.find(o => o.id === r.a)!, efter = st.logg.filter(o => o.t > r.t);
        kropp++;
        if ((k.kryper ?? 0) > 0) flyttade++;
        if (efter.some(o => o.h === 'upp' && o.a === k.id)) reste++;
        if (efter.some(o => o.a === k.id && (o.h === 'traff' || o.h === 'miss' || o.h === 'knuff'))) slog++;
        if ((k.kryper ?? 0) > fart * (st.t - r.t) + 0.05) forFort++;
        const van = st.kampar.find(o => o.sida === k.sida && o !== k && o.lage === 'strid');
        if (van && Math.hypot(van.x - k.x, van.y - k.y) < Math.min(SIM.STRID.krypNara, SIM.STRID.van) - 0.01) nara++; // vännen får själv gå så nära som STRID.van
      }
    }
    // i byn: farten, bilden och släpspåret
    const s = createState(3, START), p = living(s).find(q => ageOf(q, s.now) >= 18)!;
    const fore = SIM.kroppFaktor(p, s.now);
    SIM.skada(s, p, 'benH', 'benbrott', 0.9, 'olycka', ''); SIM.skada(s, p, 'armV', 'skarsar', 0.6, 'olycka', '');
    const kravlar = !SIM.kanGa(p) && Math.abs(SIM.kroppFaktor(p, s.now) / fore - SIM.GANG.krypFart) < 1e-9;
    p.task = { act: 'samla', phase: 'go', tx: p.x + 6, ty: p.y, until: s.now + HOUR, carry: 0 } as SIM.Task;
    s.blod = []; for (let i = 0; i < 20; i++) SIM.halsaSteg(s, p, 60);
    const spar = SIM.blodOf(s).filter(b => b.f === 'spar').length, droppar = SIM.blodOf(s).filter(b => b.f === 'droppar').length;
    return [
      [`krypfarten är ${SIM.GANG.krypFart} av gångfarten (en ruta på ${(1 / (SIM.STRID.fart * SIM.GANG.krypFart)).toFixed(0)} s för en frisk vuxen i striden)`, SIM.GANG.krypFart >= 0.25 && SIM.GANG.krypFart <= 0.35],
      [`den som har ett brutet ben och fälls kryper i ${kropp} av 100 strider, och ${flyttade} av dem kom någonstans (av sig själv med yxor: ${sjalv} gånger i 200 strider till döden)`, kropp >= 90 && flyttade >= kropp * 0.5],
      [`den som kryper reser sig aldrig (${reste}) och slår aldrig mer (${slog})`, reste === 0 && slog === 0],
      [`hen kryper aldrig fortare än krypfarten (${forFort} för fort) och stannar en bit från vännen (${nara} för nära)`, forFort === 0 && nara === 0],
      [`i byn kravlar den som har ett skadat ben (${kravlar ? 'ja' : 'nej'}) och lämnar ett släpspår när såret blöder (${spar} spår, ${droppar} droppar)`, kravlar && spar > 0 && droppar === 0],
    ];
  },
};

SCENARIER.snogang = {
  text: 'Steg 7.7.3: med snö på marken går man lite långsammare ute, inte under tak, och snöskorna tar bort det mesta av det. Personrutan visar snön bland det som saktar gången',
  kor: () => {
    const s = createState(4, START), p = living(s)[0], { GANG, snoFart, gangDelar, newTing, PLAGG } = SIM;
    s.vader = { fukt: 0.5, sno: 0 };
    const utan = snoFart(s, p);
    s.vader.sno = 1;
    const sno = snoFart(s, p), rad = gangDelar(s, p).delar.find(d => d.k === 'sno');
    const skor = newTing(s, 'snoskor_kaninskinn', 1, p.id); skor.bar = p.id;
    const medSkor = snoFart(s, p);
    return [
      [`utan snö ingen skillnad (${utan})`, utan === 1],
      [`snö på hela marken saktar lite (${sno.toFixed(2)})`, Math.abs(sno - (1 - GANG.snoBroms)) < 1e-9 && sno >= 0.85],
      [`snöskorna tar bort det mesta (${medSkor.toFixed(2)})`, medSkor > sno && 1 - medSkor <= (1 - sno) * (1 - PLAGG.snoskor.snoTar!) + 1e-9],
      ['personrutan visar snön', !!rad],
    ];
  },
};
SCENARIER.gangvakt = {
  text: 'Vakten för långsam gång (steg 9.2.101): den som ritas gående och rör sig under hälften av en frisk vuxens fart larmar i npm test och i scenarierna, om inte minst två saker saktar ner hen samtidigt (snö, börda, skada, ålder, mörker) eller en sak ensam halverar farten. Den som kravlar ritas liggande och räknas inte',
  kor: () => {
    const { GANG, VAKT_DEL, gangLangsam, gangVakt, skada, ALDER } = SIM;
    const s = createState(3, START), [p, q, k] = living(s).filter(x => ageOf(x, s.now) >= 18 && ageOf(x, s.now) <= ALDER.gangGammal);
    const langsamt = GANG.fart * VAKT_DEL * 0.9;
    // alla tre på en ruta där marken inte saktar ner (kort gräs eller en stig)
    for (let i = 0; i < SIM.W * SIM.W; i++) {
      p.x = (i % SIM.W) + 0.5; p.y = Math.floor(i / SIM.W) + 0.5;
      if (SIM.inMap(p.x, p.y) && !SIM.gangDelar(s, p).delar.length) break;
    }
    q.x = k.x = p.x; q.y = k.y = p.y;
    const frisk = gangLangsam(s, p, langsamt, false), friskFort = gangLangsam(s, p, GANG.fart, false);
    // ett barn: en sak saktar ner (åldern); i mörkret två
    q.born = s.now - 4 * DAY;
    const barn = gangLangsam(s, q, langsamt, false), barnMork = gangLangsam(s, q, langsamt, true);
    skada(s, k, 'benH', 'benbrott', 0.9, 'olycka', '');
    const kravlar = gangLangsam(s, k, GANG.krypFart * GANG.fart, false);
    return [
      [`vakten är inkopplad i scenarierna (${gangVakt.lyss ? 'ja' : 'nej'})`, !!gangVakt.lyss],
      [`en frisk vuxen som rör sig under halva farten larmar: ${frisk ?? 'inget larm'}`, !!frisk],
      ['... men inte i vanlig fart', !friskFort],
      [`ett barn med bara åldern som skäl larmar (${barn ? 'ja' : 'nej'}), i mörkret inte (${barnMork ? 'larm' : 'inget larm'})`, !!barn && !barnMork],
      [`den som kravlar räknas inte (${kravlar ? 'larm' : 'inget larm'})`, !kravlar],
    ];
  },
};

SCENARIER.gangfart = {
  text: 'Gångfarten i ett register (steg 3.10.10): åldern, skadade ben och fötter, yrseln, att kravla, att bära någon, marken, saker på golvet och smidigheten är rader i GANGFART som multipliceras. Ingen går väldigt långsamt (steg 6.2.7): marken bromsar som mest till 0,75, barn och gamla går 0,75 av en vuxens fart, krypandet 0,3 och marken drar inte ner det, skadade ben aldrig under GANG.rorGolv, och personrutan visar det som drar ner farten just nu',
  kor: () => {
    const { GANG, GANGFART, kroppFart, kroppFaktor, gangDelar, markFaktor, smidig, speedAt, kanGa, groundOf, tileOf, FOREST, isSoil, skada, SKADOR, ALDER } = SIM;
    const s = createState(3, START), vuxna = living(s).filter(q => ageOf(q, s.now) >= 18 && ageOf(q, s.now) <= ALDER.gangGammal);
    const [p, q, r] = vuxna;
    const nara = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    // en frisk vuxen, ett barn och en gammal (födelsen flyttas), och samma vuxna som bär någon
    const frisk = kroppFart(p, s.now), bar = kroppFart(p, s.now, true);
    const born = q.born; q.born = s.now - 4 * DAY; const barn = kroppFart(q, s.now); q.born = s.now - 70 * DAY; const gammal = kroppFart(q, s.now); q.born = born;
    // svåra skador på båda benen och fötterna, men inte så svåra att hen kravlar: rörligheten stannar vid golvet
    for (const d of ['benH', 'benV', 'fotH', 'fotV'] as SIM.Kroppsdel[]) skada(s, r, d, 'skarsar', 0.55 / SKADOR.skarsar.fel, 'olycka', '');
    // den som kravlar: ett brutet ben
    const k = vuxna[3] ?? q; skada(s, k, 'benH', 'benbrott', 0.9, 'olycka', '');
    const kryper = !kanGa(k) && nara(kroppFaktor(k, s.now), GANG.krypFart);
    // marken drar inte ner den som kravlar
    const kg = groundOf(s);
    let ks = -1;
    for (let i = 0; i < kg.tiles.length && ks < 0; i++) if (isSoil(kg.tiles[i]) && kg.trees[i] >= FOREST) ks = i;
    const kx = k.x, ky = k.y; k.x = (ks % SIM.W) + 0.5; k.y = Math.floor(ks / SIM.W) + 0.5;
    const kSkog = gangDelar(s, k).fart; k.x = kx; k.y = ky;
    const markLagst = Math.min(...GANG.fartMark.filter(v => v > 0), GANG.fartSkog, GANG.fartUng, GANG.fartHog);
    // ingen enskild rad är långsammare än att kravla
    const enskilda = [GANG.fartBarn / GANG.fart, GANG.fartGammal / GANG.fart, GANG.rorGolv, GANG.baraFart, ...GANG.fartMark.filter(v => v > 0), GANG.fartSkog, GANG.fartUng, GANG.fartHog, GANG.fartSaker];
    const lagst = Math.min(...enskilda);
    // personrutan: barnet i skogen. Raderna förklarar hela farten (gånger varandra), och åldern och marken syns
    const g = groundOf(s);
    let skog = -1;
    for (let i = 0; i < g.tiles.length && skog < 0; i++) if (isSoil(g.tiles[i]) && g.trees[i] >= FOREST && !g.lost?.[i]) skog = i;
    q.born = s.now - 4 * DAY; q.x = (skog % SIM.W) + 0.5; q.y = Math.floor(skog / SIM.W) + 0.5;
    const gd = gangDelar(s, q), steg = kroppFaktor(q, s.now) * markFaktor(speedAt(g, tileOf(q.x, q.y)) || 1, smidig(q, s.now));
    const visar = gd.delar.some(d => d.k === 'alder' && d.namn === 'Barn') && gd.delar.some(d => d.k === 'mark' && d.namn === 'Skog');
    const forklarar = nara(gd.fart, gd.delar.reduce((a, d) => a * (1 + d.v), 1)) && nara(gd.fart, steg) && nara(gd.rutor, GANG.fart * gd.fart);
    q.born = born;
    return [
      [`registret har ${Object.keys(GANGFART).length} rader`, Object.keys(GANGFART).length >= 8],
      [`en frisk vuxen går ${frisk} rutor i sekunden, ett barn ${barn.toFixed(2)} och en gammal ${gammal.toFixed(2)}`, nara(frisk, GANG.fart) && nara(barn, GANG.fartBarn) && nara(gammal, GANG.fartGammal)],
      [`den som bär någon går ${bar.toFixed(2)} (${GANG.baraFart} av farten)`, nara(bar, GANG.fart * GANG.baraFart)],
      [`svåra skador på båda benen och fötterna ger aldrig mindre än ${GANG.rorGolv} av farten (${kroppFaktor(r, s.now).toFixed(2)})`, kroppFaktor(r, s.now) >= GANG.rorGolv - 1e-9],
      [`den som inte kan gå kravlar med ${GANG.krypFart} av farten (${kroppFaktor(k, s.now).toFixed(3)})`, kryper && GANG.krypFart >= 0.1],
      [`ingen enskild rad går under krypandet (lägst ${lagst.toFixed(2)})`, lagst >= GANG.krypFart],
      [`marken bromsar som mest till 0,75 (${markLagst}), barn och gamla går 0,75 av en vuxens fart (${(barn / frisk).toFixed(2)}, ${(gammal / frisk).toFixed(2)})`, markLagst >= 0.75 - 1e-9 && nara(barn / frisk, 0.75) && nara(gammal / frisk, 0.75)],
      [`den som kravlar i skogen kravlar lika fort som på en stig (${kSkog.toFixed(2)} av farten)`, ks >= 0 && nara(kSkog, GANG.krypFart)],
      [`personrutan visar barnet i skogen: ${gd.delar.map(d => `${d.namn} ${Math.round(d.v * 100)} %`).join(', ')}, ${Math.round(gd.fart * 100)} % av farten`, skog >= 0 && visar && forklarar],
    ];
  },
};

SCENARIER.langsam = {
  text: 'Striden i klockans takt (steg 3.7.18, B.7 och B.10): inget tempo, stegen i striden går i byns fart, slagen kommer glesare (STRID.glesare), knappt hälften träffar och de flesta träffarna är lätta (STRID.latt), lika för alla som slåss, så att ett slagsmål med händerna tar några minuter men samma sida vinner ungefär lika ofta, också mot vargen. Slagen kommer ändå inte överdrivet glest: med händerna knappt tre sekunder emellan. Blödningen per sekund följer slagens takt (striden har ingen ork, steg B.22), och en strid avbryts först efter STRID.maxTid på klockan',
  kor: () => {
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen, klader: [] as string[], fart: 1, x, y });
    const vu = (vapen: SIM.Vapen): SIM.Uppstallning => ({ avsikt: 'doda', w: 16, h: 8, kampar: [m(1, 0, vapen, 3, 4), SIM.djurKampe('varg', 2, 1, 13, 4)] });
    const hand: SIM.Uppstallning = { avsikt: 'slagsmal', w: 20, h: 14, kampar: [m(1, 0, 'hand', 8, 7), m(2, 1, 'hand', 12, 7)] };
    const h = SIM.korManga(hand, 5, 200), sp = SIM.korManga(vu('flintspjut'), 5, 200), ha = SIM.korManga(vu('hand'), 5, 200);
    const pc = (n: number, r: SIM.ManyResultat) => Math.round(100 * n / r.n);
    const kaftar = Array.from({ length: 60 }, (_, i) => SIM.stridTillSlut(SIM.nyStrid(vu('flintspjut'), i)).logg).filter(l => l.some(r => (r.h === 'tappar' || r.h === 'plockar') && (r.a === 2 || r.v === 'vargbett'))).length;
    // tiden mellan slagen följer glesare: medianen av väntan mellan två slag av samma kämpe, delat med vapnets takt
    const st = SIM.stridTillSlut(SIM.nyStrid(hand, 3)), mellan: number[] = [];
    for (const id of [1, 2]) { const t = st.logg.filter(r => r.a === id && r.sl).map(r => r.t); for (let i = 1; i < t.length; i++) mellan.push(t[i] - t[i - 1]); }
    mellan.sort((a, b) => a - b);
    const med = mellan[mellan.length >> 1] ?? 0;
    return [
      [`vargen tappar aldrig sina käftar och ingen tar upp dem: ${kaftar} av 60 strider (11 före kodgenomgången 3.10.25)`, kaftar === 0],
      [`en strid avbryts efter ${SIM.STRID.maxTid / 60} minuter på klockan (${SIM.STRID.maxTid / 10} timmar i spelet)`, SIM.STRID.maxTid === 1200],
      [`slagen med händerna kommer med ${med.toFixed(1)} s mellanrum (vapnets takt ${SIM.VAPEN.hand.takt} s gånger glesare ${SIM.STRID.glesare})`, med > SIM.VAPEN.hand.takt * SIM.STRID.glesare * 0.6 && med < SIM.VAPEN.hand.takt * SIM.STRID.glesare * 1.6],
      [`ett slagsmål mellan två vuxna tar ${h.tid.toFixed(0)} s, några minuter (11 s före v164, 219 s före B.10), och sidorna vinner ${pc(h.vann[0], h)} % och ${pc(h.vann[1], h)} %`, h.tid > 180 && h.tid < 900 && Math.abs(h.vann[0] - h.vann[1]) < h.n * 0.2],
      // vargen flyr efter sin rad i KAMPAR (steg B.25): i snitt efter 15 s när den är svårt skadad, så människan vinner oftare än förut
      [`en med spjut mot en varg: människan vinner ${pc(sp.vann[0], sp)} % på ${sp.tid.toFixed(0)} s (7 s före v164, 83 % på 78 s före B.10, 86 % före B.25)`, sp.vann[0] > sp.n * 0.6 && sp.tid > 60],
      [`en obeväpnad mot en varg: vargen vinner ${pc(ha.vann[1], ha)} % (86 % före B.25), och striden tar minst en minut (${ha.tid.toFixed(0)} s)`, ha.vann[1] > 0 && ha.vann[1] < ha.n && ha.tid > 60],
      ['loggens tider följer klockan (STRID.tick per steg)', st.logg.every(r => Math.abs(r.t / SIM.STRID.tick - Math.round(r.t / SIM.STRID.tick)) < 1e-6)],
    ];
  },
};

SCENARIER.slaghandelse = {
  text: 'Steg 10.1.3: varje slag, kast och knuff är en händelse med tid, vem, mot vem och längd (vapnets takt). Antalet händelser är antalet anfall kämparna gjort, också med kast, knuffar, sköldar och djur, och rapporten räknar slagen ur händelserna',
  kor: () => {
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, x: number, y: number, extra: object = {}) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 14, smidighet: 10, skicklighet: 10, sikte: 10 }, vapen, klader: [] as string[], fart: 1, x, y, ...extra });
    const upp: SIM.Uppstallning[] = [
      { avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'yxa', 8, 7), m(2, 1, 'kniv', 12, 7)] },
      { avsikt: 'slagsmal', w: 20, h: 14, kampar: [m(1, 0, 'hand', 8, 7), m(2, 1, 'hand', 12, 7)] },
      { avsikt: 'doda', w: 24, h: 14, kampar: [m(1, 0, 'fiskespjut', 4, 7, { reserv: 'kniv' }), m(2, 0, 'sten', 4, 9), m(3, 1, 'yxa', 18, 7, { skold: true }), m(4, 1, 'flintspjut', 18, 9)] },
      { avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'fiskespjut', 6, 7), m(2, 0, 'kniv', 6, 9), SIM.djurKampe('varg', 3, 1, 14, 7), SIM.djurKampe('varg', 4, 1, 14, 9)] },
      { avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'yxa', 6, 7), m(2, 0, 'fiskespjut', 6, 9), SIM.djurKampe('bjorn', 3, 1, 14, 8)] },
    ];
    let strider = 0, anfall = 0, raknade = 0, fel = 0, utanLangd = 0, kast = 0, knuffar = 0, forTatt = 0, rapportFel = 0, par = 0;
    for (const u of upp) for (let fro = 1; fro <= 40; fro++) {
      const st = SIM.stridTillSlut(SIM.nyStrid(u, fro)), hs = SIM.slagen(st), rap = SIM.stridRapport(st);
      strider++; anfall += hs.length; raknade += st.kampar.reduce((a, k) => a + k.slag, 0);
      for (const k of st.kampar) {
        const mina = hs.filter(h => h.fran === k.id);
        if (mina.length !== k.slag) fel++;
        if (rap.sidor[k.sida].folk.find(f => f.id === k.id)?.slag !== mina.length) rapportFel++;
        // nästa anfall av samma kämpe kommer inte före det förra är klart (ett stridssteg när: tiden räknas i steg)
        for (let i = 1; i < mina.length; i++) if (mina[i].t < mina[i - 1].t + mina[i - 1].l - SIM.STRID.tick - 1e-6) forTatt++;
      }
      for (const h of hs) {
        if (!(h.l > 0) || h.fran === undefined || h.mot === undefined || h.fran === h.mot) utanLangd++;
        if (h.kast) kast++; if (h.utfall === 'knuff' || h.utfall === 'omkull') knuffar++; if (h.utfall === 'parera' || h.utfall === 'duck') par++;
      }
    }
    return [
      [`varje anfall är en händelse (${anfall} händelser, ${raknade} anfall räknade av kämparna i ${strider} strider; ${fel} kämpar med olika antal)`, anfall > 500 && anfall === raknade && fel === 0],
      [`varje händelse har tid, längd, vem och mot vem (${utanLangd} utan)`, utanLangd === 0],
      [`kast, knuffar och försvar är händelser som slagen (${kast} kast, ${knuffar} knuffar och fall, ${par} parerade och duckade)`, kast > 0 && knuffar > 0 && par > 0],
      [`samma kämpe anfaller inte igen förrän det förra anfallet är klart (${forTatt} för tidigt)`, forTatt === 0],
      [`rapporten räknar slagen ur händelserna (${rapportFel} fel)`, rapportFel === 0],
    ];
  },
};

SCENARIER.strid = {
  text: 'Striden i testarenan (steg 3.7.5): samma uppställning och frö ger samma strid, avsikten avgör hur den slutar (lek vid första smärtan, slagsmål med händerna, döda slår den som ligger), vapen och kläder spelar roll, kaninen flyr, och en person ur byn tar med sitt vapen',
  kor: () => {
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, klader: string[] = [], styrka = 10) => ({ id, namn: `K${id}`, sida, st: { styrka, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen, klader, fart: 1, x: sida ? 12 : 8, y: 7 });
    const u = (avsikt: SIM.Avsikt, a: ReturnType<typeof m>, b: ReturnType<typeof m>): SIM.Uppstallning => ({ avsikt, w: 20, h: 14, kampar: [a, b] });
    const en = SIM.stridTillSlut(SIM.nyStrid(u('skada', m(1, 0, 'yxa'), m(2, 1, 'kniv')), 7)), tva = SIM.stridTillSlut(SIM.nyStrid(u('skada', m(1, 0, 'yxa'), m(2, 1, 'kniv')), 7));
    const samma = JSON.stringify(en.logg) === JSON.stringify(tva.logg);
    const lek = SIM.korManga(u('lek', m(1, 0, 'yxa'), m(2, 1, 'yxa')), 1, 50);
    const lekMedHand = SIM.nyStrid(u('lek', m(1, 0, 'yxa'), m(2, 1, 'yxa')), 1).kampar.every(k => k.vapen === 'hand');
    const doda = SIM.korManga(u('doda', m(1, 0, 'yxa'), m(2, 1, 'yxa')), 1, 100), skada = SIM.korManga(u('skada', m(1, 0, 'yxa'), m(2, 1, 'yxa')), 1, 100);
    const yxa = SIM.korManga(u('skada', m(1, 0, 'yxa'), m(2, 1, 'hand')), 1, 100);
    const rock = SIM.korManga(u('skada', m(1, 0, 'kniv', ['rock_kaninskinn', 'skor_kaninskinn']), m(2, 1, 'kniv')), 1, 1000);
    const stark = SIM.korManga(u('slagsmal', m(1, 0, 'hand', [], 16), m(2, 1, 'hand', [], 6)), 1, 100);
    const kanin = SIM.korManga({ avsikt: 'doda', w: 20, h: 14, kampar: [m(1, 0, 'kniv'), SIM.djurKampe('kanin', 2, 1, 12, 7)] }, 1, 50);
    const t = createState(11, START), p = living(t)[0];
    SIM.addTool(t, 'yxa', p);
    const fran = SIM.personKampe(t, p, 1, 0, 5, 5);
    // yxan som någon annan har i handen tar ägaren inte med (kodgenomgången 3.10.25: den räknades för båda)
    const q = SIM.cloneState(t), qp = living(q)[0], qa = living(q)[1];
    SIM.toolsOf(q, 'yxa').forEach(y => { if (y.agare === qp.id) y.hos = qa.id; });
    const lanad = SIM.personKampe(q, qp, 1, 0, 5, 5).vapen, hosAndra = SIM.personKampe(q, qa, 2, 1, 6, 5).vapen;
    const allaText = en.logg.every(r => SIM.stridText(en, r).length > 5), rap = SIM.stridRapport(en);
    return [
      ['samma uppställning och frö ger exakt samma strid', samma],
      [`lek slutar med att någon ger upp, aldrig död (${lek.slut.ger}/50 gav upp)`, lek.slut.ger === 50 && lek.slut.dod === 0],
      ['i lek och slagsmål slåss man med händerna', lekMedHand],
      [`med avsikten döda dör fler än med skada (${doda.slut.dod} mot ${skada.slut.dod} av 100)`, doda.slut.dod > skada.slut.dod],
      [`yxan vinner mot knytnävarna (${yxa.vann[0]} av 100)`, yxa.vann[0] >= 80],
      [`rock och skor av kaninskinn hjälper (${rock.vann[0]} mot ${rock.vann[1]} av 1000)`, rock.vann[0] > rock.vann[1]],
      [`den starke vinner slagsmålet (${stark.vann[0]} av 100)`, stark.vann[0] >= 70],
      [`kaninen flyr eller dör, vinner aldrig (${kanin.vann[1]} vann)`, kanin.vann[1] === 0],
      [`personen ur byn tar med sin yxa (${fran.vapen}) och sitt namn`, fran.vapen === 'yxa' && fran.namn === p.name && fran.pid === p.id],
      [`den som lånat yxan har den (${hosAndra}), ägaren tar den inte också (${lanad})`, hosAndra === 'yxa' && lanad !== 'yxa'],
      ['varje rad i loggen blir en mening, och rapporten säger vem som vann', allaText && rap.vinnare === en.slut!.vinnare],
    ];
  },
};

SCENARIER.avstand = {
  text: 'Avstånd och närstrid (steg 3.7.7): stenar och spjut kastas på avstånd, sämre i blåsten, den snabbe skytten håller avståndet, den som nås byter till reservvapnet i bältet, den gode och lugne skytten väntar på fritt läge och den ovane träffar ibland sin vän, ett kastat spjut kan fastna i såret, och den som blev ifattsprungen utan reserv tar alltid med en sedan',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 17 : 3, y: 7, ...o });
    const kor = (k: K[], n: number, vind = 0) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, vind, kampar: k }, i * 7919 + 3)));
    const rader = (sts: SIM.Strid[], h: SIM.StridRad['h'], f: (r: SIM.StridRad) => boolean = () => true) => sts.reduce((a, st) => a + st.logg.filter(r => r.h === h && f(r)).length, 0);
    // stenen kastas innan någon slår
    const sten = kor([m(1, 0, 'sten'), m(2, 1, 'kniv')], 40);
    const forst = sten.filter(st => { const i = st.logg.findIndex(r => r.h === 'traff' || r.h === 'miss' || r.h === 'tog'); return i >= 0 && st.logg[i].kast === 1; }).length;
    // blåsten: andelen kast som träffar
    const andel = (sts: SIM.Strid[]) => { const tr = rader(sts, 'traff', r => r.kast === 1) + rader(sts, 'tog', r => r.kast === 1), mi = rader(sts, 'miss', r => r.kast === 1); return tr / Math.max(1, tr + mi); };
    const lugnt = andel(kor([m(1, 0, 'sten'), m(2, 1, 'hand', {}, { mod: 20 })], 200)), blast = andel(kor([m(1, 0, 'sten'), m(2, 1, 'hand', {}, { mod: 20 })], 200, 1));
    // den snabbe håller avståndet, den långsamme byter till kniven i bältet, och utan reserv blir man ifattsprungen
    const snabb = kor([m(1, 0, 'sten', {}, { smidighet: 20 }), m(2, 1, 'kniv', {}, { smidighet: 1 })], 40);
    const byter = kor([m(1, 0, 'sten', { reserv: 'kniv' }, { smidighet: 1 }), m(2, 1, 'kniv', {}, { smidighet: 20 })], 40);
    const utan = kor([m(1, 0, 'sten', {}, { smidighet: 1 }), m(2, 1, 'kniv', {}, { smidighet: 20 })], 40);
    // vådaskott: en vän slåss med målet; den ovane och rädde chansar, den gode och lugne väntar
    const tre = (sikte: number, mod: number) => kor([m(1, 0, 'sten', {}, { sikte, mod }), m(2, 0, 'kniv', { x: 9 }), m(3, 1, 'kniv', { x: 10 })], 150);
    const ovan = tre(1, 1), god = tre(20, 20);
    // spjutet: kastas av den som har en reserv, kan fastna, och den som står drar ut det
    const spjut = kor([m(1, 0, 'flintspjut', { reserv: 'kniv' }), m(2, 1, 'yxa', {}, { mod: 20 })], 300);
    const utanRes = kor([m(1, 0, 'flintspjut'), m(2, 1, 'yxa')], 20);
    // i byn: reservvapnet, minnet av att bli ifattsprungen och spjutet som sitter kvar till vården
    const t = createState(11, START), [p] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen);
    SIM.addTool(t, 'flintspjut', p); SIM.addTool(t, 'kniv', p);
    const fore = SIM.personKampe(t, p, 1, 0, 0, 0).reserv;
    p.reservAlltid = true;
    const efter = SIM.personKampe(t, p, 1, 0, 0, 0).reserv;
    const sikte = SIM.personKampe(t, p, 1, 0, 0, 0).st.sikte === 5 + (p.skill.traff ?? 0) / 2;
    let fastIByn = false;
    // varje försök i en ny by: samma två slåss inte om och om igen, och de vågar slåss (den svagare drar sig annars undan före första slaget, steg 16.3.429)
    for (let i = 0; i < 60 && !fastIByn; i++) {
      const t = createState(11 + i, START), [p, q] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen) as [SIM.Person, SIM.Person];
      SIM.addTool(t, 'flintspjut', p); SIM.addTool(t, 'kniv', p); SIM.addTool(t, 'yxa', q); p.reservAlltid = true;
      for (const x of [p, q]) x.pot = { ...x.pot, mod: 20 };
      q.x = p.x + 6; q.y = p.y; // på avstånd, så att spjutet kastas (striden börjar där de står, steg 10.1.7)
      const st = stridIByn(t, 'skada', [[p], [q]], 'för att pröva');
      if (st.logg.some(r => r.h === 'fastnar' && r.a === st.kampar[1].id) && q.health > 0) fastIByn = !!q.skador?.some(w => w.fast) || st.logg.some(r => r.h === 'drar');
    }
    // en vådaträff slits en gång, som ett vanligt kast (kodgenomgången 3.10.25: den slets och kunde försvinna två gånger)
    const slit = (logg: SIM.StridRad[]) => {
      const u = createState(11, START), [x] = living(u).filter(y => ageOf(y, u.now) >= SIM.ALDER.vuxen); SIM.addTool(u, 'flintspjut', x);
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'flintspjut', { reserv: 'kniv' }), m(2, 1, 'kniv')] }, 1);
      st.logg = logg; SIM.slitKastat(u, x, st, st.kampar[0]); return SIM.serialize(u);
    };
    const kastRad = { t: 1, h: 'traff', a: 1, b: 2, v: 'flintspjut', kast: 1 } as SIM.StridRad, vadaRad = { t: 1, h: 'vada', a: 1, b: 3, v: 'flintspjut' } as SIM.StridRad;
    const vadaEn = slit([vadaRad, kastRad]) === slit([kastRad]) && slit([kastRad]) !== slit([]);
    const texter = [...spjut, ...ovan, ...byter, ...snabb].every(st => st.logg.every(r => SIM.stridText(st, r).length > 5 && !SIM.stridText(st, r).includes('undefined')));
    return [
      [`stenen kastas innan någon slår (${forst} av 40)`, forst >= 35],
      [`blåsten gör kasten sämre (${Math.round(lugnt * 100)} % träffar i lugnt väder, ${Math.round(blast * 100)} % i hård blåst)`, blast < lugnt],
      [`den snabbe skytten håller avståndet (${rader(snabb, 'avstand')} gånger på 40 strider)`, rader(snabb, 'avstand') >= 10],
      [`den långsamme skytten byter till kniven i bältet (${rader(byter, 'byter', r => r.v === 'kniv')} av 40)`, rader(byter, 'byter', r => r.v === 'kniv') >= 20],
      [`utan reserv blir den långsamme ifattsprungen (${utan.filter(st => st.kampar[0].ifatt).length} av 40)`, utan.filter(st => st.kampar[0].ifatt).length >= 20],
      [`den ovane och rädde träffar ibland sin vän (${rader(ovan, 'vada')} vådaträffar), den gode och lugne mer sällan (${rader(god, 'vada')}) och väntar (${rader(god, 'vantar')})`, rader(ovan, 'vada') > rader(god, 'vada') && rader(god, 'vantar') > 0],
      ['en vådaträff slits en gång, som ett vanligt kast', vadaEn],
      [`spjutet kastas av den som har en kniv i bältet (${rader(spjut, 'byter', r => r.v === 'kniv')} av 300) men inte utan (${rader(utanRes, 'byter')})`, rader(spjut, 'byter', r => r.v === 'kniv') >= 100 && rader(utanRes, 'byter') === 0],
      [`ett kastat spjut kan fastna (${rader(spjut, 'fastnar')} gånger) och dras ut (${rader(spjut, 'drar')})`, rader(spjut, 'fastnar') > 0 && rader(spjut, 'drar') > 0],
      [`utan bälte tas ingen reserv (${fore ?? 'ingen'}), men den som blivit ifattsprungen tar alltid med en (${efter})`, fore === undefined && efter === 'kniv'],
      ['siktet i striden är färdigheten Träffsäkerhet', sikte],
      ['ett spjut som fastnat i en strid i byn sitter kvar i såret eller dras ut', fastIByn],
      ['varje ny rad i loggen blir en mening', texter],
    ];
  },
};

SCENARIER.knuff = {
  lang: true,
  text: 'Knuff, fall och tappade vapen (steg 3.7.8): knuffen fäller lättare den som bär tungt och på hal mark, man halkar på hal mark, den som fallit reser sig, i lek och hos den som inte är blodtörstig får den som ligger resa sig, och ett tappat vapen hämtas av ägaren eller en motståndare',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
    const kor = (avsikt: SIM.Avsikt, k: K[], n: number, halt = 0) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt, w: 20, h: 14, halt, kampar: k }, i * 7919 + 5)));
    const rader = (sts: SIM.Strid[], h: SIM.StridRad['h'], f: (r: SIM.StridRad) => boolean = () => true) => sts.reduce((a, st) => a + st.logg.filter(r => r.h === h && f(r)).length, 0);
    const fall = (sts: SIM.Strid[]) => rader(sts, 'omkull') / Math.max(1, rader(sts, 'omkull') + rader(sts, 'knuff'));
    // knuffen: oftare med händerna, och den fäller lättare på hal mark och den som bär tungt
    const hand = kor('slagsmal', [m(1, 0, 'hand'), m(2, 1, 'hand')], 100), vapen = kor('skada', [m(1, 0, 'kniv'), m(2, 1, 'kniv')], 100);
    const knH = (rader(hand, 'knuff') + rader(hand, 'omkull')) / Math.max(1, rader(hand, 'traff') + rader(hand, 'miss')), knV = (rader(vapen, 'knuff') + rader(vapen, 'omkull')) / Math.max(1, rader(vapen, 'traff') + rader(vapen, 'miss'));
    const torr = fall(kor('slagsmal', [m(1, 0, 'hand'), m(2, 1, 'hand')], 150)), hal = fall(kor('slagsmal', [m(1, 0, 'hand'), m(2, 1, 'hand')], 150, 1));
    const tung = fall(kor('slagsmal', [m(1, 0, 'hand'), m(2, 1, 'hand', { tung: 1 })], 150));
    const halka = kor('skada', [m(1, 0, 'kniv', { x: 2 }), m(2, 1, 'kniv', { x: 18 })], 100, 1);
    // den som fallit reser sig, och i lek får hen resa sig; den blodtörstige rusar fram i ett slagsmål
    const lek = kor('lek', [m(1, 0, 'hand'), m(2, 1, 'hand')], 150);
    const snall = kor('slagsmal', [m(1, 0, 'hand', {}, { torst: 0 }), m(2, 1, 'hand', {}, { torst: 0 })], 150), arg = kor('slagsmal', [m(1, 0, 'hand', {}, { torst: 1 }), m(2, 1, 'hand', {}, { torst: 1 })], 150);
    const legatSla = (sts: SIM.Strid[]) => sts.some(st => st.logg.some((r, i) => {
      if (r.h !== 'omkull') return false;
      const efter = st.logg.slice(i + 1), u = efter.findIndex(q => q.h === 'upp' && q.a === r.b);
      return efter.slice(0, u < 0 ? efter.length : u).some(q => (q.h === 'parera' || q.h === 'duck') && q.a === r.b);
    }));
    // tappade vapen: hämtas av ägaren eller en motståndare utan vapen
    const tapp = kor('skada', [m(1, 0, 'yxa', {}, { mod: 20 }), m(2, 1, 'yxa', {}, { mod: 20 })], 300);
    const tappHand = kor('skada', [m(1, 0, 'yxa', {}, { mod: 20 }), m(2, 1, 'hand', {}, { mod: 20 })], 300);
    // i byn: lera efter regnet gör marken hal, och bördan räknas
    const t = createState(11, START), [p, q] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen);
    (t.vader ??= { fukt: 0, sno: 0 }).fukt = 1;
    const halIByn = stridIByn(t, 'slagsmal', [[p], [q]], 'för att pröva').halt > 0;
    const borda = typeof SIM.personKampe(t, p, 1, 0, 0, 0).tung === 'number';
    const texter = [...hand, ...halka, ...lek, ...tapp, ...tappHand].every(st => st.logg.every(r => SIM.stridText(st, r).length > 5 && !SIM.stridText(st, r).includes('undefined')));
    return [
      [`man knuffar oftare med händerna (${Math.round(knH * 100)} % av slagen) än med vapen (${Math.round(knV * 100)} %)`, knH > knV && rader(hand, 'omkull') > 0],
      [`knuffen fäller lättare på hal mark (${Math.round(hal * 100)} % av knuffarna) än på torr (${Math.round(torr * 100)} %)`, hal > torr],
      [`... och den som bär tungt (${Math.round(tung * 100)} %)`, tung > torr],
      [`man halkar när man springer på hal mark (${rader(halka, 'halkar')} gånger på 100 strider)`, rader(halka, 'halkar') > 0],
      [`den som fallit reser sig (${rader(hand, 'upp')} av ${rader(hand, 'omkull')} fall)`, rader(hand, 'upp') > 0],
      ['den som ligger varken parerar eller duckar', !legatSla([...hand, ...lek, ...vapen])],
      [`i lek får den som ligger resa sig (${rader(lek, 'later')} gånger)`, rader(lek, 'later') > 0],
      [`i ett slagsmål låter den snälla den som ligger resa sig (${rader(snall, 'later')}), den blodtörstige rusar fram (${rader(arg, 'later')})`, rader(snall, 'later') > 0 && rader(arg, 'later') === 0],
      [`vapen tappas (${rader(tapp, 'tappar')} gånger) och tas upp igen (${rader(tapp, 'plockar')})`, rader(tapp, 'tappar') > 0 && rader(tapp, 'plockar') > 0],
      [`en motståndare utan vapen tar upp det som tappats (${rader(tappHand, 'plockar', r => r.b !== undefined)} gånger)`, rader(tappHand, 'plockar', r => r.b !== undefined) > 0],
      ['leran efter regnet gör marken hal i en strid i byn, och bördan räknas', halIByn && borda],
      ['varje ny rad i loggen blir en mening', texter],
    ];
  },
};

SCENARIER.hot = {
  text: 'Mod, hot och att ge upp (steg 3.7.9): varje sida jämför sin styrka med motståndarnas. Före första slaget väger var och en striden (steg 16.3.184): den tydligt svagare drar sig undan och blir hjälpare, den lika starka står kvar; i striden ger den svagare upp eller flyr tidigare, för såren (steg B.65), de främstas mod drar med de andra, den rädda drar sig bakom vännerna, leken följer inte hotet, och den som backar i byn får rykte om sig att vara feg',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 13 : 7, y: 7, ...o });
    const kor = (avsikt: SIM.Avsikt, k: K[], n: number) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt, w: 20, h: 14, kampar: k }, i * 7919 + 9)));
    const avstar = (sts: SIM.Strid[], id: number) => sts.filter(st => st.logg.some(r => r.h === 'avstar' && r.a === id)).length;
    const traffar = (sts: SIM.Strid[], id: number) => sts.reduce((a, st) => a + st.logg.filter(r => (r.h === 'traff' || r.h === 'tog') && r.b === id).length, 0);
    // ensam mot tre, och med händerna mot två yxor
    const enEn = kor('skada', [m(1, 0, 'kniv', {}, { mod: 1 }), m(2, 1, 'kniv')], 100);
    const enTre = kor('skada', [m(1, 0, 'kniv', {}, { mod: 1 }), m(2, 1, 'kniv', { y: 5 }), m(3, 1, 'kniv'), m(4, 1, 'kniv', { y: 9 })], 100);
    const handYxa = kor('skada', [m(1, 0, 'hand', {}, { mod: 1 }), m(2, 1, 'yxa')], 100), handHand = kor('skada', [m(1, 0, 'hand', {}, { mod: 1 }), m(2, 1, 'hand')], 100);
    // de främstas mod: den räddas vän går först, modig eller rädd
    const modigFram = kor('skada', [m(1, 0, 'kniv', { x: 8 }, { mod: 20 }), m(2, 0, 'kniv', { x: 4 }, { mod: 4 }), m(3, 1, 'kniv'), m(4, 1, 'kniv', { y: 9 })], 150);
    const raddFram = kor('skada', [m(1, 0, 'kniv', { x: 8 }, { mod: 1 }), m(2, 0, 'kniv', { x: 4 }, { mod: 4 }), m(3, 1, 'kniv'), m(4, 1, 'kniv', { y: 9 })], 150);
    const kvar = (sts: SIM.Strid[], id: number) => sts.reduce((a, st) => { const r = st.logg.find(q => (q.h === 'ger' || q.h === 'flykt' || q.h === 'avstar' || q.h === 'nere' || q.h === 'dod') && q.a === id); return a + (r ? r.t : st.t); }, 0) / sts.length;
    // ge upp mitt i striden, och den rädda drar sig bakom vännen
    const modigTre = kor('skada', [m(1, 0, 'kniv', {}, { mod: 12 }), m(2, 1, 'kniv', {}, { styrka: 14 })], 100);
    const mitt = modigTre.filter(st => st.logg.some(r => r.h === 'ger' || r.h === 'flykt') && traffar([st], 1) > 0).length;
    const bakom = kor('skada', [m(1, 0, 'kniv', {}, { mod: 1, uthallighet: 20 }), m(2, 0, 'kniv', { y: 9 }, { mod: 20 }), m(3, 1, 'kniv', {}, { mod: 20 })], 150);
    const backar = bakom.reduce((a, st) => a + st.logg.filter(r => r.h === 'backar' && r.a === 1).length, 0);
    // leken följer inte hotet
    const lek = kor('lek', [m(1, 0, 'hand', {}, { mod: 1 }), m(2, 1, 'hand', { y: 5 }), m(3, 1, 'hand'), m(4, 1, 'hand', { y: 9 })], 100);
    // i byn: den som backar blir känd som feg
    const t = createState(11, START), [p, q] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen);
    SIM.addTool(t, 'yxa', q);
    p.pot.mod = 1; q.pot.mod = 20;
    let feg = false;
    for (let i = 0; i < 20 && !feg; i++) {
      p.skador = []; p.health = 1; p.blod = 1; q.skador = []; q.health = 1; q.blod = 1;
      stridIByn(t, 'skada', [[p], [q]], 'för att pröva');
      feg = living(t).some(x => x !== p && x.intryck?.some(e => e.om === p.id && e.k === 'feg'));
      p.task = undefined; q.task = undefined;
    }
    const texter = [...enTre, ...handYxa, ...bakom].every(st => st.logg.every(r => SIM.stridText(st, r).length > 5 && !SIM.stridText(st, r).includes('undefined')));
    return [
      [`den tydligt svagare drar sig undan före slaget (steg 16.3.184): ensam mot tre ${avstar(enTre, 1)} av 100, med händerna mot en yxa ${avstar(handYxa, 1)}`, avstar(enTre, 1) === 100 && avstar(handYxa, 1) === 100],
      [`och blir hjälpare som inte slår (${enTre.filter(st => st.kampar[0].hjalp && !st.logg.some(r => r.a === 1 && (r.h === 'traff' || r.h === 'miss'))).length} av 100 ensam mot tre)`, enTre.every(st => st.kampar[0].hjalp && !st.logg.some(r => r.a === 1 && (r.h === 'traff' || r.h === 'miss')))],
      [`den lika starka står kvar, också den rädda (mot en ${avstar(enEn, 1)} av 100, med händerna mot händerna ${avstar(handHand, 1)})`, avstar(enEn, 1) + avstar(handHand, 1) === 0],
      [`ensam mot tre står den rädda kvar kortare (${kvar(enTre, 1).toFixed(0)} s) än mot en (${kvar(enEn, 1).toFixed(0)} s)`, kvar(enTre, 1) < kvar(enEn, 1)],
      [`den rädda står kvar längre när en modig går först (${kvar(modigFram, 2).toFixed(1)} s) än när en rädd gör det (${kvar(raddFram, 2).toFixed(1)} s)`, kvar(modigFram, 2) > kvar(raddFram, 2)],
      [`man ger också upp mitt i striden, efter att ha blivit träffad (${mitt} av 100 mot en lite starkare med mod 12)`, mitt > 0],
      [`den rädda drar sig bakom vännen (${backar} gånger på 150 strider)`, backar > 0],
      [`leken följer inte hotet (${lek.filter(st => st.logg.some(r => r.h === 'avstar')).length} drog sig undan)`, lek.every(st => !st.logg.some(r => r.h === 'avstar'))],
      ['den som backar från en strid i byn får rykte om sig att vara feg', feg],
      ['varje ny rad i loggen blir en mening', texter],
    ];
  },
};

SCENARIER.vapentycke = {
  text: 'Tycke för vapen (steg 3.7.10): som smaken för mat. Den som vann med ett vapen gillar det, slåss lite bättre med det och väljer det inför striden; en svår förlust ger ogillande',
  kor: () => {
    const t = createState(5, START), [p, q] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen);
    SIM.addTool(t, 'yxa', p); SIM.addTool(t, 'flintspjut', p);
    const fore = SIM.personKampe(t, p, 1, 0, 0, 0);
    p.smak = { ...p.smak, 'v:flintspjut': 1 };
    const efter = SIM.personKampe(t, p, 1, 0, 0, 0);
    p.smak = { ...p.smak, 'v:flintspjut': 0 };
    q.pot.styrka = 18; q.pot.mod = 18; // stark och modig: annars drar den obeväpnade sig undan före första slaget (steg 16.3.184) och förlorar aldrig svårt
    // slagsmål med yxan mot händerna tills båda hänt: vinnaren gillar vapnet, den som förlorar svårt ogillar sitt
    let vann = false, ogillar = false;
    for (let i = 0; i < 30 && !(vann && ogillar); i++) {
      for (const x of [p, q]) { x.skador = []; x.health = 1; x.blod = 1; x.task = undefined; }
      stridIByn(t, 'skada', [[p], [q]], 'för att pröva');
      vann ||= SIM.smakAv(p, 'v:yxa') > 0;
      ogillar ||= SIM.smakAv(q, 'v:hand') < 0;
      if (p.health <= 0 || q.health <= 0) break;
    }
    return [
      [`utan tycke väljer hen det som skadar mest (${fore.vapen}), med tycke för spjutet spjutet (${efter.vapen})`, fore.vapen === 'yxa' && efter.vapen === 'flintspjut'],
      [`tycket ger skicklighet med vapnet (${fore.st.skicklighet.toFixed(1)} → ${efter.st.skicklighet.toFixed(1)})`, efter.st.skicklighet > fore.st.skicklighet],
      [`den som vann med yxan gillar den (${SIM.smakAv(p, 'v:yxa').toFixed(2)})`, vann],
      [`den som förlorade svårt med händerna ogillar dem (${SIM.smakAv(q, 'v:hand').toFixed(2)})`, ogillar],
    ];
  },
};

SCENARIER.larm2 = {
  text: 'Fler larm (steg 12.1.142): den som ser en björn nära byn ropar, och den som ser vattnet stiga mot husen ropar; ropen går vidare som de andra larmen',
  kor: () => {
    const { T } = SIM;
    // björnen: en person ställs bredvid den, med och utan att björnen räknas som nära byn
    const b0 = createState(6, START), mor = (t: number) => SIM.bjornarOf(b0, t).find(d => d.art === 'bjorn');
    let tNara: number | undefined, tLangt: number | undefined;
    for (let t = b0.now; t < b0.now + 90 * DAY && (tNara === undefined || tLangt === undefined); t += 20 * 60_000) {
      const m = mor(t); if (!m) continue;
      const u = SIM.utanforByn(b0, m.x, m.y);
      if (u <= SIM.BJORNMOTE.larmNara - 1) tNara ??= t; else if (u > SIM.BJORNMOTE.larmNara + 5) tLangt ??= t;
    }
    const bjorn = (t: number | undefined) => {
      if (t === undefined) return { p: 'ingen tid', q: 'ingen tid' };
      const k = SIM.cloneState(b0); k.now = t;
      const m = SIM.bjornarOf(k, t).find(d => d.art === 'bjorn')!, [p, q] = living(k);
      for (const x of living(k)) { x.x = 2; x.y = 2; x.larm = undefined; x.task = undefined; }
      p!.x = m.x + 1; p!.y = m.y; q!.x = m.x + 6; q!.y = m.y;
      SIM.bjornSteg(k);
      return { p: p!.larm?.bjorn?.vad, q: q!.larm?.bjorn?.vad };
    };
    const bNara = bjorn(tNara), bLangt = bjorn(tLangt);
    // översvämningen: vattnet stiger till en ruta två steg från ett hus, eller långt från husen
    const harHus = (b: SIM.State) => { for (let i = 0; i < SIM.W * SIM.W; i++) if (SIM.roofed(b, i % SIM.W, Math.floor(i / SIM.W))) return true; return false; };
    const s = testBy(3, harHus), fore = SIM.vattenNu(s), folk = living(s);
    let hus = -1;
    for (let i = 0; i < fore.length && hus < 0; i++) if (SIM.roofed(s, i % SIM.W, Math.floor(i / SIM.W))) hus = i;
    const flod = (i: number) => {
      const k = SIM.cloneState(s), efter = Uint8Array.from(fore), x = i % SIM.W, y = Math.floor(i / SIM.W);
      efter[i] = T.Vatten;
      const lev = living(k);
      for (const q of lev) { q.x = 2; q.y = 2; q.larm = undefined; q.task = undefined; q.ute = undefined; }
      lev[0]!.x = x + 0.5; lev[0]!.y = y + 3.5; lev[1]!.x = x + 10.5; lev[1]!.y = y + 0.5;
      SIM.flodRop(k, fore, 1, efter);
      return { ser: lev[0]!.larm?.flod?.vad, hor: lev[1]!.larm?.flod?.vad, n: (k.stat?.['flod larm'] as number | undefined) ?? 0 };
    };
    const utanHus = (i: number) => { const x = i % SIM.W, y = Math.floor(i / SIM.W); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (SIM.roofed(s, x + dx, y + dy)) return false; return x > 12 && y > 12 && x < SIM.W - 12 && y < SIM.W - 12; };
    let langt = -1;
    for (let i = 0; i < fore.length && langt < 0; i++) if (fore[i] !== T.Vatten && utanHus(i)) langt = i;
    const fNara = hus >= 0 ? flod(hus + 2) : undefined, fLangt = langt >= 0 ? flod(langt) : undefined;
    return [
      [`björnen nära byn: den som ser den ropar (${bNara.p ?? 'inget'}) och den bredvid hör (${bNara.q ?? 'inget'})`, bNara.p === 'bjorn' && bNara.q === 'bjorn'],
      [`björnen långt från byn: inget larm (${bLangt.p ?? 'inget'})`, bLangt.p === undefined],
      ['larmen har ord', !!SIM.LARM_VAD.bjorn && !!SIM.LARM_VAD.flod],
      [`testbyn har ett hus (${folk.length} invånare)`, hus >= 0],
      [`vattnet stiger nära ett hus: den som ser det ropar (${fNara?.ser ?? 'inget'}) och den som är tio rutor bort hör (${fNara?.hor ?? 'inget'})`, fNara?.ser === 'flod' && fNara.hor === 'flod' && fNara.n === 1],
      [`vattnet stiger långt från husen: inget larm (${fLangt?.ser ?? 'inget'})`, fLangt?.ser === undefined && fLangt?.n === 0],
    ];
  },
};
SCENARIER.larm = {
  text: 'Varningar, larm och dimma (steg 3.7.11): ropet från ett slagsmål hörs runt 15 rutor, längre på natten, och sprids vidare genom byn med storleken lite förvrängd; den som har ett utbrott kan ropa falskt larm; dimman ligger på morgonen och mest på hösten, gör att man ser kortare och träffar sämre på avstånd',
  kor: () => {
    const t = createState(3, START), folk = living(t), p = folk[0];
    // alla står på rad, fem rutor isär: ropet sprids led för led
    folk.forEach((q, i) => { q.x = 10 + i * 5; q.y = 10; q.task = undefined; q.larm = undefined; });
    while (!SIM.isLight(t.now)) t.now += HOUR;
    const dag = SIM.larma(t, 'slagsmål', 2, [p]);
    const leden = Math.max(0, ...dag.map(q => q.larm!['slagsmål']!.led));
    // långt bort: en ensam på 20 rutor hör inte på dagen, men på natten
    folk.forEach((q, i) => { q.x = 10 + i * 40; q.larm = undefined; }); const r = folk[1]; r.x = p.x + 20;
    const dagLangt = SIM.larma(t, 'slagsmål', 2, [p]).includes(r);
    while (SIM.isLight(t.now)) t.now += HOUR;
    r.larm = undefined;
    const nattLangt = SIM.larma(t, 'slagsmål', 2, [p]).includes(r);
    // storleken förvrängs ibland längs vägen
    let forvrangt = false;
    for (let i = 0; i < 20 && !forvrangt; i++) {
      folk.forEach((q, j) => { q.x = 10 + j * 5; q.larm = undefined; });
      forvrangt = SIM.larma(t, 'fara', 4, [p]).some(q => q.larm!.fara!.storlek !== 4);
    }
    // ett slagsmål i byn: de som slåss ropar
    folk.forEach((q, j) => { q.x = 10 + j * 3; q.larm = undefined; q.task = undefined; });
    const fore = t.stat?.larm ?? 0;
    stridIByn(t, 'slagsmal', [[folk[0]], [folk[1]]], 'för att pröva');
    const slagsmal = (t.stat?.larm ?? 0) > fore && folk.slice(2).some(q => q.larm?.['slagsmål'] !== undefined);
    // falskt larm ur ett utbrott
    let falskt = false;
    for (let i = 0; i < 200 && !falskt; i++) { folk.forEach(q => { q.larm = undefined; }); SIM.utbrottBorjar(t, p, 'krossa'); falskt = folk.some(q => q.larm?.fara?.falskt); }
    // dimman: ett år i sex byar
    const morgon = [0, 0], hostVar = [0, 0];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const b = createState(seed, START);
      for (let h = 0; h < 28 * 24; h++) {
        const tt = b.now + h * HOUR, v = SIM.vaderNu(b, tt); if (v.lage !== 'dimma') continue;
        const tim = SIM.hourOf(tt); morgon[tim >= 4 && tim < 10 ? 0 : 1]++;
        const ai = SIM.kalender(b, tt).ai; if (ai === 3) hostVar[0]++; if (ai === 1) hostVar[1]++;
      }
    }
    // i dimman: färre ser det som händer, och kasten träffar sämre
    const kast = (dimma: number) => {
      const sts = Array.from({ length: 200 }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, dimma, kampar: [
        { id: 1, namn: 'A', sida: 0, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10 }, vapen: 'sten', klader: [], fart: 1, x: 7, y: 7 },
        { id: 2, namn: 'B', sida: 1, st: { styrka: 10, uthallighet: 10, mod: 20, smidighet: 10, skicklighet: 10 }, vapen: 'hand', klader: [], fart: 1, x: 13, y: 7 }] }, i * 7919 + 3)));
      const n = (h: SIM.StridRad['h']) => sts.reduce((a, st) => a + st.logg.filter(r => r.h === h && r.kast === 1).length, 0);
      return n('traff') + n('tog') ? (n('traff') + n('tog')) / (n('traff') + n('tog') + n('miss')) : 0;
    };
    const klar = kast(0), dimmig = kast(1);
    // larmet som handling (steg 10.1.12): den som ser rövarna varnar, alla inom hörhåll hör och varnar själva vidare, led för led.
    // Jägaren långt borta, utom syn- och hörhåll, får det inte
    const b = createState(4, START); klockan(b, 12); const eld = SIM.eldPlats(b), bf = living(b).filter(q => SIM.ageOf(q, b.now) >= 16).slice(0, 4), sida = eld.x < 60 ? 1 : -1, y0 = eld.y;
    const steg = SIM.ROVARE.horhall - 6;
    // den första står längst ut, där gänget kommer, den tredje vid elden; jägaren åt ett annat håll, utom hörhåll från elden
    bf.forEach((q, i) => { q.x = eld.x + sida * (2 - i) * steg; q.y = y0; q.task = undefined; q.larm = undefined; });
    for (const q of living(b)) if (!bf.includes(q)) { q.x = eld.x; q.y = y0 + 2; q.task = undefined; }
    const jagare = bf[3]; jagare.x = eld.x; jagare.y = y0 + (y0 < 60 ? 1 : -1) * (SIM.ROVARE.horhall + 8); const plats = bf.map(q => ({ x: q.x, y: q.y })); // alla hålls kvar där: att se gänget tar tid, och de går annars dit arbetet är
    const gang = rovarGang(b, 3, { x: bf[0].x + sida * (SIM.ROVARE.folkSer - 4), y: y0 });
    let varnar = false, jagareFick = false;
    korTills(b, () => bf.slice(0, 3).every(q => q.larm?.rovare?.varnat), 300, () => { if (bf.some(q => q.task?.act === 'varna')) varnar = true; bf.forEach((q, i) => Object.assign(q, plats[i])); if (jagare.larm) jagareFick = true; });
    const led = bf.slice(0, 3).map(q => q.larm?.rovare?.led ?? -1), vst = b.stat ?? {};
    const sag = led[0] === 0 && gang.sedd !== undefined, ledvis = led[1] >= 1 && led[2] > led[1];
    return [
      [`den som ser rövarna får larmet själv (led ${led[0]}) och väljer att varna (handlingen ${SIM.ACTS.varna?.namn ?? 'saknas'}: ${varnar})`, sag && varnar && !!SIM.ACTS.varna],
      [`larmet går led för led: den första hörs av nästa, som varnar vidare till den tredje (led ${led.join(', ')}; ${vst.rovarVarnar ?? 0} varnade, ${vst.larm_hort ?? 0} hörde)`, ledvis && (vst.rovarVarnar ?? 0) >= 3],
      [`jägaren långt borta, utom syn- och hörhåll, vet ingenting (${jagareFick ? 'fick larmet' : 'inget larm'})`, !jagareFick],
      [`ropet sprids led för led genom byn (${dag.length} av ${folk.length - 1} hörde, ${leden} led)`, dag.length === folk.length - 1 && leden >= 2],
      ['på 20 rutor hörs ropet inte på dagen, men på natten', !dagLangt && nattLangt],
      ['storleken förvrängs ibland längs vägen', forvrangt],
      ['de som slåss i byn ropar, och de andra hör det', slagsmal],
      ['den som har ett utbrott kan ropa falskt larm', falskt],
      [`dimman ligger på morgonen (${morgon[0]} timmar) och inte resten av dygnet (${morgon[1]}), mer på hösten (${hostVar[0]}) än på våren (${hostVar[1]})`, morgon[0] > 0 && morgon[1] === 0 && hostVar[0] > hostVar[1]],
      [`i dimman träffar kasten sämre (${(dimmig * 100).toFixed(0)} % mot ${(klar * 100).toFixed(0)} % i klart väder)`, dimmig < klar],
    ];
  },
};

SCENARIER.ledarstrid = {
  lang: true,
  text: 'Ledaren i strid (steg 3.7.12): en modig och aggressiv ledare går först och ger sidan mer mod, en försiktig står bakom och leder, de närmaste vännerna skyddar ledaren och kliver emellan, och när ledaren faller sjunker modet hos de andra',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen: 'kniv', klader: [], fart: 1, x: sida ? 13 : 7, y: 7, ...o });
    const kor = (k: K[], n: number) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: k }, i * 7919 + 13)));
    const vann = (sts: SIM.Strid[]) => sts.filter(st => st.slut!.vinnare === 0).length;
    const fiender = () => [m(3, 1), m(4, 1, { y: 9 })];
    // samma sida med och utan en ledare som går först
    const utan = kor([m(1, 0), m(2, 0, { y: 9 }), ...fiender()], 200), fram = kor([m(1, 0, { ledare: 'fram' }), m(2, 0, { y: 9 }), ...fiender()], 200);
    // ledaren som står bakom slåss mindre än den som går först
    const slag = (sts: SIM.Strid[]) => sts.reduce((a, st) => a + st.kampar.find(k => k.id === 1)!.slag, 0);
    const bak = kor([m(1, 0, { ledare: 'bak', x: 5 }), m(2, 0, { y: 9 }), ...fiender()], 200);
    // vännen skyddar ledaren
    const skydd = kor([m(1, 0, { ledare: 'fram' }), m(2, 0, { y: 8, skyddar: 1 }), ...fiender()], 200);
    const kliver = skydd.reduce((a, st) => a + st.logg.filter(r => r.h === 'skyddar').length, 0);
    const traffLed = (sts: SIM.Strid[]) => sts.reduce((a, st) => a + st.logg.filter(r => (r.h === 'traff' || r.h === 'tog') && r.b === 1).length, 0);
    const utanSkydd = kor([m(1, 0, { ledare: 'fram' }), m(2, 0, { y: 8 }), ...fiender()], 200);
    // ledaren faller: modet sjunker (vännen ger upp eller flyr oftare)
    // ledaren faller: modet sjunker mer hos vännen än när en vän som inte är ledare faller (blodet tar slut i första steget)
    const efterFall = (o: Partial<K>) => { const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, o), m(2, 0, { y: 9 }), ...fiender()] }, 5); const fore = st.kampar[1].modNu; st.kampar[0].blod = 0; SIM.stridSteg(st); return { fall: fore - st.kampar[1].modNu, logg: st.logg.some(r => r.h === 'ledareFaller') }; };
    const ledFall = efterFall({ ledare: 'fram' }), ingenLed = efterFall({});
    // i byn: ledarens plats efter personligheten, och vännen i följet
    const t = createState(11, START), [a, b] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen);
    t.styre = { ledare: a.id, historia: [], oppna: [] } as unknown as typeof t.styre;
    a.pot.mod = 18; a.pot.aggression = 18; const modig = SIM.ledarPlats(t, a);
    a.pot.mod = 3; a.pot.aggression = 3; const feg = SIM.ledarPlats(t, a);
    b.bast = a.id;
    const ka = SIM.personKampe(t, a, 1, 0, 0, 0), kb = SIM.personKampe(t, b, 2, 0, 0, 1);
    SIM.foljet(t, [ka, kb]);
    // arenan i gränssnittet ställer upp följet med hela byn: det får inte skapa relationer eller ändra byn (kodgenomgången 3.10.25)
    const rels0 = Object.keys(t.rels).length, spar0 = SIM.serialize(t);
    SIM.foljet(t, living(t).map((p, i) => SIM.personKampe(t, p, i + 1, 0, 0, 0)));
    const rels1 = Object.keys(t.rels).length, orord = SIM.serialize(t) === spar0;
    const texter = [...fram, ...skydd, ...bak].every(st => st.logg.every(r => SIM.stridText(st, r).length > 5 && !SIM.stridText(st, r).includes('undefined')));
    return [
      [`en ledare som går först vinner oftare (${vann(fram)} av 200) än samma sida utan (${vann(utan)})`, vann(fram) > vann(utan)],
      [`ledaren som står bakom slåss mindre (${slag(bak)} slag) än den som går först (${slag(fram)})`, slag(bak) < slag(fram)],
      [`vännen kliver emellan (${kliver} gånger på 200 strider), och ledaren träffas mer sällan (${traffLed(skydd)} träffar) än utan skydd (${traffLed(utanSkydd)})`, kliver > 0 && traffLed(skydd) < traffLed(utanSkydd)],
      [`när ledaren faller syns det i loggen, och vännens stridsmod sjunker mer (${ledFall.fall.toFixed(2)}) än när en vän som inte är ledare faller (${ingenLed.fall.toFixed(2)})`, ledFall.logg && ledFall.fall > ingenLed.fall],
      [`en modig och aggressiv ledare går först (${modig}), en rädd står bakom (${feg})`, modig === 'fram' && feg === 'bak'],
      [`i byn får ledaren sin plats (${ka.ledare}) och bästa vännen skyddar hen (${kb.skyddar === 1 ? 'ja' : 'nej'})`, ka.ledare === 'bak' && kb.skyddar === 1],
      [`följet läser bara relationerna: ${rels0} relationer före och ${rels1} efter, och byn ${orord ? 'är orörd' : 'ändrades'}`, rels1 === rels0 && orord],
      ['loggen har en hel mening för varje rad', texter],
    ];
  },
};

SCENARIER.smidighet = {
  text: 'Smidighet och Aggression (steg 3.7.6): båda finns hos alla och ärvs, smidigheten sjunker tidigare än styrkan, den smidiga gör finare arbete och vinner oftare i striden, den aggressiva slår hellre i ett utbrott, och blodtörsten kommer av aggression, låg empati och dåligt humör',
  kor: () => {
    const t = createState(5, START), ps = living(t), p = ps[0];
    const alla = ps.every(q => q.pot.smidighet >= 1 && q.pot.smidighet <= 20 && q.pot.aggression >= 1 && q.pot.aggression <= 20);
    // åldern: 40 år
    p.born = t.now - 40 * SIM.DAY; p.pot.smidighet = 15; p.pot.styrka = 15;
    const aldras = SIM.stat(p, 'smidighet', t.now) < 15 && SIM.stat(p, 'styrka', t.now) === 15;
    // hantverket: samma färdighet, olika smidighet
    p.skill.hantverk = 8;
    const kv = (sm: number) => { p.pot.smidighet = sm; let n = 0; for (let i = 0; i < 400; i++) n += SIM.rullaKvalitet(t, p, 0); return n; };
    const fin = kv(20) > kv(1);
    // striden: två lika, den ena smidigare
    const m = (id: number, sida: 0 | 1, smidighet: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet, skicklighet: 10 }, vapen: 'kniv' as SIM.Vapen, klader: [], fart: 1, x: sida ? 12 : 8, y: 7 });
    const smid = SIM.korManga({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 18), m(2, 1, 4)] }, 1, 200);
    // blodtörsten
    const q = ps[1];
    q.pot.aggression = 20; q.pot.empati = 1; SIM.think(q, 'Rasande', -0.6, t.now, SIM.DAY);
    const hog = SIM.blodtorst(t, q);
    q.pot.aggression = 1; q.pot.empati = 20; q.thoughts = [];
    const lag = SIM.blodtorst(t, q);
    // utbrotten: samma dåliga humör, hög och låg aggression, och hur ofta det blir våldsamt
    const vald = (agg: number) => {
      const u = createState(9, START), r = living(u).find(x => SIM.ageOf(x, u.now) >= SIM.ALDER.vuxen)!;
      r.pot.aggression = agg; r.pot.empati = 10;
      let n = 0, alla = 0;
      for (let i = 0; i < 600; i++) {
        r.ubr = undefined; r.utb = undefined; r.thoughts = []; SIM.think(r, 'Mår uselt', -0.7, u.now, SIM.DAY);
        SIM.utbrottRisk(u, r, true);
        const b = r.ubr as { k: string } | undefined;
        if (b) { alla++; if ((SIM.UTBROTT as Record<string, { hard?: true }>)[b.k].hard) n++; }
      }
      return alla ? n / alla : 0;
    };
    const arg = vald(20), lugn = vald(1);
    return [
      ['alla har smidighet och aggression mellan 1 och 20', alla],
      ['vid 40 har smidigheten börjat sjunka men inte styrkan', aldras],
      ['den smidiga gör finare arbete', fin],
      [`den smidiga vinner oftare i striden (${smid.vann[0]} mot ${smid.vann[1]} av 200)`, smid.vann[0] > smid.vann[1]],
      [`blodtörsten är hög hos den aggressiva, kalla och arga (${hog.toFixed(2)}) och noll hos den milda (${lag.toFixed(2)})`, hog >= 0.6 && lag === 0],
      [`den aggressiva slår hellre i utbrotten (${Math.round(arg * 100)} % våldsamma mot ${Math.round(lugn * 100)} %)`, arg > lugn],
    ];
  },
};

SCENARIER.stridflytt = {
  text: 'Den som flyttar från byn mitt i en strid lämnar också striden: hen får ingen uppgift mer, och striden tar slut utan hen',
  kor: () => {
    const s = createState(3, START); klockan(s, 12);
    const [a, b, ...ovriga] = living(s).filter(x => ageOf(x, s.now) >= SIM.ALDER.vuxen);
    b.x = a.x + 1.2; b.y = a.y;
    for (const q of [a, b]) { q.pot.mod = 16; q.pot.aggression = 16; q.pot.empati = 4; q.task = undefined; }
    for (const q of ovriga) { q.x = a.x + 40; q.y = a.y; q.task = undefined; }
    SIM.kartStridBorja(s, 'slagsmal', [[a], [b]], 'på prov');
    for (let i = 0; i < 3; i++) step(s, 1);
    const slogs = a.task?.act === 'strid';
    SIM.leave(s, a);
    for (let i = 0; i < 60; i++) step(s, 1);
    return [
      [`den som slogs har ingen uppgift när hen flyttat (${a.task?.act ?? 'ingen'})`, slogs && !a.task],
      ['striden tar slut utan hen', !(s.kartStrider ?? []).some(g => g.st.kampar.some(k => k.pid === a.id)) && SIM.alive(b)],
    ];
  },
};
SCENARIER.stridkarta = {
  text: 'Steg 10.1.4: ett slagsmål sker på kartans rutor. De som slåss är personerna själva, där de står; såret sitter på personen i samma ögonblick som slaget träffar, ingen flyttas till en annan plats och ingen står i en vägg. Byn går i korta steg medan det pågår och i samma följd av steg i spelet och i ikappräkningen. Den som står nära går emellan eller går undan, efter empati och mod',
  kor: () => {
    const ny = (seed: number) => {
      const s = createState(seed, START); klockan(s, 12);
      s.bjornFalld = yearNo(s, s.now); // ingen björn i närheten i år: slagsmålet prövas för sig (björnen ger också korta steg)
      const [a, b, ...ovriga] = living(s).filter(x => ageOf(x, s.now) >= SIM.ALDER.vuxen);
      b.x = a.x + 1.2; b.y = a.y;
      for (const q of [a, b]) { q.pot.mod = 16; q.pot.aggression = 16; q.pot.empati = 4; q.task = undefined; }
      return { s, a, b, ovriga };
    };
    // 1) striden på kartan, sekund för sekund
    const { s, a, b, ovriga } = ny(21);
    for (const q of ovriga) { q.x = a.x + 40; q.y = a.y; q.task = undefined; } // de andra långt bort: ingen går emellan
    const start = [a, b].map(q => ({ x: q.x, y: q.y })), sar0 = [a, b].map(q => q.skador?.length ?? 0);
    const rel0 = s.rels[SIM.relKey(a.id, b.id)]?.op ?? 0;
    const g = SIM.kartStridBorja(s, 'slagsmal', [[a], [b]], 'för att pröva');
    const borjar = s.kartStrider?.length === 1 && [a, b].every(q => q.task?.act === 'strid') && [a, b].every((q, i) => q.x === start[i].x && q.y === start[i].y);
    const kort = SIM.nastaSteg(s) === SIM.STRID.kortSteg;
    const tungt = (w: { g: number }[]) => w.reduce((x, w) => x + w.g, 0);
    const forraSar = [0, 1].map(i => ({ q: tungt([a, b][i].skador ?? []), k: tungt(g.st.kampar[i].skador) }));
    let sarUnder = 0, efterslap = 0, hopp = 0, iVagg = 0, sek = 0, forra = [a, b].map(q => ({ x: q.x, y: q.y }));
    while (s.kartStrider?.length && sek < 1800) {
      step(s, 1); sek++;
      [a, b].forEach((q, i) => {
        const k = g.st.kampar[i], nya = (q.skador?.length ?? 0) - sar0[i];
        // det som träffarna ger i steget sitter på personen i samma steg (det som läker under ett steg är mycket mindre)
        const nu = { q: tungt(q.skador ?? []), k: tungt(k.skador) }, fick = nu.k - forraSar[i].k;
        if (fick > 0.005 && nu.q - forraSar[i].q < fick - 0.005) efterslap++;
        forraSar[i] = nu;
        if (!g.st.slut && nya > 0) sarUnder = Math.max(sarUnder, nya);
        const d = Math.hypot(q.x - forra[i].x, q.y - forra[i].y); if (d > 4) hopp++;
        if (SIM.isWall(s, q.x, q.y)) iVagg++;
        if (q.x !== k.x || q.y !== k.y) efterslap++; // kämpen står där personen står
        forra[i] = { x: q.x, y: q.y };
      });
    }
    const slut = !s.kartStrider?.length && !!g.st.slut, traffar = g.st.logg.filter(r => r.h === 'traff').length;
    const fria = [a, b].filter(SIM.alive).every(q => q.task?.act !== 'strid' || q.task.until <= s.now);
    const rel = s.rels[SIM.relKey(a.id, b.id)]?.op ?? 0, rapport = s.stridRapporter?.length === 1 && s.stridRapporter[0].orsak === 'för att pröva';
    const langt = SIM.nastaSteg(s) !== SIM.STRID.kortSteg;
    // 2) en vägg mellan dem: de går runt den, aldrig igenom
    const v = ny(21);
    for (const q of v.ovriga) { q.x = v.a.x + 40; q.task = undefined; }
    v.b.x = v.a.x + 4; v.b.y = v.a.y;
    const vx = Math.floor(v.a.x) + 2, vy = Math.floor(v.a.y);
    for (let dy = -1; dy <= 1; dy++) SIM.bitsOf(v.s).push({ id: v.s.nextBit!++, x: vx, y: vy + dy, k: 'vagg', m: 'timmer', b: 1, mat: 10, c: 1 });
    SIM.touch(v.s);
    const vg = SIM.kartStridBorja(v.s, 'slagsmal', [[v.a], [v.b]], 'bakom en vägg');
    let vVagg = 0, vSek = 0;
    while (v.s.kartStrider?.length && vSek < 900) { step(v.s, 1); vSek++; for (const q of [v.a, v.b]) if (SIM.isWall(v.s, q.x, q.y)) vVagg++; }
    const vSlag = SIM.slagen(vg.st).length;
    // 3) samma följd av steg i spelet (ett steg i taget, så långt som nastaSteg säger) och i ikappräkningen (fem minuter åt gången)
    const e = ny(22), f = ny(22);
    SIM.kartStridBorja(e.s, 'slagsmal', [[e.a], [e.b]], 'lika'); SIM.kartStridBorja(f.s, 'slagsmal', [[f.a], [f.b]], 'lika');
    let stegSpel = 0;
    for (const till = e.s.now + 900 * 1000; e.s.now + SIM.nastaSteg(e.s) * 1000 <= till + 1;) { step(e.s, SIM.nastaSteg(e.s)); stegSpel++; }
    for (let i = 0; i < 3; i++) step(f.s, 300);
    delete f.s.skuld; // (det som inte räckte till ett helt slag räknas i nästa anrop, steg 10.2.14)
    const lika = SIM.serialize(e.s) === SIM.serialize(f.s);
    // 4) de som står nära: den empatiska och modiga går emellan, den rädda går undan, och barnet går undan
    let emellan = 0, undan = 0, skilda = 0, barnUndan = 0, barnEmellan = 0;
    for (let seed = 30; seed < 42; seed++) {
      const n = ny(seed), [fred, radd] = n.ovriga, barn = living(n.s).find(x => ageOf(x, n.s.now) < SIM.ALDER.vuxen && ageOf(x, n.s.now) >= SIM.ALDER.smabarn);
      if (!fred || !radd) continue;
      for (const q of n.ovriga) { q.x = n.a.x + 40; q.task = undefined; }
      fred.pot.empati = 19; fred.pot.mod = 18; fred.pot.karisma = 18; fred.pot.styrka = 16; fred.x = n.a.x + 4; fred.y = n.a.y + 3;
      radd.pot.empati = 6; radd.pot.mod = 2; radd.x = n.a.x - 3; radd.y = n.a.y - 3;
      if (barn) { barn.x = n.a.x; barn.y = n.a.y + 4; barn.task = undefined; }
      const ng = SIM.kartStridBorja(n.s, 'slagsmal', [[n.a], [n.b]], 'med folk omkring');
      const d0 = Math.hypot(radd.x - n.a.x, radd.y - n.a.y);
      for (let i = 0; i < 600 && n.s.kartStrider?.length; i++) step(n.s, 1);
      if (ng.val?.[fred.id] === 'skilja') emellan++;
      if (ng.val?.[radd.id] === 'undan' && Math.hypot(radd.x - n.a.x, radd.y - n.a.y) > d0) undan++;
      if (ng.skild === fred.id) skilda++;
      if (barn && ng.val?.[barn.id] === 'undan') barnUndan++; if (barn && ng.val?.[barn.id] === 'skilja') barnEmellan++;
    }
    return [
      [`striden börjar där de står, och byn går i korta steg (${SIM.STRID.kortSteg} s) medan den pågår`, borjar && kort],
      [`såren sitter på personen direkt när slaget träffar (${traffar} träffar, ${sarUnder} sår på en person medan striden pågick, ${efterslap} gånger låg personen efter)`, traffar > 0 && sarUnder > 0 && efterslap === 0],
      [`ingen flyttas till en annan plats (${hopp} hopp på mer än fyra rutor på en sekund) och ingen står i en vägg (${iVagg})`, hopp === 0 && iVagg === 0],
      [`striden tar slut (efter ${sek} s), de som var med väljer på nytt, rapporten sparas och de tycker sämre om varandra (${rel0.toFixed(0)} → ${rel.toFixed(0)})`, slut && sek > 5 && fria && rapport && rel < rel0 && langt],
      [`med en vägg emellan går de runt den och slåss (${vSlag} slag, ${vVagg} gånger i väggen)`, vSlag > 0 && vVagg === 0],
      [`spelet och ikappräkningen går igenom samma steg (${stegSpel} steg i spelet mot tre femminuterssteg) och blir exakt lika`, lika && stegSpel > 10],
      [`den empatiska och modiga går emellan (${emellan} av 12) och får dem ibland att sluta (${skilda}), den rädda går undan (${undan}), och barn går undan men aldrig emellan (${barnUndan}, ${barnEmellan})`, emellan >= 8 && skilda >= 1 && undan >= 8 && barnEmellan === 0],
    ];
  },
};

SCENARIER.kartstridfel = {
  text: 'Steg B.1: kartstridens rättelser. Den som ligger nere i striden blir kvar på sin plats och går inte iväg mot vården förrän striden är slut eller hen svimmat, stridens steg är lika långa (STRID.tick ryms jämnt i det korta steget) och slagen får klockans tid, i det steg där de händer',
  kor: () => {
    let nereSteg = 0, glider = 0, annanUppgift = 0, slag = 0, felTid = 0, strider = 0;
    for (let seed = 40; seed < 52; seed++) {
      const s = createState(seed, START); klockan(s, 12);
      const [a, c, b, d, ...ovriga] = living(s).filter(x => ageOf(x, s.now) >= SIM.ALDER.vuxen);
      if (!d) continue;
      for (const q of ovriga) { q.x = a.x + 40; q.y = a.y; q.task = undefined; }
      c.x = a.x; c.y = a.y + 1; b.x = a.x + 1.2; b.y = a.y; d.x = b.x; d.y = b.y + 1;
      for (const q of [a, b, c, d]) { q.pot.mod = 18; q.pot.aggression = 18; q.pot.empati = 2; q.task = undefined; }
      SIM.stridBild.pa = true; SIM.stridBild.slag.length = 0;
      const g = SIM.kartStridBorja(s, 'skada', [[a, c], [b, d]], 'för att pröva'); strider++;
      for (let i = 0; i < 2000 && s.kartStrider?.length; i++) {
        const dt = SIM.nastaSteg(s), fore = s.now;
        if (i === 2) { a.blod = (SIM.HALSA.slass + SIM.HALSA.svim) / 2; a.task = undefined; } // a har blött mycket och faller ur striden, vaken, och såret har avbrutit det hen gjorde (som ett svårt sår gör), medan de andra slåss vidare
        step(s, dt);
        for (const h of SIM.stridBild.slag) { if (!h.strid) continue; slag++; if (h.t > s.now + 1e-6 || h.t <= fore - 1e-6) felTid++; } // jaktens kast (strid 0) planeras och visas vid sin tid
        SIM.stridBild.slag.length = 0;
        if (g.st.slut) break;
        for (const k of g.st.kampar) {
          const p = living(s).find(q => q.id === k.pid);
          if (!p || k.lage !== 'nere' || p.svimmat) continue;
          nereSteg++;
          if (Math.abs(p.x - k.x) > 1e-9 || Math.abs(p.y - k.y) > 1e-9) glider++;
          if (p.task?.act !== 'strid') annanUppgift++;
        }
      }
      SIM.stridBild.pa = false; SIM.stridBild.djur.length = 0;
    }
    // rövarna anfaller: striderna börjar inne i byns steg, och slagen får ändå klockans tid
    let rSlag = 0, rFel = 0;
    for (let seed = 60; seed < 64; seed++) {
      const s = createState(seed, START); klockan(s, 12);
      const z = SIM.zoneOf(s)!;
      rovarGang(s, 4, { x: z.x + z.w / 2 + 6, y: z.y + z.h / 2 }, { anfaller: true });
      SIM.stridBild.pa = true; SIM.stridBild.slag.length = 0;
      const fore0 = rSlag; // slagen i den här byn: förut räknades alla byars, och efter det första slaget hoppades resten över
      for (const t0 = s.now; s.now - t0 < 4 * 3600 * 1000 && !(rSlag > fore0 && !s.kartStrider?.length);) {
        const fore = s.now; step(s, SIM.nastaSteg(s));
        for (const h of SIM.stridBild.slag) { if (!h.strid) continue; rSlag++; if (h.t > s.now + 1e-6 || h.t <= fore - 1e-6) rFel++; }
        SIM.stridBild.slag.length = 0;
      }
      SIM.stridBild.pa = false; SIM.stridBild.djur.length = 0; // (tama djur som slåss hamnar i en egen lista, som bilden annars tömmer)
    }
    const jamna = Math.abs(SIM.STRID.kortSteg / SIM.STRID.tick - Math.round(SIM.STRID.kortSteg / SIM.STRID.tick)) < 1e-9;
    return [
      [`den som ligger vaken står kvar där kämpen ligger (${nereSteg} steg liggande i ${strider} strider, ${glider} gånger på en annan plats)`, nereSteg > 20 && glider === 0],
      [`den som ligger har striden som uppgift och går inte till vården mitt i striden (${annanUppgift} steg med annat)`, annanUppgift === 0],
      [`stridens steg är jämna: ${SIM.STRID.kortSteg} s rymmer ${SIM.STRID.kortSteg / SIM.STRID.tick} steg om ${SIM.STRID.tick} s`, jamna],
      [`slagen får klockans tid i steget där de händer (${slag} slag, ${felTid} med fel tid)`, slag > 50 && felTid === 0],
      [`också när rövarna anfaller och striden börjar mitt i byns steg (${rSlag} slag, ${rFel} med fel tid)`, rSlag > 5 && rFel === 0],
    ];
  },
};

SCENARIER.slagbild = {
  env: { BALANS: 'sport.vikt=0' }, // ingen brottning i sporten under timmen utan strid (brottningen är en strid på kartan)
  text: 'Steg 10.1.5: bilden spelar stridens händelser. Varje slag i en strid på kartan tas emot av bilden en gång, i samma ögonblick som det sker, och syns då: den som slår gör rörelsen, i vapnets takt, och strecket går till den som träffas. Antalet ritade slag är antalet händelser, och inget ritas när ingen strid pågår',
  kor: () => {
    const s = createState(21, START); klockan(s, 12);
    const [a, b, ...ovriga] = living(s).filter(x => ageOf(x, s.now) >= SIM.ALDER.vuxen);
    for (const q of ovriga) { q.x = a.x + 40; q.task = undefined; }
    b.x = a.x + 1.2; b.y = a.y;
    for (const q of [a, b]) { q.pot.mod = 18; q.pot.aggression = 16; q.pot.empati = 4; q.task = undefined; }
    BILD.nollstallSlag(); SIM.stridBild.pa = true;
    for (let i = 0; i < 12; i++) step(s, 300); // en timme utan strid: inget kommer till bilden
    const utan = BILD.raknare.ritade + SIM.stridBild.slag.length;
    const g = SIM.kartStridBorja(s, 'slagsmal', [[a], [b]], 'för att pröva');
    let synliga = 0, osynliga = 0, felTid = 0, sek = 0, rorelse = 0, vila = 0;
    while (s.kartStrider?.length && sek < 1800) {
      step(s, SIM.nastaSteg(s)); sek++;
      const nya = [...SIM.stridBild.slag];
      BILD.taEmotSlag(s.now - 1000); // tiden som visas ligger högst ett steg efter spelets
      for (const h of nya) {
        const sl = h.fran !== undefined ? BILD.slagAv(h.fran, h.t + 1) : undefined, streck = BILD.streckNu(h.t + 1).some(x => x.h === h);
        if (sl?.h === h && streck) synliga++; else osynliga++;
        if (h.t > s.now + 1 || h.t < s.now - 1001) felTid++; // slaget skedde under det här steget
        if (sl && BILD.slagAv(h.fran!, h.t + BILD.rorelseTid(h) + 5)?.h === h) rorelse++; // rörelsen är slut efter sin tid
        if (h.fran !== undefined && !BILD.slagAv(h.fran, h.t - 5 - 2000)) vila++;
      }
    }
    SIM.stridBild.pa = false;
    const handelser = SIM.slagen(g.st).length, langd = SIM.slagen(g.st).every(h => h.l > 0);
    const kk = (() => { const t = createState(21, START), [c, d] = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen); d.x = c.x + 1; d.y = c.y; SIM.kartStridBorja(t, 'slagsmal', [[c], [d]], 'x'); step(t, 1); const k = BILD.kartKampe(t, c); return !!k && k.k.pid === c.id && !!k.mot; })();
    const efter = BILD.raknare.ritade;
    for (let i = 0; i < 3; i++) step(s, 300);
    return [
      [`utan strid kommer inget till bilden (${utan} slag på en timme)`, utan === 0],
      [`varje händelse blir ett ritat slag (${handelser} händelser i striden, ${BILD.raknare.ritade} ritade)`, handelser > 5 && BILD.raknare.ritade === handelser],
      [`slaget syns när det sker: den som slår gör rörelsen och strecket går till den som träffas (${synliga} av ${synliga + osynliga}, ${felTid} med fel tid)`, synliga === handelser && osynliga === 0 && felTid === 0],
      [`rörelsen följer vapnets takt och tar slut (${rorelse} som pågick för länge), och varje händelse har en längd`, rorelse === 0 && langd && vila > 0],
      ['bilden hittar kämpen som är personen, med sitt mål', kk],
      [`efter striden kommer inga fler slag (${BILD.raknare.ritade - efter})`, BILD.raknare.ritade === efter && SIM.stridBild.slag.length === 0],
    ];
  },
};

SCENARIER.slagsmal = {
  text: 'Slagsmål och lek i byn (steg 3.7.2): ett gräl kan bli ett slagsmål, striden räknas färdigt, skadorna blir riktiga skador, de som slåss står kvar och behoven väntar, vinnaren blir ett rykte, barn brottas på lek, närstriden och träffsäkerheten växer, och duck, parering och de nya skadorna finns i striden',
  kor: () => {
    const t = createState(21, START), ps = living(t).filter(x => ageOf(x, t.now) >= SIM.ALDER.vuxen), [a, b] = ps;
    const n0 = a.skill.narstrid;
    // striden sker på kartan och tar tid (steg 10.1.4 och 10.1.7): de står kvar i den medan den pågår, och den kissnödiga väntar
    for (const x of [a, b]) { x.pot.mod = 16; x.pot.aggression = 16; }
    b.x = a.x + 1.2; b.y = a.y;
    const kg = SIM.kartStridBorja(t, 'slagsmal', [[a], [b]], 'för att pröva'), st = kg.st;
    a.toa = 0.01;
    for (let i = 0; i < 4; i++) step(t, 1);
    const star = [a, b].every(x => x.task?.act === 'strid' && x.task.until > t.now), vantar = a.task?.act === 'strid' && !st.slut;
    for (let i = 0; i < 2 * SIM.STRID.maxTid / SIM.STRID.kortSteg && !st.slut; i++) step(t, SIM.nastaSteg(t));
    // (att rapporten sparas och att samma slump ger samma strid prövas i stridkarta)
    const skadad = (a.skador?.length ?? 0) + (b.skador?.length ?? 0) > 0 || st.kampar.every(k => !k.skador.length);
    const ovat = a.skill.narstrid > n0;
    const v = st.slut!.vinnare, vinnare = v === -1 ? undefined : [a, b][v];
    const rykte = !vinnare || [a, b].some(x => x.intryck?.some(e => e.om === vinnare.id && e.k === 'stark'));
    // gräl blir slagsmål: många gräl mellan två blodtörstiga
    const g = createState(22, START), [c, d] = living(g).filter(x => ageOf(x, g.now) >= SIM.ALDER.vuxen);
    c.pot.aggression = 20; c.pot.empati = 1; SIM.think(c, 'Rasande', -0.7, g.now, DAY);
    for (let i = 0; i < 200 && !g.kartStrider?.length; i++) { c.task = undefined; d.task = undefined; SIM.gralBlirSlagsmal(g, c, d); } // slagsmålet efter ett gräl sker på kartan (steg 10.1.4)
    const gral = (g.stat?.strid_slagsmal ?? 0) >= 1;
    // barn som leker brottas
    const l = createState(23, START), barn = living(l).find(x => ageOf(x, l.now) < SIM.ALDER.vuxen)!, kamrat = living(l).find(x => x !== barn)!;
    kamrat.task = { act: 'leka', phase: 'do', tx: barn.x, ty: barn.y, until: l.now + DAY, carry: 0 }; kamrat.x = barn.x; kamrat.y = barn.y;
    const t0 = barn.skill.traff;
    for (let i = 0; i < 400 && !l.kartStrider?.length; i++) SIM.lekSteg(l, barn, 600);
    const lekStrid = l.kartStrider?.[0];
    for (const tSlut = l.now + (SIM.STRID.maxTid + 60) * SIM.SEC; l.kartStrider?.length && l.now < tSlut;) step(l, SIM.nastaSteg(l)); // leken tar sin tid (steg B.7)
    const lek = lekStrid?.st.avsikt === 'lek' && !!lekStrid.st.slut, kast = barn.skill.traff > t0, ingenDod = living(l).length === l.people.length;
    // de nya händelserna och skadorna i striden
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 14, skicklighet: 12 }, vapen, klader: [], fart: 1, x: sida ? 12 : 8, y: 7 });
    const sl = new Set<string>(), sk = new Set<string>();
    for (let f = 1; f <= 400 && (f <= 60 || !sk.has('hjarnskakning')); f++) { const x = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [m(1, 0, 'flintspjut'), m(2, 1, 'sten')] }, f)); for (const r of x.logg) sl.add(r.h); for (const k of x.kampar) for (const w of k.skador) sk.add(w.k); }
    return [
      ['skadorna från striden blir skador på personerna', skadad],
      ['de som slåss står kvar i striden', star],
      ['närstriden växer av ett slagsmål', ovat],
      ['vinnaren får ryktet att vara stark', rykte],
      ['den kissnödiga går inte på toa mitt i striden', vantar],
      [`ett gräl kan bli ett slagsmål (${g.stat?.strid_slagsmal ?? 0})`, gral],
      ['barn som leker brottas, och ingen dör av det', lek && ingenDod],
      ['kastleken ger träffsäkerhet', kast],
      [`man duckar och parerar (${[...sl].filter(h => h === 'duck' || h === 'parera').join(', ')})`, sl.has('duck') && sl.has('parera')],
      [`spjutet ger sticksår och stenen hjärnskakning (${[...sk].join(', ')})`, sk.has('sticksar') && sk.has('hjarnskakning')],
    ];
  },
};

SCENARIER.berattelser = {
  text: 'Steg 3.9.1: berättelserna är mallar i registret BERATTELSER med minst två varianter var, valda ur byns frö, personen och tiden (aldrig spelets slump). När minst hälften av de andra vuxna har samma starka intryck av någon får hen ett öknamn eller hedersnamn efter det ("Ask Tjuven"). Namnet syns i loggen och krönikan och står kvar livet ut, och ett nytt tar bara över om det är mycket starkare',
  kor: () => {
    const t = createState(9, START);
    klockan(t, 12);
    const p = nyInvanare(t, 'm', 30), andra = [0, 1, 2, 3, 4].map(i => nyInvanare(t, i % 2 ? 'k' : 'm', 25 + i));
    const vuxna = living(t).filter(q => ageOf(q, t.now) >= SIM.ALDER.vuxen && q !== p);
    const ge = (k: SIM.IntryckTyp, v: number, n: number, h: SIM.HandelseTyp) => {
      for (const q of vuxna.slice(0, n)) {
        const e = SIM.intryckOm(q, p.id, k);
        if (e) e.v = v; else (q.intryck ??= []).push({ om: p.id, namn: p.name, k, v, c: 1, t: t.now, bev: [{ h, t: t.now, mot: andra[0].id, motNamn: andra[0].name, sak: 'en yxa', sett: true }] });
      }
    };
    const halva = Math.ceil(vuxna.length * SIM.BERATT.andel);
    // för få: inget namn
    ge('tjuv', 1, halva - 1, 'stold'); t.now = Math.ceil(t.now / (6 * HOUR)) * 6 * HOUR; SIM.stepBerattelser(t);
    const forFa = !p.binamn;
    // hälften: ett öknamn efter tjuveriet, i loggen och krönikan
    ge('tjuv', 1, halva, 'stold'); SIM.stepBerattelser(t);
    const ok = p.binamn, logRad = t.log.find(l => l.ids.includes(p.id) && l.text.includes(ok?.namn ?? '¤'))?.text ?? '';
    const kron = t.hist?.kronika.some(([, x]) => x.includes(ok?.namn ?? '¤')) ?? false;
    // ett lite starkare hedersnamn tar inte över, ett mycket starkare gör det
    ge('flitig', 1.05, halva, 'masterverk'); SIM.stepBerattelser(t);
    const kvar = p.binamn?.k === 'tjuv';
    ge('flitig', 1.5, vuxna.length, 'masterverk'); SIM.stepBerattelser(t);
    const bytt = p.binamn?.k === 'flitig';
    // intrycken bleknar: namnet stannar
    for (const q of vuxna) q.intryck = [];
    SIM.stepBerattelser(t);
    const stannar = p.binamn?.k === 'flitig';
    // varianterna: minst två utan villkor i varje mall (steg 15.1.72), båda formerna i varje namn, och samma nyckel ger samma text
    const mallar = Object.values(SIM.BERATTELSER).every(v => tvaVarianter(v));
    const namn = Object.values(SIM.BINAMN).every(b => b.namn.length >= 4 && b.namn.every(([m, k]) => m && k));
    const f = { namn: 'Ask', binamn: 'Tjuven', helt: 'Ask Tjuven', hen: 'han', skal: 'stal en yxa' };
    const lika = SIM.berattelse(t, 'oknamn', 7, f) === SIM.berattelse(t, 'oknamn', 7, f);
    const olika = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => SIM.berattelse(t, 'oknamn', i, f))).size;
    // fler namn och ärvda namndelar (steg 4.5.4.8): ett barn får ibland början eller slutet av en förälders namn
    const nt = createState(9, START), far = nyInvanare(nt, 'm', 30); far.name = 'Torbjörn';
    let arvt = 0; const exempel: string[] = [];
    for (let n = 0; n < 400; n++) { const nn = SIM.makeName(nt, 'm', 'folk', [undefined, far]); if (nn.endsWith('björn') || nn.startsWith('Tor')) { arvt++; if (exempel.length < 3 && !exempel.includes(nn)) exempel.push(nn); } }
    const andelArv = arvt / 400;
    // binamnet leker med namnet: sonen med samma slut kallas ibland Lillbjörn och fadern Storbjörn
    let lill: string | undefined, storN: string | undefined;
    for (let n = 0; n < 20 && !lill; n++) { const son = nyInvanare(nt, 'm', 5); son.father = far.id; son.name = 'Tuskbjörn'; lill = SIM.lekNamn(nt, son); if (!lill) son.died = nt.now; }
    storN = SIM.lekNamn(nt, far);
    for (let n = 0; n < 20 && !storN; n++) { const f2 = nyInvanare(nt, 'm', 40); f2.name = 'Arnbjörn'; const b2 = nyInvanare(nt, 'm', 5); b2.father = f2.id; b2.name = 'Gunbjörn'; storN = SIM.lekNamn(nt, f2); }
    // Lill- och Stor-namnet har en egen text om släkten och lånar inte öknamnets skäl (fynd 500)
    const lillP = SIM.living(nt).find(q => q.name === 'Tuskbjörn' && SIM.lekNamn(nt, q) === 'Lillbjörn');
    if (lillP) SIM.gebinamn(nt, lillP, 'tjuv', 1);
    const slaktRad = (nt.hist?.kronika ?? []).filter(r => r[2] === 'slaktnamn').map(r => r[1])[0] ?? '';
    const slaktOk = !!lillP && lillP.binamn?.namn === 'Lillbjörn' && lillP.binamn.slakt === 'Torbjörn' && !lillP.binamn.skal && slaktRad.includes('Torbjörn') && !/\{/.test(slaktRad);
    return [
      [`Lillbjörn får sitt namn av släkten, med en egen text (${slaktRad || 'ingen'})`, slaktOk],
      [`ett barn får ibland en del av en förälders namn (${Math.round(andelArv * 100)} % efter Torbjörn: ${exempel.join(', ')})`, andelArv > SIM.NAMN.arv * 0.6 && andelArv < SIM.NAMN.arv * 2.5],
      [`binamnet leker med namnet: ${lill ?? 'inget'} och ${storN ?? 'inget'}`, lill === 'Lillbjörn' && storN === 'Storbjörn'],
      ['för få med samma intryck ger inget namn', forFa],
      [`hälften av de vuxna ger ett öknamn (${ok ? SIM.heltNamn({ ...p, binamn: ok }) : 'inget'})`, ok?.k === 'tjuv'],
      [`loggen berättar varför (${logRad})`, /yxa/.test(logRad)],
      ['namnet står i krönikan', kron],
      ['ett lite starkare intryck tar inte över namnet', kvar],
      [`ett mycket starkare gör det (${p.binamn?.namn ?? '–'})`, bytt],
      ['namnet stannar när intrycken bleknar', stannar],
      ['personens viktiga händelser minns namnet', p.fame.some(x => /Kallades/.test(x))],
      ['minst två varianter i varje mall, och båda formerna av varje namn', mallar && namn],
      [`samma nyckel ger samma text, olika nycklar olika (${olika} av 12)`, lika && olika >= 5],
    ];
  },
};

SCENARIER.beskrivning = {
  text: 'Steg 3.9.2: överst i Presentation står 2–4 meningar om vem personen är: egenskaperna som sticker ut och åldern, namnet byn gav, yrket och ryktet, partnern, vännen och ovännen, smaken och det starkaste minnet. Texten ur mallarna i BERATTELSER står kvar tills något i den ändras. Steg 16.3.286: ordet seg används inte, varken för egenskaperna (DRAG) eller för vad ett minne gjorde med hen (BLEV)',
  kor: () => {
    const t = createState(11, START);
    klockan(t, 12);
    const p = nyInvanare(t, 'k', 30), q = nyInvanare(t, 'm', 32), v = nyInvanare(t, 'k', 28), o = nyInvanare(t, 'm', 40);
    for (const k of SIM.STATS) p.pot[k] = 10;
    p.pot.styrka = 19; p.pot.empati = 2;
    p.partner = q.id; q.partner = p.id; p.bast = v.id; p.arke = o.id;
    p.smak = { 'a:samla': 0.9 };
    const b1 = SIM.beskrivning(t, p);
    t.now += 5 * HOUR;
    const b2 = SIM.beskrivning(t, p);
    p.binamn = { k: 'stark', namn: 'Björnen', v: 3, t: t.now };
    const b3 = SIM.beskrivning(t, p);
    const meningar = (x: string) => x.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/).length;
    // alla i en by: ingen tom plats, ingen mall kvar, 2–4 meningar
    const alla = living(t).map(x => SIM.beskrivning(t, x));
    const hela = alla.every(x => !/[{}]|undefined|  | \.|^\s*$/.test(x) && meningar(x) >= 2 && meningar(x) <= 5);
    // seg kan också betyda långsam (steg 16.3.286): inget ord för egenskaperna börjar på seg, och den som blev uthålligare av ett minne får det sagt så
    const sega = [...Object.values(SIM.DRAG), ...Object.values(SIM.BLEV)].flat().filter(x => /(^|\s)seg/i.test(x));
    const minnet = SIM.BESK_DELAR.find(d => d.id === 'minne')!, vis: SIM.Person = { ...o, upp: [{ k: 'frys', a: 12, e: { uthallighet: 2 }, t: t.now }] };
    const minnen = Array.from({ length: 60 }, (_, n) => minnet.text({ s: t, p: vis, f: { hen: 'han', honom: 'honom', hans: 'hans' }, nyck: i => n * 8 + i, borjan: new Set() }));
    const blev = minnen.find(x => /Efter det blev han /.test(x));
    // eftermälet (steg 6.7.4): den döda beskrivs i dåtid, med döden först och utan det som bara passar en levande
    SIM.die(t, p, 'sjukdom'); t.now += 2 * HOUR;
    const dod = SIM.beskrivning(t, p);
    return [
      [`de egenskaper som sticker ut står med (${b1})`, /stark/.test(b1) && /kall/.test(b1)],
      ['partnern, vännen och ovännen nämns', b1.includes(q.name) && b1.includes(v.name) && b1.includes(o.name)],
      ['texten står kvar när tiden går', b1 === b2],
      [`namnet byn gav står med (${b3})`, b3.includes('Björnen')],
      [`alla i byn får en hel text (${alla[0]})`, hela],
      [`inget ord i DRAG eller BLEV börjar på seg${sega.length ? ` (${sega.join(', ')})` : ''}`, !sega.length],
      [`minnet säger att hen blev uthålligare (${blev ?? 'ingen text'})`, !!blev?.includes('Efter det blev han uthålligare.') && !minnen.some(x => /\bseg/i.test(x))],
      [`den döda beskrivs i dåtid, döden först (${dod})`, /^[^.]*dog\b[^.]*av sjukdom/.test(dod) && /\bvar\b/.test(dod) && !/\b(är|möter|gillar|tycker om)\b/.test(dod) && !/[{}]|undefined/.test(dod) && meningar(dod) >= 3],
    ];
  },
};

SCENARIER.loggen = {
  text: 'Steg 6.7.5: loggen är en helhet. Det någon lär sig av andra samma timme blir en rad, vardagens byten under samma del av dygnet blir en rad, döden står före arvet och statistiken räknar som förut',
  kor: () => {
    const t = createState(12, START);
    klockan(t, 12);
    const [p, q, r] = living(t);
    const n0 = t.log.length;
    SIM.log(t, `${p.name} har lärt sig av ${q.name} att odla.`, 'skill', [p.id, q.id], { slag: 'lar', k: p.id, n: p.name, d: `${q.name}|att odla` });
    SIM.log(t, 'Något annat hände.', 'world', []);
    for (const [vem, vad] of [[q, 'att bygga timmerhus'], [r, 'att fiska'], [r, 'att göra rep'], [q, 'att elda']] as const) SIM.log(t, 'x', 'skill', [p.id, vem.id], { slag: 'lar', k: p.id, n: p.name, d: `${vem.name}|${vad}` });
    const lar = t.log[t.log.length - 1];
    const larRader = t.log.slice(n0).filter(e => e.sam?.slag === 'lar').length;
    t.now += 2 * HOUR; // en ny timme: en ny rad
    SIM.log(t, 'ny', 'skill', [p.id, q.id], { slag: 'lar', k: p.id, n: p.name, d: `${q.name}|att jaga` });
    const ny = t.log[t.log.length - 1].text === 'ny';
    for (let i = 0; i < 5; i++) SIM.log(t, 'ett byte', 'rel', [p.id], { slag: 'byte', k: 0, n: '', d: i < 3 ? 'harkött mot grenar' : 'rötter mot ved' });
    const byte = t.log[t.log.length - 1];
    // döden före arvet
    SIM.addTool(t, 'kniv', q);
    SIM.die(t, q, 'sjukdom');
    const dog = t.log.findIndex(e => e.text.startsWith(q.name) && / dog /.test(e.text)), arv = t.log.findIndex(e => e.text.includes(`efter ${q.name}`));
    return [
      [`det hen lärt sig samma timme blir en rad (${lar.text})`, larRader === 1 && /lärde sig mycket av/.test(lar.text) && lar.text.includes('och tre saker till') && lar.text.includes(q.name) && lar.text.includes(r.name)],
      ['raden som byggs på flyttas överst', t.log.indexOf(lar) > t.log.findIndex(e => e.text === 'Något annat hände.')],
      ['en ny timme ger en ny rad', ny],
      [`vardagens byten blir en rad (${byte.text})`, byte.sam?.d.length === 5 && /gjorde byn fem byten, mest harkött mot grenar\.$/.test(byte.text)],
      [`döden står före arvet (${dog}, ${arv})`, dog >= 0 && arv > dog],
    ];
  },
};

SCENARIER.smatext = {
  text: 'Steg 6.7.6: hedersnamnet utan bevis säger vad byn tycker att hen är, de förmögna och Pärlan, namn som går att uttala, "Det var sommar när" och de små rättningarna i texterna',
  kor: () => {
    const t = createState(14, START);
    klockan(t, 12);
    const [p] = living(t);
    const f = { namn: p.name, binamn: 'Smörbyttan', helt: `${p.name} Smörbyttan`, hen: 'hen', honom: 'hen', skal: '', tillst: true, tillstand: 'välbärgad' };
    const heder = Array.from({ length: 12 }, (_, i) => SIM.berattelse(t, 'hedersnamn', p.id + i * 7, f));
    p.binamn = { k: 'valbargad', namn: 'Smörbyttan', v: 1, t: t.now, tillst: true };
    const info = SIM.binamnInfo(p)!;
    const namn = Array.from({ length: 40 }, (_, i) => SIM.makeName(t, i % 2 ? 'k' : 'm'));
    const tre = namn.filter(n => /[bcdfghjklmnpqrstvwxz]{4}/i.test(n.slice(1, -1)));
    const sommar = SIM.fyll('Det var {arstid} när {namn} föddes. Under {arstid} var det varmt.', { arstid: 'sommaren', namn: 'Ask' });
    return [
      [`utan bevis: det byn tycker att hen är (${heder[0]})`, heder.every(h => h.includes('är välbärgad') && !/[{}]|var så/.test(h))],
      [`personrutan säger "är" (${info.varfor})`, info.varfor === `${p.name} är välbärgad`],
      ['den rike heter inte Förrådet och den smakfulla inte Blomkrukan', !JSON.stringify(SIM.BINAMN.rik).includes('Förrådet') && JSON.stringify(SIM.BINAMN.smakfull).includes('Pärlan')],
      [`namnen går att uttala (${namn.slice(0, 6).join(', ')}; fyra konsonanter i rad: ${tre.join(', ') || 'inga'})`, tre.length <= 2 && SIM.foga('Os', 'll', 'o') === 'Oso' && SIM.foga('Kol', 'rk', 'fast') === 'Kolfast' && SIM.foga('Ask', 'b', 'org') === 'Askborg'],
      [`"Det var sommar när" (${sommar})`, sommar === 'Det var sommar när Ask föddes. Under sommaren var det varmt.'],
    ];
  },
};

SCENARIER.loggmallar = {
  text: 'Steg 6.7.7: de vanligaste raderna i loggen skrivs ur mallar (l_byte, l_vanner, l_lart …) med minst två varianter, och raden minns mallen. Relationerna, samtalen, beskrivningen och döden har fått fler varianter med nya fält: vad de varit med om, årstiden och vädret, vad den döda gjorde vid olyckan och vem som sörjer mest',
  kor: () => {
    const t = createState(15, START);
    klockan(t, 12);
    const [p, q] = living(t);
    // varje loggmall har minst två varianter, och alla blir hela meningar med fälten ifyllda
    const mallar = Object.keys(SIM.BERATTELSER).filter(m => m.startsWith('l_')) as SIM.MallId[];
    const f = { namn: 'Ask', kunde: 'Ylva', med: 'Ylva', om: 'Ylva', mot: 'Ylva', vinnare: 'Ylva', orsak: 'efter ett gräl', hen: 'han', honom: 'honom', hans: 'hans', honom2: 'honom', fatt: 'tre harkött', betal: 'sex grenar', varor: 'ett träspjut', vad: 'rå fisk', vadtext: 'vargarna kommer', n: 'fem', lara: 'odla', av: 'Ylva', rykte: 'en lögnare', plats: 'vid stenarna', ggr: 'tio gånger', karlek: 'Ylva', yrke: 'jägare', sjukdom: 'förkylningen', fran: 'Ylva', till: 'Bo', bevis: 'stal en yxa' }; // fälten från steg 15.1.117
    const texter = mallar.flatMap(m => (SIM.BERATTELSER[m] as SIM.Variant[]).map(v => SIM.fyll(typeof v === 'string' ? v : v.t, f)));
    const hela = texter.filter(x => /[{}]|undefined|  /.test(x) || !/[.!]$/.test(x));
    // raderna i spelet minns mallen: två blir vänner, någon lär sig, en flinta hittas
    SIM.loggBer(t, 'l_vanner', p.id * 997 + q.id, { namn: p.name, med: q.name }, 'rel', [p.id, q.id]);
    const vanner = t.log[t.log.length - 1];
    // döden i en olycka: vad hen gjorde och vem som sörjer
    const falt: SIM.Fyllning[] = [];
    SIM.lyssnaPaTexter((m, _i, _t, fl) => { if (m === 'k_dog') falt.push(fl); });
    q.partner = p.id; p.partner = q.id;
    q.task = { act: 'falla', tx: Math.floor(q.x), ty: Math.floor(q.y), t0: t.now } as unknown as typeof q.task;
    SIM.die(t, q, SIM.skada(t, q, 'bal', 'krossar', 1, 'olycka', '', false, undefined, true)!); // ett dödligt sår av handlingen (steg 16.1.65)
    SIM.lyssnaPaTexter(undefined);
    const dod = falt[0] ?? {};
    // relationen och samtalet får de nya fälten
    const r = getRel(t, p, q); r.talks = 25; r.minns = { ...r.minns, sida: 2 };
    const rel = SIM.relationText(t, p, q, r);
    return [
      [`${mallar.length} loggmallar med minst två varianter var`, mallar.length >= 14 && mallar.every(m => tvaVarianter(SIM.BERATTELSER[m]))],
      [`alla varianter blir hela meningar (${hela.slice(0, 2).join(' | ') || 'inga fel'})`, !hela.length],
      [`raden minns sin mall (${vanner.text})`, vanner.m === 'l_vanner' && vanner.text.includes(p.name) && vanner.text.includes(q.name)],
      [`den som dog i en olycka: ${dod.nar}, och ${dod.sorjer} sörjer`, /när (han|hon) fällde ett träd/.test(String(dod.nar)) && dod.sorjer === p.name],
      [`relationen läses (${rel[0]})`, rel.length > 0 && !/[{}]|undefined/.test(rel.join(' '))],
    ];
  },
};

SCENARIER.vemibyn = {
  text: 'Steg 3.9.7: beskrivningen byggs av delar ur registret BESK_DELAR, med ett villkor och hur mycket delen sticker ut: grundare av byn, skönheten och äldst i byn står alltid med när de gäller; sedan namnet byn gav, yrket och ryktet, det hen är känd som, uppfinningarna, bedrifterna, relationerna, den döda hen saknar, smaken (också vapnet) och minnet. 2–4 meningar, 5 när det finns mycket att säga',
  kor: () => {
    const t = createState(13, START);
    klockan(t, 12);
    const meningar = (x: string) => x.split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/).length;
    const hel = (x: string) => !/[{}]|undefined|NaN|  | \.|^\s*$/.test(x) && /[.!]$/.test(x);
    const [p] = living(t);
    for (const k of SIM.STATS) p.pot[k] = 10;
    p.pot.skonhet = 19; p.fame.push('Uppfann rep'); for (const k of SIM.SKILLS) p.skill[k] = 0;
    const b1 = SIM.beskrivning(t, p);
    // en gammal, ful nybyggare som uppfunnit, gjort och förlorat mycket
    const g = nyInvanare(t, 'm', 70), mor = nyInvanare(t, 'k', 30);
    for (const k of SIM.STATS) g.pot[k] = 10;
    g.pot.skonhet = 2; g.pot.styrka = 18;
    g.fame.push('Uppfann rep', 'Uppfann lerkrukor', 'Tände byns första eld', 'Mästare i snickeri');
    g.smak = { 'v:kniv': 0.9 };
    const barn = nyInvanare(t, 'k', 20); barn.father = g.id;
    barn.died = t.now - HOUR; SIM.think(g, `Sörjer ${barn.name}`, -0.3, t.now, 10 * DAY);
    const b2 = SIM.beskrivning(t, g);
    void mor;
    const alla = living(t).map(x => SIM.beskrivning(t, x));
    // hur hen bor (steg 10.2.52): den som äger huset hen sover i och haft det länge
    const u = createState(6, START); klockan(u, 12); const hus = medHus(u)!, [hq] = living(u);
    hus.ag = hq.id; hus.klar = u.now - 11 * DAY; const bor = SIM.BESK_DELAR.find(d => d.id === 'langeHus')!;
    const lange = SIM.bedTile(u, hq) !== undefined && bor.vikt({ s: u, p: hq, f: {}, nyck: () => 0, borjan: new Set() } as never) > 0;
    const varianter = ['besk_utkant', 'besk_verkstad', 'besk_langeHus', 'besk_grundare', 'besk_vacker', 'besk_ful', 'besk_aldst', 'besk_titel', 'besk_uppfann', 'besk_bedrift', 'besk_sorjer', 'besk_saknar', 'besk_vapenGilla', 'besk_vapenOgilla']
      .every(m => tvaVarianter((SIM.BERATTELSER as Record<string, unknown[]>)[m]));
    return [
      [`registret har delarna (${SIM.BESK_DELAR.length})`, SIM.BESK_DELAR.length >= 12 && SIM.BESK_DELAR.filter(d => d.fast).length === 3],
      [`grundaren och skönheten står med, och beskrivningen är kort: egenskaperna och de två fasta delarna (steg 10.2.52) (${b1})`, p.grundare === true && /grund|först|början|stigarna|slog sig ner/.test(b1) && meningar(b1) === 3],
      ['skönheten är en egen del, inte ett ord bland egenskaperna', !/vacker\b.*vacker\b/.test(b1)],
      [`skönheten, den äldsta och sorgen står alltid med, och inget mer (steg 10.2.52) (${b2})`, /70/.test(b2) && meningar(b2) === 4],
      ['den döda hen sörjer står med före smaken', b2.includes(barn.name)],
      ['seg heter nu uthållig', !alla.some(x => /\bseg\b|snart trött/.test(x))],
      [`alla i byn får en hel text med 2–5 meningar (${alla.length})`, alla.every(x => hel(x) && meningar(x) >= 2 && meningar(x) <= 5)],
      ['minst två varianter i varje ny mall', varianter],
      ['den som äger huset hen sover i och haft det länge får en mening om det (steg 10.2.52)', lange],
    ];
  },
};

SCENARIER.merliv = {
  text: 'Steg 3.9.8: mer ur livet i beskrivningen: familjen (många barn, föräldralös, först född i byn, barn till en grundare), bäst i byn på något, bedrifterna i tal (vargar, vårdade, hus) räknade i personens statistik (p.liv), lärare och lärling, rädslan efter ett vargbett (stark men rädd), det hen överlevt, ägodelarna (mästerverk, rik, fattig, eget hus), ledaren, skammen, arvet från föräldrarna och längtan',
  kor: () => {
    const t = createState(13, START);
    klockan(t, 12);
    const hel = (x: string) => !/[{}]|undefined|NaN|  | \.|^\s*$/.test(x) && /[.!]$/.test(x);
    const ny = (sex: 'm' | 'k', a: number) => { const p = nyInvanare(t, sex, a); for (const k of SIM.STATS) p.pot[k] = 10; for (const k of SIM.SKILLS) p.skill[k] = 0; return p; };
    const besk = (p: Person) => SIM.beskrivning(t, p);
    for (const q of living(t)) for (const k of SIM.SKILLS) q.skill[k] = 0;
    // räknaren: en episod räknas en gång per dygn
    const r = ny('m', 30);
    SIM.livet(t, r, 'svalt', true); t.now += HOUR; SIM.livet(t, r, 'svalt', true); const en = r.liv!.svalt;
    t.now += 2 * DAY; SIM.livet(t, r, 'svalt', true); const tva = r.liv!.svalt;
    // vargar och ett vargbett, en stark men rädd
    const v = ny('m', 30); v.liv = { vargar: 3, bett: 1 }; v.pot.mod = 8; v.pot.styrka = 16;
    const bv = besk(v);
    // föräldern till många barn, och arvet
    const mor = ny('k', 45); mor.pot.styrka = 17;
    const kids = [0, 1, 2, 3].map(() => { const c = ny('k', 18); c.mother = mor.id; return c; });
    kids[0].pot.styrka = 16;
    const bm = besk(mor), bk = besk(kids[0]);
    // föräldralös
    const fl = ny('m', 25), fm = ny('k', 60), ff = ny('m', 60);
    fl.mother = fm.id; fl.father = ff.id; fm.died = fl.born + 5 * DAY; ff.died = fl.born + 8 * DAY;
    const fs = ny('k', 27); fs.mother = fm.id; fs.father = ff.id; // en syster lever, så att han inte är den sista i sin ätt (steg 16.3.284, scenariot beskmer)
    const bfl = besk(fl);
    // bäst i byn och lärare
    const ja = ny('k', 35); ja.skill.jakt = 14;
    const lar = ny('m', 10); lar.mentor = ja.id;
    const bja = besk(ja), blar = besk(lar);
    // ledaren och skammen
    const le = ny('m', 40); t.styre = { ...(t.styre ?? {}), ledare: le.id, titel: 'Den vise' } as typeof t.styre;
    const sk = ny('k', 30); sk.liv = { stal: 2, slogBarn: 1 };
    const ble = besk(le), bsk = besk(sk);
    // överlevt och längtan
    const ov = ny('k', 30); ov.liv = { svalt: 1, skadad: 2, 'mg:hardVinter': 1 };
    const la = ny('m', 28), lb = ny('k', 27); getRel(t, la, lb).rom = 80;
    const bov = besk(ov), bla = besk(la);
    // ett mästerverk med namn
    const ma = ny('m', 30);
    (t.ting ??= []).push({ id: 9999, k: 'kniv', c: 1, agare: ma.id, q: 5, ber: { g: ma.id, h: 0.5, ai: 0, namn: 'Vintervargen' } });
    const bma = besk(ma);
    // räknarna fylls i en vanlig by
    const by = SIM.cloneState(testBy(15)); // en sparad testby efter minst 15 dygn (15 år i spelet)
    const liv = by.people.filter(p => p.liv && Object.keys(p.liv).some(k => !k.startsWith('t:'))).length;
    const alla = [...living(t), ...living(by)].map(besk);
    const nya = ['besk_barn', 'besk_foraldralos', 'besk_forstFodd', 'besk_grundarbarn', 'besk_bast', 'besk_vargar', 'besk_vardat', 'besk_hus', 'besk_larare', 'besk_larling', 'besk_raddVarg', 'besk_overlevt', 'besk_mastarverk', 'besk_egetHus', 'besk_rik', 'besk_fattig', 'besk_ledare', 'besk_skam', 'besk_arv', 'besk_langtan'];
    return [
      [`en episod räknas en gång per dygn (${en}, sedan ${tva})`, en === 1 && tva === 2],
      [`vargarna i tal och rädslan, stark men rädd (${bv})`, /tre vargar/i.test(bv) && /stark/i.test(bv) && /varg/.test(bv.replace(/tre vargar/i, ''))],
      [`föräldern till många barn (${bm})`, /fyra barn/.test(bm)],
      [`arvet efter modern (${bk})`, /mors|sin mor|hennes mor/.test(bk)],
      [`föräldralös (${bfl})`, /föräldr|mor och far/.test(bfl)],
      [`bäst i byn på jakt och lärare (${bja})`, /jakt/.test(bja) && bja.includes(lar.name)],
      [`lärlingen (${blar})`, blar.includes(ja.name)],
      [`ledaren (${ble})`, /led|bestämmer|Den vise|tyngst|byn i sina/.test(ble)],
      [`skammen (${bsk})`, /stulit/.test(bsk) && /slagit sitt barn/.test(bsk)],
      [`det hen överlevt (${bov})`, /svält/.test(bov) && /två svåra skador/.test(bov) && /hård vinter/.test(bov)],
      [`längtan (${bla})`, bla.includes(lb.name)],
      [`mästerverket (${bma})`, bma.includes('Vintervargen')],
      [`räknarna fylls i en vanlig by efter 8 dygn (${liv} personer har något i p.liv)`, liv >= 1],
      [`alla får en hel text (${alla.length})`, alla.every(hel)],
      ['minst två varianter i varje ny mall', nya.every(m => tvaVarianter((SIM.BERATTELSER as Record<string, unknown[]>)[m]))],
    ];
  },
};

SCENARIER.beskmer = {
  text: 'Steg 16.3.284: beskrivningen säger vad hen helst gör på fritiden (ur vanornas timmar), om hen pratar mer eller mindre än byns andra vuxna (samtalen i relationerna, per dygn i byn), det finaste plagget hen bär och dess kvalitet, och att hen är den sista i sin ätt. Den som inte har något av det får ingen av meningarna',
  kor: () => {
    const t = createState(13, START);
    klockan(t, 12); t.now += 10 * DAY;
    const hel = (x: string) => !/[{}]|undefined|NaN|  | \.|^\s*$/.test(x) && /[.!]$/.test(x);
    const ny = (sex: 'm' | 'k', a: number) => { const p = nyInvanare(t, sex, a); for (const k of SIM.STATS) p.pot[k] = 10; for (const k of SIM.SKILLS) p.skill[k] = 0; return p; };
    // beskrivningen personen får, och delarna den är gjord av
    const las = (p: Person) => {
      const delar: string[] = []; SIM.lyssnaPaTexter(m => { if (m.startsWith('del:')) delar.push(m.slice(4)); });
      try { return { text: SIM.beskrivning(t, p), delar }; } finally { SIM.lyssnaPaTexter(undefined); }
    };
    const NYA = /helst|prat|tyst|vargskinn|kaninskinn|arbete|mästerverk|ätt|släkt|i livet/;
    // sex vuxna som pratat lika mycket med varandra på tio dygn, och en som pratat mer och en som pratat mindre
    const [vanlig, prat, tyst, fin, strand, d] = [ny('m', 30), ny('k', 30), ny('m', 31), ny('k', 32), ny('m', 33), ny('k', 34)];
    const sexan = [vanlig, prat, tyst, fin, strand, d], samtal = (a: Person, n: number) => { for (const q of sexan) if (q !== a) getRel(t, a, q).talks = n; };
    for (const a of sexan) samtal(a, 40);
    samtal(tyst, 5); samtal(prat, 100); getRel(t, prat, tyst).talks = 5;
    for (const q of living(t)) if (!sexan.includes(q)) q.left = t.now; // grundarna har flyttat, så att de sex jämförs med varandra
    // vanorna: många timmar vid stranden, mer sömn och arbete (som inte är fritid), och en vanlig som bara arbetat och sovit
    for (const [a, h] of [['strand', 12], ['promenad', 4], ['ved', 40], ['sova', 60]] as const) SIM.addHabit(strand, a, 1, h);
    for (const [a, h] of [['ved', 40], ['sova', 60]] as const) SIM.addHabit(vanlig, a, 1, h);
    // plaggen: ett fint av vargskinn och ett vanligt av kaninskinn hos den ena, och bara vanliga hos den vanlige
    const plagg = (p: Person, k: string, q: number) => { const x = SIM.addTool(t, k, p); x.bar = p.id; x.q = q; x.av = p.id; return x; };
    plagg(fin, 'byxor_kaninskinn', SIM.NORMAL); const rock = plagg(fin, 'rock_vargskinn', SIM.FIN); plagg(vanlig, 'rock_kaninskinn', SIM.NORMAL);
    const bv = las(vanlig), bp = las(prat), bt = las(tyst), bs = las(strand), bf = las(fin);
    rock.q = SIM.MASTERVERK; const bm = las(fin); rock.q = SIM.NORMAL; const bn = las(fin); rock.q = SIM.FIN;
    // den tyste som gillar att prata och den tystlåtna som pratar mycket sägs inte emot sig själva
    prat.pot.karisma = 3; const bk = las(prat); prat.pot.karisma = 10;
    // den som nyss flyttat in har få samtal men är inte tyst för det: samtalen räknas per dygn i byn
    ny('k', 0); const inflytt = ny('m', 30); for (const q of sexan) getRel(t, inflytt, q).talks = 4;
    const bi = las(inflytt);
    // ätten: föräldrarna, brodern och barnet är döda
    const [mor, far, bror, sist, son] = [ny('k', 70), ny('m', 70), ny('m', 40), ny('k', 45), ny('m', 20)];
    for (const c of [bror, sist]) { c.mother = mor.id; c.father = far.id; } son.mother = sist.id;
    for (const q of [mor, far, bror]) q.died = t.now - 2 * DAY;
    const medSon = las(sist); son.died = t.now - DAY;
    const ensam = las(sist);
    const barnbarn = ny('m', 1); barnbarn.father = son.id; const medBarnbarn = las(sist);
    const har = (x: { delar: string[] }, d: string) => x.delar.includes(d), familj = /ätt|föräldrar, syskon eller barn/;
    // kusinen: farfar, farmor, far och farbror är döda, och bara farbroderns dotter lever. Hennes mor är ingift och hör till en annan ätt
    const [farfar, farmor, far2, farbror, ingift, kusin, brorson] = [ny('m', 80), ny('k', 80), ny('m', 60), ny('m', 58), ny('k', 50), ny('k', 25), ny('m', 28)];
    for (const c of [far2, farbror]) { c.father = farfar.id; c.mother = farmor.id; } kusin.father = farbror.id; kusin.mother = ingift.id; brorson.father = far2.id;
    [farfar, farmor, farbror, far2].forEach((q, i) => { q.died = t.now - (9 - i) * DAY; });
    // alla meningar mallen kan ge personen, så att varje variant prövas och inte bara den som valdes
    const slut = /den sista|som lever|Ingen annan/, attMall = (p: Person) => { const ut = new Set<string>(); for (let i = 0; i < 40; i++) { t.seed = 13 + i; ut.add(las(p).text); } t.seed = 13; return [...ut].join(' | '); };
    const medKusin = las(brorson), kusinAlla = attMall(brorson); kusin.died = t.now - DAY / 2;
    const utanKusin = attMall(brorson); farfar.mother = 99999; const glomd = attMall(brorson); farfar.mother = undefined;
    return [
      [`den som sitter mest vid stranden (${bs.text})`, har(bs, 'vanor') && /sitta vid stranden/.test(bs.text)],
      [`den pratsamma (${bp.text})`, har(bp, 'vanor') && /pratar mer/.test(bp.text)],
      [`den tyste (${bt.text})`, har(bt, 'vanor') && /pratar mindre/.test(bt.text)],
      [`den tystlåtna som ändå pratar mycket (${bk.text})`, har(bk, 'vanor') && /tystlåten/.test(bk.text) && !/pratsam/.test(bk.text)],
      [`den som nyss flyttat in är inte tyst av det (${bi.text})`, !har(bi, 'vanor')],
      [`det finaste plagget och dess kvalitet, inte det vanliga (${bf.text})`, har(bf, 'klader') && /en rock av vargskinn/.test(bf.text) && /ett fint arbete/.test(bf.text) && !/kaninskinn/.test(bf.text)],
      [`... och ett mästerverk (${bm.text})`, har(bm, 'klader') && /ett mästerverk/.test(bm.text)],
      ['med bara vanliga plagg sägs inget om kläderna', !har(bn, 'klader') && !/vargskinn/.test(bn.text)],
      [`den sista i sin ätt (${ensam.text})`, har(ensam, 'familj') && familj.test(ensam.text)],
      ['... men inte medan sonen lever', !familj.test(medSon.text)],
      [`... och med ett barnbarn sägs inte att ätten är slut (${medBarnbarn.text})`, familj.test(medBarnbarn.text) && !/den sista|som lever|Ingen annan/.test(medBarnbarn.text)],
      [`... och med en kusin i livet genom döda sägs inte heller det (${medKusin.text})`, har(medKusin, 'familj') && familj.test(kusinAlla) && !slut.test(kusinAlla)],
      ['... men när kusinen är död är han den sista i sin ätt, fast hennes ingifta mor lever', slut.test(utanKusin)],
      ['... och är en förfader glömd sägs inte att ätten är slut', familj.test(glomd) && !slut.test(glomd)],
      [`den som dog sist nämns (${utanKusin})`, new RegExp(`Sedan hans far ${far2.name} dog`).test(utanKusin)],
      [`den som inte har något av det får ingen av meningarna (${bv.text})`, !NYA.test(bv.text) && !['vanor', 'klader', 'familj'].some(d => har(bv, d))],
      ['alla får en hel text', [bv, bp, bt, bs, bf, bm, bn, bk, bi, medSon, ensam, medBarnbarn].every(x => hel(x.text))],
      ['minst två varianter i varje ny mall', ['besk_vanor', 'besk_klader', 'besk_sistIAtt'].every(m => tvaVarianter((SIM.BERATTELSER as Record<string, unknown[]>)[m]))],
    ];
  },
};

SCENARIER.gjort = {
  lang: true,
  text: 'Steg 3.10.6: det var och en gjort räknas per färdighet (SKILL_STAT), det senaste dygnet och totalt (fisk av försöken, träd fällda, saker gjorda), och fältets rutor minns vad som växte där innan, när de bereddes och när de sist sköttes',
  kor: () => {
    // räknaren: timme för timme det senaste dygnet (24 timmar), och totalt
    const t = createState(13, START);
    const [p] = living(t);
    SIM.gjort(t, p, 'trad'); t.now += HOUR; SIM.gjort(t, p, 'trad', 2);
    const tre = SIM.gjortDygn(t, p, 'trad');
    t.now += 23 * HOUR; const tva = SIM.gjortDygn(t, p, 'trad'); // den första timmen är nu ett dygn sedan
    t.now += 2 * DAY; const noll = SIM.gjortDygn(t, p, 'trad');
    SIM.gjort(t, p, 'trad'); const ett = SIM.gjortDygn(t, p, 'trad'), tot = p.gjort!.n.trad;
    // en vanlig by som kan odla
    const s = createState(6, START);
    s.kal = SIM.nyKalender(s.now, 1); klockan(s, 7); tandEld(s);
    for (const q of living(s)) q.tek = { ...q.tek, odling: 1 };
    SIM.setAmount(s, 'rovfron', 30);
    kor(s, 4 * 24);
    const nycklar = new Set(s.people.flatMap(q => Object.keys(q.gjort?.n ?? {})));
    const kanda = new Set(SIM.SKILLS.flatMap(k => SIM.SKILL_STAT[k].map(r => r.k)));
    const delar = s.people.every(q => SIM.SKILLS.every(k => SIM.SKILL_STAT[k].every(r => !r.av || (q.gjort?.n[r.k] ?? 0) <= (q.gjort?.n[r.av] ?? 0) + 1e-9)));
    const fs = SIM.faltOf(s);
    const fore = fs.length > 0 && fs.every(f => f.fore?.length === f.n && f.fore.every(v => v >= 0 && v <= 2));
    const skott = fs.some(f => (f.skott ?? []).some(x => x != null && x <= s.now)), bered = fs.some(f => (f.bered ?? []).some(x => x != null));
    return [
      [`räknaren: det senaste dygnet ${tre}, ett dygn senare ${tva}, efter tre dygn ${noll}, sedan ${ett}; totalt ${tot}`, tre === 3 && tva === 2 && noll === 0 && ett === 1 && tot === 4],
      [`folket räknar det de gör (${[...nycklar].join(', ')})`, nycklar.size >= 4 && ['fiskeForsok', 'trad', 'samlat'].some(k => nycklar.has(k))],
      [`alla nycklarna finns i SKILL_STAT (utan: ${[...nycklar].filter(k => !kanda.has(k)).join(', ') || 'inga'})`, [...nycklar].every(k => kanda.has(k))],
      ['en del är aldrig fler än det den är en del av (fisk av försöken)', delar],
      [`fältens rutor minns vad som växte där innan (${fs.length} fält)`, fore],
      ['och när de sköttes och bereddes', skott && bered],
    ];
  },
};

SCENARIER.kronika = {
  text: 'Steg 3.9.3: händelserna (födslar, dödsfall, första elden, uppfinningar, hus, ledare, strider och vargjakter) skrivs som små berättelser i krönikan ur mallarna k_* i BERATTELSER, med årstiden, vädret och natten; loggen behåller sin korta rad',
  kor: () => {
    const t = SIM.cloneState(testBy(10)); // en sparad testby efter tio dygn (tio år i spelet)
    const rader = t.hist?.kronika ?? [], ber = rader.filter(k => k[2]?.startsWith('k_'));
    const hela = ber.every(([, x]) => !/[{}]|undefined|  | \.|^\s*$/.test(x) && /[.!]$/.test(x));
    const slag = new Set(ber.map(k => k[2]));
    const fodda = ber.filter(k => k[2] === 'k_fodd').map(k => k[1]);
    const logFodd = t.log.find(l => l.kind === 'birth' && l.m === 'k_fodd')?.text ?? '';
    // krönikans minne gäller hela krönikan (steg 15.1.120): två rader efter varandra börjar inte likadant, vilken mall de än kom ur
    const u = SIM.cloneState(t), mallar = ['k_fodd', 'k_dog', 'k_husKlar', 'k_uppfann', 'k_forstaEld'] as const, folk = SIM.living(u);
    const fore = (u.hist?.kronika ?? []).length;
    for (let i = 0; i < 40; i++) { const p = folk[i % folk.length]!; SIM.kronikaBer(u, mallar[i % mallar.length], p.id + i * 101, { ...SIM.personFalt(p), barnet: 'son', mor: p.name, foraldrar: p.name, orsak: 'av kyla', alder: 'tre', hus: 'huset', Hus: 'Huset', klart: 'färdigt', hus2: 'huset', hus3: 'huset', lara: 'odla', teknik: 'odling' }); u.now += SIM.HOUR; }
    const nya = (u.hist?.kronika ?? []).slice(fore).map(k => SIM.tre(k[1]));
    const lika = nya.filter((x, i) => i > 0 && x === nya[i - 1]).length;
    return [
      [`två rader efter varandra börjar inte likadant (${lika} av ${nya.length})`, nya.length >= 30 && lika === 0],
      [`krönikan har berättelser (${ber.length} av ${rader.length} rader, ${slag.size} slag)`, ber.length >= 5 && slag.size >= 3],
      [`varje berättelse är hel (t.ex. ${ber.slice(0, 3).map(k => k[1]).join(' | ')})`, hela],
      [`födslarna berättas olika (${new Set(fodda).size} texter av ${fodda.length})`, fodda.length >= 3 && new Set(fodda).size >= 2],
      [`loggen får samma rad ur mallen (${logFodd})`, !!logFodd],
    ];
  },
};

SCENARIER.masterverk = {
  lang: true,
  text: 'Steg 3.9.4: när ett mästerverk eller en usel sak görs sparas görarens humör, årstiden, vädret, vem som var nära, vem det gjordes åt och något om görarens liv. Inforutan berättar om saken (mallarna m_* och u_* i BERATTELSER), ett perfekt mästerverk (★) får ett eget namn, och ett perfekt vapen som fäller en varg heter sedan Vargdräparen',
  kor: () => {
    const t = createState(11, START);
    klockan(t, 12);
    const p = nyInvanare(t, 'k', 30), q = nyInvanare(t, 'm', 32), v = nyInvanare(t, 'k', 28);
    p.partner = q.id; q.partner = p.id; p.x = p.y = v.x = v.y = 1; v.x = 2; // v är närmast
    const hel = (x: string) => !/[{}]|undefined|  | \.|^\s*$/.test(x) && /[.!"]$/.test(x);
    // tre saker: ett mästerverk, ett perfekt och en usel, och en möbel som är ett mästerverk
    const gor = (k: string, q0: number) => { const x = addTool(t, k, p); x.av = p.id; x.q = q0; SIM.sakMinne(t, p, x); return x; };
    const m = gor('kniv', 4), pf = gor('flintspjut', 5), u = gor('korg', 0);
    const mt = SIM.sakBerattelse(t, m, 'Flintkniv'), pt = SIM.sakBerattelse(t, pf, 'Flintspjut'), ut = SIM.sakBerattelse(t, u, 'Korg');
    // samma text när tiden går, och ett perfekt vapen som fäller en varg döps om
    t.now += 5 * HOUR;
    const mt2 = SIM.sakBerattelse(t, m, 'Flintkniv');
    const fore = pf.ber?.namn;
    SIM.sakVarg(t, pf, p);
    const vt = SIM.sakBerattelse(t, pf, 'Flintspjut');
    // den som gör ett mästerverk dagarna efter att maken dött sörjer (die() har redan släppt partnern, kodgenomgången 3.10.25)
    SIM.die(t, q, 'sjukdom'); t.now += HOUR;
    const sorg = gor('kniv', 4).ber?.l;
    // i en by som lever: varje mästerverk och usel sak som görs har ett minne och en hel berättelse
    const b = createState(3, START);
    for (const x of b.people) x.skill.hantverk = 20; // skickliga, så att det blir mästerverk
    kor(b, 6 * 24);
    const gjorda = tingOf(b).filter(x => x.av !== undefined && (x.q === 0 || (x.q ?? 0) >= 4));
    const alla = gjorda.map(x => SIM.sakBerattelse(b, x, SIM.sakNamn(x.k)));
    return [
      [`mästerverket berättas (${mt})`, hel(mt) && mt.includes(p.name)],
      [`den som var nära står med (${v.name})`, mt.includes(v.name) || ut.includes(v.name)],
      [`texten står kvar när tiden går`, mt === mt2],
      [`det perfekta mästerverket har ett eget namn (${fore}: ${pt})`, !!fore && pt.includes(fore)],
      [`den usla saken beskrivs med lite hån (${ut})`, hel(ut) && ut !== mt],
      [`bestämd form: ${SIM.bestamd('Flintkniv')[0]}, ${SIM.bestamd('Träspjut')[0]}, ${SIM.bestamd('Skor av kaninskinn')[0]}, ${SIM.bestamd('Rock av vargskinn')[0]}, ${SIM.bestamd('Bälte')[0]}, ${SIM.bestamd('Hylla')[0]}`,
        SIM.bestamd('Flintkniv')[0] === 'flintkniven' && SIM.bestamd('Träspjut')[0] === 'träspjutet' && SIM.bestamd('Skor av kaninskinn')[0] === 'skorna av kaninskinn' && SIM.bestamd('Rock av vargskinn')[0] === 'rocken av vargskinn' && SIM.bestamd('Bälte')[0] === 'bältet' && SIM.bestamd('Hylla')[0] === 'hyllan'],
      [`ett perfekt vapen som fäller en varg heter Vargdräparen (${vt})`, pf.ber?.namn === 'Vargdräparen' && vt.includes('varg')],
      [`ett mästerverk som görs efter makens död minns sorgen (${sorg ?? 'inget'})`, sorg === 'sorg'],
      [`i byn har varje mästerverk och usel sak en hel berättelse (${alla.length} st, t.ex. ${alla[0] ?? '–'})`, gjorda.every(x => x.ber) && alla.every(hel)],
    ];
  },
};

SCENARIER.amnen = {
  lang: true,
  text: 'Steg 3.9.5: ett samtal handlar om det som delades i det (en motgång som kommer, en farlig plats, ett rykte, en teknik, en plats, det man längtar efter), annars om något som passar läget (en död nyss, vädret, maten, arbetet, barnen), lottat efter ämnets prioritet (steg 16.3.281). Ämnet sparas hos båda, personrutan berättar om det senaste samtalet (mallarna p_* i BERATTELSER), och ämnets symbol står i pratbubblan',
  kor: () => {
    const hel = (x: string) => !/[{}]|undefined|  | \.|^\s*$/.test(x) && /[.!"]$/.test(x);
    // ett gräl handlar om grälet, och det som delas blir ämnet
    const t = createState(5, START);
    klockan(t, 12);
    const [a, b] = living(t);
    SIM.samtalBorjar(); SIM.samtalAmne(t, a, b, 'gräl');
    const gral = a.prat?.k, gralB = b.prat?.m === a.id && b.prat?.k;
    SIM.samtalBorjar(); SIM.delade('plats', 'bar', 'bär och rötter'); SIM.delade('rykte', 'i_tjuv', 'Ask'); SIM.samtalAmne(t, a, b, 'småprat');
    const delat = a.prat?.k, text = SIM.pratText(t, a);
    // synen, banret och ämbetet blir ämnen (steg 16.1.128): den som nyss sett en syn pratar om tron, den som skäms över byns
    // baner om striden och den som förlorat sitt ämbete om lagarna
    const nyss = (['tro', 'strid', 'lagar'] as const).map((amne, i) => {
      const u = createState(5 + i, START); klockan(u, 12);
      const c = living(u).find(x => SIM.ageOf(x, u.now) >= SIM.ALDER.vuxen && !u.people.some(y => y.mother === x.id || y.father === x.id))!, d = living(u).find(x => x !== c)!; // utan barn, som annars går före
      if (i === 0) SIM.tanke(c, 'synGlad', u.now, { vad: 'giftsvamp', v: 0.05, tid: 6 * SIM.HOUR }); else if (i === 1) SIM.tanke(c, 'banerSkam', u.now, { v: -0.05, tid: 6 * SIM.HOUR }); else SIM.tanke(c, 'forloradePost', u.now);
      const sett = new Set<string>(); // ämnet väljs med slump bland det som passar: i tjugo samtal kommer det upp
      for (let m = 0; m < 20; m++) { u.now += SIM.MIN; SIM.samtalBorjar(); SIM.samtalAmne(u, c, d, 'småprat'); if (c.prat) sett.add(c.prat.k); }
      return [amne, [...sett].join(' ')] as const;
    });
    // lotten väger efter ämnets prio (steg 16.3.281): två som nyss slogs mot rövare, är hungriga och har dåligt väder pratar
    // mest om striden, men ibland om vädret
    const w = createState(5, START), SAMTAL = 400, daligt = (t: number) => { const v = SIM.vaderNu(w, t); return v.sno || v.lage === 'regn'; };
    // (vädret kommer ur byns frö: gå fram till första gången det regnar eller snöar under alla samtalen)
    for (let n = 0; n < 2000 && !Array.from({ length: SAMTAL / 5 + 1 }, (_, m) => w.now + m * 5 * SIM.MIN).every(daligt); n++) w.now += SIM.HOUR;
    const ruskigt = daligt(w.now);
    const [e, g] = living(w).filter(x => SIM.ageOf(x, w.now) >= SIM.ALDER.vuxen);
    for (const x of [e, g]) { x.hunger = SIM.KROPP.hungrig; x.thoughts = []; SIM.tanke(x, 'slogsRovare', w.now, { v: -0.1, tid: SIM.DAY }); }
    const lott = new Map<string, number>(), w0 = w.now;
    for (let m = 0; m < SAMTAL; m++) { w.now = w0 + m * SIM.MIN; SIM.samtalBorjar(); const k = SIM.samtalAmne(w, e, g, 'småprat').k; lott.set(k, (lott.get(k) ?? 0) + 1); }
    const lottText = [...lott].sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n}`).join(', ');
    // den som tröstar står som den som tröstar också i den tröstades personruta (kodgenomgången 3.10.25)
    SIM.samtalBorjar(); SIM.samtalAmne(t, a, b, 'tröst');
    const trostA = SIM.pratText(t, a), trostB = SIM.pratText(t, b);
    // i byar som lever: vad samtalen handlade om under ett dygn i fyra byar, alltid samma fyra. Byarna har mat och elden brinner
    const sett = new Map<string, string>(), ikoner = new Set<string>();
    let n = 0; // (vartannat anrop om fem minuter: klockan kan ligga en bit av ett slag efter, steg 10.2.14)
    for (const fro of [3, 4, 5, 6]) { const v = createState(fro, START); klockan(v, 8); setFood(v, 400); tandEld(v); kor(v, 24, x => { if (n++ % 2 === 0) for (const p of living(x)) if (p.prat && x.now - p.prat.t < 60 * 1000 * 5) { sett.set(p.prat.k, SIM.pratText(x, p)); if (p.prat.i) ikoner.add(p.prat.i); } }); }
    const texter = [...sett.values()];
    return [
      ...nyss.map(([amne, k]) => [`${amne === 'tro' ? 'den som nyss sett en syn' : amne === 'strid' ? 'den som skäms över byns baner' : 'den som förlorat sitt ämbete'} pratar om ${amne} (${k})`, k.split(' ').includes(amne)] as [string, boolean]),
      [`de som nyss slogs mot rövare pratar om striden i mer än hälften av ${SAMTAL} samtal (${lottText})`, (lott.get('strid') ?? 0) > SAMTAL / 2],
      ['... och ibland om vädret, som är dåligt hela tiden, maten och vardagen', ruskigt && ['vader', 'mat', 'vardag'].every(k => (lott.get(k) ?? 0) > 0)],
      [`ett gräl handlar om grälet, hos båda (${text})`, gral === 'gral' && gralB === 'gral'],
      [`det som delades med högst prio blir ämnet (ett rykte före en plats)`, delat === 'rykte' && text.includes('Ask') && hel(text)],
      [`den som tröstade är densamma i bådas personruta (${trostA} / ${trostB})`, trostA === trostB && trostA.indexOf(a.name) < trostA.indexOf(b.name) && trostA.indexOf(a.name) >= 0],
      [`samtalen i byn handlar om olika saker (${[...sett.keys()].join(', ')})`, sett.size >= 4],
      [`maten är ett ämne i en by som har mat, strax innan man äter (kodgenomgången 3.10.25)`, sett.has('mat')],
      [`varje text är hel (t.ex. ${texter[0] ?? '–'})`, texter.length > 0 && texter.every(hel)],
      [`varje symbol i pratbubblan finns (${[...ikoner].join(', ')})`, [...ikoner].every(hasIcon) && Object.values(SIM.AMNEN).every(d => !d.ikon || hasIcon(d.ikon)) && Object.entries(SIM.KUNSKAPER).every(([k, d]) => hasIcon(d?.ikon ?? k))], // också kunskaperna som inget samtal råkade handla om
    ];
  },
};

SCENARIER.relationstext = {
  text: 'Steg 3.9.6: ett tryck på en relation i personrutan berättar utförligt vad hen tycker om den andra och varför: hur nära de är, personkemin, vad de varit med om tillsammans (samtal, barn, gräl, slagsmål, lek, strider sida vid sida, gåvor åt båda hållen; Rel.minns) och vad hen tror om den andra (intrycken och ryktena)',
  kor: () => {
    const hel = (x: string) => !/[{}]|undefined|NaN|  | \.|^\s*$/.test(x) && /[.!"]$/.test(x);
    // gåvorna räknas åt rätt håll
    const t = createState(5, START);
    const [a, b] = living(t), r = getRel(t, a, b);
    SIM.minnsGava(t, a, b); SIM.minnsGava(t, a, b); SIM.minnsGava(t, b, a); SIM.minnsRel(t, a, b, 'gral');
    const ta = SIM.relationText(t, a, b, r).join(' '), tb = SIM.relationText(t, b, a, r).join(' ');
    // i en by som lever: vad relationerna minns efter sex dygn
    const v = SIM.cloneState(testBy(10)); // en sparad testby efter minst tio dygn (tio år i spelet)
    const rels = Object.values(v.rels), sum = (k: 'gral' | 'slag' | 'lek' | 'sida') => rels.reduce((n, x) => n + (x.minns?.[k] ?? 0), 0);
    const gavor = rels.reduce((n, x) => n + (x.minns?.gav?.[0] ?? 0) + (x.minns?.gav?.[1] ?? 0), 0);
    const texter = living(v).flatMap(p => living(v).filter(q => q !== p && v.rels[SIM.relKey(p.id, q.id)]).map(q => SIM.relationText(v, p, q, v.rels[SIM.relKey(p.id, q.id)])));
    const exempel = texter.find(x => x.length >= 3)?.join(' ') ?? '–';
    return [
      [`gåvorna åt båda hållen (${ta} / ${tb})`, ta.includes(`har gett ${b.name} två gåvor och fått en tillbaka`) && tb.includes(`har gett ${a.name} en gåva och fått två tillbaka`) && ta.includes('grälat en gång')],
      [`relationerna i byn minns gåvorna (${gavor}); gräl ${sum('gral')}, slagsmål ${sum('slag')}, lek ${sum('lek')}, sida vid sida ${sum('sida')} (gräl och slagsmål är sällsynta när byn mår bra)`, gavor > 0],
      [`varje mening är hel (t.ex. ${exempel})`, texter.length > 0 && texter.every(x => x.length >= 1 && x.every(hel))],
      [`texten säger mer än hur nära de är (${texter.filter(x => x.length >= 2).length} av ${texter.length})`, texter.filter(x => x.length >= 2).length > texter.length / 2],
    ];
  },
};

SCENARIER.utbrytning = {
  text: 'Utbrytningar (steg 4.4.4.1, klaner.ts): när en familj flyttar ur en mycket stor by (KLAN.utbrytFran invånare eller fler) blir den en ny by i världen på den närmaste lediga byplatsen (steg 11.2.15), uppkallad efter grundaren. De som flyttade är klanens namngivna personer, klanen tycker om byn och syns i fliken Grannar. Ur en mindre by flyttar familjen som förut, utan att bli en klan.',
  kor: () => {
    const ny = (fler: number) => {
      const s = createState(6, START); rikBy(s); setFood(s, 300); s.ting = [];
      for (const q of living(s)) { q.mother = q.father = q.partner = undefined; q.born = s.now - 52 * DAY; }
      for (let i = 0; i < fler; i++) nyInvanare(s, i % 2 ? 'm' : 'k', 50 + (i % 7));
      const a = nyInvanare(s, 'm', 26), b = nyInvanare(s, 'k', 25); a.partner = b.id; b.partner = a.id;
      const c = nyInvanare(s, 'k', 5); c.mother = b.id; c.father = a.id;
      for (const q of living(s)) SIM.think(q, 'Trångt', -0.6, s.now, 30 * DAY);
      for (let i = 0; i < 500 && !s.stat?.utvandrade; i++) { regulate(s, 3600); tidyTools(s); s.now += HOUR; }
      return { s, a, b, c, pop: living(s).length + (s.stat?.utvandrade ?? 0) };
    };
    const { s, a, b, c, pop } = ny(SIM.KLAN.utbrytFran);
    const k = SIM.klanerOf(s).find(x => x.utbrytare);
    const namn = !!k && [a, b].some(p => k.namn.startsWith(p.name)) && k.namn.endsWith(' folk');
    const personer = !!k && [a, b, c].every(p => k.personer.some(x => x.id === p.id && x.namn === p.name)) && k.personer.find(x => x.id === c.id)?.roll === 'barn';
    const van = !!k && k.inst === SIM.KLAN.utbrytInst && k.folk === 3 && k.styrka === 2 && k.grundad === s.now - HOUR;
    const liten = ny(10);
    const ingen = !!liten.s.stat?.utvandrade && !SIM.klanerOf(liten.s).some(x => x.utbrytare) && SIM.klanerOf(liten.s).length === SIM.klanerOf(createState(6, START)).length;
    return [
      [`familjen flyttade ur en by på ${pop} (${s.stat?.utvandrade ?? 0} flyttade)`, (s.stat?.utvandrade ?? 0) === 3 && pop >= SIM.KLAN.utbrytFran],
      [`de blir en ny grannklan, uppkallad efter grundaren (${k?.namn})`, namn],
      ['de som flyttade är klanens namngivna personer (grundare och barn)', personer],
      ['klanen tycker om byn, är tre och har två som kan slåss', van],
      ['det står i loggen och krönikan', s.stat?.utbrytning === 1],
      ['ur en mindre by blir ingen klan', ingen],
    ];
  },
};

SCENARIER.framling = {
  lang: true,
  text: 'Invandring (steg 4.4.4.2, 9.2.115 och 11.3.5, framling i liv.ts): en främling kommer från en grannby (den som flyttat hit, byflytt.ts) som inte tycker illa om byn. Hen är en gäst som går in på kartan från kanten, går fram till ledaren och pratar med hen en stund, och stannar sedan som bybo (samma person) eller går igen. Hen kan ofta en teknik som ingen i byn kan, men vars krav byn kan. Byn (ledaren, annars de vuxna) avgör; klanen blir vänligare om hen får stanna och mindre vänlig om hen visas bort. En fientlig klan skickar ingen.',
  kor: () => {
    const s = createState(6, START); rikBy(s); setFood(s, 300);
    const folk = living(s), kunnat = new Set(folk.flatMap(p => Object.keys(p.tek ?? {}).filter(id => SIM.knows(p, id))));
    const ny = SIM.TEKNIK.find(t => !kunnat.has(t.id) && t.krav.length && t.krav.every(id => kunnat.has(id))) ?? SIM.TEKNIK.find(t => !kunnat.has(t.id) && t.krav.every(id => kunnat.has(id)))!;
    const inst = () => SIM.klanerOf(s).map(k => k.inst);
    const i0 = inst(), pop0 = living(s).length;
    const g = SIM.framling(s, { tek: ny.id, ja: true })!;
    const namn = g.name, blir = g.gast!.blir, start = { x: g.x, y: g.y }, eld = SIM.eldPlats(s);
    const somGast = g.id < 0 && g.gast?.sort === 'framling' && !living(s).includes(g) && living(s).length === pop0 && Math.hypot(start.x - eld.x, start.y - eld.y) > 25;
    let pratade = false, fas: string[] = [];
    kor(s, 30, x => { const q = x.people.find(p => p.name === namn); if (q?.gast?.fas && fas[fas.length - 1] !== q.gast.fas) fas.push(q.gast.fas); if (q?.gast?.fas === 'pratar') pratade = true; });
    // bybon med id:t som väntade på hen; hen kan ha dött senare under de 30 timmarna (en björn), och har ändå stannat
    const p = s.people.find(q => q.id === blir && q.name === namn);
    const k = p ? SIM.klanById(s, p.fran) : undefined;
    const stannar = !!p && p.id > 0 && !p.gast && !!k && s.stat?.framling === 1 && pratade;
    const kan = !!p && SIM.knows(p, ny.id) && ny.krav.every(id => SIM.knows(p, id));
    const vanligare = !!k && k.inst > i0[SIM.klanerOf(s).indexOf(k)];
    // en som visas bort går igen och är borta från kartan
    const i1 = inst();
    const b = SIM.framling(s, { ja: false })!, bnamn = b.name, bid = b.gast!.blir;
    kor(s, 40);
    const bort = !s.people.some(q => q.id === bid || q.id === b.id) && (s.stat?.framlingNej ?? 0) >= 1 && inst().some((v, i) => v < i1[i]) && !s.people.some(q => q.name === bnamn && q.gast);
    for (const c of SIM.klanerOf(s)) c.inst = -80;
    const nej0 = s.stat?.framlingNej, fientlig = SIM.framling(s) === undefined && s.stat?.framlingNej === nej0;
    for (const c of SIM.klanerOf(s)) c.inst = 20;
    let ja = 0, nej = 0;
    for (let i = 0; i < 40; i++) { const q = SIM.framling(s); if (!q) continue; if (SIM.framlingBeslut(s, q)) ja++; else nej++; }
    return [
      [`främlingen kommer gående som en gäst från kanten av kartan (${namn}, ${Math.round(Math.hypot(start.x - eld.x, start.y - eld.y))} rutor från elden)`, somGast],
      [`hen pratar med ledaren och stannar som bybo, samma person (${fas.join(' → ')}, från ${k?.namn})`, stannar],
      [`hen kan det ingen i byn kunde (${ny.namn}) och kraven under det`, kan],
      ['klanen blir vänligare när byn tar emot hen', vanligare],
      ['visar byn bort hen går hen igen, och klanen blir mindre vänlig', bort],
      ['en fientlig klan skickar ingen', fientlig],
      [`byn avgör själv: av 40 främlingar fick ${ja} stanna och ${nej} visades bort`, ja > 0 && nej > 0],
    ];
  },
};

SCENARIER.samtalpar = {
  lang: true,
  text: 'De som pratar står bredvid varandra (steg 4.5.6.7 och 10.2.16, samtalMed i samtal.ts): ingen samtalar ensam, samtalet sker där de står nära utan vägg emellan och tar slut när någon går för långt bort, och den som gör något tyst pratar inte: den som väljer att samtala går fram till någon som gör något socialt och ställer sig ungefär en ruta från hen, samtalar med hen under samtalet, och när det är slut går de ifrån varandra ett par rutor innan de gör något annat. Den som arbetar och pratar (tvinnar, vaktar) flyttar sig inte.',
  kor: () => {
    let par = 0, nara = 0, medSamma = 0, samtalMedPar = 0, flyttad = 0, arbeteFore = 0;
    let bredvid = 0, isar = 0, forLangt = 0, ensam = 0, evN = 0, langtIsar = 0, vagg = 0, tyst = 0;
    const flyttAkt: Record<string, number> = {};
    for (const seed of [3, 8, 11]) {
      const s = createState(seed, START);
      for (let i = 0; i < 4 * 24 * 3600 / BEAT; i++) {
        const fore = new Map(living(s).filter(p => p.task?.phase === 'do' && p.task.act !== 'samtal' && isSocial(p)).map(p => [p.id, { x: p.x, y: p.y, act: p.task!.act, task: p.task }]));
        const ev: TalkEvent[] = [];
        // varje samtal prövas där de två står just när det sker (push), inte där de står när slaget är slut: en bybo kan gå vidare efter samtalet i samma slag
        ev.push = (...nya) => {
          for (const e of nya) {
            const a = byId(s, e.a), b = byId(s, e.b);
            if (!a || !b) continue;
            evN++;
            if (Math.hypot(a.x - b.x, a.y - b.y) >= SIM.SAMTAL.radie) langtIsar++;
            if (SIM.vaggMellan(s, a, b)) vagg++;
          }
          return Array.prototype.push.apply(ev, nya);
        };
        for (let k = 0; k < BEAT / SIM.BEAT; k++) {
          const n0 = ev.length; step(s, SIM.BEAT, ev);
          for (const e of ev.slice(n0)) {
            const a = byId(s, e.a), b = byId(s, e.b);
            if (!a || !b || e.t !== s.now) continue;
            if ([a, b].some(q => q.task && SIM.ACTS[q.task.act].tyst)) tyst++;
          }
        }
        for (const p of living(s)) {
          const f = fore.get(p.id);
          // samma uppgift (en ny av samma slag kan ha börjat och nåtts i samma steg)
          if (f && p.task && p.task === f.task && p.task.phase === 'do' && (ACTS[f.act].hantverk || ACTS[f.act].arbete)) { arbeteFore++; if (Math.hypot(p.x - f.x, p.y - f.y) > 0.01 && !ACTS[f.act].vandra) { flyttad++; flyttAkt[f.act] = (flyttAkt[f.act] ?? 0) + 1; } }
          const t = p.task, q = t?.med !== undefined ? byId(s, t.med) : undefined;
          if (t?.act !== 'samtal' || t.phase !== 'do' || !q || !isSocial(q) || q.task!.act === 'samtal' && q.task!.med !== p.id) continue; // (den andra kan ha gått vidare)
          par++;
          if (Math.hypot(p.x - q.x, p.y - q.y) < 1.6) nara++;;
        }
        for (const e of ev) {
          const a = byId(s, e.a); if (a?.task?.med !== undefined) { samtalMedPar++; if (a.task.med === e.b) medSamma++; }
        }
      }
      bredvid += s.stat?.['samtal bredvid'] ?? 0; isar += s.stat?.['samtal isar'] ?? 0; forLangt += s.stat?.['samtal for langt'] ?? 0; ensam += s.stat?.['samtal ensam'] ?? 0;
    }
    return [
      [`den som samtalar går fram till någon (${bredvid} gånger i tre byar under fyra dygn, fyra år i spelet)`, bredvid > 50],
      [`och står ungefär en ruta från hen (${nara} av ${par} prov närmare än 1,6 rutor)`, par > 100 && nara >= par * 0.9],
      [`och samtalar med den hen står bredvid (${medSamma} av ${samtalMedPar} samtal)`, samtalMedPar > 50 && medSamma >= samtalMedPar * 0.9],
      [`efter samtalet går de ifrån varandra (${isar} gånger)`, isar > 20],
      [`samtalen sker där de står nära (${langtIsar} av ${evN} samtal längre isär än ${SIM.SAMTAL.radie} rutor) och aldrig genom en hel vägg (${vagg})`, evN > 10 && langtIsar === 0 && vagg === 0],
      [`den som gör något tyst (arbete vid en station, ritualen, striden) pratar inte (${tyst} samtal)`, tyst === 0],
      [`samtalet tar slut när den andra går för långt bort (${forLangt} gånger) eller när ingen funnits att prata med (${ensam} gånger)`, forLangt + ensam > 0],
      [`den som arbetar och pratar flyttar sig inte (${flyttad} av ${arbeteFore} slag: ${JSON.stringify(flyttAkt)})`, flyttad <= arbeteFore * 0.02],
    ];
  },
};

SCENARIER.berattare = {
  lang: true,
  text: 'Att berätta är att berätta för någon (granskaren efter 16.3, raden beratta i FRITID och tilltal i ACTS): vikten gångras med hur stor del av dem vid elden som lyssnar, så att ingen väljer att berätta utan lyssnare och tre inte berättar samtidigt för ingen, och den som berättar och inte längre har någon som hör slutar efter SAMTAL.ensamSek, som i samtalet',
  kor: () => {
    let prov = 0, medLyssnare = 0, ensamKvar = 0, bara = 0;
    for (const seed of [3, 8]) {
      // hur länge varje berättelse har varit utan någon som hör räknas i korta steg (tio sekunder, fem slag), så att den som fick en
      // lyssnare en stund mellan två prov inte räknas som ensam hela tiden; proven om lyssnarna görs var femte minut som förut
      const s = createState(seed, START), ensam = new Map<object, number>(), kort = 10;
      for (let i = 0; i < 4 * 24 * 3600 / kort; i++) {
        step(s, kort);
        const ber = living(s).filter(p => p.task?.act === 'beratta' && p.task.phase === 'do');
        for (const p of ber) {
          const hor = living(s).filter(q => q !== p && SIM.kanPrata(s, q) && SIM.horHar(s, p, q));
          const e = hor.length ? 0 : (ensam.get(p.task!) ?? 0) + kort; ensam.set(p.task!, e);
          if (e > SIM.SAMTAL.ensamSek + kort) ensamKvar++;
          if ((i + 1) % (BEAT / kort)) continue;
          prov++;
          if (hor.some(q => q.task!.act !== 'beratta')) medLyssnare++;
          if (hor.length && hor.every(q => q.task!.act === 'beratta')) bara++;
        }
      }
    }
    return [
      [`de som berättar har någon som lyssnar (${medLyssnare} av ${prov} prov under fyra dygn i två byar, fyra år i spelet)`, prov > 20 && medLyssnare >= prov * 0.8],
      [`ingen berättar ensam längre än SAMTAL.ensamSek (${ensamKvar} gånger ensam längre, räknat var tionde sekund)`, ensamKvar === 0],
      [`berättare berättar sällan bara för varandra (${bara} av ${prov})`, bara <= prov * 0.1],
    ];
  },
};

SCENARIER.sorg = {
  text: 'Steg 9.2.33: sorgen i stadier. När någon nära dör kommer först förlusten ("Förlorade sin partner") med stor tyngd i några dygn, sedan "Sörjer" med mindre tyngd och sist "Saknar", svagt och länge',
  kor: () => {
    const s = createState(4, START);
    const a = nyInvanare(s, 'k', 30), b = nyInvanare(s, 'm', 32);
    a.partner = b.id; b.partner = a.id;
    SIM.die(s, b, 'olycka');
    const tanke = () => a.thoughts.filter(t => t.until > s.now && t.text.includes(b.name)).map(t => `${t.text} (${t.v.toFixed(2)})`);
    const t1 = tanke().join(', ');
    const v1 = a.thoughts.find(t => t.text.startsWith('Förlorade'))?.v ?? 0;
    s.now += (SIM.LIV.forlustDygn + 0.1) * DAY; SIM.sorgTimme(s);
    const t2 = tanke().join(', '), v2 = a.thoughts.find(t => t.text.startsWith('Sörjer'))?.v ?? 0;
    s.now += 3 * DAY; SIM.sorgTimme(s);
    const t3 = tanke().join(', '), v3 = a.thoughts.find(t => t.text.startsWith('Saknar'))?.v ?? 0;
    return [
      [`först förlusten: ${t1}`, /^Förlorade sin (man|hustru|kvinna)/.test(t1) && !/Sörjer/.test(t1)],
      [`sedan sorgen, med mindre tyngd: ${t2}`, /Sörjer/.test(t2) && !/Förlorade/.test(t2) && Math.abs(v2) < Math.abs(v1)],
      [`sist saknaden, svagast: ${t3}`, /Saknar/.test(t3) && Math.abs(v3) < Math.abs(v2)],
    ];
  },
};

SCENARIER.personlogg = {
  lang: true,
  text: 'Personens händelser (steg 9.2.107–9.2.108, personlogg.ts): en skada, en ny kunskap och en död hamnar hos rätt person, de som stod den döda nära får en rad, ett dygn av vanligt arbete skriver inget om vardagen, det som händer samma dygn blir en rad, och personligheten färgar texten',
  kor: () => {
    const s = createState(3, START);
    kor(s, 6);
    const folk = living(s);
    for (const p of folk) p.hand = undefined;
    kor(s, 24); // ett dygn av vardagsarbete
    const a = living(s)[0]; // en som lever efter dygnet (den som dött får inga rader)
    const rader = folk.flatMap(p => p.hand ?? []), mest = Math.max(...folk.map(p => p.hand?.length ?? 0));
    const vardagRad = rader.filter(r => !(r[1] in SIM.PERSONLOGG) || /^(Samlade|Högg|Bar|Hämtade|Fiskade|Åt|Drack|Sov|Pratade|Gick)/.test(r[2])).length;
    // v548e: bara matcher som betydde något ger en rad, hos vinnarna och, i en tävling, förlorarna
    const matchRad = rader.filter(r => r[1] === 'match').length, nyaM = (s.matcher ?? []).filter(mm => mm.slut > s.now - 24 * HOUR && mm.vinnare !== undefined);
    const matchFar = nyaM.reduce((n, mm) => n + (mm.pris ? mm.spelare.length : mm.vinnLag !== undefined ? mm.spelare.filter(q => q.l === mm.vinnLag).length : 1), 0);
    const skador = (q: Person) => q.hand?.filter(r => r[1] === 'skada').length ?? 0, skFore = new Map(living(s).map(q => [q, skador(q)])); // en annan kan ha skadats under dygnet (en björn)
    SIM.skada(s, a, 'armV', 'skarsar', 0.6, 'olycka', 'när hen högg ved');
    const nara = SIM.naraAv(s, a), ovriga = living(s).filter(q => q !== a && !nara.includes(q));
    const t = SIM.TEKNIK.find(x => !SIM.knows(a, x.id) && x.krav.every(k => SIM.knows(a, k)))!;
    SIM.learn(s, a, t);
    const fore = new Map(living(s).map(q => [q, q.hand?.length ?? 0]));
    SIM.die(s, a, 'olycka');
    const har = (p: Person, k: string) => !!p.hand?.some(r => r[1] === k);
    const k107 = [!living(s).some(q => q !== a && skador(q) > skFore.get(q)!), nara.length > 0 && nara.every(q => (q.hand?.length ?? 0) > fore.get(q)! && har(q, 'nara')), ovriga.every(q => (q.hand?.length ?? 0) === fore.get(q))];
    // 9.2.108: tre lärdomar samma dygn blir en rad, och en orolig och en modig person skriver olika om samma skada
    const b = living(s)[0]; b.hand = []; const fore108 = SIM.personRader(s, b).length; // utan dygnets egna lärdomar, som annars blir en del av raden
    for (const x of ['Kom på A.', 'Kom på B.', 'Kom på C.']) SIM.personHand(s, b, 'lart', x);
    const ihop = SIM.personRader(s, b);
    const o = living(s)[1], m = living(s)[2], till: string[] = [];
    for (const [q, mod] of [[o, 3], [m, 18]] as const) { q.pot.mod = mod; q.hand = []; SIM.personHand(s, q, 'skada', 'Fick ett sår i armen.'); till.push(SIM.personRader(s, q)[0].text); }
    return [
      ['ett dygn ger bara rader av slagen i registret, inga om vardagsarbetet (' + rader.length + ' rader, ' + vardagRad + ' om vardagen)', vardagRad === 0],
      ['ett dygn ger få rader hos varje person (högst ' + mest + ')', mest <= 18],
      ['matcherna ger bara rader hos vinnarna och tävlingarnas spelare (' + matchRad + ' rader, högst ' + matchFar + ' efter ' + nyaM.length + ' matcher)', matchRad <= matchFar], // de första dygnen kommer byn på många tekniker om dagen (och sedan steg 10.2.35 bär någon vatten åt de små barnen)
      ['skadan står hos den skadade', har(a, 'skada')],
      ['den nya kunskapen står hos den som lärde sig', har(a, 'lart')],
      ['ingen annan fick skadan', k107[0]],
      ['de som stod den döda nära fick en rad om döden (' + nara.length + ')', k107[1]],
      ['de andra fick ingen rad om döden', k107[2]],
      ['tre händelser av samma slag samma dygn blir en rad (' + (ihop[0]?.text ?? '') + ')', ihop.length === fore108 + 1 && ihop[0].alla.length === 3],
      ['en orolig och en modig skriver olika om samma skada (' + till.join(' | ') + ')', till[0] !== till[1] && till.every(x => x.startsWith('Fick ett sår i armen.'))],
    ];
  },
};

SCENARIER.klockan = {
  text: 'Klockan och slagen (steg 10.2.14): hela byn stegas tillsammans i korta slag (KLOCKA.slag). Två som går mot varandra från var sitt håll ser varandra innan de möts och möts ungefär mitt på vägen, där de faktiskt är, i stället för att hoppa förbi varandra i ett långt slag. När alla sover blir slagen längre',
  kor: () => {
    const s = createState(5, START); klockan(s, 12); // på dagen, när ingen går till vakten
    const [a, b] = living(s).filter(q => SIM.ageOf(q, s.now) >= 16);
    const eld = SIM.eldPlats(s), A = SIM.freeNear(s, eld.x - 14, eld.y + 5), B = SIM.freeNear(s, eld.x + 14, eld.y + 5);
    for (const [p, fran, till] of [[a, A, B], [b, B, A]] as const) {
      p.x = fran.x; p.y = fran.y; p.toa = 1; p.hunger = 1; p.torst = 1; p.rest = 1;
      p.task = { act: 'promenad', phase: 'go', tx: till.x, ty: till.y, until: s.now + HOUR, carry: 0, dark: !SIM.isLight(s.now), why: 'prov' }; // (dark: promenaden är en dygnshandling, och utan den väljer de om genast)
    }
    const mitt = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    let minD = Infinity, motesPlats = mitt, sag = false;
    for (let i = 0; i < 40; i++) {
      const fore = Math.hypot(a.x - b.x, a.y - b.y);
      step(s, SIM.KLOCKA.slag);
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < SIM.KLOCKA.sikt && d < fore) sag = true; // inom synhåll medan de fortfarande närmar sig
      if (d < minD) { minD = d; motesPlats = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    }
    const fran = Math.hypot(motesPlats.x - mitt.x, motesPlats.y - mitt.y);
    // natten: när alla sover blir slaget längre
    const n = createState(5, START);
    for (const p of living(n)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: n.now + 4 * HOUR, carry: 0, why: 'prov' };
    const natt = SIM.nastaSteg(n);
    return [
      ['de ser varandra (inom synhåll) medan de går mot varandra', sag],
      [`och möts: som närmast ${minD.toFixed(1)} rutor i slutet av ett slag om ${SIM.KLOCKA.slag} s (högst så långt en av dem går på ett slag)`, minD <= SIM.GANG.fart * SIM.KLOCKA.slag],
      [`ungefär mitt på vägen (${fran.toFixed(1)} rutor från mitten)`, fran < 4],
      [`när alla sover blir slaget längre (${natt} s)`, natt > SIM.KLOCKA.slag],
    ];
  },
};

SCENARIER.slaglangd = {
  lang: true,
  text: 'Allt räknas per tid (steg 10.2.15): de sparade testbyarna körs tre timmar i spelet med slag om 4, 2 och 1 sekund, och ingen händelse (byns statistik) blir mer än tre gånger så vanlig med 1 sekund som med 2 och vanligare åt samma håll från 4 till 2 sekunder, så att slagets längd kan ändras utan att byn blir en annan',
  kor: () => {
    // två slaglängder ger två förlopp, och en enda person som väljer ett annat arbete kan ge en stor skillnad (veden efter v513:
    // 111, 120, 475 och 107 med slag om 4, 2, 1 och 0,5 s). Det som räknas per anrop blir vanligare för varje halvering av slaget
    const s4 = SLAGLANGD.korMedNu(3, 4), a = SLAGLANGD.korMedNu(3, 2), b = SLAGLANGD.korMedNu(3, 1);
    const d = SLAGLANGD.skillnader(a, b, 50, 3).filter(x => { const y = s4.sum[x.namn] ?? 0; return x.b > x.a ? x.a > y * 1.5 : y > x.a * 1.5; });
    return [[`händelser som skiljer sig mer än tre gånger med 2 och 1 s (minst 50 gånger), åt samma håll i de flesta byar och från 4 till 2 s: ${d.map(x => `${x.namn} ${Math.round(s4.sum[x.namn] ?? 0)}/${Math.round(x.a)}/${Math.round(x.b)}`).join(', ') || 'inga'}`, d.length === 0]];
  },
};

SCENARIER.faran = {
  text: 'Faran räknas från att ett hot kan nå någon (steg 10.2.18): rövarna, vargarna, björnen och branden har var sin rad i FAROR, och faran gäller när ett hot och en bybo kan nå varandra under ett slag, plus synhållet (kanNa i klocka.ts). Ett rövargäng som går mot byn kommer aldrig inom synhåll innan de korta stegen börjat, och vargar och en björn långt bort ger ingen fara men nära gör de det',
  kor: () => {
    // rövarna går in från kanten mot byn, slag för slag
    const s = createState(4, START);
    SIM.skickaRovare(s, SIM.ROVARFLOCK.liten);
    let inom = false, utanKorta = 0, slag = 0;
    const narmast = () => { let d = Infinity; for (const f of [s.rovare, ...(s.rovareFler ?? [])]) if (f) for (const r of SIM.rovarna(s, f)) for (const q of living(s)) d = Math.min(d, Math.hypot(q.x - r.x, q.y - r.y)); return d; };
    for (; slag < 6000 && !inom && s.rovare; slag++) {
      if (narmast() < SIM.KLOCKA.faraSyn) { inom = true; if (SIM.nastaSteg(s) !== SIM.STRID.kortSteg) utanKorta++; }
      step(s, SIM.nastaSteg(s));
    }
    // vargarna och björnen: långt bort ingen fara, inom synhåll fara
    const fara = (stall: (x: State, q: Person, d: number) => void, d: number) => {
      const x = createState(4, START), q = living(x).find(p => SIM.ageOf(p, x.now) >= 16)!;
      for (const p of living(x)) if (p !== q) p.died = x.now; // en bybo, så att avståndet är till hen
      for (const p of living(x)) { p.task = { act: 'samla', phase: 'do', tx: p.x, ty: p.y, until: x.now + HOUR, carry: 0, why: 'prov' }; }
      stall(x, q, d);
      return SIM.faraNara(x);
    };
    const varg = (x: State, q: Person, d: number) => { x.vargar = [{ id: x.vargNr = 1, vargar: [10_000_008, 10_000_009], x: q.x + d, y: q.y, mx: q.x + d, my: q.y, gar: x.now + 48 * HOUR, hunger: 0.3, gor: 'stryker' } as SIM.Vargflock]; };
    const bjorn = (x: State, q: Person, d: number) => { x.bjornUndan = { fran: x.now, till: x.now + 3 * HOUR, x0: q.x + d, y0: q.y, x1: q.x + d, y1: q.y }; };
    const vL = fara(varg, 40), vN = fara(varg, SIM.KLOCKA.faraSyn - 2), bL = fara(bjorn, 40), bN = fara(bjorn, SIM.KLOCKA.faraSyn - 2);
    return [
      [`rövarna kom inom synhåll (${SIM.KLOCKA.faraSyn} rutor) efter ${slag} slag`, inom],
      [`och de korta stegen hade börjat innan dess (${utanKorta} gånger inom synhåll utan dem)`, inom && utanKorta === 0],
      [`vargarna 40 rutor bort är ingen fara (${vL}), inom synhåll är de det (${vN})`, !vL && vN],
      [`björnen 40 rutor bort är ingen fara (${bL}), inom synhåll är den det (${bN})`, !bL && bN],
    ];
  },
};

SCENARIER.rovarinne = {
  text: 'Rövarna kommer in i bild (steg 10.2.23): från testknappen går gänget in från kartans kant steg för steg mot rastplatsen, och bilden visar dem gå hela vägen (rovarPlats) i stället för att stå i kanten',
  kor: () => {
    const s = rovarBy();
    const ok = SIM.skickaRovare(s, 3).ok, f = s.rovare!, t0 = s.now;
    const start = SIM.rovarna(s, f).map(r => ({ x: r.x!, y: r.y! }));
    let narmare = 0, prov = 0;
    let fore = start.map(() => 0);
    for (let i = 0; i < 6 && f.gor === 'kommer'; i++) {
      step(s, 10);
      const nu = SIM.rovarna(s, f).map((r, j) => Math.hypot(r.x! - start[j].x, r.y! - start[j].y));
      nu.forEach((d, j) => { prov++; if (d > fore[j] + 1) narmare++; });
      fore = nu;
    }
    // bilden: var de syns mitt i det senaste slaget är inte där de började
    const syns = SIM.rovarna(s, f).map((r, j) => Math.hypot(SIM.rovarPlats(r, s.now - 1000).x - start[j].x, SIM.rovarPlats(r, s.now - 1000).y - start[j].y));
    return [
      [`gänget kom från kanten (${ok})`, ok],
      [`och går in mot rastplatsen: längre från kanten i ${narmare} av ${prov} prov om tio sekunder`, prov > 0 && narmare >= prov * 0.7],
      [`bilden visar dem på väg (${syns.map(d => d.toFixed(0)).join(', ')} rutor från kanten efter ${Math.round((s.now - t0) / 1000)} s)`, syns.every(d => d > 5)],
    ];
  },
};

SCENARIER.rovarrast = {
  text: 'Livet på rastplatsen (steg 10.2.24): rövarna sprider ut sig, vilar, går omkring och pratar med varandra i samma samtalssystem som byn, med pratbubbla, och var och en har sin egen handling (panelen visar den)',
  kor: () => {
    // fyra byar: hur ofta tre rövare gör olika saker skiljer sig mycket mellan gängen (de tre kan prata med varandra hela rasten)
    const handlingar = new Set<string>(), olika = { ja: 0, prov: 0 };
    let prat = 0, rastTid = Infinity, isar = 0;
    for (const by of [4, 5, 6, 7]) {
    const s = createState(by, START); for (let i = 0; i < 12; i++) step(s, 300);
    SIM.rovarnaKommer(s, 3);
    const f = s.rovare!, ids = new Set(f.folk);
    let rast = 0;
    for (let i = 0; i < 120 && !f.anfaller; i++) {
      const ev: TalkEvent[] = [];
      step(s, 30, ev);
      prat += ev.filter(e => ids.has(e.a) && ids.has(e.b)).length;
      if (!f.vantat) continue;
      if (!rast) f.till = s.now + 20 * SIM.MIN; // en längre vila än vanligt (steg B.27)
      rast += 30;
      const fo = SIM.rovarna(s, f), gor = fo.map(r => r.gast!.gor ?? '');
      gor.forEach(g => handlingar.add(g));
      olika.prov++; if (new Set(gor).size > 1) olika.ja++;
      const par = fo.flatMap((a, j) => fo.slice(j + 1).map(b => Math.hypot(a.x! - b.x!, a.y! - b.y!))), d = par.reduce((x, y) => x + y, 0) / Math.max(1, par.length);
      if (d > 0.7) isar++; // inte på samma punkt (de som pratar står nära varandra, steg 10.2.94)
    }
    rastTid = Math.min(rastTid, rast);
    }
    return [
      [`gängen rastade minst ${Math.round(rastTid / 60)} minuter`, rastTid >= 600],
      [`och gjorde ${[...handlingar].join(', ')}`, handlingar.has('rasta') && handlingar.has('prata')], // gå omkring gör de bara ibland (steg 10.2.94)
      [`de pratade med varandra med pratbubbla (${prat} samtal)`, prat > 0],
      [`var och en gör sitt (olika handlingar i ${olika.ja} av ${olika.prov} prov) och de står utspridda (${isar} prov)`, olika.ja > olika.prov * 0.2 && isar > olika.prov * 0.3],
    ];
  },
};

SCENARIER.rovarbredvid = {
  text: 'Rövarna går som människor, utan ledare (steg 10.2.25): gänget på väg mot byn går bredvid varandra, var och en sin väg och lite olika fort, inte i samma rutor på en rad; ingen i gänget leder, och flockens plats är mitten av gänget',
  kor: () => {
    const s = rovarBy();
    SIM.skickaRovare(s, 4);
    const f = s.rovare!;
    let prov = 0, sammaRuta = 0, mitt = 0;
    // var annan sekund tills gänget är framme vid rastplatsen (den kan ligga en kort bit in från kartans kant)
    for (let i = 0; i < 40 && f.gor === 'kommer'; i++) {
      step(s, 2);
      const fo = SIM.rovarna(s, f), rutor = fo.map(r => Math.floor(r.x!) + ',' + Math.floor(r.y!));
      prov++; if (new Set(rutor).size < rutor.length) sammaRuta++;
      const mx = fo.reduce((a, r) => a + r.x!, 0) / fo.length, my = fo.reduce((a, r) => a + r.y!, 0) / fo.length;
      if (Math.hypot(mx - f.x, my - f.y) < 0.01) mitt++;
    }
    return [
      [`gänget går bredvid varandra: två i samma ruta i ${sammaRuta} av ${prov} prov`, prov > 5 && sammaRuta <= prov * 0.3],
      [`flockens plats är mitten av gänget (${mitt} av ${prov})`, mitt >= prov - 1],
    ];
  },
};

SCENARIER.rovarmotet = {
  text: 'Mötet på vägen (steg 10.2.26): en kolonist på promenad längs vägen när gänget går mot byn. Rövarna väljer med poäng att slå, hota, ta det hen bär eller gå förbi, och kolonisten ser dem, varnar och går undan eller slåss; ingen går rakt igenom en fiende',
  kor: () => {
    const s = rovarBy();
    SIM.skickaRovare(s, 4);
    const f = s.rovare!, fo = SIM.rovarna(s, f);
    const e = SIM.eldPlats(s), mx = (fo[0].x! + e.x) / 2, my = (fo[0].y! + e.y) / 2;
    const k = living(s).find(q => SIM.ageOf(q, s.now) >= 18)!, plats = SIM.freeNear(s, Math.round(mx), Math.round(my));
    k.x = plats.x + 0.5; k.y = plats.y + 0.5; Object.assign(k, { hunger: 0.9, torst: 0.9, toa: 0.9, rest: 0.9 });
    k.task = { act: 'promenad', phase: 'do', tx: k.x, ty: k.y, until: s.now + HOUR, carry: 0, why: 'prov' };
    const val = new Set<string>(), kolonist = new Set<string>();
    let igenom = 0;
    for (let i = 0; i < 300 && f.folk.length; i++) {
      step(s, 2);
      for (const r of SIM.rovarna(s, f)) { val.add(r.gast!.gor ?? ''); if (SIM.alive(k) && k.task?.act !== 'strid' && r.gast!.gor !== 'sla' && Math.hypot(r.x! - k.x, r.y! - k.y) < 0.3) igenom++; }
      if (k.task) kolonist.add(k.task.act);
    }
    const svar = [...kolonist].filter(a => a !== 'promenad');
    return [
      [`rövarna valde ${[...val].join(', ')}`, val.has('motMalet')],
      [`kolonisten såg dem och gjorde ${svar.join(', ') || 'inget'}`, svar.length > 0],
      [`ingen gick rakt igenom en fiende (${igenom} gånger närmare än 0,3 rutor utanför striden)`, igenom === 0],
    ];
  },
};

SCENARIER.rovarmote = {
  text: 'Försvararna går dit rövarna är på väg (steg 10.2.27 och B.5): de som ska slåss ställer sig mellan gänget och det gänget är ute efter, också en lagerplats i byns utkant, och väntar där, och striden börjar där de möts',
  kor: () => {
    const s = rovarBy();
    SIM.skickaRovare(s, 2); // två: en ensam vänder ibland när de som väntar är fler och vågar slåss, och då finns inget möte att pröva
    for (const p of living(s)) if (SIM.vuxenKan(s, p)) p.pot = { ...p.pot, mod: 16, styrka: 14 }; // de vågar: annars gömmer de sig ibland, och då finns inget möte att pröva
    const f = s.rovare!, hem = SIM.malet(s);
    let gick = 0, strid: { x: number; y: number } | undefined;
    for (let i = 0; i < 600 && f.folk.length && !strid; i++) {
      step(s, 2);
      for (const q of living(s)) if (q.task?.act === 'forsvar' && /mellan rövarna/.test(q.task.why ?? '')) gick++;
      const g = SIM.flockStrid(s, f); if (g) { const k = g.st.kampar[0]; strid = { x: k.x, y: k.y }; }
    }
    const fran = strid ? Math.hypot(strid.x - hem.x, strid.y - hem.y) : -1;
    return [
      [`försvararna ställde sig mellan rövarna och målet (${gick} gånger)`, gick > 0],
      [`striden började där de möttes, ${fran.toFixed(0)} rutor från huvudförrådet`, !!strid],
    ];
  },
};

SCENARIER.plundring = {
  text: 'Plundringen syns (steg 10.2.28): gänget tar saker ur en lagerplats tills var och en bär så mycket hen orkar (vikten i SAKER), och går sedan hem med bördan, som syns på figuren och i panelen',
  kor: () => {
    const s = rovarBy();
    SIM.setAmount(s, 'ved', 60); SIM.setAmount(s, 'flinta', 10);
    SIM.skickaRovare(s, 3);
    const f = s.rovare!, ids = [...f.folk];
    // byborna sover tungt (ingen står emot): provet gäller plundringen
    const sover = () => { for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: 'prov' }; };
    let bar = 0, hem = 0, maxLast = 0;
    for (let i = 0; i < 900; i++) {
      sover(); step(s, 2);
      for (const id of ids) {
        const r = s.people.find(q => q.id === id); if (!r?.gast) continue;
        const last = Object.entries(r.gast.bar ?? {}).reduce((a, [k, n]) => a + SIM.viktOf(k) * n, 0);
        maxLast = Math.max(maxLast, last);
        if (last > 0) bar++;
        if (last > 0 && r.gast.gor === 'baraHem') hem++;
      }
      if (!s.rovare) break;
    }
    return [
      [`rövarna tog saker och bar dem (största bördan ${maxLast.toFixed(0)} av ${SIM.ROVARE.bar} i vikt)`, maxLast > SIM.ROVARE.bar * 0.5],
      [`och gick hem med bördan (${hem} prov)`, hem > 0],
    ];
  },
};

SCENARIER.rovargrav = {
  text: 'Steg 13.1.5: rövarna plundrar gravar. Graven är en plats bland de andra som rövarna väljer mellan efter värdet, som förrådet: de tar svärdet ur en rik grav och lämnar en fattig, och plundringen står i notisen och krönikan',
  kor: () => {
    const s = rovarBy();
    s.stackar = []; s.ting = (s.ting ?? []).filter(t => t.bar !== undefined || t.hos !== undefined);
    const p0 = living(s)[0], fx = Math.floor(p0.x), fy = Math.floor(p0.y);
    const rik = { x: fx + 4, y: fy, t: s.now, vem: 9001, namn: 'Rik', stil: 'jord', saker: [{ k: 'svard', n: 1, c: 1, t: s.now }] } as SIM.Grav;
    const fattig = { x: fx - 2, y: fy, t: s.now, vem: 9002, namn: 'Fattig', stil: 'jord', saker: [{ k: 'rolleka', n: 1, c: 1, t: s.now }] } as SIM.Grav;
    s.gravar = [rik, fattig];
    SIM.skickaRovare(s, 2);
    const f = s.rovare!;
    const sover = () => { for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: 'prov' }; };
    for (let i = 0; i < 1500 && s.rovare; i++) { sover(); step(s, 2); }
    const notis = (s.notiser?.lista ?? []).some(n => /ur gravarna/.test(JSON.stringify(n))), krona = (s.hist?.kronika ?? []).some(x => x[2] === 'k_rovare' && JSON.stringify(x).includes('gravarna'));
    return [
      [`rövarna tog svärdet ur den rika graven (${JSON.stringify(f.gravTagit ?? {})}, värde ${SIM.grundvarde('svard')} mot ${SIM.grundvarde('rolleka')})`, (f.gravTagit?.svard ?? 0) === 1 && !rik.saker?.some(a => a.k === 'svard')],
      ['och lämnade den fattiga', !!fattig.saker?.some(a => a.k === 'rolleka')],
      ['plundringen står i notisen och krönikan', notis && krona],
    ];
  },
};
SCENARIER.rovardjur = {
  text: 'Rövare mot djur på kartan (steg 10.2.29): en björn på rövarnas väg ger en strid på kartan som rövarna reagerar på, var och en med sitt eget val (slåss eller fly), utan tärningskast vid sidan av kartan',
  kor: () => {
    const s = rovarBy();
    SIM.skickaRovare(s, 3);
    const f = s.rovare!, ids = new Set(f.folk);
    step(s, 20);
    const r0 = SIM.rovarna(s, f)[0];
    s.bjornUndan = { fran: s.now - 2 * HOUR, till: s.now + HOUR, x0: r0.x! + 6, y0: r0.y!, x1: r0.x! + 6, y1: r0.y! };
    let strid = false, med = 0, lagen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      step(s, 1);
      for (const g of SIM.kartStrider(s)) if (g.efter?.typ === 'bjorn') {
        strid = true;
        const ks = g.st.kampar.filter(k => k.pid !== undefined && ids.has(k.pid));
        med = Math.max(med, ks.length); for (const k of ks) lagen.add(k.lage);
      }
    }
    return [
      [`björnen och rövarna slogs på kartan (${strid ? 'ja' : 'nej'}, ${med} rövare med)`, strid && med > 0],
      [`rövarna reagerade var för sig i striden (${[...lagen].join(', ')})`, lagen.size > 0],
    ];
  },
};

SCENARIER.anfallet = {
  lang: true,
  text: 'Hela anfallet från testknappen till slutet (steg 10.2.31): gänget syns komma, rör sig och pratar på rastplatsen, någon ser dem och varnar, försvararna gör sig redo och möter dem, striden eller plundringen syns, och gänget går hem eller dör. Gänget rör sig i minst nio av tio prov på väg in och på väg hem, och den som står still i striden når sin motståndare med vapnet hen har i minst nio av tio prov (Björns ja på kortet b16-3-anfallet), räknat i alla nio anfallen ihop och utan den som är mitt i ett hugg. I åtta slumpföljder av samma anfall gäller samma krav för dem alla ihop, så att det alltid finns något att mäta också när hela gänget dör eller ger upp direkt, och ingen står still utom räckhåll för sin motståndare i mer än en minut (steg 16.3.477)',
  kor: () => {
    const s = rovarBy(2), bas = SIM.cloneState(s);
    for (const p of living(s)) if (!p.gast && ageOf(p, s.now) >= SIM.ALDER.vuxen) SIM.addTool(s, 'flintspjut', p); // byn har vapen: obeväpnade väger sig svagare än gänget och gömmer sig, och här prövas försvaret
    // två rövare: byn har fyra vuxna, och mot fyra rövare (stridsvärde runt 9 var mot byns 2–6) är gänget en övermakt och byn gömmer sig (steg B.32)
    const ok = SIM.skickaRovare(s, 2).ok, f = s.rovare!;
    const st = (k: string) => (s.stat?.[k] as number | undefined) ?? 0, fore = { ...s.stat };
    const ny = (k: string) => st(k) - ((fore[k] as number | undefined) ?? 0);
    // ett prov varannan sekund: hur långt var och en gått sedan förra provet. På väg in och på väg hem ska gänget röra sig; på
    // rastplatsen, vid förrådet och i striden får det stå, men den som står still i striden ska nå den hen slåss mot
    const PROV = 2, RORT = 0.5;
    const nar = (k: SIM.Kampe) => { const v: { rack: number; kast?: { rack: number } } = SIM.VAPEN[k.vapen]; return Math.max(v.rack, k.skott ? v.kast?.rack ?? 0 : 0); }; // vapnets räckvidd, kastets så länge hen har något att kasta
    // (samma mätning i anfallet här och i de åtta slumpföljderna nedan; prova svarar om det blev ett prov)
    const matare = (s: State, f: SIM.Rovarflock) => {
      const vag = { in: { prov: 0, rorde: 0 }, hem: { prov: 0, rorde: 0 } }, still = { prov: 0, nara: 0, langst: 0 }, slass = { prov: 0, nara: 0 }; // slass: utan den som håller sig undan eller backar, och utan den som hugger just nu: hen står medan slaget tar sin tid, och då kan motståndaren ta ett steg bort (steg 16.3.556)
      // den som slåss på vägen (mot björnen) är i en strid och inte på väg: då får gänget stå, som i striden vid byn
      const slassNu = () => SIM.kartStrider(s).some(g => g.st.kampar.some(k => k.lage === 'strid' && k.pid !== undefined && SIM.rovarna(s, f).some(r => r.id === k.pid)));
      const vagAv = () => slassNu() ? undefined : f.gor === 'kommer' ? 'in' : f.gor === 'flyr' ? 'hem' : undefined;
      const platser = () => new Map(SIM.rovarna(s, f).map(r => [r.id, { x: r.x!, y: r.y! }]));
      let forra = platser(), forraVag = vagAv(), provT = s.now;
      const prova = () => {
        if (s.now - provT < PROV * 1000) return false;
        const nu = platser(), v = vagAv(), rort = (id: number) => { const a = forra.get(id), b = nu.get(id); return a && b ? Math.hypot(b.x - a.x, b.y - a.y) : Infinity; };
        if (v && v === forraVag && nu.size) { vag[v].prov++; if ([...nu.keys()].some(id => rort(id) > RORT)) vag[v].rorde++; } // hela provet på väg
        for (const { st: strid } of SIM.kartStrider(s)) for (const k of strid.kampar) {
          const mot = strid.kampar.find(q => q.id === k.mal);
          if (k.pid === undefined || !nu.has(k.pid) || k.lage !== 'strid' || mot?.lage !== 'strid' || rort(k.pid) > RORT) continue;
          const d = Math.hypot(mot.x - k.x, mot.y - k.y), nas = d <= nar(k) ? 1 : 0; still.prov++; still.nara += nas; still.langst = Math.max(still.langst, d); if (!k.hjalp && !k.backar && !((k.hugger ?? 0) > 0)) { slass.prov++; slass.nara += nas; }
        }
        forra = nu; forraVag = v; provT = s.now;
        return true;
      };
      return { vag, still, slass, prova };
    };
    const { vag, still, slass, prova } = matare(s, f), ganget = SIM.rovarna(s, f);
    let redo = 0;
    for (let i = 0; i < 3600 && s.rovare === f; i++) {
      step(s, SIM.nastaSteg(s));
      if (prova() && living(s).some(p => p.task?.act === 'forsvar' || p.task?.act === 'strid')) redo++;
    }
    // dog alla, eller flydde den som var kvar själv ur striden och bort från kartan, gick inget gäng hem
    const allaBorta = ganget.length === 2 && ganget.every(r => r.died !== undefined || r.gast?.gor === 'fly' && !s.people.includes(r));
    // samma anfall i åtta slumpföljder: hur länge någon som slåss stått utom räckhåll (vapnets, eller kastets för den som har något kvar att
    // kasta) för sin motståndare utan att röra sig. Bara slumpen byts: kartan är byns (steg 16.3.477)
    // Vägen hem och den som står still i striden mäts också här: dör hela gänget i anfallet ovan, eller ger det upp innan någon hunnit
    // stå still, finns inget att mäta där, och då visar de åtta anfallen att delen händer och går rätt till
    // (som i raden om en minut utan den som håller sig undan eller backar: hen ska inte nå fram. Finns bara några få prov får ett av dem vara utom räckhåll: en motståndare som just tagit ett steg bort)
    // Den som står still räknas i de nio anfallen ihop: i ett enda är proven så få (runt 25) att några knuffar, då motståndaren just tryckts bort, fäller raden
    let stilla = 0, vem = '', strider = 0;
    const hem8 = { prov: 0, rorde: 0 }, still8 = { prov: 0, nara: 0 };
    for (let n = 1; n <= 8; n++) {
      const t = SIM.cloneState(bas), st = Object.keys(SIM.STROMMAR), tal = (i: number) => Math.imul(n * 1009 + i + 1, 0x9e3779b1) | 0;
      t.rngs = Object.fromEntries(st.map((k, i) => [k, tal(i)])); for (const p of t.people) p.rngs = Object.fromEntries(st.map((k, i) => [k, tal(i + 100 * p.id)]));
      for (const p of living(t)) if (!p.gast && ageOf(p, t.now) >= SIM.ALDER.vuxen) SIM.addTool(t, 'flintspjut', p);
      SIM.skickaRovare(t, 2); const fl = t.rovare!, sen = new Map<string, { x: number; y: number; t: number }>(), s0 = t.stat?.rovarStrid ?? 0, m = matare(t, fl);
      for (let i = 0; i < 6000 && t.rovare === fl; i++) {
        step(t, SIM.nastaSteg(t)); m.prova();
        for (const g of SIM.kartStrider(t)) for (const k of g.st.kampar) {
          const mot = g.st.kampar.find(q => q.id === k.mal), id = `${g.id}:${k.id}`, v = SIM.VAPEN[k.vapen] as { rack: number; kast?: { rack: number } }, a = sen.get(id);
          const nar = !mot || Math.hypot(mot.x - k.x, mot.y - k.y) <= Math.max(v.rack, k.skott ? v.kast?.rack ?? 0 : 0);
          if (k.lage !== 'strid' || k.hjalp || k.backar || mot?.lage !== 'strid' || nar || !a || Math.hypot(k.x - a.x, k.y - a.y) > RORT) { sen.set(id, { x: k.x, y: k.y, t: t.now }); continue; }
          if ((t.now - a.t) / 1000 > stilla) { stilla = (t.now - a.t) / 1000; vem = `${k.namn} i följd ${n}`; }
        }
      }
      strider += (t.stat?.rovarStrid ?? 0) - s0;
      hem8.prov += m.vag.hem.prov; hem8.rorde += m.vag.hem.rorde; still8.prov += m.slass.prov; still8.nara += m.slass.nara;
    }
    return [
      [`gänget kom (${ok}) och rörde sig på väg in (${vag.in.rorde} av ${vag.in.prov} prov)`, ok && vag.in.prov > 0 && vag.in.rorde >= vag.in.prov * 0.9],
      [`gänget rörde sig på väg hem (${vag.hem.rorde} av ${vag.hem.prov} prov${allaBorta && !vag.hem.prov ? ', alla dog eller flydde ur striden' : ''}; i de åtta slumpföljderna ${hem8.rorde} av ${hem8.prov})`, (vag.hem.prov > 0 || allaBorta) && vag.hem.rorde >= vag.hem.prov * 0.9 && hem8.prov > 0 && hem8.rorde >= hem8.prov * 0.9],
      [`den som stod still i striden nådde sin motståndare med sitt vapen (${slass.nara} av ${slass.prov} prov, som längst ${still.langst.toFixed(2)} rutor; med de åtta slumpföljderna ${still8.nara + slass.nara} av ${still8.prov + slass.prov})`, still8.nara > 0 && still8.prov + slass.prov - still8.nara - slass.nara <= Math.max(1, (still8.prov + slass.prov) * 0.1)],
      [`i åtta slumpföljder stod ingen still utom räckhåll för sin motståndare i mer än en minut (som längst ${stilla.toFixed(0)} s${vem ? `, ${vem}` : ''}, ${strider} strider)`, strider >= 4 && stilla <= 60],
      [`de pratade på rastplatsen (${ny('rovarPrat')} samtal)`, ny('rovarPrat') > 0],
      [`någon såg dem och varnade (${ny('rovarVarnar')} varningar)`, ny('rovarVarnar') > 0],
      [`försvararna gjorde sig redo och mötte dem (${redo} prov)`, redo > 0],
      [`striden eller plundringen syntes (${ny('rovarStrid')} strider, ${ny('rovat')} saker tagna)`, ny('rovarStrid') + ny('rovat') > 0],
      [`gänget gick hem eller dog (${s.rovare === f ? 'kvar' : 'borta'})`, s.rovare !== f],
    ];
  },
};

SCENARIER.stalle = {
  text: 'Steg 10.2.55, 12.1.13, 12.1.129 och 12.1.154: figuren sitter bara på en sittplats och går bara när platsen i simuleringen ändrats sedan förra bilden. En by går tolv timmar med spåren påslagna som i spelet, och varje person prövas flera gånger i varje slag med bildens egen indata (garIBilden och stalle i ui/stalle.ts): ingen ritas sitta utan en sittplats, ingen går när spåret står still (utom leken, som går mellan sina punkter), den som samtalar utan sittplats står, och den som arbetar med en ruta står intill den och vid en station är vänd mot den',
  kor: () => {
    const s = createState(7, START); klockan(s, 8); medHus(s); SIM.setAmount(s, 'yxa', 2); tidyTools(s); // yxorna: någon fäller och hugger (steg 10.2.78)
    let sittUtan = 0, garStilla = 0, sitter = 0, gar = 0, star = 0, forst = '', arbeten = 0, felArbete = 0, vidSt = 0, felSt = 0, garUtan = 0, sammaBild = 0, sammaGar = 0;
    const forraPlats = new Map<number, { x: number; y: number }>(), forraBild = new Map<number, BildSteg>(), egenForra = new Map<number, { x: number; y: number }>();
    let motRikt = 0;
    // vänd mot bänken (steg 12.1.154): stationen ligger åt det håll figuren är vänd, sett från där hen står
    const motSt = (t: SIM.Station, x: number, y: number, rikt: string) => {
      const q = SIM.arbetsDel(t), cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      return { bak: cy < y, fram: cy > y, sida: cx > x, vast: cx < x }[rikt] && (rikt === 'bak' || rikt === 'fram' ? Math.abs(cy - y) >= Math.abs(cx - x) : Math.abs(cx - x) > Math.abs(cy - y));
    };
    const provSt: SIM.Station[] = [];
    { const b = createState(7, START); medHus(b); for (const k of ['slaktbank', 'klyvplats', 'stenhuggarplats', 'smedja', 'vavstol']) { const t = medBank(b, k); if (t) provSt.push(t); }
      for (const t of provSt) { const d = SIM.stationDef(t.k)!, at = SIM.vidStation(t);
        for (const [dx, dy] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.4]]) { const v = vidStationen(b, d.gor[0], at.x + dx, at.y + dy); vidSt++; if (!v || v.st !== t || !motSt(t, at.x + dx, at.y + dy, v.rikt)) { felSt++; forst ||= `vid ${t.k} vänd ${v?.rikt ?? 'ingenstans'}`; } } } }
    const per = new Map<string, { n: number; ga: number }>(); // per handling i ACTS: prov där hen gör den på platsen, och hur många av dem hen går
    SIM.spar.pa = true;
    try {
      for (let k = 0; k < STEG_TIM * 12; k++) {
        const t0 = s.now;
        step(s, 300);
        { const t = t0 + (s.now - t0) * 0.5, m = new Map<number, { x: number; y: number }>(); for (const p of living(s)) { garNu(s, p, t, m); sammaBild++; if (garNu(s, p, t, m)) sammaGar++; } }
        for (const p of living(s)) for (let j = 0; j < 4; j++) {
          const t = t0 + (s.now - t0) * (j + 0.5) / 4, tk = SIM.sparUppgift(p, t, s.now), sp = SIM.sparPlats(p, t), x = sp?.x ?? p.x, y = sp?.y ?? p.y;
          // gånganimationen (steg 12.1.129): benen bara när platsen i simuleringen ändrats sedan förra bilden
          // bildens steg per bildruta (steg 12.1.257): samma bildSteg som bilden, med figuren på sin plats i simuleringen. Om platsen
          // flyttats sedan förra bilden räknar scenariot själv, med sina egna förra platser
          const nu = simPlats(s, p, t), fore = egenForra.get(p.id), flyttas = !!sp && !sp.still;
          egenForra.set(p.id, nu);
          const bs = bildSteg(forraBild, p.id, nu.x, nu.y, garNu(s, p, t, forraPlats)), rorde = bs.rorde;
          if (rorde && (!fore || nu.x === fore.x && nu.y === fore.y)) { garUtan++; forst ||= `${p.name} går utan att ha flyttat sig (${tk?.act} ${tk?.phase})`; }
          // den som går är aldrig vänd bort från hållet hen går åt
          if (rorde && fore) { const dx = nu.x - fore.x, dy = nu.y - fore.y, langs = { sida: dx, vast: -dx, fram: dy, bak: -dy }[bs.rikt]; if (Math.abs(dx) + Math.abs(dy) > 0.01 && langs < 0) { motRikt++; forst ||= `${p.name} går baklänges (${bs.rikt}, ${dx.toFixed(2)}, ${dy.toFixed(2)})`; } }
          const ligger = tk?.act === 'sova' && tk.phase === 'do' || !SIM.kanGa(p), gor = tk?.phase === 'do' ? tk.act : undefined;
          const l = stalle(s, { ligger, gor, x, y, vidBank: false, rorde });
          if (gor) { const r = per.get(gor) ?? { n: 0, ga: 0 }; r.n++; if (l === 'ga') r.ga++; per.set(gor, r); }
          if (l === 'sitta') { sitter++; if (!SIM.sittAt(s, x, y)) { sittUtan++; forst ||= `${p.name} sitter utan sittplats (${tk?.act})`; } }
          if (l === 'ga') { gar++; if (!flyttas && (ACTS as Record<string, { slag?: string }>)[gor ?? '']?.slag !== 'leka') { garStilla++; forst ||= `${p.name} går när spåret står still (${tk?.act} ${tk?.phase})`; } }
          if (l === 'sta' && gor && sittande(gor)) star++;
          // stå vid arbetet (steg 10.2.78): den som arbetar med en ruta ritas på en ruta intill och vänd mot den
          const va = gor ? vidArbetet(s, gor, x, y) : undefined;
          if (va) {
            arbeten++;
            const rx = Math.floor(x), ry = Math.floor(y), vx = Math.floor(va.x), vy = Math.floor(va.y), mot = { bak: ry < vy, fram: ry > vy, sida: rx > vx, vast: rx < vx }[va.rikt];
            if (rx === vx && ry === vy || Math.abs(rx - vx) + Math.abs(ry - vy) !== 1 || !mot) { felArbete++; forst ||= `${p.name} ${gor} på sin egen ruta eller med ryggen mot arbetet`; }
          }
          const vs = gor && !va && l !== 'ga' && l !== 'ligga' ? vidStationen(s, gor, x, y) : undefined;
          if (vs) { vidSt++; if (!motSt(vs.st, x, y, vs.rikt)) { felSt++; forst ||= `${p.name} ${gor} vid ${vs.st.k} med ryggen mot den`; } }
        }
      }
    } finally { SIM.spar.pa = false; SIM.spar.v = new WeakMap(); SIM.spar.u = new WeakMap(); }
    // de som står vid sitt arbete (vid vattnet, i samtalet, vid grytan, vid grillen, vid elden de tänder, vid maten) går aldrig i bilden
    const STILLA = ['samtal', 'fiske', 'dricka', 'koka', 'grilla', 'tanda', 'maltid', 'ata', 'varma'].filter(a => per.get(a)?.n);
    const stillaGar = STILLA.filter(a => per.get(a)!.ga > 0);
    const sedda = [...per.keys()].filter(a => a in ACTS);
    return [
      [`ingen sitter utan sittplats och ingen går när spåret står still (${sitter} sittande, ${gar} gående${forst ? `; ${forst}` : ''})`, sittUtan === 0 && garStilla === 0 && gar > 0],
      [`den som fiskar, dricker, samtalar, kokar, grillar, tänder elden, äter eller värmer sig går aldrig i bilden (${STILLA.map(a => `${a} ${per.get(a)!.ga}/${per.get(a)!.n}`).join(', ')})`, STILLA.length >= 3 && !stillaGar.length],
      [`bildens indata prövad för ${sedda.length} handlingar i ACTS`, sedda.length >= 10],
      [`den som samtalar utan sittplats står (${star} gånger)`, star > 0],
      [`den som arbetar med en ruta står intill och är vänd mot den (${arbeten} gånger, ${felArbete} fel; steg 10.2.78)`, arbeten > 0 && felArbete === 0],
      [`ingen ritas med gånganimationen utan att platsen i simuleringen ändrats sedan förra bilden (${garUtan} gånger; steg 12.1.129)`, garUtan === 0],
      [`den som går i bilden är aldrig vänd bort från hållet hen går åt (${motRikt} gånger; bildSteg, steg 12.1.257)`, motRikt === 0],
      [`samma bild två gånger vid samma tid: ingen går i den andra (${sammaGar} av ${sammaBild})`, sammaBild > 0 && sammaGar === 0],
      [`den som arbetar vid en station är vänd mot den (${vidSt} gånger vid ${provSt.map(t => t.k).join(', ')} och i byn, ${felSt} fel; steg 12.1.154)`, provSt.length >= 4 && vidSt > 0 && felSt === 0],
    ];
  },
};

SCENARIER.naken = {
  text: 'Steg 10.2.72: att vara naken känns. Den som är helt naken får sämre humör, också när ingen annan har kläder, och den som saknar plagg på fötterna, benen eller överkroppen får lite sämre humör för varje del',
  kor: () => {
    const s = createState(5, START);
    const p = living(s).find(q => SIM.ageOf(q, s.now) >= 20)!;
    for (const t of SIM.tingOf(s)) if (t.bar === p.id) t.bar = undefined;
    const tanke = (q: Person) => (q.thoughts ?? []).filter(x => /naken|Har inget på/.test(x.text)).map(x => `${x.text} ${x.v.toFixed(3)}`).join(', ');
    p.thoughts = []; SIM.TAKTER.find(t => t.namn === 'stepNaken')!.fn(s, 3600, undefined as never);
    const helt = tanke(p);
    const byxor = SIM.KLADER_AV.find(r => r.plagg === 'byxor')!, t = addTool(s, byxor.k, p); t.bar = p.id;
    p.thoughts = []; SIM.TAKTER.find(t => t.namn === 'stepNaken')!.fn(s, 3600, undefined as never);
    const delvis = tanke(p);
    return [
      [`helt naken: ${helt || 'ingen tanke'}`, /Är naken/.test(helt)],
      [`med byxor: ${delvis || 'ingen tanke'}`, /fötterna och överkroppen/.test(delvis) && !/Är naken/.test(delvis)],
    ];
  },
};

SCENARIER.vilan = {
  text: 'Steg 10.2.76: den som vilar ligger i en säng eller sitter på en stol, bänk eller stubbe om det finns en ledig nära, och annars ligger hen på marken, aldrig stående',
  kor: () => {
    const s = createState(5, START); klockan(s, 12);
    const p = living(s).find(q => SIM.ageOf(q, s.now) >= 20)!, bord = medBank(s, 'bord');
    Object.assign(p, { x: bord.x + 1, y: bord.y + 3 });
    const vid = SIM.spotFor(s, 'vila', p), sitter = SIM.sittAt(s, vid.x, vid.y);
    const ute = createState(5, START); klockan(ute, 12);
    const q = living(ute).find(r => SIM.ageOf(r, ute.now) >= 20)!, mark = SIM.spotFor(ute, 'vila', q);
    const ligger = stalle(ute, { ligger: false, gor: 'vila', x: mark.x, y: mark.y, vidBank: false, rorde: false });
    return [
      [`med ett bord nära sätter sig den som vilar på en stubbe (${sitter ? 'sitter' : 'inte'})`, sitter && stalle(s, { ligger: false, gor: 'vila', x: vid.x, y: vid.y, vidBank: false, rorde: false }) === 'sitta'],
      [`utan sittplats ligger den som vilar på marken (${ligger})`, !SIM.sittAt(ute, mark.x, mark.y) && ligger === 'ligga'],
    ];
  },
};

SCENARIER.rovarprat = {
  text: 'Steg 10.2.94: rövarna pratar mer och går mindre på rastplatsen. De står eller sitter mest och pratar, två eller fler i taget, och går omkring bara ibland; pratbubblorna syns ofta, och de går en mindre del av tiden än de står',
  kor: () => {
    const s = rovarBy();
    SIM.rovarnaKommer(s, 4);
    const f = s.rovare!, ids = new Set(f.folk);
    let prat = 0, rastSek = 0, gar = 0, star = 0;
    let forra = new Map<number, { x: number; y: number }>();
    for (let i = 0; i < 360 && !f.anfaller && rastSek < 3600; i++) {
      const ev: TalkEvent[] = [];
      step(s, 10, ev);
      if (!f.vantat) { forra = new Map(); continue; }
      if (!rastSek) f.till = s.now + 20 * SIM.MIN; // en längre vila än vanligt (lurMin, steg B.27), så att livet på rastplatsen hinner synas
      rastSek += 10;
      prat += ev.filter(e => ids.has(e.a) && ids.has(e.b)).length;
      for (const r of SIM.rovarna(s, f)) { const q = forra.get(r.id); if (q) { if (Math.hypot(r.x! - q.x, r.y! - q.y) > 0.2) gar++; else star++; } forra.set(r.id, { x: r.x!, y: r.y! }); }
    }
    const perMin = prat / Math.max(1, rastSek / 60);
    return [
      [`gänget rastade ${Math.round(rastSek / 60)} minuter`, rastSek >= 600],
      [`de pratade ofta (${prat} samtal, ${perMin.toFixed(1)} i minuten)`, perMin >= 0.5],
      [`de gick en mindre del av tiden än de stod (${gar} mot ${star} prov)`, gar < star],
    ];
  },
};

SCENARIER.stridansikte = {
  text: 'Steg 10.2.95: ansiktet i striden. Den som slåss, håller vakt, står emot eller går mot byn för att anfalla har ett argt eller allvarligt ansikte, aldrig glatt eller ledset, och behåller det en stund efter striden; den som flyr eller gömmer sig är rädd',
  kor: () => {
    const s = createState(4, START), p = living(s)[0];
    const fraga = (gor?: string) => stridAnsikte(s, p, gor);
    const vakt = fraga('vakt'), forsvar = fraga('forsvar'), fly = fraga('fly'), rovare = fraga('motMalet');
    s.now += STRIDANSIKTE.minne / 2; const kvar = fraga('samtal');
    s.now += STRIDANSIKTE.minne; const sedan = fraga('samtal');
    return [
      [`på vakten allvarlig (${vakt}), med vapen mot fienden arg (${forsvar}), på flykten rädd (${fly}), rövaren på väg mot byn allvarlig (${rovare})`, vakt === 'lugn' && forsvar === 'arg' && fly === 'radd' && rovare === 'lugn'],
      [`en stund efter striden är ansiktet kvar (${kvar}), sedan följer det humöret igen (${sedan ?? 'humöret'})`, kvar === 'arg' && sedan === undefined],
    ];
  },
};

SCENARIER.rovarhopp = {
  text: 'Steg 10.2.96: rövarna hoppar inte i bilden. Bilden visar rövarna längs vägen de faktiskt gått, också när striden på kartan flyttar dem, och mellan två bilder flyttar sig ingen rövare längre än hen hinner gå eller springa, eller så långt en knuff i striden trycker hen',
  kor: () => {
    const s = rovarBy();
    // barnet är vaket och ute, som när scenariot skrevs: sedan steg 15.1.46 sover det kvar på morgonen, och då gömmer sig de vuxna
    // i stället för att slåss, så att ingen strid flyttar rövarna
    for (const p of living(s)) if (p.task?.act === 'sova') { p.rest = SIM.VAL.nattVilaBarn; SIM.avbryt(s, p); p.task = undefined; }
    for (const p of living(s)) if (SIM.vuxenKan(s, p)) p.pot = { ...p.pot, mod: 16, styrka: 14 }; // de vågar slåss, som i rovarmote
    const f = rovarGang(s, 1, undefined, { anfaller: true }); // en, som i rovarmote: mot två med yxor hinner för få av de fyra svaga vuxna fram till varandra (steg 16.3.429), och då gömmer de sig och ingen strid flyttar rövarna
    const t0 = s.now, max = SIM.GANG.fart * 0.1 * 1.6 + 0.05;
    let hopp = 0, prov = 0, fel = 0, knuffar = 0;
    while (s.now - t0 < 20 * 60 * 1000 && SIM.rovarna(s, f).length) {
      const fore = s.now, strider = SIM.kartStrider(s).map(g => ({ st: g.st, n: g.st.logg.length }));
      SIM.step(s, SIM.nastaSteg(s));
      for (const r of SIM.rovarna(s, f)) {
        // en knuff eller ett tungt slag trycker hen bakåt på ett stridssteg (trycka i strid.ts), och det är ingen gång: så långt når de tillsammans i det här slaget
        let tryck = 0;
        for (const { st } of SIM.kartStrider(s)) for (const l of st.logg.slice(strider.find(x => x.st === st)?.n ?? 0)) {
          const b = st.kampar.find(k => k.id === l.a), a = st.kampar.find(k => k.id === l.b);
          if (l.h === 'trycks' && a && b?.pid === r.id) tryck += Math.max(SIM.STRID.vacklaBak, SIM.STRID.knuffBak * Math.max(0.2, 1 + (a.st.styrka - b.st.styrka) * SIM.STRID.fallStyrka));
        }
        if (tryck) knuffar++;
        const langst = max + tryck * 0.1 / SIM.STRID.tick;
        let p = SIM.rovarPlats(r, fore);
        for (let t = fore + 100; t <= s.now; t += 100) { const q = SIM.rovarPlats(r, t); prov++; if (Math.hypot(q.x - p.x, q.y - p.y) > langst) hopp++; p = q; }
        const b = SIM.rovarPlats(r, s.now + 1000); fel = Math.max(fel, Math.hypot(b.x - r.x!, b.y - r.y!));
      }
    }
    return [
      [`gänget anföll och striden på kartan flyttade dem (${s.stat?.kartStrid ?? 0} strider)`, (s.stat?.kartStrid ?? 0) > 0],
      [`ingen rövare flyttar sig i bilden längre än hen hinner springa på en tiondels sekund, eller trycks av en knuff (${hopp} hopp av ${prov}, ${knuffar} knuffar)`, hopp === 0 && prov > 100],
      [`bilden hamnar där rövaren är (högst ${fel.toFixed(2)} rutor ifrån)`, fel < 0.6],
    ];
  },
};

SCENARIER.vaktser = {
  text: 'Steg 10.2.97: vakten ser gänget på rastplatsen. Vakten ser mycket längre än andra (ROVARE.vaktSer), så att den som håller vakt ser gänget medan det väntar på rastplatsen och varnar då, också på andra sidan byn',
  kor: () => {
    const s = createState(4, START); klockan(s, 12);
    for (let i = 0; i < 6; i++) step(s, 300);
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    // rastplatsen ROVARE.lur rutor från förrådet åt ett håll, och vakten på andra sidan byn
    let rast: { x: number; y: number } | undefined, v = 0;
    for (; v < 6.3 && !rast; v += 0.3) { const x = m.x + Math.cos(v) * SIM.ROVARE.lur, y = m.y + Math.sin(v) * SIM.ROVARE.lur; if (SIM.inMap(x, y) && !SIM.blocked(s, x, y) && SIM.vattenNu(s)[Math.floor(y) * SIM.W + Math.floor(x)] !== SIM.T.Vatten) rast = { x, y }; }
    const vakt = living(s).find(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen)!;
    const post = SIM.freeNear(s, m.x - Math.cos(v) * 10, m.y - Math.sin(v) * 10);
    for (const p of living(s)) { p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 4 * HOUR, carry: 0 } as SIM.Task; }
    Object.assign(vakt, post); vakt.task = { act: 'vakt', phase: 'do', tx: vakt.x, ty: vakt.y, until: s.now + 2 * HOUR, carry: 0, dark: !SIM.isLight(s.now) } as SIM.Task; // dark: vakten följer dygnet, och utan den väljer hen om i nästa slag
    const f = rovarGang(s, 3, rast);
    const d = Math.hypot(vakt.x - f.x, vakt.y - f.y);
    for (let i = 0; i < 180 && f.sedd === undefined; i++) step(s, 1); // (en chans per tid, steg B.57)
    return [
      [`vakten står ${d.toFixed(0)} rutor från gänget på rastplatsen, på andra sidan byn (folk ser ${SIM.ROVARE.folkSer})`, !!rast && d > SIM.ROVARE.lur],
      [`vakten ser gänget och vet om det (${f.sedd !== undefined ? 'ja' : 'nej'})`, f.sedd !== undefined && vakt.larm?.rovare !== undefined],
    ];
  },
};

SCENARIER.rovarkon = {
  text: 'Steg 10.2.100: rövarnas kön som alla andras. En rövare blir man eller kvinna som andra människor, utan en egen fördelning, och bland många gäng är ungefär hälften kvinnor',
  kor: () => {
    let k = 0, n = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = createState(seed, START);
      for (let i = 0; i < 6; i++) { SIM.rovarnaKommer(s, 4, true); for (const r of SIM.rovarna(s, s.rovare!)) { n++; if (r.sex === 'k') k++; } s.rovare = undefined; s.rovareFler = undefined; s.people = s.people.filter(p => !p.gast); }
    }
    return [[`${k} av ${n} rövare är kvinnor (${Math.round(100 * k / Math.max(1, n))} %)`, n >= 150 && k / n > 0.38 && k / n < 0.62]];
  },
};

SCENARIER.uppkallad = {
  env: { BALANS: 'namn.uppkalla=1' }, // varje barn som kan uppkallas blir det
  text: 'Steg 10.4.1: ett barn uppkallas ibland efter en förfader eller någon föräldrarna minns och byn minns väl, med "den yngre" om förebilden lever och "den andre" om hen är död. Ingen får mer än ett barn uppkallat efter sig, och ett slumpat namn är aldrig namnet på någon byn har kvar',
  kor: () => {
    const s = createState(14, START);
    klockan(s, 12);
    const farfar = nyInvanare(s, 'm', 60), far = nyInvanare(s, 'm', 30), mor = nyInvanare(s, 'k', 28), hjalte = nyInvanare(s, 'm', 40), skurk = nyInvanare(s, 'm', 40);
    far.father = farfar.id;
    // modern minns en hjälte som byn minns väl, och en skurk som byn minns illa
    for (const q of living(s)) { SIM.handelse(s, hjalte, 'bjorndodare', undefined, undefined, q, 2); SIM.handelse(s, skurk, 'drap', far, undefined, q, 2); }
    hjalte.died = s.now; skurk.died = s.now;
    const fod = (sex: 'm' | 'k') => { const b = SIM.newPerson(s, sex, s.now, mor, far); s.people.push(b); return b; };
    const b1 = fod('m'), b2 = fod('m'), b3 = fod('m'), b4 = fod('m'), dotter = fod('k');
    const forebild = (b: Person) => SIM.byId(s, b.uppkallad);
    const tillagg = (b: Person) => { const q = forebild(b); return !!q && b.name === `${q.name} ${SIM.alive(q) ? 'den yngre' : 'den andre'}`; };
    const tre = [b1, b2, b3].map(b => b.uppkallad);
    const levande = living(s).map(q => q.name);
    const slump = Array.from({ length: 200 }, (_, i) => SIM.makeName(s, i % 2 ? 'k' : 'm'));
    const upptagna = new Set(s.people.map(q => q.name));
    return [
      [`tre söner uppkallas efter farfadern, fadern och hjälten (${[b1, b2, b3].map(b => b.name).join(', ')})`, [farfar.id, far.id, hjalte.id].every(id => tre.includes(id)) && [b1, b2, b3].every(tillagg)],
      [`"den yngre" efter en levande och "den andre" efter en död (${[b1, b2, b3].find(b => b.uppkallad === hjalte.id)?.name})`, [b1, b2, b3].find(b => b.uppkallad === hjalte.id)?.name === `${hjalte.name} den andre` && [b1, b2, b3].find(b => b.uppkallad === far.id)?.name === `${far.name} den yngre`],
      [`ingen uppkallas efter skurken eller två gånger efter samma (${b4.name})`, b4.uppkallad === undefined && !b4.name.includes(' den ')],
      [`en dotter uppkallas bara efter en kvinna (${dotter.name}${forebild(dotter) ? ', efter ' + forebild(dotter)!.name : ''})`, !forebild(dotter) || (forebild(dotter)!.sex === 'k' && tillagg(dotter))],
      [`två levande bär aldrig samma namn`, new Set(levande).size === levande.length],
      [`ett slumpat namn är aldrig namnet på någon byn har kvar, levande eller död`, !slump.some(n => upptagna.has(n))],
      [`byn räknar de uppkallade (${s.stat?.uppkallade ?? 0})`, (s.stat?.uppkallade ?? 0) === s.people.filter(b => b.uppkallad !== undefined).length],
    ];
  },
};
SCENARIER.ryktesval = {
  text: 'Ryktet ändrar beteendet (steg 10.8.4): tjuv dämpar viljan att ge, lögnare valet av mentor och förälskelsen, våldsam förälskelsen och barnens val av vem de pratar med. Dämpningen är talet gånger intryckets styrka och säkerhet, minst en tiondel blir kvar; till sitt eget barn ger man som förut, och föräldrarnas intryck räknas för barnet',
  kor: () => {
    const t = createState(9, START);
    klockan(t, 11);
    const g = nyInvanare(t, 'm', 40), m = nyInvanare(t, 'k', 30), barn = nyInvanare(t, 'm', 25), liten = nyInvanare(t, 'k', 8);
    barn.father = g.id; liten.father = g.id;
    getRel(t, g, m).op = 40; getRel(t, g, barn).op = 40; getRel(t, liten, m).op = 20;
    const tror = (p: Person, om: Person, k: SIM.IntryckTyp, v: number, c: number) => { p.intryck = (p.intryck ?? []).filter(e => !(e.om === om.id && e.k === k)); p.intryck.push({ om: om.id, namn: om.name, k, v, c, t: t.now }); };
    const ge0 = SIM.willing(t, g, m, 2), barn0 = SIM.willing(t, g, barn, 2), valj0 = SIM.valVikt(t, liten, m), vuxen0 = SIM.valVikt(t, barn, m);
    tror(g, m, 'tjuv', 1, 1); const geSett = SIM.willing(t, g, m, 2);
    tror(g, m, 'tjuv', 1, 0.3); const geHort = SIM.willing(t, g, m, 2);
    tror(g, barn, 'tjuv', 1.5, 1); const barn1 = SIM.willing(t, g, barn, 2);
    // föräldern tror att m är våldsam: barnet väljer m mer sällan
    tror(g, m, 'valdsam', 1, 1); const valj1 = SIM.valVikt(t, liten, m), vuxen = SIM.valVikt(t, barn, m);
    // förälskelsen: lögnare och våldsam, som mest en tiondel kvar
    const k1 = SIM.dampning(t, g, m.id, 'karlek'); tror(g, m, 'valdsam', 1.5, 1); tror(g, m, 'logn', 1.5, 1); const k2 = SIM.dampning(t, g, m.id, 'karlek');
    // mentorn: a har lärt den unga mer men är en lögnare, b lite mindre
    const u = createState(10, START); klockan(u, 11);
    const ung = nyInvanare(u, 'k', 14), a = nyInvanare(u, 'm', 40), b = nyInvanare(u, 'm', 40);
    for (const q of [a, b]) { q.skill.hantverk = 15; const r = getRel(u, q, ung); r.op = 60; }
    ung.skill.hantverk = 2; getRel(u, a, ung).lart = 12; getRel(u, b, ung).lart = 9;
    SIM.stepRelationer(u); const utan = ung.mentor;
    ung.intryck = [{ om: a.id, namn: a.name, k: 'logn', v: 1.2, c: 1, t: u.now }]; ung.mentor = undefined;
    SIM.stepRelationer(u); const med = ung.mentor;
    return [
      [`tjuv: viljan att ge ${ge0.toFixed(2)} → ${geSett.toFixed(2)} (sett själv, väntat ${(ge0 * 0.4).toFixed(2)})`, Math.abs(geSett - ge0 * 0.4) < 1e-9 || (ge0 >= 1 && geSett < ge0)],
      [`det man hört med låg säkerhet dämpar mindre (${geHort.toFixed(2)} mot ${geSett.toFixed(2)})`, geHort > geSett && geHort < ge0],
      [`till sitt eget barn ger man som förut (${barn0.toFixed(2)} → ${barn1.toFixed(2)})`, barn1 === barn0],
      [`barnet väljer den som föräldern tror är våldsam mer sällan (vikt ${valj0.toFixed(2)} → ${valj1.toFixed(2)}), en vuxen påverkas inte (${vuxen0.toFixed(2)} → ${vuxen.toFixed(2)})`, valj1 < valj0 * 0.3 && vuxen === vuxen0],
      [`förälskelsen dämpas (${k1.toFixed(2)}), och som mest blir en tiondel kvar (${k2.toFixed(2)})`, Math.abs(k1 - 0.4) < 1e-9 && k2 === SIM.RYKTE.dampMin],
      [`mentorn: ${utan === a.id ? 'den som lärt mest' : '?'} utan ryktet, ${med === b.id ? 'den andra' : '?'} när den unga tror att hen är en lögnare`, utan === a.id && med === b.id],
    ];
  },
};
SCENARIER.ryktesarv = {
  text: 'Ryktet går i arv (steg 10.8.5): i barnets anseende räknas en fjärdedel av de intryck av föräldern som har en händelse bakom sig, också när föräldern är död, hälften vid full Härkomst och inget vid full Förtjänst. Det föräldern bär på sig räknas inte, och det går bara ett led. Anseendet med arvet avgör vem som får leda, och beskrivningen säger vems barn någon är när förälderns rykte är starkt',
  kor: () => {
    const t = createState(9, START);
    klockan(t, 11);
    const far = nyInvanare(t, 'm', 50), son = nyInvanare(t, 'm', 25), barnbarn = nyInvanare(t, 'k', 3);
    const byn = [0, 1, 2, 3].map(() => nyInvanare(t, 'k', 35));
    son.father = far.id; barnbarn.father = son.id;
    for (const q of byn) q.intryck = [{ om: far.id, namn: far.name, k: 'tjuv', v: 1, c: 1, t: t.now, bev: [{ h: 'stold', t: t.now, sett: true }] }, { om: far.id, namn: far.name, k: 'rik', v: 1, c: 1, t: t.now }];
    t.seder.v.fortjanst = 0;
    const tjuv = SIM.INTRYCK.tjuv.tecken * 4, mitt = SIM.arvAnseende(t, son.id).a, egen = SIM.ryktbarhet(t, son.id).a, med = SIM.anseende(t, son.id).a;
    const bb = SIM.arvAnseende(t, barnbarn.id).a;
    t.seder.v.fortjanst = 1; const hark = SIM.arvAnseende(t, son.id).a;
    t.seder.v.fortjanst = -1; const fort = SIM.arvAnseende(t, son.id).a;
    t.seder.v.fortjanst = 0;
    // delarna som inte är viktigast skiftar från dygn till dygn: inom tio dygn står det med
    let besk = '';
    for (let d = 0; d < 10 && !besk.includes(`${far.name}, som byn anser vara`); d++) { besk = SIM.beskrivning(t, son); t.now += SIM.DAY; }
    SIM.die(t, far, 'alderdom'); const dod = SIM.arvAnseende(t, son.id).a;
    return [
      [`en fjärdedel av tjuvryktet (${mitt.toFixed(2)}, väntat ${(tjuv / 4).toFixed(2)}); ryktet rik har ingen händelse bakom sig och räknas inte`, Math.abs(mitt - tjuv / 4) < 1e-9],
      [`anseendet med arvet (${med.toFixed(2)}) = det egna (${egen.toFixed(2)}) + arvet`, Math.abs(med - egen - mitt) < 1e-9],
      [`hälften vid full Härkomst (${hark.toFixed(2)}), inget vid full Förtjänst (${fort.toFixed(2)})`, Math.abs(hark - tjuv / 2) < 1e-9 && fort === 0],
      [`bara ett led: barnbarnet ärver inget (${bb})`, bb === 0],
      [`också när föräldern är död (${dod.toFixed(2)})`, Math.abs(dod - mitt) < 1e-9],
      [`beskrivningen: "${besk}"`, besk.includes(`${far.name}, som byn anser vara en tjuv`) && /\bson\b/.test(besk)],
    ];
  },
};
SCENARIER.skvaller = {
  text: 'Skvallerbyttor (steg 10.8.6): den som berättar ett dåligt rykte om en annan får lite av intrycket skvallerbytta hos den som lyssnar (händelsen pratade illa om, 0,08), en enstaka gång är glömd efter några dygn, den som gör det ofta bygger upp intrycket, och goda rykten och det som framförs på en scen ger inget. Seden Pratsamhet och Förtegenhet låses upp efter 20 dåliga rykten: i en pratsam by berättas rykten oftare och skvallret väger mindre, i en förtegen tvärtom',
  kor: () => {
    const by = () => {
      const t = createState(9, START);
      klockan(t, 11);
      const a = nyInvanare(t, 'm', 30), b = nyInvanare(t, 'k', 30), c = nyInvanare(t, 'm', 30);
      a.intryck = [{ om: c.id, namn: c.name, k: 'tjuv', v: 1, c: 1, t: t.now, bev: [{ h: 'stold', t: t.now, sett: true }] }, { om: c.id, namn: c.name, k: 'skicklig', v: 1, c: 1, t: t.now, bev: [{ h: 'masterverk', t: t.now, sett: true }] }];
      return { t, a, b, c };
    };
    const skv = (x: ReturnType<typeof by>) => SIM.intryckOm(x.b, x.a.id, 'skvaller');
    const ber = (x: ReturnType<typeof by>, k: SIM.IntryckTyp) => SIM.beratta(x.t, x.a, x.b, x.a.intryck!.find(e => e.k === k)!, getRel(x.t, x.a, x.b));
    const en = by(); ber(en, 'tjuv'); const v1 = skv(en)?.v ?? 0, bev = skv(en)?.bev?.[0]?.h;
    SIM.glomRykten(en.t, 96); const glomt = !skv(en);
    const gott = by(); ber(gott, 'skicklig'); const gottSkv = !!skv(gott);
    const scen = by(); SIM.beratta(scen.t, scen.a, scen.b, scen.a.intryck![0]!, getRel(scen.t, scen.a, scen.b), 1); const scenSkv = !!skv(scen);
    const ofta = by(); for (let i = 0; i < 12; i++) { ber(ofta, 'tjuv'); SIM.glomRykten(ofta.t, 2); ofta.t.now += 2 * SIM.HOUR; }
    const vOfta = skv(ofta)?.v ?? 0, oppen = SIM.sedOppen(ofta.t, 'prat');
    // 20 dåliga rykten låser upp seden
    const tjugo = by(); for (let i = 0; i < 19; i++) ber(tjugo, 'tjuv'); const fore = SIM.sedOppen(tjugo.t, 'prat'); ber(tjugo, 'tjuv'); const efter = SIM.sedOppen(tjugo.t, 'prat');
    const pratsam = by(); pratsam.t.seder.v.prat = 1; ber(pratsam, 'tjuv');
    const forteg = by(); forteg.t.seder.v.prat = -1; ber(forteg, 'tjuv');
    // hur ofta: samma samtal många gånger i en pratsam och en förtegen by
    const antal = (prat: number) => { const x = by(); x.t.seder.v.prat = prat; for (let i = 0; i < 400; i++) SIM.skvaller(x.t, x.a, x.b, getRel(x.t, x.a, x.b), false); return x.t.stat?.rykte_berattat ?? 0; };
    const nP = antal(1), nM = antal(0), nF = antal(-1);
    return [
      [`ett dåligt rykte: lyssnaren tycker lite att berättaren är en skvallerbytta (${v1.toFixed(2)}, ${bev})`, Math.abs(v1 - 0.08) < 1e-9 && bev === 'pratadeIlla'],
      [`en enstaka gång är glömd efter fyra dygn (fyra år i spelet): ${glomt}`, glomt],
      [`ett gott rykte ger inget (${gottSkv}), inte heller det som framförs på en scen (${scenSkv})`, !gottSkv && !scenSkv],
      [`den som gör det ofta bygger upp intrycket (${vOfta.toFixed(2)} efter 12 gånger)`, vOfta > 0.4],
      [`seden låses upp vid det tjugonde dåliga ryktet (före ${fore}, efter ${efter}; 12 räckte inte: ${oppen})`, !fore && efter && !oppen],
      [`full Pratsamhet: skvallret väger inget (${!!skv(pratsam)}); full Förtegenhet: dubbelt (${(skv(forteg)?.v ?? 0).toFixed(2)})`, !skv(pratsam) && Math.abs((skv(forteg)?.v ?? 0) - 0.16) < 1e-9],
      [`rykten berättas oftare i en pratsam by (${nP}) än i mitten (${nM}) och i en förtegen (${nF})`, nP > nM * 1.3 && nF < nM * 0.7],
      [`intrycket har ett binamn och en symbol`, SIM.INTRYCK.skvaller.som === 'en skvallerbytta'],
    ];
  },
};
SCENARIER.fulspel = {
  text: 'Fulspel (steg 10.8.7): en medlem i fraktionen hittar på något om ledaren när hen pratar med någon utanför den, med chansen 0,3 gånger (10 − empatin) / 10, så att den med empati 10 inte gör det. Den som lyssnar tycker sämre om ledaren. När lögnen når den det sägs ha hänt blir berättaren ertappad, och är den som ertappar lojal mot ledaren avslöjas fraktionen, med en rad i krönikan och en notis',
  kor: () => {
    const by = (seed: number, emp: number) => {
      const t = createState(seed, START);
      klockan(t, 11);
      const l = nyInvanare(t, 'm', 40), a = nyInvanare(t, 'm', 30), b = nyInvanare(t, 'k', 30), m = nyInvanare(t, 'k', 30);
      a.pot.empati = emp; if (a.anlag) a.anlag.empati = emp;
      const st = SIM.styreAv(t); st.ledare = l.id; st.frak = { led: a.id, med: [a.id] };
      getRel(t, a, b).op = 0; getRel(t, b, l).op = 30; getRel(t, m, l).op = 60;
      return { t, l, a, b, m };
    };
    // chansen: 200 samtal var i samma by (chansen dras ur pratarens egen slump); relationen mellan dem ställs tillbaka efter varje
    const andel = (emp: number) => {
      const x = by(300, emp);
      for (let i = 0; i < 200; i++) { getRel(x.t, x.a, x.b).op = 0; SIM.fraktionSamtal(x.t, x.a, x.b); }
      return (x.t.stat?.fulspel ?? 0) / 200;
    };
    // den första lögnen i en by: samtalen utan lögn ändrar inget, så samma by prövas tills den kommer
    const forstaLogn = (seed: number) => { const y = by(seed, 0); for (let i = 0; i < 100 && !y.t.stat?.fulspel; i++) SIM.fraktionSamtal(y.t, y.a, y.b); return y.t.stat?.fulspel ? y : undefined; };
    const a0 = andel(0), a5 = andel(5), a10 = andel(10);
    // en lögn: b tycker sämre om ledaren
    const x = forstaLogn(600);
    const op = getRel(x!.t, x!.b, x!.l).op, e = x!.b.intryck?.find(q => q.om === x!.l.id && q.bev?.[0]?.falsk);
    // lögnen når den det sägs ha hänt: a ertappas av en lojal, fraktionen avslöjas
    const mot = byId(x!.t, e?.bev?.[0]?.mot ?? -1)!;
    getRel(x!.t, mot, x!.l).op = 60;
    SIM.beratta(x!.t, x!.a, mot, e!, getRel(x!.t, x!.a, mot));
    const logn = !!SIM.intryckOm(mot, x!.a.id, 'logn'), frak = x!.t.styre?.frak;
    const kron = x!.t.hist?.kronika?.some(r => r[2] === 'k_fulspel' && r[1].includes(x!.a.name) && r[1].includes(x!.l.name)) ?? false;
    const not = (x!.t.notiser?.lista ?? []).some(n => n.rader.some(r => /spred lögner om/.test(r)));
    // den som ertappar är inte lojal: fraktionen står kvar
    const z = forstaLogn(800);
    const ez = z!.b.intryck!.find(q => q.om === z!.l.id && q.bev?.[0]?.falsk)!, motz = byId(z!.t, ez.bev![0]!.mot!)!;
    getRel(z!.t, motz, z!.l).op = 0;
    SIM.beratta(z!.t, z!.a, motz, ez, getRel(z!.t, z!.a, motz));
    return [
      [`chansen i ett samtal: empati 0 ${pct(a0)}, empati 5 ${pct(a5)}, empati 10 ${pct(a10)}`, Math.abs(a0 - 0.3) < 0.08 && Math.abs(a5 - 0.15) < 0.07 && a10 === 0],
      [`den som lyssnar tycker sämre om ledaren (${op.toFixed(0)}, var 30) och tror något påhittat om hen`, op < 30 && !!e],
      [`lögnen når ${mot?.name ?? '?'}: berättaren är en lögnare (${logn}) och fraktionen avslöjas (${frak ? 'finns kvar' : 'borta'})`, logn && !frak],
      [`raden i krönikan (${kron}) och notisen (${not})`, kron && not],
      [`den som ertappar är inte lojal: fraktionen finns kvar (${!!z!.t.styre?.frak})`, !!z!.t.styre?.frak],
    ];
  },
};
