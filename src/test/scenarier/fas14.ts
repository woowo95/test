// Scenarier för fas 14.
import * as SIM from '../../sim';
import { SCENARIER, naraGranne, testBy } from './hjalp';

SCENARIER.finhet = {
  text: 'Steg 14.1.1: varje rum har en finhet ur möblernas kvalitet, väggarna, golvet, ytan per person, pyntet, ljuset, värmen och smutsen',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), rum = SIM.gridOf(s).rooms.filter(r => r.tiles.length && SIM.sovplatser(s, r) > 0);
    SIM.finhetTimme(s);
    const alla = rum.map(r => SIM.finhetAv(s, r)), r = rum[0];
    const tal = () => SIM.finhetDelar(s, r), del = (id: string) => tal().delar.find(d => d.id === id)!;
    const fore = tal().tal;
    // bättre möbler
    const i = new Set(r.tiles), mob = SIM.stationerOf(s).filter(t => i.has(t.y * SIM.W + t.x) && SIM.stationDef(t.k)?.mobel && !SIM.stationDef(t.k)?.pynt);
    for (const t of mob) t.q = 0;
    const usel = tal().tal; for (const t of mob) t.q = 5; const fin = tal().tal; for (const t of mob) t.q = 2;
    // smuts på golvet
    const ren = tal().tal;
    s.flackar = [...(s.flackar ?? []), ...r.tiles.slice(0, 4).map(j => ({ i: j, k: 'blod', n: 1, t: s.now }))];
    const smuts = del('smuts').v, smutsTal = tal().tal;
    s.flackar = [];
    // väggar av sten
    const g = SIM.gridOf(s), m0 = r.walls.map(w => g.at.get(w)!.m), vagg0 = del('vagg').v;
    for (const w of r.walls) if (g.at.get(w)!.k === 'vagg') g.at.get(w)!.m = 'sten';
    const vagg1 = del('vagg').v; r.walls.forEach((w, n) => { g.at.get(w)!.m = m0[n]; });
    return [
      [`alla rum har en finhet mellan 0 och 1 (${alla.map(x => x?.toFixed(2)).join(', ')})`, alla.length > 0 && alla.every(x => x !== undefined && x >= 0 && x <= 1)],
      [`bättre möbler gör rummet finare (${mob.length} möbler: ${usel.toFixed(2)} → ${fin.toFixed(2)})`, mob.length > 0 && fin > usel],
      [`smutsen drar ner (${smuts.toFixed(2)}: ${ren.toFixed(2)} → ${smutsTal.toFixed(2)})`, smuts > 0 && smutsTal < ren],
      [`stenväggar är finare än timmer (${vagg0.toFixed(2)} → ${vagg1.toFixed(2)})`, vagg1 > vagg0],
      [`finheten räknas i TAKTER och delarna väger mer än noll (${fore.toFixed(2)})`, SIM.TAKTER.some(t => t.namn === 'rummens finhet') && SIM.FINHET_DELAR.every(d => d.vikt() !== 0)],
    ];
  },
};

SCENARIER.stada = {
  env: { BALANS: 'val.nattBesok=0' }, // ingen vän hälsar på medan hen städar (steg 16.1.141): scenariot prövar städningen
  text: 'Steg 14.1.2: den som bor i rummet städar det: rutan tar en halv minut, smutsen på den försvinner och hen går till nästa tills golvet är rent',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), m = 60000;
    const rum = SIM.gridOf(s).rooms.filter(r => r.tiles.length && SIM.sovplatser(s, r) > 0);
    const bor = (r: typeof rum[number]) => SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.sovrum(s, q) === r && !q.gast);
    const r = rum.find(x => bor(x))!, p = bor(r)!, annan = SIM.living(s).find(q => SIM.sovrum(s, q) !== r && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !q.gast && !SIM.familjOf(s, SIM.husById(s, r.hus)?.ag).includes(q));
    s.flackar = []; s.blod = [];
    const rent = SIM.stadaVal(s, p), fri = r.tiles.slice(0, 4);
    s.flackar = fri.slice(0, 2).map(i => ({ k: 'toa', i, n: 1, t: s.now }));
    s.blod = fri.slice(2).map(i => ({ x: i % SIM.W + 0.5, y: Math.floor(i / SIM.W) + 0.5, f: 'pol' as never, m: 1, t: s.now }));
    const dirty = SIM.smutsRutor(s, r).size, del0 = SIM.finhetDelar(s, r).tal, d = SIM.stadaVal(s, p), a = annan && SIM.stadaVal(s, annan);
    const rn = d!.rum, egen = d!.sc;
    // hen städar: uppgiften sätts som valet gör, och byn går en stund
    const u = SIM.stadaUppgift(d!, s, p); Object.assign(p, { toa: 1, hunger: 1, torst: 1, rest: 1, social: 1 }); // inga behov som avbryter städningen
    p.x = u.spot.x; p.y = u.spot.y;
    p.task = { act: 'stada', phase: 'go', tx: u.spot.x, ty: u.spot.y, until: s.now + 60 * m, arbTid: u.min * m, carry: 0, why: u.text, ref: u.ref };
    const t0 = s.now; let s1 = s.now;
    for (let k = 0; k < 300 && p.task?.act === 'stada'; k++) { s.now += 2000; SIM.step(s, 2); s1 = s.now; }
    const kvar = SIM.smutsRutor(s, r).size, min = (s1 - t0) / m;
    return [
      [`ett rent rum ger inget att städa (${rent ? 'val' : 'inget'})`, !rent],
      [`blod och toaletternas fläckar räknas som smuts (${dirty} rutor)`, dirty === 4],
      [`den som bor där vill städa det smutsiga rummet (${egen.toFixed(2)}), någon annan mindre (${a ? a.sc.toFixed(2) : '–'})`, rn === r && egen > 0 && (!a || a.rum !== r || a.sc < egen)],
      [`alla rutorna städas, en halv minut var för den vanliga, delat med skickligheten (${kvar} kvar, ${min.toFixed(1)} min)`, kvar === 0 && min >= 4 * SIM.stadaMin(s, p) - 0.1 && min <= 4 * SIM.stadaMin(s, p) + 2],
      [`rummet är finare rent (${del0.toFixed(2)} → ${SIM.finhetDelar(s, r).tal.toFixed(2)})`, SIM.finhetDelar(s, r).tal > del0],
      [`det räknas i byns statistik (${s.stat?.stadat ?? 0})`, (s.stat?.stadat ?? 0) >= 1],
    ];
  },
};

SCENARIER.finbrist = {
  text: 'Steg 16.3.2: rummets brist på finhet. Varje rum samlar hur mycket enklare det är än de som sover eller äter där väntat sig, gånger hur många de är och hur länge de är där, och talet glöms på ungefär ett dygn (ett år i spelet). Fyra rika som sover åtta timmar per dygn i ett rum minst 0,2 enklare än de väntat sig ger en brist över 0,25 efter ett dygn, och när rummet blivit finare än allas förväntan är bristen borta fyra dygn senare. Den som ber i trons hus räknas som den som äter där',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), r = SIM.gridOf(s).rooms.find(x => x.tiles.length && SIM.sovplatser(s, x) > 0)!;
    const fyra = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen).slice(0, 4);
    for (const p of fyra) p.forv = { f: 5000, w: 5000 }; // rika: de förväntar sig mer
    s.rumBrist = {}; SIM.finhetTimme(s); SIM.forvantanTimme(s, 3600);
    const k = SIM.rumNyckel(r), forv = Math.min(...fyra.map(p => p.finForv!));
    const enklare = Math.max(0, forv - 0.25); s.finhet![k] = enklare; // en hydda: finheten 0,25 under den som väntar sig minst
    // ett dygn: åtta timmar sömn i rummet, och timmen glömmer
    const dygn = (sova: boolean) => { for (let h = 0; h < 24; h++) { if (sova && h < 8) for (const p of fyra) SIM.forvantanTanke(s, p, r, 3600); s.now += 3600 * 1000; SIM.forvantanTimme(s, 3600); } };
    const fore = SIM.finBrist(s, r);
    dygn(true); const efterDygn = SIM.finBrist(s, r);
    // rummet får trägolv, eld och pynt: finheten över allas förväntan, och de sover där fyra dygn till
    s.finhet![k] = Math.min(1, Math.max(...fyra.map(p => p.finForv!)) + 0.1);
    for (let d = 0; d < 4; d++) dygn(true);
    const efterFyra = SIM.finBrist(s, r);
    // trons hus: den som ber där räknas som den som äter där. Rummet r görs till trons hus, och den som ber där är inte vid bordet
    const t = SIM.cloneState(testBy(25)), tr = (t.tron ?? [])[0], rT = SIM.gridOf(t).rooms.find(x => x.tiles.length && SIM.sovplatser(t, x) > 0)!;
    let ber: boolean | undefined, sover: boolean | undefined;
    if (tr) {
      if (!SIM.troshusRum(t, tr)) { const h = SIM.husById(t, rT.hus)!; h.tro = tr.id; if (!h.klar) h.klar = 1; }
      const rt = SIM.troshusRum(t, tr)!, kt = SIM.rumNyckel(rt);
      const p = SIM.living(t).find(q => !q.gast && SIM.ageOf(q, t.now) >= SIM.ALDER.vuxen)!; p.tro = tr.id; p.forv = { f: 5000, w: 5000 };
      SIM.finhetTimme(t); t.finhet![kt] = Math.max(0, p.finForv! - 0.25); // ett enkelt trons hus, 0,25 under hens förväntan
      const prova = (act: SIM.Act) => {
        t.rumBrist = {}; const i = rt.tiles[0]; p.x = i % SIM.W + 0.5; p.y = Math.floor(i / SIM.W) + 0.5;
        p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: t.now + 3600 * 1000, carry: 0 }; SIM.step(t, 60); // behoven räknas var 30:e sekund
        return t.rumBrist?.[kt] ?? 0;
      };
      const b = prova('be'), sa = prova('samla'); ber = b > sa; sover = sa >= b; // andra som sover där ger rummet en brist också
    }
    return [
      [`ett rum utan tal har ingen brist (${fore})`, fore === 0],
      [`efter ett dygn (ett år i spelet) med fyra rika som sover där är bristen ${efterDygn.toFixed(2)}`, efterDygn > 0.25],
      [`fyra dygn efter att rummet blivit finare än allas förväntan är bristen ${efterFyra}`, efterFyra === 0],
      [`den som ber i trons hus ger trons hus en brist (${ber === undefined ? 'ingen tro i byn' : ber ? 'ja' : 'nej'}), mer än den som gör något annat där (${sover ? 'nej' : 'ja'})`, ber === true && sover === false],
    ];
  },
};

SCENARIER.forvantan = {
  text: 'Steg 14.1.3: den rika, ledaren och den kända förväntar sig ett finare rum; under förväntan ger en dålig tanke och över en god, och finheten syns i husets pris',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), rum = SIM.gridOf(s).rooms.filter(r => r.tiles.length && r.hus !== undefined && SIM.sovplatser(s, r) > 0), r = rum[0];
    const p = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && s.styre?.ledare !== q.id)!;
    const med = (w: number) => { p.forv = { f: w, w }; return SIM.forvantanAv(s, p); };
    const fattig = med(20), rik = med(2000), van = med(150);
    const l0 = s.styre?.ledare; if (s.styre) s.styre.ledare = p.id; const ledare = SIM.forvantanAv(s, p); if (s.styre) s.styre.ledare = l0;
    SIM.finhetTimme(s); SIM.forvantanTimme(s);
    const f = SIM.finhetAv(s, r)!, tankar = () => p.thoughts.filter(t => t.k === 'rumFint' || t.k === 'rumEnkelt');
    p.thoughts = []; p.finForv = f + 0.3; SIM.forvantanTanke(s, p, r, 3600); const dalig = tankar()[0];
    p.thoughts = []; p.finForv = Math.max(0, f - 0.3); SIM.forvantanTanke(s, p, r, 3600); const god = tankar()[0];
    const h = SIM.husById(s, r.hus)!, pris = () => SIM.saljPris(s, h), satt = (v: number) => { for (const k in s.finhet) s.finhet![k] = v; };
    satt(0.1); const billig = pris(); satt(0.9); const dyr = pris();
    const barn = SIM.living(s).filter(q => SIM.ageOf(q, s.now) < SIM.ALDER.vuxen && !q.gast);
    return [
      [`den rika väntar sig mer än den fattiga (${fattig.toFixed(2)} < ${van.toFixed(2)} < ${rik.toFixed(2)})`, fattig < van && van < rik],
      [`ledaren väntar sig mer (${van.toFixed(2)} → ${ledare.toFixed(2)})`, !s.styre || ledare > van],
      [`ett rum under förväntan ger en dålig tanke (${dalig?.k})`, dalig?.k === 'rumEnkelt'],
      [`ett rum över förväntan ger en god tanke (${god?.k}, rummets finhet ${f.toFixed(2)})`, god?.k === 'rumFint'],
      [`ett finare hus kostar mer (${billig.toFixed(0)} → ${dyr.toFixed(0)})`, dyr > billig],
      [`alla har en förväntan, också barnen (${barn.length} barn)`, SIM.living(s).every(q => q.finForv !== undefined)],
    ];
  },
};

SCENARIER.foretag = {
  text: 'Steg 14.1.5: ett företag är en ägare, ett hus och verksamheter utan egen kassa; det startas när det lönar sig, huset byggs med byggsystemet och företaget följer huset när det ärvs',
  kor: () => {
    const s = SIM.cloneState(testBy(25, naraGranne));
    s.foretag = []; s.foretagLart = undefined; // inga företag, och inget byn lärt sig av ett som stängts (stangning.ts) i den sparade byn
    const vux = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    const fin = SIM.FOOD.find(k => SIM.maltidsNiva(k) === 'fin')!;
    // den goda maten är ägarens: kunderna har ingen hemma (den som har fin mat hemma vinner inget på att äta ute, VERKSAMHETER.servering.noje)
    const utanFinMat = (b: SIM.State) => { for (const k of SIM.FOOD) if (SIM.maltidsNiva(k) === 'fin') SIM.setAmount(b, k, 0); };
    // ägaren är den som det lönar sig mest för när maten och kunderna finns (prövat i en kopia av byn)
    const prov = SIM.cloneState(s); utanFinMat(prov); for (const q of vux) SIM.laggIn(prov, 'silver', 200, q.id);
    const kan = (q: typeof vux[number]) => { const c = SIM.cloneState(prov); SIM.laggIn(c, fin, 400, q.id); return SIM.startPoang(c, q.id, ['servering']).poang; };
    const p = [...vux].map(q => ({ q, v: kan(q) })).sort((x, y) => y.v - x.v)[0].q, arvinge = vux.find(q => q !== p)!;
    // utan kunder som kan betala: ägaren har maten, men ingen annan har silver eller något över att betala med (steg 15.1.29)
    const fattig = SIM.cloneState(s); utanFinMat(fattig); SIM.laggIn(fattig, fin, 400, p.id);
    for (const q of SIM.living(fattig)) if (q.id !== p.id) for (const w of SIM.personPart(fattig, q).over([])) if (!w.t) SIM.use(fattig, undefined, w.k, w.n, false, q.id);
    const spara = JSON.stringify(s.foretag), utan = SIM.startPoang(fattig, p.id, ['servering']);
    // gott om mat som är god nog, och kunder som kan betala
    utanFinMat(s); SIM.laggIn(s, fin, 400, p.id);
    for (const q of vux) SIM.laggIn(s, 'silver', 200, q.id);
    const med = SIM.startPoang(s, p.id, ['servering']), b = SIM.bastaStart(s);
    const hi = SIM.efterfragan(s, 'servering', p.id);
    const f = SIM.starta(s, p.id, ['servering']); SIM.laggIn(s, fin, 20, arvinge.id); // arvingen har också mat att sälja (steg 16.3.234)
    const kvar = SIM.efterfragan(s, 'servering', arvinge.id);
    const a = SIM.foretagKrok.akut(s), bygger = SIM.BYGGNADER.naringshus.akut!(s);
    // huset: ett som är klart och blir ägarens
    const h = SIM.housesOf(s).find(x => x.klar && x.tro === undefined && x.fn !== 'naringshus' && SIM.gridOf(s).rooms.some(r => r.hus === x.id && r.tiles.length > 5))!;
    const fn0 = h.fn; h.fn = 'naringshus' as never; h.ag = p.id;
    SIM.foretagTimme(s);
    const fick = f.hus === h.id, klarAkut = SIM.foretagKrok.akut(s).v, bordrum = SIM.foretagBord.rum(s);
    h.ag = arvinge.id; SIM.foretagTimme(s); const arvt = f.ag === arvinge.id;
    h.fn = fn0; SIM.foretagTimme(s); const utanHus = f.hus !== h.id; // (har ägaren ett annat företagshus flyttar företaget dit)
    return [
      [`utan kunder som kan betala lönar det sig inte (${utan.poang.toFixed(2)}, ${spara})`, utan.poang <= 0],
      [`med god mat och kunder med silver lönar det sig (${med.poang.toFixed(2)}, ${med.kunder.toFixed(1)} kunder per dygn)`, med.poang > 0],
      [`någon i byn skulle starta ett (${b ? b.verk.join('+') + ' ' + b.poang.toFixed(2) : 'ingen'})`, !!b],
      [`det som redan säljs efterfrågas inte en gång till (${hi.kunder.toFixed(1)} → ${kvar.kunder.toFixed(1)})`, kvar.kunder < hi.kunder],
      [`huset blir ett bygge för ägaren (akut ${a.v}, ägare ${a.ag === p.id})`, a.v > 0 && a.ag === p.id && bygger.v === a.v],
      [`huset blir företagets när det är klart (${fick}), och inget mer byggs (${klarAkut})`, fick && klarAkut === 0],
      [`företagets rum vill ha platser vid bord (${bordrum[0]?.folk ?? 0})`, bordrum.length === 1 && bordrum[0].folk >= 2],
      [`företaget följer huset när det ärvs`, arvt],
      [`när huset får en annan funktion lämnar företaget det (${f.hus === undefined ? 'inget hus' : 'ägarens andra hus'})`, utanHus],
      [`registret har raderna servering och dryck`, !!SIM.VERKSAMHETER.servering && !!SIM.VERKSAMHETER.dryck],
    ];
  },
};

// steg 14.1.7: ägaren anställer den som betjänar när kunder fått gå
SCENARIER.anstalld = {
  text: 'Steg 14.1.7: ägaren anställer med dagsarbetet när hens timmar inte räcker och kunderna som går är värda mer än lönen, och betalar med silvret och det hen har över (steg 15.1.27); den anställda betjänar',
  kor: () => {
    const { s, p, f } = foretagBy(), utan = SIM.DAGSVERK.foretag.bud(s).length;
    SIM.laggIn(s, 'silver', 40, p.id);
    f.salt = { servering: 6 }; f.vinst = 9; f.lamnat = 6;
    const bud = SIM.DAGSVERK.foretag.bud(s)[0];
    for (const q of s.people) q.anst = undefined;
    SIM.anstallDygn(s);
    const a = s.anst?.find(q => q.arb === 'foretag'), q = a && SIM.byId(s, a.p), w = q ? SIM.betjanar(s, q, f) : 0;
    // den anställda kallas till disken när ägaren sover
    let kallad = false;
    if (q) {
      const k = SIM.living(s).find(x => x !== q && x !== p && SIM.erbjudandet(s, x, 'servering')), e = k && SIM.erbjudandet(s, k, 'servering');
      if (k && e) { const st = SIM.stallIKo(s, k, e); k.x = st.spot.x; k.y = st.spot.y; k.task = { act: 'koaDisk', phase: 'do', tx: k.x, ty: k.y, until: s.now + 8 * 60000, carry: 0, why: '', ref: f.id }; }
      p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 3600000, carry: 0, why: '' };
      q.task = undefined;
      kallad = SIM.betjanVal(s, q)?.f === f;
      f.ko = [];
    }
    if (a) a.verk = 1;
    const s0 = q ? SIM.ownsAmount(s, q, 'silver') : 0;
    SIM.lonDygn(s);
    f.lamnat = 0;
    // en ägare utan silver men med mat över anställer med det hen har (steg 15.1.27)
    const b2 = foretagBy(); SIM.setAmount(b2.s, 'silver', 0);
    b2.f.salt = { servering: 6 }; b2.f.vinst = 9; b2.f.lamnat = 6;
    const silver2 = SIM.ownsId(b2.s, b2.p.id, 'silver'), bud2 = SIM.DAGSVERK.foretag.bud(b2.s)[0];
    for (const x of b2.s.people) x.anst = undefined;
    SIM.anstallDygn(b2.s);
    const a2 = b2.s.anst?.find(x => x.arb === 'foretag');
    return [
      [`ägaren utan silver (${silver2}) men med mat över kan betala (tak ${bud2?.tak}) och anställer (${a2 ? SIM.byId(b2.s, a2.p)?.name : 'ingen'})`, silver2 < 1 && (bud2?.tak ?? 0) >= 1 && !!a2],
      [`utan kunder som går anställs ingen (${utan})`, utan === 0],
      [`budet följer det kunderna hade gett (${bud?.tim.toFixed(0)} per timme, högst ${bud?.timMax?.toFixed(2)} timmar)`, !!bud && bud.tim * bud.timMax! > 1 && bud.mal === f.id],
      [`någon anställs för mindre än det är värt (${q?.name}, ${a?.lon} silver)`, !!a && a.lon >= 1 && a.lon <= bud.tim * bud.timMax!],
      [`den anställda betjänar och väljer disken (${w})`, w === 1 && kallad],
      [`lönen betalas (${q ? SIM.ownsAmount(s, q, 'silver') - s0 : 0})`, !!q && SIM.ownsAmount(s, q, 'silver') - s0 === a!.lon],
      [`räcker timmarna igen görs inget bud (${SIM.DAGSVERK.foretag.bud(s).length})`, SIM.DAGSVERK.foretag.bud(s).length === 0],
    ];
  },
};

// lagerplatserna utom de som täcker någon ruta i rummet r: ett förrådshus har sin lagerplats från innerväggen (husKlar), så hörnet
// behöver inte vara en golvruta i rummet
const utanLagerplats = (s: SIM.State, r: SIM.Rum) => (s.lagren ?? []).filter(z => !r.tiles.some(t => { const x = t % SIM.W, y = Math.floor(t / SIM.W); return x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h; }));
// en by med ett företag: ett hus med disk och bord (också för de andra scenarierna)
export function foretagBy(verk = ['servering'], silver = 60) {
  // en by med minst tio vuxna och ett hus som rymmer disken och bordet
  const s = SIM.cloneState(testBy(25, b => SIM.living(b).filter(q => !q.gast && SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen && SIM.kanGa(q)).length >= 10 && SIM.gridOf(b).rooms.some(x => x.hus !== undefined && SIM.husById(b, x.hus)?.klar && SIM.husById(b, x.hus)!.tro === undefined && x.tiles.length >= 12))), W = SIM.W;
  const vux = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
  const p = vux[0];
  const r = [...SIM.gridOf(s).rooms].filter(x => x.hus !== undefined && SIM.husById(s, x.hus)?.klar && SIM.husById(s, x.hus)!.tro === undefined).sort((a, b) => b.tiles.length - a.tiles.length)[0];
  const h = SIM.husById(s, r.hus)!, i = new Set(r.tiles);
  h.fn = 'naringshus' as never; h.ag = p.id;
  s.stationer = s.stationer!.filter(t => !i.has(t.y * W + t.x));
  s.lagren = utanLagerplats(s, r);
  s.stackar = (s.stackar ?? []).filter(a => !i.has(Math.floor(a.y) * W + Math.floor(a.x)));
  // golvet är städat: den sparade byn kan ha blod och toa-fläckar i rummet, och det enkla rummet är det scenarierna prövar (städningen prövas i stada)
  s.flackar = (s.flackar ?? []).filter(q => !i.has(q.i)); s.blod = (s.blod ?? []).filter(b => !i.has(Math.floor(b.y) * W + Math.floor(b.x)));
  const stall = (k: string, x: number, y: number) => { const t = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x, y, kvar: 0, inne: 1 } as unknown as SIM.Station; s.stationer!.push(t); SIM.touch(s); return t; };
  // två rutor bredvid varandra i rummet, inte i ingången och så att golvet fortfarande nås från dörren (som för en station i spelet, golvNas)
  const ok = (x: number, y: number) => [0, 1].every(d => i.has(y * W + x + d)) && SIM.golvNas(s, r, [y * W + x, y * W + x + 1]);
  const d0 = r.tiles.find(t => ok(t % W, Math.floor(t / W)) && i.has(t + W) && i.has(t + W + 1))!;
  const disk = stall('disk', d0 % W, Math.floor(d0 / W));
  const b0 = [...r.tiles].reverse().find(t => ok(t % W, Math.floor(t / W)) && (Math.floor(t / W) > disk.y + 2 || Math.abs(t % W - disk.x) > 2))!;
  stall('bord', b0 % W, Math.floor(b0 / W));
  const fin = SIM.FOOD.find(k => SIM.maltidsNiva(k) === 'fin')!;
  SIM.laggIn(s, fin, 300, p.id);
  for (const q of vux) if (q !== p) SIM.laggIn(s, 'silver', silver, q.id);
  // inga andra företag, inget byn lärt sig av ett som stängts (stangning.ts) och ingen företagsstatistik i den sparade byn: den första
  // kunden i scenariot är byns första (forstaGang)
  s.foretag = []; s.foretagLart = undefined; for (const k in s.stat ?? {}) if (k.startsWith('foretag')) delete s.stat![k]; const f = SIM.starta(s, p.id, verk); SIM.foretagTimme(s); SIM.finhetTimme(s);
  return { s, p, f, h, r, disk, fin, vux: vux.filter(q => q !== p && !SIM.familjOf(s, p.id).includes(q)) };
}

SCENARIER.kassa = {
  text: 'Steg 14.1.6: kunden köper maten vid disken när den är mer värd än den kostar, väntar där tills någon betjänar, och går om det dröjer för länge; poängen för att betjäna växer med kön och väntan',
  kor: () => {
    const { s, p, f, disk, fin, vux } = foretagBy(), m = 60000, kan = vux.filter(q => SIM.erbjudandet(s, q, 'servering')), k = kan[0], k2 = kan[1];
    const oppet = SIM.oppna(s, f), e = SIM.erbjudandet(s, k, 'servering');
    const dyr = (() => { f.pris = { servering: 50 }; const x = SIM.erbjudandet(s, k, 'servering'); f.pris = undefined; return x; })();
    const stalla = (q: typeof k, dt = 0) => { const x = SIM.erbjudandet(s, q, 'servering'); if (!x) return false; const o = SIM.stallIKo(s, q, x); q.x = o.spot.x; q.y = o.spot.y; q.task = { act: 'koaDisk', phase: 'do', tx: o.spot.x, ty: o.spot.y, until: s.now + o.dur - dt, carry: 0, why: o.why, ref: o.ref }; f.ko![f.ko!.length - 1].t = s.now - dt; return true; };
    if (e) stalla(k);
    const p1 = SIM.betjanPoang(s, p, f);
    f.ko![0].t -= 4 * m; const p2 = SIM.betjanPoang(s, p, f);
    if (k2) stalla(k2); const p3 = SIM.betjanPoang(s, p, f);
    const platser = new Set((f.ko ?? []).map(r => { const q = SIM.byId(s, r.p)!; return `${Math.floor(q.x)},${Math.floor(q.y)}`; }));
    const annan = vux.find(q => q !== k && q !== k2), pa = annan ? SIM.betjanPoang(s, annan, f) : 0;
    // ägaren kallas till disken, väljer att betjäna och kunden får sin mat
    const silver0 = SIM.ownsAmount(s, k, 'silver'), varor0 = SIM.ownsId(s, p.id, fin), hung0 = k.hunger = 0.4;
    const b = SIM.betjanVal(s, p);
    p.task = { act: 'betjana', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id };
    for (const a of s.stackar!) if (a.k === fin) { a.x = Math.floor(p.x); a.y = Math.floor(p.y); } // maten ligger framme vid disken
    SIM.touch(s);
    SIM.betjanaKlar(s, p, p.task!); p.task = undefined;
    const mat = k.hunger > hung0, betalt = silver0 - SIM.ownsAmount(s, k, 'silver'), salt = f.salt?.servering ?? 0, sitter = k.task?.act;
    // den andra väntar för länge
    const l0 = f.lamnat ?? 0; if (k2?.task) SIM.koaKlar(s, k2, k2.task);
    // i spelet: byn går och någon köper själv
    const s2 = foretagBy(); let kopt = 0;
    for (const q of s2.vux) { q.hunger = 0.25; q.task = undefined; }
    s2.p.task = undefined; s2.p.hunger = 1;
    for (let j = 0; j < 1800 && !kopt; j++) { s2.s.now += 2000; SIM.step(s2.s, 2); kopt = s2.s.stat?.foretagSalt ?? 0; }
    return [
      [`serveringen är öppen med bord och disk (${oppet.join(',')})`, oppet.includes('servering')],
      [`kunden vill köpa (${e?.k} för ${e?.pris.toFixed(1)}, vinner ${e?.net.toFixed(2)}), men inte till femtio gånger priset`, !!e && !dyr],
      [`poängen för att betjäna växer med väntan och kön (${p1.toFixed(2)} < ${p2.toFixed(2)} < ${p3.toFixed(2)})`, p1 > 0 && p1 < p2 && p2 < p3],
      [`kunderna står på varsin plats i kön (${platser.size})`, platser.size === 2],
      [`flera vill köpa (${kan.length})`, kan.length >= 2],
      [`bara den som arbetar i företaget betjänar (${pa})`, pa === 0],
      [`ägaren väljer att betjäna (${b?.f.namn})`, b?.f === f],
      [`kunden äter och betalar, och det sålda räknas (${betalt} silver, ${salt}, ${(varor0 - SIM.ownsId(s, p.id, fin)).toFixed(1)} mat)`, mat && salt === 1 && varor0 - SIM.ownsId(s, p.id, fin) >= 0.9],
      [`kunden sätter sig vid bordet (${sitter})`, sitter === 'maltid'],
      [`den som väntat för länge går, med en dålig tanke (${(f.lamnat ?? 0) - l0})`, (f.lamnat ?? 0) === l0 + 1 && k2!.thoughts.some(t => t.k === 'vantadeForgaves')],
      [`i byn köper någon själv (${kopt} köp, gått ${s2.s.stat?.koLamnat ?? 0})`, kopt > 0],
      [`disken är en station av virke`, disk.k === 'disk' && !!SIM.stationDef('disk')?.av],
    ];
  },
};

// steg 14.1.8: affären säljer det som ligger på varubordet
SCENARIER.affar = {
  text: 'Steg 14.1.8: ägaren ställer fram det hen har över och som andra saknar på varubordet, kunden betalar vid disken och får saken, och det andra i byn bär inte bort det som är framme',
  kor: () => {
    const { s, p, f, vux, fin } = foretagBy(['affar']);
    for (const q of s.people) q.task = undefined;
    for (const m of SIM.FOOD) if (m !== fin) SIM.setAmount(s, m, 0); // (bara ägaren har mat)
    const v1 = SIM.stationSite(s, 'varubord')!;
    const brist0 = (SIM.STATIONER.varubord as SIM.StationDef).brist!(s, 'varubord'), utan = SIM.oppna(s, f).includes('affar');
    const vb = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: v1.x, y: v1.y, rot: v1.rot, kvar: 0, inne: 1 } as unknown as SIM.Station; s.stationer!.push(vb); SIM.touch(s);
    const vr = (i: number) => vb.rot ? { x: vb.x, y: vb.y + i } : { x: vb.x + i, y: vb.y };
    // de andra har inget metspö längre, och ägaren har två
    const k = 'metspo', utanKniv = (b: SIM.State) => { b.ting = SIM.tingOf(b).filter(t => t.k !== k); for (const q of SIM.living(b)) q.bruk = undefined; };
    utanKniv(s);
    for (const q of vux) SIM.laggIn(s, 'silver', 60, q.id);
    const a1 = SIM.addTool(s, k as never, p), a2 = SIM.addTool(s, k as never, p); a2.agare = a1.agare = p.id;
    SIM.placeTools(s); for (const q of vux) SIM.saknarNu(s, q);
    const val = SIM.stallaVal(s, p), annan = vux[vux.length - 1], va = SIM.stallaVal(s, annan);
    const gor = (h: SIM.HyllVara) => {
      p.x = h.x + 0.5; p.y = h.y + 0.5; p.task = { act: 'stallaFram', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id, tool: h.k } as SIM.Task;
      SIM.stallaKlar(s, p, p.task); const d = SIM.backSpot(s, p.task); p.task.phase = 'back'; p.task.tx = d.x; p.task.ty = d.y;
      const ok = SIM.stallaFramme(s, p.task); p.task = undefined; return ok;
    };
    const ok = val ? gor(val.h) : false, hylla = SIM.hyllan(s, f), pa = hylla.every(h => vr(0).x === h.x && vr(0).y === h.y || vr(1).x === h.x && vr(1).y === h.y);
    const lagrad = SIM.isStored(s, vb.x, vb.y), vakt = SIM.lagerVakt(s), bar = SIM.haulJob(s), ute = bar && Math.floor(bar.x) === vb.x && Math.floor(bar.y) === vb.y;
    // en hög: virke som någon saknar
    SIM.stacksOf(s).push({ k: 'virke', n: 6, c: 1, ...vr(1), ag: { [p.id]: 6 } }); SIM.changed(s);
    f.pris = { affar: 0.5 }; // (ett lågt pris, så att köpet inte hänger på vad kunden råkar ha att betala med)
    const kund = vux.find(q => SIM.erbjudandet(s, q, 'affar')), kanske = kund && SIM.erbjudandet(s, kund, 'affar'), dyr = (() => { f.pris = { affar: 80 }; const x = kund && SIM.erbjudandet(s, kund, 'affar'); f.pris = { affar: 0.5 }; return x; })();
    let kopt = false, betalt = 0, bytt = false;
    if (kund && kanske) {
      const o = SIM.stallIKo(s, kund, kanske); kund.x = o.spot.x; kund.y = o.spot.y; kund.task = { act: 'koaDisk', phase: 'do', tx: kund.x, ty: kund.y, until: s.now + 480000, carry: 0, why: '', ref: f.id };
      const n0 = SIM.ownsAmount(s, p, 'silver');
      p.task = { act: 'betjana', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id };
      SIM.betjanaKlar(s, p, p.task); kopt = (f.salt?.affar ?? 0) === 1; betalt = SIM.ownsAmount(s, p, 'silver') - n0;
      bytt = (kund.task?.items?.[kanske.k] ?? 0) > 0 || SIM.tingOf(s).some(t => t.k === kanske.k && t.agare === kund.id);
    }
    // högen köps och bärs hem av kunden
    const h = SIM.hyllan(s, f).find(q => q.k === 'virke')!; annan.task = undefined;
    const tog = h ? SIM.taVaran(s, f, annan, h, 2) : 0, kvar = SIM.hyllan(s, f).find(q => q.k === 'virke')?.n ?? 0, bars = annan.task as SIM.Task | undefined;
    // i spelet: byn går och någon köper själv
    const s2 = foretagBy(['affar']); utanKniv(s2.s); for (const q of s2.vux) { q.habit = { ...q.habit, fiske: 200 } as never; q.task = undefined; } s2.s.stationer!.push({ ...vb } as never); SIM.touch(s2.s);
    for (let i = 0; i < 12; i++) { const t = SIM.addTool(s2.s, k, s2.p); t.agare = s2.p.id; if (!i) { t.x = vb.x; t.y = vb.y; } } SIM.placeTools(s2.s); SIM.touch(s2.s);
    let stallt = 0, salt = 0;
    for (let j = 0; j < 7200 && !(stallt && salt); j++) { s2.s.now += 2000; SIM.step(s2.s, 2); stallt = s2.s.stat?.stalltFram ?? 0; salt = s2.s.stat?.foretagSalt_affar ?? 0; }
    return [
      [`utan varubord är affären stängd och vill ha ett, som ett hushåll som saknar det (${brist0.toFixed(2)}, steg 16.1.156)`, !utan && Math.abs(brist0 - Math.min(1, 1 / Math.max(1, SIM.hushall(s)))) < 1e-9],
      [`ägaren vill ställa fram det någon saknar (${val?.h.k}, ${val?.sc.toFixed(2)}), en annan inte`, !!val && !va],
      [`det ställs på varubordet (${hylla.map(x => x.k).join(',')})`, ok && pa && hylla.length === 1],
      [`varubordet hör till förrådet, men ingen bär bort det som är framme (${vakt.join(';')})`, lagrad && !ute && !vakt.length],
      [`affären är öppen`, SIM.oppna(s, f).includes('affar')],
      [`den som saknar något köper (${kanske?.k} för ${kanske?.pris}), men inte till åttio gånger priset`, !!kanske && !dyr],
      [`köpet blir av (${betalt} silver) och saken är kundens`, kopt && bytt],
      [`en hög tas ur affären och bärs hem (${tog}, kvar ${kvar})`, tog === 2 && kvar >= 3 && bars?.items?.virke === 2 && bars.phase === 'back'],
      [`i byn ställs varor fram och köps (${stallt}, ${salt})`, stallt > 0 && salt > 0],
    ];
  },
};

// steg 14.1.9: två serveringar i byn (foretagBy ger den ena, det största huset kvar blir den andra)
export function tvaForetag() {
  const b = foretagBy(), { s, vux, fin } = b, W = SIM.W;
  const p2 = vux[0], r2 = [...SIM.gridOf(s).rooms].filter(x => x.hus !== undefined && x.hus !== b.h.id && SIM.husById(s, x.hus)?.klar && SIM.husById(s, x.hus)!.tro === undefined).sort((a, c) => c.tiles.length - a.tiles.length)[0];
  const h2 = SIM.husById(s, r2.hus)!, i = new Set(r2.tiles);
  h2.fn = 'naringshus' as never; h2.ag = p2.id;
  s.stationer = s.stationer!.filter(t => !i.has(t.y * W + t.x));
  s.lagren = utanLagerplats(s, r2);
  s.stackar = (s.stackar ?? []).filter(a => !i.has(Math.floor(a.y) * W + Math.floor(a.x)));
  const f2 = SIM.starta(s, p2.id, ['servering']); SIM.touch(s); SIM.foretagTimme(s);
  for (const k of ['disk', 'bord']) { const t = SIM.stationSite(s, k); if (t && i.has(t.y * W + t.x)) { s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: t.x, y: t.y, rot: t.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s); } }
  if (!s.stationer!.some(t => t.k === 'bord' && i.has(t.y * W + t.x))) { const j = r2.tiles.find(t => i.has(t + 1) && i.has(t + W) && !s.stationer!.some(q => Math.abs(q.x - t % W) < 2 && Math.abs(q.y - Math.floor(t / W)) < 2))!; s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bord', x: j % W, y: Math.floor(j / W), kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s); }
  SIM.laggIn(s, fin, 300, p2.id);
  return { ...b, f2, r2, p2, vux: vux.filter(q => q !== p2 && !SIM.familjOf(s, p2.id).includes(q)) };
}
SCENARIER.konkurrens = {
  text: 'Steg 14.1.9: kunden väljer företaget efter priset och finheten mot sin förväntan, liknande företag delar kunderna, priset följer dem som köper och avstår, och ägaren gör rummet finare när kunderna väntat sig det',
  kor: () => {
    const { s, p, f, f2, r, r2, vux } = tvaForetag(), oppna = [f, f2].map(x => SIM.oppna(s, x).includes('servering'));
    const nyckel = (x: typeof r) => SIM.rumNyckel(x);
    const satt = (a: number, b: number) => { s.finhet = { ...s.finhet, [nyckel(r)]: a, [nyckel(r2)]: b }; };
    // kunderna har ingen egen mat över (den sparade byn kan ha gett dem mycket, och då är en måltid värd hälften för alla)
    const ids = new Set(vux.map(q => String(q.id)));
    s.stackar = (s.stackar ?? []).map(a => a.ag && SIM.FOOD.includes(a.k) ? { ...a, ag: Object.fromEntries(Object.entries(a.ag).filter(([id]) => !ids.has(id))) } : a);
    for (const q of vux) { q.finForv = 0.3; q.hunger = 0.4; }
    // hälften står nära var disk, så att avståndet inte avgör allt
    const d1 = SIM.diskarAv(s, f)[0], d2 = SIM.diskarAv(s, f2)[0];
    vux.forEach((q, i) => { const d = i % 2 ? d2 : d1; q.x = d.x + 0.5; q.y = d.y + 2.5; q.task = undefined; });
    const val = (x: typeof f) => vux.filter(q => SIM.erbjudandet(s, q, 'servering')?.f === x).length;
    satt(0.3, 0.3); f.pris = { servering: 1 }; f2.pris = { servering: 1 };
    f.dag = f2.dag = f.gap = f2.gap = undefined; const lika = [val(f), val(f2)], nej = Object.entries((f2 as SIM.Foretag).dag ?? {}).reduce((n, [q, d]) => n + (q.split(':')[0] === 'servering' ? d.nej?.length ?? 0 : 0), 0); // per vara (steg 15.1.98)
    f.pris = { servering: 2.5 }; const dyr = [val(f), val(f2)];
    satt(0.9, 0.1); f.pris = { servering: 1 }; const fint = [val(f), val(f2)];
    // den kräsne går till det fina och dyra, den som inte väntar sig något till det billiga
    satt(0.95, 0.15); f.pris = { servering: 2 }; f2.pris = { servering: 0.8 }; // priset är i silver (steg 15.1.17) och rätterna har sitt värde ur ingredienserna (steg 15.1.33): med 3 blir det fina för dyrt för alla, med 1,3 för billigt; 1,6–2 ger var sina kunder
    vux.forEach((q, i) => { q.finForv = i % 2 ? 0.55 : 0.05; });
    const nisch = [val(f), val(f2)];
    // priset: köper alla går det upp, avstår alla går det ner
    f.pris = f2.pris = undefined; f.dag = { servering: { salt: 6, nej: [1] } }; f2.dag = { servering: { salt: 0, nej: [1, 2, 3] } };
    f.gap = { n: 4, v: 1.2, vem: [] };
    for (const g of SIM.dygnet) g(s);
    const upp = f.pris!.servering, ner = f2.pris!.servering, finare = SIM.foretagBord.finare(s, p);
    const G = SIM.saljPart(s, f)!, fin = SIM.varorAv(s, f, 'servering', G)[0];
    f.pris = { servering: 0.01 }; const golv = SIM.prisAv(s, f, 'servering', fin, G), eget = SIM.grundvarde(fin) * G.varde(fin) / SIM.silverVarde(G); // i silver (steg 15.1.17)
    f.enkelt = 0; const nojd = SIM.foretagBord.finare(s, p);
    return [
      [`båda serveringarna är öppna (${oppna.join(',')})`, oppna.every(Boolean)],
      [`lika företag delar kunderna (${lika.join(' och ')} av ${vux.length})`, lika[0] > 0 && lika[1] > 0],
      [`den som valt det andra räknas som den som avstod (${nej})`, nej > 0],
      [`blir det ena dyrare går kunderna till det andra (${dyr.join(' och ')})`, dyr[0] < lika[0] && dyr[1] >= lika[1]],
      [`det finare rummet drar kunderna (${fint.join(' och ')})`, fint[0] > lika[0]],
      [`det dyra fina och det billiga enkla har var sina kunder (${nisch.join(' och ')})`, nisch[0] > 0 && nisch[1] > 0],
      [`priset går upp när många köper och ner när de avstår (${upp.toFixed(2)}, ${ner.toFixed(2)})`, upp > 1 && ner < 1],
      [`ingen säljer under det varan är värd för ägaren (${golv} mot ${eget.toFixed(2)})`, golv >= eget - 1e-9],
      [`ägaren vill göra rummet finare när kunderna väntat sig det (${finare?.lust.toFixed(2)}), annars inte`, !!finare && finare.r.hus === r.hus && !nojd],
    ];
  },
};

SCENARIER.foretagsrykte = {
  text: 'Steg 14.1.10: varje besök ger ett omdöme (kvaliteten, priset, finheten och väntan), omdömena är företagets rykte, de sprids i samtalen och till grannbyarna, och kunden går hellre dit hen var nöjd',
  kor: () => {
    const { s, f, f2, r, vux } = tvaForetag(), [a, b] = vux, c = SIM.living(s).find(q => q !== a && q !== b && q.id !== f.ag)!;
    for (const q of vux) { q.finForv = 0.3; q.hunger = 0.4; }
    s.finhet = { ...s.finhet, [SIM.rumNyckel(r)]: 0.3 };
    const om = (o: Partial<SIM.Besok>) => SIM.omdomeAv({ s, p: a, f, v: 'servering', far: 4, net: 1.6, kv: 1, vantat: 4, ...o });
    const mitt = om({}), kv = om({ kv: 1.5 }), pris = om({ net: 0.4 }), kort = om({ vantat: 0.2 });
    const fint = (() => { s.finhet![SIM.rumNyckel(r)] = 0.8; const x = om({}); s.finhet![SIM.rumNyckel(r)] = 0.3; return x; })();
    for (const g of SIM.omdome) g(s, a, f, { v: 'servering', far: 4, net: 3.8, kv: 1.5, vantat: 0.2 });
    for (const g of SIM.omdome) g(s, b, f2);
    const gott = a.omd![f.id].v, daligt = b.omd![f2.id].v, rykt = SIM.ryktet(s, f), rykt2 = SIM.ryktet(s, f2);
    // samtalet: den som inte varit där hör, den som varit där ändrar sig mindre
    SIM.berattaForetag(s, a, c); const horde = c.omd?.[f.id]?.v ?? 0;
    b.omd![f.id] = { v: 0, n: 4 }; SIM.berattaForetag(s, a, b); const varit = b.omd![f.id].v; delete b.omd![f.id];
    // valet: allt lika utom det man tycker
    f.pris = f2.pris = undefined; a.omd = { [f.id]: { v: 1, n: 1 } }; const valG = SIM.tycker.reduce((x, g) => x + g(s, a, f, 'servering'), 0); a.omd = { [f.id]: { v: -1, n: 1 } }; const valD = SIM.tycker.reduce((x, g) => x + g(s, a, f, 'servering'), 0);
    // grannbyn, med den som reser och med gästen som går hem
    a.omd = { [f.id]: { v: 0.9, n: 2 } }; for (const g of SIM.motkrok) g(s, 5, [a]); const by = SIM.ryktetI(f, 5), by2 = SIM.ryktetI(f, 6);
    const k = SIM.klanerOf(s).find(q => q.rad !== undefined); let hem = 0;
    if (k) { const g = { ...a, omd: undefined, gast: { sort: 'framling', klan: k.id } } as unknown as typeof a; if (g) { g.omd = { [f2.id]: { v: -0.8, n: 1 } }; SIM.hemkrok.forEach(q => q(s, g)); hem = SIM.ryktetI(f2, k.rad!); } }
    // ett stängt företag glöms
    s.foretag = s.foretag!.filter(q => q !== f2); for (const g of SIM.dygnet) g(s);
    return [
      [`kvaliteten, priset, finheten och väntan gör omdömet (${[mitt, kv, pris, fint, kort].map(x => x.toFixed(2)).join(', ')})`, kv > mitt && pris < mitt && fint > mitt && kort > mitt],
      [`det goda besöket ger ett gott omdöme och den som gick utan ett dåligt (${gott.toFixed(2)}, ${daligt.toFixed(2)})`, gott > 0.4 && daligt < -0.3],
      [`omdömena är företagets rykte (${rykt?.toFixed(2)}, ${rykt2?.toFixed(2)})`, rykt === gott && rykt2 === daligt],
      [`i samtalet hör den andra om det (${horde.toFixed(2)}), den som varit där själv ändrar sig mindre (${varit.toFixed(2)})`, horde > varit && varit > 0],
      [`man går hellre dit man var nöjd (${valG.toFixed(2)} mot ${valD.toFixed(2)})`, valG > valD + 0.5],
      [`grannbyn hör av den som reser (${by.toFixed(2)}), en annan by inte (${by2})`, by > 0 && by2 === 0],
      [`och av gästen som går hem (${hem.toFixed(2)})`, !k || hem < 0],
      ['det man tyckt om ett stängt företag glöms', b.omd?.[f2.id] === undefined],
    ];
  },
};

SCENARIER.foretagsgast = {
  text: 'Steg 14.1.11: grannbyarnas folk kommer till företagen efter relationen och ryktet (finare med gott rykte, aldrig från en ovän), köper vid disken som kunder, och hur de blev bemötta ändrar relationen. Steg 16.3.249: med ett gott rykte kommer också hövdingen från en grannby, med hövdingens rang och silver',
  kor: () => {
    const { s, p, f, r, disk, fin } = foretagBy(), k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, rad = s.varld!.rader!.find(q => q.nr === k.rad)!;
    for (const q of SIM.living(s)) q.task = undefined;
    k.inst = 0; const neutral = SIM.lockar(f, k), finN = SIM.finChans(f, k);
    k.inst = 60; const van = SIM.lockar(f, k); k.inst = -15; const lite = SIM.lockar(f, k), finL = SIM.finChans(f, k); k.inst = -60; const ovan = SIM.lockar(f, k); k.inst = 0;
    f.byar = { [k.rad!]: { v: 1 } }; const gott = SIM.lockar(f, k), finG = SIM.finChans(f, k); f.byar = undefined;
    const ut = [SIM.klanerOf(s).filter(q => q.rad === undefined).every(q => SIM.lockar(f, q) === 0)];
    // gästen kommer, ställer sig i kön, köper, äter och går hem
    s.finhet = { ...s.finhet, [SIM.rumNyckel(r)]: 0.5 };
    rad.tal.silver = 200; const s0 = rad.tal.silver;
    const g = SIM.nyForetagsgast(s, f, k, 'rik')!, medSig = g.gast!.varor?.silver ?? 0, ur = s0 - rad.tal.silver, kom = { x: g.x, y: g.y };
    const vanlig = SIM.nyForetagsgast(s, f, k, 'vanlig')!, forv = [vanlig.finForv!, g.finForv!], silv = [vanlig.gast!.varor?.silver ?? 0, medSig];
    SIM.gastHemIgen(s, vanlig);
    const o = SIM.koPlats(s, disk); g.x = o.x; g.y = o.y; g.hunger = 0.1;
    for (let i = 0; i < 5 && g.gast!.gor !== 'ko'; i++) SIM.foretagsgastSteg(s, 1);
    const iko = f.ko?.some(q => q.p === g.id) ?? false, varor0 = SIM.ownsId(s, p.id, fin), agSilver0 = SIM.ownsAmount(s, p, 'silver');
    const ro = f.ko?.find(q => q.p === g.id); let kopt = false;
    if (ro) { p.task = { act: 'betjana', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id }; const v = SIM.vidStation(disk); p.x = v.x; p.y = v.y; SIM.use(s, undefined, ro.k, 1, true, p.id); p.task.items = { [ro.k]: 1 }; p.task.ag = { [ro.k]: { [p.id]: 1 } }; SIM.betjanaKlar(s, p, p.task); p.task = undefined; kopt = !!g.gast!.gjort; }
    const betalt = medSig - (g.gast!.varor?.silver ?? 0), fick = SIM.ownsAmount(s, p, 'silver') - agSilver0, ater = g.gast!.gor, bem = g.gast!.bemott?.v ?? 0;
    const inst0 = k.inst; SIM.gastHemIgen(s, g); const instG = k.inst, kvarS = rad.tal.silver, borta = !s.people.includes(g), ryktG = SIM.ryktetI(f, k.rad!);
    // den som får vänta förgäves går missnöjd; hövdingens dåliga bemötande väger mest
    const missnojd = (rang: 'vanlig' | 'hovding') => { if (!k.personer.some(q => q.roll === 'hovding')) k.personer.push({ namn: 'Alvhild', sex: 'k', roll: 'hovding' }); k.inst = 0; const h = SIM.nyForetagsgast(s, f, k, rang)!; h.gast!.bemott = { v: -1, n: 1 }; SIM.gastHemIgen(s, h); return k.inst; };
    const v1 = missnojd('vanlig'), v2 = missnojd('hovding');
    k.inst = 0; const h = SIM.nyForetagsgast(s, f, k, 'vanlig')!; h.x = o.x; h.y = o.y; for (let i = 0; i < 5 && h.gast!.gor !== 'ko'; i++) SIM.foretagsgastSteg(s, 1);
    s.now += SIM.KASSA.tal * 60000 + 1000; SIM.foretagsgastSteg(s, 1); const gick = h.gast!.fas === 'gar', miss = h.gast!.bemott?.v ?? 0;
    // hövdingen (steg 16.3.249): med ett gott rykte kommer hen själv, i timmens takt, utan att scenariot ber om rangen
    for (const x of s.people.filter(q => q.gast?.sort === 'kund')) SIM.gastHemIgen(s, x);
    k.inst = 60; f.byar = { [k.rad!]: { v: 1 } }; rad.tal.silver = 200;
    const hv = k.personer.find(q => q.roll === 'hovding')!, per = rad.tal.silver / rad.tal.folk;
    let hog: ReturnType<typeof SIM.nyForetagsgast>, hogUr = 0, timmar = 0;
    for (; timmar < 1000 && !hog; timmar++) {
      s.now += SIM.HOUR; const fore = rad.tal.silver; SIM.foretagsgasterKommer(s, 3600);
      const nya = s.people.filter(q => q.gast?.sort === 'kund'); hog = nya.find(q => q.gast!.klan === k.id && q.gast!.rang === 'hovding');
      if (hog) hogUr = fore - rad.tal.silver;
      for (const x of nya) if (x !== hog) SIM.gastHemIgen(s, x); // en som redan är här kommer inte en gång till
    }
    const hogSilver = hog?.gast!.varor?.silver ?? 0, vantat = Math.min(200, Math.max(SIM.RANG.hovding.minst, Math.floor(per * SIM.RANG.hovding.silver)));
    const medan = SIM.nyForetagsgast(s, f, k, 'hovding'), medanRang = medan?.gast!.rang, medanNamn = medan?.name; if (medan) SIM.gastHemIgen(s, medan);
    if (hog) SIM.gastHemIgen(s, hog); const hemma = k.personer.filter(q => q.namn === hv.namn && q.roll === 'hovding').length;
    // utan företag kommer ingen
    const n0 = s.people.length; s.foretag = []; for (let i = 0; i < 100; i++) SIM.foretagsgasterKommer(s, 3600); const inga = s.people.length === n0;
    return [
      [`en vän kommer oftare (${van.toFixed(2)}) än en neutral (${neutral.toFixed(2)}) och en som tycker lite illa (${lite.toFixed(2)}); en ovän aldrig (${ovan})`, van > neutral && neutral > lite && lite > 0 && ovan === 0 && ut[0]],
      [`gott rykte drar inte så mycket fler (${gott.toFixed(2)}) men finare gäster (${finN.toFixed(2)} → ${finG.toFixed(2)}), och från den som tycker illa inga fina (${finL})`, gott > neutral && gott < neutral * 1.5 && finG > finN * 2 && finL === 0],
      [`den rika gästen har mer silver (${silv.join(' mot ')}) och väntar sig finare (${forv.map(x => x.toFixed(2)).join(' mot ')}); silvret kommer ur hembyn (${ur})`, silv[1] > silv[0] && forv[1] > forv[0] && ur === medSig],
      [`gästen kommer från kanten (${kom.x.toFixed(0)}, ${kom.y.toFixed(0)}) och ställer sig i kön (${iko})`, iko],
      [`köper vid disken: betalar ${betalt} silver, ägaren får ${fick}, och sätter sig (${ater})`, kopt && betalt >= 1 && fick === betalt && ater === 'ater'],
      [`varan är borta (${varor0} → ${SIM.ownsId(s, p.id, fin)})`, SIM.ownsId(s, p.id, fin) === varor0 - 1],
      [`hemma igen: silvret som blev över i raden (${kvarS}), relationen upp (${inst0} → ${instG}) efter bemötandet (${bem.toFixed(2)}), och byn hör (${ryktG.toFixed(2)})`, borta && kvarS === s0 - betalt && instG > inst0 && bem > 0 && ryktG > 0],
      [`hövdingens dåliga bemötande sänker mer (${v2}) än den vanliga gästens (${v1})`, v1 < 0 && v2 < v1],
      [`den som fått vänta för länge går missnöjd (${miss})`, gick && miss < 0],
      [`med gott rykte kommer hövdingen ${hv.namn} från ${k.namn} som gäst efter ${timmar} timmar (${hog?.name}), med hövdingens rang`, !!hog && hog.name === hv.namn && hog.sex === hv.sex],
      [`hövdingen har hövdingens silver (${hogSilver}, väntat ${vantat}), mer än den rika gästens minsta (${SIM.RANG.rik.minst}), och det kommer ur hembyn (${hogUr})`, hogSilver === vantat && hogSilver > SIM.RANG.rik.minst && hogUr >= hogSilver],
      [`medan hövdingen är här kommer en rik gäst i stället (${medanNamn}, ${medanRang}), och hemma igen är hen fortfarande byns hövding (${hemma})`, medanRang === 'rik' && medanNamn !== hv.namn && hemma === 1],
      ['utan företag kommer ingen', inga],
    ];
  },
};

SCENARIER.verksamheter = {
  text: 'Steg 14.1.12: nattlogi (trötta gäster köper en bädd och sover), stall (riddjuret får foder) och djurhandel (ett par behålls, djuret byter ägare eller följer gästen hem), och ett företag lägger till dem efter samma poäng som en start',
  kor: () => {
    const { s, p, f, r, disk } = foretagBy(['servering']), W = SIM.W, k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, rad = s.varld!.rader!.find(q => q.nr === k.rad)!;
    for (const q of SIM.living(s)) { q.task = undefined; (q.tek ??= {}).halmbadd = 1; q.tek.snickarbank = 1; }
    rad.tal.silver = 300; k.inst = 0;
    const fint = () => { s.finhet = { ...s.finhet, [SIM.rumNyckel(SIM.foretagRum(s, f)[0])]: 0.6 }; }; fint();
    const V = SIM.VERKSAMHETER;
    // rummet börjar utan det verksamheterna behöver (en sparad testby kan redan ha en bädd eller krubba där)
    const behov = new Set(Object.values(V).flatMap(v => (v as { sak?: string | string[] }).sak ?? []).flat());
    s.stationer = (s.stationer ?? []).filter(q => !(behov.has(q.k) && r.tiles.includes(q.y * W + q.x))); SIM.touch(s);
    // tillägget: samma poäng som en start, utan huset
    const start = SIM.startPoang(s, p.id, ['nattlogi']).poang, till = SIM.startPoang(s, p.id, ['nattlogi'], 1).poang, g0 = SIM.efterfragan(s, 'nattlogi', p.id);
    const utan = s.foretag!; s.foretag = []; const ingen = SIM.efterfragan(s, 'nattlogi', p.id).kunder; s.foretag = utan;
    f.byar = undefined; const u = SIM.bastaUtok(s);
    const sovNu = ['sovrum', 'sovsal'].some(q => SIM.rumTaggar(s, r).has(q as never)); // folk sover redan i rummet: då är nattlogit öppet direkt
    SIM.utoka(s, f, ['nattlogi', 'stall', 'djurhandel']);
    const kraver = [SIM.oppna(s, f).includes('nattlogi'), SIM.foretagBord.baddBrist(s), SIM.foretagBord.krubbaBrist(s)], site = SIM.stationSite(s, 'halmbadd'), krub = SIM.stationSite(s, 'krubba');
    const sattNer = (kk: string, q?: { x: number; y: number; rot?: 1 }) => { if (q) { s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: kk, x: q.x, y: q.y, rot: q.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s); } return !!q && r.tiles.includes(Math.floor(q.y) * W + Math.floor(q.x)); };
    const iRum = [sattNer('halmbadd', site), sattNer('krubba', SIM.stationSite(s, 'krubba'))], opp = SIM.oppna(s, f);
    // den trötta gästen köper en bädd, sover och går upp
    const g = SIM.nyForetagsgast(s, f, k, 'rik')!; const trott = g.rest; g.rest = 0.1; g.gast!.riddjur = undefined; g.gast!.varor = { silver: g.gast!.varor?.silver ?? 0 }; // betalar med silvret, som ligger bland varorna (steg 16.3.121; varorna prövas i gastbetalar)
    const pigg = V.nattlogi.noje(s, { ...g, rest: 0.95 } as typeof g, 'natt'), tr = V.nattlogi.noje(s, g, 'natt');
    const o = SIM.koPlats(s, disk); g.x = o.x; g.y = o.y; g.gast!.fas = 'pratar';
    const e = SIM.erbjudandet(s, g, 'nattlogi', f);
    const kop = (q: typeof g, v: string, kk: string) => SIM.kopVid(s, f, q, { p: q.id, v, k: kk, n: 1, t: s.now }, p);
    const silver0 = SIM.ownsAmount(s, p, 'silver'), kopt = kop(g, 'nattlogi', 'natt'), fick = SIM.ownsAmount(s, p, 'silver') - silver0, full = SIM.ledigaBaddar(s, f).length;
    for (let i = 0; i < 400 && !g.gast!.sover; i++) { s.now += 1000; SIM.foretagsgastSteg(s, 1); }
    const sov = !!g.gast!.sover; for (let i = 0; i < 8 * 60 && g.gast!.sover; i++) { s.now += 60000; SIM.gastVardag(s, 60, () => 1); }
    const utvilad = g.rest; SIM.foretagsgastSteg(s, 1); const uppe = g.gast!.gor !== 'sover', led = SIM.ledigaBaddar(s, f).length;
    // stallet: utan djur inget, med djur ett foder
    const utanDjur = SIM.erbjudandet(s, g, 'stall', f); g.gast!.riddjur = 1; fint(); SIM.put(s, 'torrgras', 3, { [p.id]: 3 }); const f0 = (f.pris = { stall: 0.5 }, SIM.ownsId(s, p.id, 'torrgras')), eS = SIM.erbjudandet(s, g, 'stall', f), st = SIM.iHelaForradet(() => kop(g, 'stall', 'djurvard')), f1 = SIM.ownsId(s, p.id, 'torrgras'), klart = g.gast!.riddjur === undefined;
    // djurhandeln
    s.tamdjur = []; const djur = [1, 2, 3, 4].map(() => SIM.nyttTamdjur(s, 'far', p.x, p.y, p.id, s.now - 3 * SIM.DAY));
    djur.forEach((d, i) => { d.hona = i % 2 === 0; });
    const kund = SIM.living(s).find(q => q !== p && !SIM.familjOf(s, p.id).includes(q) && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!; SIM.put(s, 'silver', 60, { [kund.id]: 60 }); kund.skill.skotsel = 20; kund.x = p.x; kund.y = p.y; kund.task = undefined; // bybon står i byn, nära affären
    // bybon behöver ull till sitt arbete och har ingen (steg 15.1.164: djuret är värt det det ger), så hen saknar ett får
    SIM.setAmount(s, 'ull', 0); const recept0 = SIM.brukKrok.recept; SIM.brukKrok.recept = (s2, q) => q === kund ? [{ ull: 2 }, ...recept0(s2, q)] : recept0(s2, q); kund.bruk = undefined;
    const eD = SIM.erbjudandet(s, kund, 'djurhandel'), kd = kop(kund, 'djurhandel', 'far'), agare = djur.filter(d => d.agare === kund.id).length;
    SIM.brukKrok.recept = recept0;
    (g.gast!.varor ??= {}).silver = 100; const kg = kop(g, 'djurhandel', 'far'), hemMed = g.gast!.kop?.levfar ?? 0, kvar = SIM.tamdjurOf(s).filter(d => d.agare === p.id).length, slut = SIM.tillSalu(s, p.id, 'far');
    return [
      [`nattlogiet räknar med gästerna (${g0.kunder.toFixed(2)} per dygn), och utan företag kommer inga (${ingen})`, g0.kunder > 0 && ingen === 0],
      [`tillägget är värt mer än ett nytt hus (${till.toFixed(2)} mot ${start.toFixed(2)}), och det bästa väljs (${u?.verk ?? 'inget'})`, till > start && (!u || u.poang > 0)],
      [`rummet saknar bädd och krubba (${kraver.join(', ')}; sovrum redan: ${sovNu}), och båda ställs i företagets rum (${iRum.join(', ')})`, kraver[0] === sovNu && Number(kraver[1]) > 0 && Number(kraver[2]) > 0 && !!krub && iRum.every(Boolean)],
      [`då är verksamheterna öppna (${opp.join(', ')})`, ['nattlogi', 'stall', 'djurhandel'].every(v => opp.includes(v))],
      [`den trötta vinner mer på en bädd (${tr.toFixed(1)}) än den pigga (${pigg.toFixed(1)}), vägen tröttar (${trott.toFixed(2)})`, tr > pigg * 5 && trott < 0.9 && !!e],
      [`gästen betalar (${fick} silver), bädden är upptagen (${full}) och hen somnar (${sov})`, kopt && fick >= 1 && full === 0 && sov],
      [`hen vaknar utsövd (${utvilad.toFixed(2)}) och bädden blir ledig (${led})`, utvilad >= 0.94 && uppe && led === 1],
      [`stallet: utan djur inget (${!!utanDjur}), med djur (${!!eS}) går ett foder åt (${f0} → ${f1}), ${st} ${klart}`, !utanDjur && !!eS && st && f1 === f0 - 1 && klart],
      [`bybon köper ett djur (${eD?.k}), och det byter ägare (${agare})`, !!eD && kd && agare === 1],
      [`gästen leder hem sitt (${hemMed}), och ett par är kvar (${kvar})`, kg && hemMed === 1 && kvar === 2 && !slut],
    ];
  },
};

SCENARIER.stanga = {
  text: 'Steg 14.1.13: ägaren jämför vinsten med vad hen kunde tjäna på annat; är den sämre länge säljs företaget, ett gott rykte höjer priset, och vill ingen köpa stängs det och huset byter funktion',
  kor: () => {
    const dygn = (s: SIM.State, n: number, vinst = 0, kunder = 0) => { for (let i = 0; i < n; i++) { s.now += SIM.DAY; for (const f of s.foretag ?? []) { f.vinst = (f.vinst ?? 0) + vinst; (f.salt ??= {})[f.verk[0]] = (f.salt[f.verk[0]] ?? 0) + kunder; } const alla = [...s.foretag ?? []]; SIM.foretagDygn(s); s.foretag = s.foretag!.filter(f => alla!.includes(f)); } };
    // med god vinst stannar det
    const A = foretagBy(['servering']); dygn(A.s, 12, 60, 10);
    const kvar = A.s.foretag!.includes(A.f) && A.f.salu === undefined, res = A.f.resultat!;
    // utan kunder: till salu, och ingen vill köpa
    const B = foretagBy(['servering'], 0); B.f.verk = ['servering'];
    dygn(B.s, 4); const provar = B.f.salu === undefined;
    dygn(B.s, 3); const salu = B.f.salu !== undefined;
    dygn(B.s, 5); const stangt = !B.s.foretag!.includes(B.f), fn = B.h.fn, lart = B.s.foretagLart?.servering;
    // en köpare: priset följer ryktet, säljaren får betalt och huset och företaget byter ägare
    const C = foretagBy(['servering'], 400), { s, f, h, p } = C;
    // den goda maten är ägarens: de andra har ingen hemma (den som har fin mat hemma vinner inget på att äta ute, VERKSAMHETER.servering.noje, som i scenariot foretag)
    for (const k of SIM.FOOD) if (SIM.maltidsNiva(k) === 'fin') { const n = SIM.ownsAmount(s, p, k); SIM.setAmount(s, k, 0); if (n > 0) SIM.laggIn(s, k, n, p.id); }
    f.salu = s.now; f.resultat = -1;
    const pris0 = SIM.foretagPris(s, f, h); for (const q of SIM.living(s)) q.omd = { [f.id]: { v: 0.8, n: 1 } } as never;
    const pris1 = SIM.foretagPris(s, f, h), k = SIM.foretagKopare(s, f, h), hog = k ? SIM.foretagHogst(s, f, k.id) : 0;
    if (k) { k.x = p.x; k.y = p.y; k.task = p.task = undefined; }
    const silv0 = SIM.formogenheter(s).egen.get(p.id) ?? 0;
    // en annan som kunde köpa, och vad hen skulle ge före försäljningen (steg 15.1.21)
    const annan = SIM.living(s).find(q => !q.gast && q !== k && q !== p && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && !SIM.foretagOf(s).some(x => x.ag === q.id) && SIM.foretagHogst(s, f, q.id) > 0), forut = annan ? SIM.foretagHogst(s, f, annan.id) : 0;
    delete s.foretagLart;
    SIM.iHelaForradet(() => { SIM.foretagMarknad(s); });
    const silv1 = SIM.formogenheter(s).egen.get(p.id) ?? 0;
    // företaget hade inte sålt något: byn har lärt sig det, och ingen köper det igen till samma pris
    const lartSalt = (s.foretagLart as SIM.State["foretagLart"])?.servering, sedan = annan ? SIM.foretagHogst(s, f, annan.id) : 0;
    return [
      [`företaget som går bra stannar (resultat ${res.toFixed(1)} per dygn)`, kvar && res > 0],
      [`ägaren prövar först (${provar}), sedan är det till salu (${salu})`, provar && salu],
      [`ingen köper: det stängs och huset blir ${fn}, byn räknar med färre kunder (${lart?.toFixed(2)})`, stangt && fn === 'familjehus' && lart !== undefined && lart < 0.5],
      [`ett gott rykte gör det värt mer (${pris0.toFixed(0)} → ${pris1.toFixed(0)})`, pris1 > pris0 * 1.3],
      [`den som tjänar på det köper (${k?.name}, högst ${hog.toFixed(0)}): ägare ${f.ag === k?.id}, ${f.namn}`, !!k && hog >= pris1 && f.ag === k.id && h.ag === k.id && h.fn === 'naringshus' && f.salu === undefined],
      [`säljaren fick betalt (förmögenhet ${silv0.toFixed(0)} → ${silv1.toFixed(0)}, huset borta): köparen i säljarens familj betalar inte med det säljaren äger`, silv1 > silv0 && !!k],
      [`företaget hade inte sålt något: byn lärde sig det när det såldes (${lartSalt?.toFixed(2)})`, lartSalt !== undefined && lartSalt < 0.1],
      [`och en annan köper det inte igen till samma pris (högst ${forut.toFixed(0)} → ${sedan.toFixed(0)})`, !!annan && forut > 0 && sedan < forut / 2],
    ];
  },
};

SCENARIER.marknad = {
  text: 'Steg 14.1.14: när byborna vinner på att mötas kallar någon till marknad på torget nästa dag, man går dit efter vad man själv vinner och byter med dem som är där (också den som kommer senare, steg 15.1.22), och finns inget att vinna blir det ingen',
  kor: () => {
    const s = SIM.cloneState(testBy(25)), folk = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
    s.marknad = undefined; s.foretag = [];
    for (const k of SIM.klanerOf(s)) k.inst = SIM.KLAN.handelMin - 1; // byns egen marknad: inga gäster från grannbyarna (steg 15.2.15, scenariot grannmarknad)
    const a = folk[0], b = folk.find(q => q !== a && !SIM.familjOf(s, a.id).includes(q) && !SIM.osams(s, a, q) && !SIM.osams(s, q, a))!; // osams byter inte (testbyn kan ha ovänner)
    b.habit = { samla: 1000 } as never; a.habit = { vakt: 1000 } as never;
    for (const q of folk) q.task = undefined;
    for (const q of folk) SIM.laggIn(s, 'silver', 30, q.id);
    const l0 = [...SIM.handelslust(s).values()].reduce((x, y) => x + y, 0);
    for (const q of folk) q.bruk = { t: Math.floor(s.now / SIM.HOUR), k: [] };
    const tomt = [...SIM.handelslust(s).values()].reduce((x, y) => x + y, 0); SIM.marknadDygn(s); const ingen = !s.marknad;
    for (const q of folk) q.bruk = undefined;
    // a har benspadar över, och de andra saknar en
    s.ting = s.ting!.filter(t => t.k !== 'benspade');
    for (let i = 0; i < 12; i++) SIM.addTool(s, 'benspade', a);
    const lust = SIM.handelslust(s); SIM.marknadDygn(s); const m = s.marknad as SIM.Marknad | undefined;
    const v0 = SIM.marknadVikt(s, b); if (m) s.now = m.t + SIM.HOUR; const v1 = SIM.marknadVikt(s, b), vv = SIM.marknadVal(s, b);
    // b kommer fram först och står ensam; a kommer senare och byter med b när hen kommer fram (steg 15.1.22). Ingen står vid ett förråd
    const spadar = () => SIM.tingOf(s).filter(t => t.agare === b.id && t.k === 'benspade').length, mat0 = spadar();
    let ensam = -1, framme = -1;
    if (m) {
      for (const q of folk) if (q !== a && q !== b) q.task = undefined;
      b.x = m.x - 1; b.y = m.y; b.task = { act: 'marknad', phase: 'do', tx: b.x, ty: b.y, until: s.now + 15 * SIM.MIN, carry: 0, why: '' } as never;
      SIM.iRackhall(b.x, b.y, () => SIM.startWork(s, b, b.task!)); ensam = spadar();
      s.now += 10 * SIM.MIN;
      a.x = m.x + 1; a.y = m.y; a.task = { act: 'marknad', phase: 'do', tx: a.x, ty: a.y, until: s.now + 15 * SIM.MIN, carry: 0, why: '' } as never;
      SIM.iRackhall(a.x, a.y, () => SIM.startWork(s, a, a.task!)); framme = spadar();
    }
    SIM.iRackhall(b.x, b.y, () => SIM.marknadKlar(s, b, b.task)); const mat1 = spadar(), v2 = SIM.marknadVikt(s, b);
    if (m) s.now = m.slut; const stangd = !SIM.marknadOppen(s);
    return [
      [`lusten i byn (${l0.toFixed(0)}), och saknar ingen något (${tomt}) blir det ingen marknad`, tomt === 0 && ingen],
      [`den som har och de som saknar vinner (${[a, b].map(q => (lust.get(q.id) ?? 0).toFixed(1)).join(', ')}), och någon kallar till marknad`, !!m && (lust.get(a.id) ?? 0) > 0 && (lust.get(b.id) ?? 0) > 0],
      [`den öppnar ${m && (SIM.hourOf(m.t)).toFixed(1)} på byns mitt`, !!m && Math.abs(SIM.hourOf(m.t) - SIM.MARKNAD.oppnar) < 0.01],
      [`ingen går dit innan (${v0}), men när den är öppen (${v1.toFixed(2)})`, v0 === 0 && v1 > 0 && !!vv],
      [`den som kommer först och står ensam byter inget (${mat0} → ${ensam}), men när nästa kommer fram tio minuter senare byter de (${framme} benspadar)`, ensam === mat0 && framme > mat0],
      [`där byter man (${mat0} → ${mat1} benspadar, ${m?.byten} byten), och lusten minskar med det som byttes (${v1.toFixed(2)} → ${v2.toFixed(2)}, steg 15.1.191)`, mat1 > mat0 && (m?.byten ?? 0) >= 1 && v2 < v1 && Math.abs(v2 - v1 * Math.max(0, 1 - (b.task?.prog ?? 0) / SIM.MARKNAD.byten)) < 1e-9],
      ['på kvällen är den slut', stangd],
    ];
  },
};

SCENARIER.kopabuffert = {
  text: 'Steg 14.1.15: att köpa vägs mot att samla efter vad en timme ger: den som har silver köper mat upp till sin gräns i affären eller av en granne, den fattiga samlar, och finns inget att köpa köper ingen',
  kor: () => {
    const { s, p, f, r, vux } = foretagBy(['affar'], 0), W = SIM.W, [rik, fattig] = vux;
    for (const q of SIM.living(s)) { q.task = undefined; for (const k of SIM.FOOD) { const n = SIM.ownsAmount(s, q, k); if (n > 0 && q !== p) SIM.use(s, undefined, k, n, true, q.id); } }
    const tom = (q: SIM.Person) => { const n = SIM.ownsAmount(s, q, 'silver'); if (n > 0) SIM.use(s, undefined, 'silver', n, true, q.id); };
    tom(rik); tom(fattig);
    for (const k of SIM.SAK_LIST) { const n = SIM.ownsAmount(s, fattig, k); if (n > 0) SIM.use(s, undefined, k, n, true, fattig.id); }
    s.ting = s.ting!.filter(t => t.agare !== fattig.id);
    SIM.laggIn(s, 'silver', 200, rik.id);
    SIM.laggIn(s, 'notter' in SIM.SAKER ? 'notter' : SIM.FOOD[0], 60, p.id); // ägaren har mat över (en sparad testby kan sakna den)
    // ägarens mat är ägarens eget förråd; ingen affär och ingen granne med över
    const d0 = r.tiles.find(t => !s.stationer!.some(q => Math.abs(q.x - t % W) < 3 && Math.abs(q.y - Math.floor(t / W)) < 2) && r.tiles.includes(t + 1))!;
    const alla = s.foretag!; s.foretag = [];
    p.x = rik.x + 1; p.y = rik.y; // ägaren står nära (en sparad testby kan ha dem längre isär än KOPBUFFERT.langd)
    for (const q of [rik, fattig]) for (const [a, b] of [[p, q], [q, p]]) SIM.getRel(s, a, b).op = Math.max(SIM.getRel(s, a, b).op, 0); // och de är inte osams
    const gr = SIM.kopval(s, rik, 'mat'); // ägaren har mat över: en granne
    for (const q of SIM.living(s)) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now, carry: 0, why: '' } as never;
    const ingen = SIM.kopval(s, rik, 'mat');
    s.foretag = alla;
    // affären med mat på varubordet
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: d0 % W, y: Math.floor(d0 / W), kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    const mat = 'notter' in SIM.SAKER ? 'notter' : SIM.FOOD[0]; s.stackar!.push({ x: d0 % W, y: Math.floor(d0 / W), k: mat, n: 20, ag: { [p.id]: 20 } } as never);
    SIM.changed(s); p.task = undefined; SIM.foretagTimme(s);
    const d = r.tiles[0]; for (const q of SIM.living(s)) if (q !== p) q.task = undefined; for (const q of [rik, fattig]) { q.x = d % W + 0.5; q.y = Math.floor(d / W) + 0.5; }
    p.x = d % W + 0.5; p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' } as never; // varubordet och disken står kvar; själv är ägaren ingen granne att byta med
    f.pris = { affar: 0.5 }; // priset har följt kunderna ner
    const eR = SIM.kopval(s, rik, 'mat'), eF = SIM.kopval(s, fattig, 'mat');
    const grans = SIM.vilMangd(s, rik, mat);
    // vägen dit går i köparens fart (steg 15.1.55): den gamla som går långsamt får mindre ut av en timme att köpa
    const ger1 = s.samlaGer; s.samlaGer = { mat: { v: 2000, h: 10 } }; // under taket, så att skillnaden syns
    const b0 = rik.born, langsam = (() => { rik.born = s.now - (SIM.ALDER.gangGammal + 20) * SIM.DAY; try { return SIM.kopval(s, rik, 'mat')?.faktor ?? 0; } finally { rik.born = b0; } })(), vanlig = SIM.kopval(s, rik, 'mat')?.faktor ?? 0;
    s.samlaGer = ger1;
    // köpet vägs mot vad en timme samlande faktiskt ger (steg 15.1.19): det glidande medlet av det som burits hem
    const ger0 = s.samlaGer; s.samlaGer = undefined; s.hemburet = { samla: 6, jakt: 2, ved: 50 };
    const samlare = SIM.living(s).filter(q => q !== rik && q !== fattig && q !== p).slice(0, 2), uppg = samlare.map(q => q.task);
    for (const q of samlare) q.task = { act: 'samla', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as never;
    SIM.samlaTimme(s, 3600); samlare.forEach((q, i) => { q.task = uppg[i]; });
    const medel = SIM.samlaPerTimme(s, 'mat'), utanVed = SIM.samlaPerTimme(s, 'ved');
    s.samlaGer = { mat: { v: 0.5, h: 10 } }; const lite = SIM.kopval(s, rik, 'mat')?.faktor ?? 0;
    s.samlaGer = { mat: { v: 2000, h: 10 } }; const mycket = SIM.kopval(s, rik, 'mat')?.faktor ?? 0;
    s.samlaGer = ger0;
    // hos grannen: bytet
    p.task = undefined; s.foretag = []; p.x = rik.x; p.y = rik.y;
    const g = SIM.kopval(s, rik, 'mat'); const m0 = SIM.FOOD.reduce((a, k) => a + SIM.ownsAmount(s, rik, k), 0);
    if (g?.k) SIM.iHelaForradet(() => SIM.bytHosKlar(s, rik, { act: 'bytHos', phase: 'do', tx: rik.x, ty: rik.y, until: s.now, carry: 0, why: '', ref: g.granne, tool: g.k } as never));
    const m1 = SIM.FOOD.reduce((a, k) => a + SIM.ownsAmount(s, rik, k), 0), fatt = SIM.kopval(s, fattig, 'mat');
    return [
      [`utan affär: grannen med över (${gr?.granne === p.id}); sover hen finns inget att köpa (${ingen?.faktor ?? 0})`, gr?.granne === p.id && !ingen && alla.includes(f)],
      [`den rika köper i affären (${eR?.kund?.k}, ${eR?.kund?.n}, en timme ger ${eR?.faktor.toFixed(2)} mot samlandet), högst till sin gräns (${grans})`, !!eR?.kund && eR.kund.n <= grans && eR.faktor > 0.5],
      [`vägen räknas i köparens fart, utan ett eget tal för gången (${vanlig.toFixed(3)}, som gammal och långsam ${langsam.toFixed(3)})`, langsam < vanlig && !('gang' in SIM.KOPBUFFERT)],
      [`den fattiga utan något att betala med samlar (${eF?.faktor ?? 0}, ${fatt?.faktor ?? 0})`, !eF && !fatt],
      [`hos grannen byter hen till sig mat (${m0} → ${m1})`, m1 > m0],
      [`en timme samlande ger det som burits hem delat med timmarna (${medel?.toFixed(1)}: 8 på två timmar), och veden utan någon som hugger har inget medel (${utanVed})`, medel !== undefined && Math.abs(medel - 4) < 1e-9 && utanVed === undefined],
      [`den rika köper när samlandet ger lite (${lite.toFixed(2)} gånger en timme samlande) och samlar när det ger mycket (${mycket.toFixed(2)})`, lite > 1 && mycket < 1],
    ];
  },
};

SCENARIER.grannfolk = {
  text: 'Steg 14.2.6: en grannby har inte fler personer än sitt folk. När huvudbyn känner lika många därifrån som byn har, är nästa kund, handlare och rövare därifrån en som kommer igen, och världens del av sparfilen växer inte med tiden. Steg 16.3.246: är alla därifrån redan i byn kommer ingen fler. En marknad som lockar tolv gäster från en by med sex invånare får högst sex därifrån, ingen två gånger, och sina andra gäster från en annan by; ett företag får då ingen gäst därifrån. Marknad efter marknad känner huvudbyn aldrig fler än byns folk',
  kor: () => {
    const { s, f } = foretagBy(), k = SIM.klanerOf(s).find(q => q.rad !== undefined)!;
    for (const q of SIM.living(s)) q.task = undefined;
    k.inst = 0;
    // innan byn är full kommer nya personer
    k.folk = k.personer.length + 5;
    const fore = k.personer.length;
    for (let i = 0; i < 12; i++) { const g = SIM.nyForetagsgast(s, f, k, 'vanlig'); if (g) SIM.gastHemIgen(s, g); }
    const vaxte = k.personer.length > fore;
    // full: lika många kända som folket
    k.folk = k.personer.length;
    const kanda = new Set(k.personer.map(q => q.namn)), n0 = k.personer.length;
    const kunder: string[] = [];
    for (let i = 0; i < 20; i++) { const g = SIM.nyForetagsgast(s, f, k, 'vanlig'); if (g) { kunder.push(g.name); SIM.gastHemIgen(s, g); } }
    const handlare = Array.from({ length: 10 }, () => SIM.klanHandlare(s, k)?.person.namn ?? 'ingen');
    const rovNr = SIM.living(s).length;
    SIM.rovarnaKommer(s, 4, true, k.id);
    const rovare = s.people.filter(q => q.gast?.sort === 'rovare').map(q => q.name);
    // en marknad lockar fler från den lilla byn än den har folk, och två från en annan by; samma sak fem marknader i rad
    const b = foretagBy(), t = b.s, [lit, stor] = SIM.klanerOf(t).filter(q => q.rad !== undefined && SIM.marknadAvfard(t, { x: 0, y: 0, t: 0, slut: 0, lust: {}, byten: 0 }, q) !== undefined), c = SIM.bynsMitt(t);
    const FOLK = 6;
    lit.personer = lit.personer.slice(0, 2); delete lit.doda; lit.folk = FOLK; stor.folk = Math.max(stor.folk, stor.personer.length + 20);
    t.varld!.farder = (t.varld!.farder ?? []).filter(q => q.fran !== lit.rad); // alla i den lilla byn är hemma
    const fran = (kl: SIM.Klan) => t.people.filter(q => q.gast?.klan === kl.id && q.died === undefined);
    const marknader = Array.from({ length: 5 }, () => {
      t.marknad = { x: c.x, y: c.y, t: t.now, slut: t.now + SIM.HOUR, lust: {}, byten: 0, gaster: { [lit.id]: 12, [stor.id]: 2 } };
      SIM.marknadsgasterKommer(t);
      const l = fran(lit), st = fran(stor), foretag = SIM.nyForetagsgast(t, b.f, lit, 'vanlig'), rik = SIM.nyForetagsgast(t, b.f, lit, 'hovding'), handl = SIM.klanHandlare(t, lit), annan = SIM.nyForetagsgast(t, b.f, stor, 'vanlig');
      const ut = { lit: l.length, olika: new Set(l.map(q => q.name)).size, stor: st.length, ingen: !foretag && !rik && !handl, annan: annan?.gast?.klan === stor.id, kanda: new Set([...lit.personer, ...l.map(q => ({ namn: q.name }))].map(q => q.namn)).size, fria: 0 };
      // en går hem: då kan en komma igen, och det är hen
      SIM.gastHemIgen(t, l[0]!); const igen = SIM.nyForetagsgast(t, b.f, lit, 'vanlig'); ut.fria = igen?.name === l[0]!.name && !SIM.nyForetagsgast(t, b.f, lit, 'vanlig') ? 1 : 0;
      for (const g of [...fran(lit), ...fran(stor)]) SIM.gastHemIgen(t, g);
      ut.kanda = Math.max(ut.kanda, lit.personer.length); t.marknad = undefined;
      return ut;
    });
    // två av dem är på färd: de är inte hemma och kan inte komma
    t.varld!.farder.push({ id: -1, fran: lit.rad!, till: lit.rad!, g: 'mat', n: 0, t0: t.now, t1: t.now + SIM.DAY, folk: lit.personer.slice(0, 2).map(q => q.namn) } as SIM.RadFard);
    let paFard = 0; while (SIM.nyForetagsgast(t, b.f, lit, 'vanlig')) paFard++;
    const alla = (v: (m: typeof marknader[number]) => boolean) => marknader.every(v), rad = (v: (m: typeof marknader[number]) => number) => marknader.map(v).join(', ');
    return [
      [`fem marknader som lockar 12 från en by med ${FOLK} invånare: ${rad(m => m.lit)} kommer`, alla(m => m.lit === FOLK)],
      [`ingen därifrån är där två gånger (${rad(m => m.olika)} olika)`, alla(m => m.olika === m.lit)],
      [`huvudbyn känner aldrig fler därifrån än byns folk (${rad(m => m.kanda)})`, alla(m => m.kanda <= FOLK)],
      [`marknaden har också gäster från en annan by (${rad(m => m.stor)})`, alla(m => m.stor === 2)],
      ['medan alla därifrån är i byn kommer ingen till företaget och ingen handlare, men företaget får en gäst från den andra byn', alla(m => m.ingen && m.annan)],
      [`med två av byns ${FOLK} på färd kommer högst ${FOLK - 2} (${paFard})`, paFard === FOLK - 2 && !fran(lit).some(g => lit.personer.slice(0, 2).some(q => q.namn === g.name))],
      ['när en gått hem är det hen som kan komma igen', alla(m => m.fria === 1)],
      [`innan grannbyn är full kommer nya personer därifrån (${fore} → ${n0})`, vaxte],
      [`när alla är kända är kunderna sådana man känner (${kunder.filter(n => kanda.has(n)).length} av ${kunder.length})`, kunder.length > 0 && kunder.every(n => kanda.has(n))],
      [`och handlarna (${handlare.filter(n => kanda.has(n)).length} av ${handlare.length})`, handlare.every(n => kanda.has(n))],
      [`och rövarna (${rovare.filter(n => kanda.has(n)).length} av ${rovare.length}; ${rovNr} bybor)`, rovare.length > 0 && rovare.every(n => kanda.has(n))],
      [`grannbyn har lika många personer som förut (${n0} → ${k.personer.length})`, k.personer.length === n0],
    ];
  },
};
