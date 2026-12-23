// Scenarier för fas 15, grupp 16 (steg 15.1.151–15.1.160).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, korTills, naraGranne, nyInvanare, testBy } from './hjalp';
import { foretagBy } from './fas14';

// en vuxen i en ny by, utan något på sig (det som bärs läggs till i scenariot)
function vuxenUtanSaker(s: SIM.State) {
  const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
  for (const t of SIM.allaTing(s)) if (t.agare === p.id || t.bar === p.id || t.hos === p.id) { t.agare = -1; t.bar = undefined; t.hos = undefined; }
  return p;
}

SCENARIER.stridsvarde = {
  text: 'Steg 15.1.151: stridsvärdet ur kroppen och det man bär. En bybo med svärd och brynja har högre värde än samma bybo med kniv, och en stark högre än en svag med samma vapen',
  kor: () => {
    const s = SIM.createState(6, START), p = vuxenUtanSaker(s);
    const hand = SIM.stridsvarde(s, p);
    const kniv = SIM.newTing(s, 'kniv', 1, p.id);
    const medKniv = SIM.stridsvarde(s, p);
    kniv.agare = -1;
    SIM.newTing(s, 'svard', 1, p.id); const br = SIM.newTing(s, 'ringbrynja_jarn', 1, p.id); br.bar = p.id;
    const rustad = SIM.stridsvarde(s, p);
    const st0 = p.pot.styrka;
    p.pot.styrka = 16; const stark = SIM.stridsvarde(s, p);
    p.pot.styrka = 5; const svag = SIM.stridsvarde(s, p);
    p.pot.styrka = st0;
    const mitt = SIM.stridsvardeAv({ st: SIM.MITTKROPP, vapen: 'hand', klader: [] });
    return [
      [`kniven ger mer än händerna (${SIM.kortTal(medKniv)} mot ${SIM.kortTal(hand)})`, medKniv > hand],
      [`svärd och brynja ger mer än kniven (${SIM.kortTal(rustad)} mot ${SIM.kortTal(medKniv)})`, rustad > medKniv * 1.5],
      [`en stark har högre värde än en svag med samma svärd och brynja (${SIM.kortTal(stark)} mot ${SIM.kortTal(svag)})`, stark > svag * 1.5],
      [`en vuxen med mittersta kropp och händerna har ett värde kring 6 (${SIM.kortTal(mitt)})`, mitt > 4 && mitt < 8],
    ];
  },
};

SCENARIER.radstyrka = {
  text: 'Steg 15.1.152: världen räknar i stridsvärde. Mot samma mål skickar en by med järnvapen färre anfallare än en by med stenredskap, med samma vinstchans, och huvudbyns rad har de vuxnas stridsvärden',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    const r = vl.rader!.find(x => SIM.lever(vl, x) && x.sort === 'by' && SIM.radGrannar(vl, x).some(g => g.nr !== vl.huvud))!;
    const mot = SIM.radGrannar(vl, r).find(g => g.nr !== vl.huvud)!;
    mot.tal.folk = 40; mot.tal.styrka = 30; mot.tal.kraft = 0; mot.tal.mat = 0;
    const varor = SIM.radVaror(mot) as Record<string, number>; for (const g in varor) varor[g] = 0; // inget att bära hem: storleken är styrkan som behövs
    const rik = (tek: string[]): SIM.VarldRad => ({ ...r, tek, tal: { ...r.tal, folk: 400, styrka: 300, kraft: 0, rikedom: 400 * 600 } });
    const jarn = rik(SIM.TEKNIK.map(t => t.id)), sten = rik(['kniv', 'yxa', 'fiskespjut']);
    const nJ = SIM.flockStorlek(jarn, 0, mot), nS = SIM.flockStorlek(sten, 0, mot), pJ = SIM.vinstChans(jarn, mot, nJ), pS = SIM.vinstChans(sten, mot, nS);
    const uJ = SIM.radUtrustning(jarn), uS = SIM.radUtrustning(sten);
    SIM.skrivHuvudRad(s);
    const h = SIM.radNr(vl, vl.huvud)!, summa = Math.round(SIM.living(s).filter(p => SIM.vuxenKan(s, p)).reduce((a, p) => a + SIM.stridsvarde(s, p), 0));
    const proc = (p: number) => `${Math.round(100 * p)} %`;
    return [
      [`järnbyn bär ${uJ.vapen} och ${uJ.klader.join(', ') || 'inget skydd'}${uJ.skold ? ' och sköld' : ''}; stenbyn ${uS.vapen} och ${uS.klader.join(', ') || 'inget skydd'}`, ['svard', 'jarnyxa', 'jarnspjut'].includes(uJ.vapen) && !['svard', 'jarnyxa', 'jarnspjut'].includes(uS.vapen)],
      [`värdet per person är högre i järnbyn (${SIM.kortTal(SIM.radVarde(jarn))} mot ${SIM.kortTal(SIM.radVarde(sten))})`, SIM.radVarde(jarn) > SIM.radVarde(sten) * 1.5],
      [`järnbyn skickar färre än stenbyn mot samma mål (${nJ} mot ${nS})`, nJ < nS && nJ >= SIM.BYANFALL.minst],
      [`med samma vinstchans (${proc(pJ)} mot ${proc(pS)})`, Math.abs(pJ - pS) < 0.08],
      [`huvudbyns rad har de vuxnas stridsvärden (${h.tal.kraft}, summan ${summa}) och styrkan är antalet (${h.tal.styrka})`, h.tal.kraft === summa && h.tal.kraft > h.tal.styrka],
    ];
  },
};

SCENARIER.radvapen = {
  text: 'Steg 15.1.153: anfallarna rustas efter hembyn. Ett gäng från en by med vapensmide bär svärd och järnskydd och är få; ett gäng från en by utan järn bär sten- och träredskap och är fler. Krönikan säger hur gänget var rustat',
  kor: () => {
    const prova = (tek: string[]) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!;
      const r = vl.rader!.find(x => SIM.lever(vl, x) && x.sort === 'by')!;
      Object.assign(r, { tek }); Object.assign(r.tal, { folk: 200, styrka: 150, kraft: 0, rikedom: 200 * 600 });
      SIM.skrivHuvudRad(s);
      const h = SIM.radNr(vl, vl.huvud)!;
      const hv = SIM.radVaror(h) as Record<string, number>; for (const g in hv) hv[g] = 0; h.tal.mat = 0; // inget att bära hem: storleken är styrkan som behövs
      const n = SIM.flockStorlek(r, 0, h);
      const f = SIM.radKommer(s, r.syn, n, undefined, undefined, r), folk = SIM.rovarna(s, f);
      const bar = folk.map(p => SIM.gastTingOf(s, p).map(t => t.k));
      return { n, folk: folk.length, bar, sv: folk.reduce((a, p) => a + SIM.stridsvarde(s, p), 0) / Math.max(1, folk.length), varld: SIM.radVarde(r), s, f };
    };
    const jarn = prova(SIM.TEKNIK.map(t => t.id)), sten = prova(['kniv', 'yxa', 'fiskespjut']);
    const har = (b: string[][], k: string) => b.filter(x => x.includes(k)).length;
    const JARN = ['svard', 'jarnyxa', 'jarnspjut', 'jarnkniv', 'ringbrynja_jarn', 'jarnhjalm_jarn', 'jarnskold'];
    // krönikan: en strid med järngänget
    const text = SIM.rustatText(SIM.rovarna(jarn.s, jarn.f).map(p => SIM.personKampe(jarn.s, p, 0, 1, 0, 0)));
    return [
      [`järngänget (${jarn.n}) bär svärd (${har(jarn.bar, 'svard')}) och järnskydd (${jarn.bar.filter(b => b.some(k => k === 'ringbrynja_jarn' || k === 'jarnhjalm_jarn')).length})`, har(jarn.bar, 'svard') >= jarn.n / 2 && jarn.bar.filter(b => b.some(k => k === 'ringbrynja_jarn' || k === 'jarnhjalm_jarn')).length >= jarn.n / 2],
      [`några i järngänget skjuter med båge eller slunga (${har(jarn.bar, 'bage') + har(jarn.bar, 'slunga')})`, har(jarn.bar, 'bage') + har(jarn.bar, 'slunga') > 0],
      [`stengänget (${sten.n}) bär inget järn (${sten.bar.flat().filter(k => JARN.includes(k)).length}) och har yxor eller spjut (${sten.bar.filter(b => b.some(k => k === 'yxa' || k === 'fiskespjut' || k === 'flintspjut')).length})`, !sten.bar.flat().some(k => JARN.includes(k)) && sten.bar.filter(b => b.some(k => k === 'yxa' || k === 'fiskespjut' || k === 'flintspjut')).length >= sten.n / 2],
      [`järngänget är färre (${jarn.n} mot ${sten.n})`, jarn.n < sten.n],
      [`gängets stridsvärde följer det världen räknade med (järn ${SIM.kortTal(jarn.sv)} mot ${SIM.kortTal(jarn.varld)}, sten ${SIM.kortTal(sten.sv)} mot ${SIM.kortTal(sten.varld)})`, jarn.sv > sten.sv * 1.5 && [jarn, sten].every(g => g.sv / g.varld > 0.7 && g.sv / g.varld < 1.7)], // rövarnas kropp (ROVARE) och kläderna mot kylan gör dem lite starkare än mittersta kroppen
      [`krönikan säger hur gänget var rustat: ${text}`, /svärd/.test(text) && /järnhjälm|ringbrynja/.test(text)],
    ];
  },
};

SCENARIER.tvadiskar = {
  text: 'Steg 15.1.154: en vid varje disk. En affär med lång kö får brist på en disk till, och med två diskar betjänar två samtidigt; ett stort smutsigt rum städas av två, men den sista rutan bara av en',
  kor: () => {
    const { s, p, f, vux, disk, r } = foretagBy(['affar']);
    for (const q of s.people) q.task = undefined;
    const brist0 = (SIM.STATIONER.disk as SIM.StationDef).brist!(s, 'disk');
    // fyra kunder står framme i kön
    const kunder = vux.slice(0, 4);
    f.ko = [];
    kunder.forEach((q, i) => { const sp = SIM.koPlats(s, disk, kunder.slice(0, i).map(k => ({ x: k.x, y: k.y }))); q.x = sp.x; q.y = sp.y; q.task = { act: 'koaDisk', phase: 'do', tx: sp.x, ty: sp.y, until: s.now + 8 * SIM.MIN, carry: 0, why: '', ref: f.id }; f.ko!.push({ p: q.id, v: 'affar', k: 'virke', n: 1, t: s.now }); });
    const brist = (SIM.STATIONER.disk as SIM.StationDef).brist!(s, 'disk'), rum = SIM.foretagBord.diskRum(s);
    // en disk till i rummet
    const W = SIM.W, upp = new Set([disk.y * W + disk.x, disk.y * W + disk.x + 1, ...kunder.map(q => Math.floor(q.y) * W + Math.floor(q.x)), ...SIM.stationerOf(s).flatMap(t => [t.y * W + t.x, t.y * W + t.x + 1])]);
    const i = new Set(r.tiles), d1 = r.tiles.find(t => [0, 1].every(d => i.has(t + d) && !upp.has(t + d)) && i.has(t + W) && i.has(t + W + 1) && !upp.has(t + W) && !upp.has(t + W + 1) && Math.abs(Math.floor(t / W) - disk.y) >= 2)!;
    const disk2 = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'disk', x: d1 % W, y: Math.floor(d1 / W), kvar: 0, inne: 1 } as unknown as SIM.Station;
    s.stationer!.push(disk2); SIM.touch(s);
    const anst = vux[5]; anst.anst = { av: p.id, arb: 'foretag', mal: f.id, w: 1 };
    const b1 = SIM.betjanVal(s, p)!;
    p.task = { act: 'betjana', phase: 'do', tx: b1.spot.x, ty: b1.spot.y, until: s.now + SIM.MIN, carry: 0, why: '', ref: f.id };
    const b2 = SIM.betjanVal(s, anst);
    anst.task = b2 && { act: 'betjana', phase: 'do', tx: b2.spot.x, ty: b2.spot.y, until: s.now + SIM.MIN, carry: 0, why: '', ref: f.id };
    const b3 = SIM.betjanVal(s, vux[6]); // en tredje (ägarens familj eller ingen): ingen disk är ledig
    const tva = !!b2 && (Math.floor(b1.spot.x) !== Math.floor(b2.spot.x) || Math.floor(b1.spot.y) !== Math.floor(b2.spot.y));
    // städningen: ett stort smutsigt rum och ett med en fläck
    const t = SIM.cloneState(testBy(25));
    const rummen = SIM.gridOf(t).rooms.filter(x => x.tiles.length >= 10 && SIM.sovplatser(t, x) > 0);
    const bor = (x: SIM.Rum) => SIM.living(t).filter(q => SIM.ageOf(q, t.now) >= SIM.ALDER.vuxen && !q.gast && SIM.husById(t, x.hus)?.ag !== undefined && (SIM.husById(t, x.hus)!.ag === q.id || SIM.familjOf(t, SIM.husById(t, x.hus)!.ag!).includes(q)));
    const stort = rummen.find(x => bor(x).length >= 2)!, [a, b] = bor(stort);
    t.flackar = []; t.blod = [];
    t.flackar = stort.tiles.slice(0, 10).map(j => ({ k: 'toa', i: j, n: 1, t: t.now }));
    const va = SIM.stadaVal(t, a)!;
    const ua = SIM.stadaUppgift(va, t, a); a.task = { act: 'stada', phase: 'do', tx: ua.spot.x, ty: ua.spot.y, until: t.now + SIM.MIN, carry: 0, why: '', ref: ua.ref };
    const vb = SIM.stadaVal(t, b);
    // samma rum med bara en smutsig ruta, som a redan torkar
    t.flackar = [{ k: 'toa', i: ua.ref, n: 1, t: t.now }];
    const vb1 = SIM.stadaVal(t, b);
    return [
      [`utan kö saknas ingen disk (${brist0}); med fyra framme i kön vid en disk saknas en till (${brist})`, brist0 === 0 && brist > 0 && rum?.hus === f.hus],
      [`ägaren och den anställda betjänar vid var sin disk (${b1.spot.x.toFixed(1)},${b1.spot.y.toFixed(1)} och ${b2 ? `${b2.spot.x.toFixed(1)},${b2.spot.y.toFixed(1)}` : 'ingen'})`, tva],
      [`ingen tredje får en disk (${b3 ? 'fick' : 'ingen'})`, !b3],
      [`i det stora smutsiga rummet hjälper en andra till med en annan ruta (${vb ? `${vb.sc.toFixed(2)} mot ${va.sc.toFixed(2)}` : 'ingen'})`, !!vb && vb.rum === stort && vb.i !== ua.ref && vb.sc >= va.sc * 0.5],
      [`den sista rutan torkar bara en (${vb1 && vb1.rum === stort ? 'två' : 'en'})`, !vb1 || vb1.rum !== stort],
    ];
  },
};

SCENARIER.affartak = {
  text: 'Steg 15.1.155: inga tak i företagen. En affär med många varor i ett stort rum vill ha fler än tre varubord, och en rik gäst köper fler än fyra gånger när det lockar',
  kor: () => {
    const { s, p, f, r, disk } = foretagBy(['affar']), W = SIM.W;
    for (const q of s.people) q.task = undefined;
    for (const m of SIM.FOOD) SIM.setAmount(s, m, 0);
    // fyra varubord i rummet, där det får plats
    const fritt = (j: number) => r.tiles.includes(j) && !SIM.stationerOf(s).some(t => { const { w, h } = SIM.storlekAv(t); return j % W >= t.x && j % W < t.x + w && Math.floor(j / W) >= t.y && Math.floor(j / W) < t.y + h; }) && Math.hypot(j % W - disk.x, Math.floor(j / W) - disk.y) > 2;
    const bord: SIM.Station[] = [];
    for (const j of r.tiles) { if (bord.length >= 4) break; if (fritt(j) && fritt(j + 1) && Math.floor((j + 1) / W) === Math.floor(j / W)) { const t = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: j % W, y: Math.floor(j / W), kvar: 0, inne: 1 } as unknown as SIM.Station; s.stationer!.push(t); bord.push(t); } }
    SIM.touch(s);
    // ägaren har många sorters saker: en hög av varje på varje ruta, och mer i förrådet
    const sorter = ['rep', 'lader', 'skinn', 'ben', 'ull', 'lin', 'benlim', 'virke'].filter(k => SIM.SAKER[k]);
    let i = 0;
    for (const t of bord) for (const d of [0, 1]) { const k = sorter[i++ % sorter.length]; SIM.stacksOf(s).push({ k, n: 2, c: 1, x: t.x + d, y: t.y, ag: { [p.id]: 2 } } as never); }
    // fler sorter än borden rymmer, och affären har sålt dem förut: ett bord till är värt det som säljs av det som inte står framme (hyllVarde, steg 15.1.99)
    const fler = [...sorter, ...['talg', 'fjadrar', 'djurhorn', 'remsa'].filter(k => SIM.SAKER[k])];
    for (const k of fler) SIM.laggIn(s, k, 30, p.id);
    f.saltVara = Object.fromEntries(fler.map(k => [k, 2]));
    SIM.changed(s);
    for (const q of SIM.living(s)) { q.bruk = undefined; SIM.saknarNu(s, q); }
    const n = SIM.stationerOf(s).filter(t => t.k === 'varubord').length, brist = (SIM.STATIONER.varubord as SIM.StationDef).brist!(s, 'varubord'), vill = SIM.foretagBord.varuRum(s);
    // en rik gäst från grannbyn
    const k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, rad = s.varld!.rader!.find(q => q.nr === k.rad)!;
    k.inst = 20; rad.tal.silver = 2000; rad.egen = { ...rad.egen, ...Object.fromEntries(sorter.map(q => [q, 3])) }; // hemma är sakerna värda mycket: de lockar
    const g = SIM.nyForetagsgast(s, f, k, 'rik')!; g.gast!.varor = { silver: 400 }; // med silver och utan last, så att hen orkar bära det hen köper
    const o = SIM.koPlats(s, disk); g.x = o.x; g.y = o.y;
    f.pris = { affar: 0.5 }; // (ett lågt pris, så att köpet inte hänger på vad gästen råkar ha att betala med)
    let kop = 0;
    for (let v = 0; v < 12; v++) {
      for (let j = 0; j < 5 && g.gast!.gor !== 'ko' && g.gast!.fas === 'pratar'; j++) SIM.foretagsgastSteg(s, 1);
      if (g.gast!.gor !== 'ko') { for (let j = 0; j < 5 && g.gast!.fas === 'kommer'; j++) SIM.foretagsgastSteg(s, 1); if (g.gast!.gor !== 'ko') { SIM.foretagsgastSteg(s, 1); if (g.gast!.gor !== 'ko') break; } }
      const ro = f.ko?.find(q => q.p === g.id);
      if (!ro) break;
      p.task = { act: 'betjana', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id };
      SIM.betjanaKlar(s, p, p.task); p.task = undefined; kop = g.gast!.gjort ?? 0;
    }
    return [
      [`affären har ${n} varubord och vill ha fler när ägaren har mer att sälja (brist ${brist}, rummet ${vill ? 'finns' : 'saknas'})`, n === 4 && brist > 0 && vill?.hus === f.hus],
      [`den rika gästen köpte fler än fyra gånger (${kop}, köpt ${JSON.stringify(g.gast!.kop ?? {})})`, kop > 4],
    ];
  },
};

SCENARIER.marknadvinst = {
  text: 'Steg 15.1.156: marknaden följer vinsten. En by med två vuxna och mycket att byta håller marknad; en stor by utan något att byta gör det inte, och lusten att gå dit har inget tak',
  kor: () => {
    // två vuxna: den ena har benspadar över, och den andra saknar en
    const s = SIM.cloneState(testBy(25)), folk = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(q));
    const a = folk[0], b = folk.find(q => q !== a && !SIM.familjOf(s, a.id).includes(q))!;
    s.people = s.people.filter(q => q === a || q === b); s.marknad = undefined; s.foretag = [];
    b.habit = { samla: 1000 } as never; a.habit = { vakt: 1000 } as never;
    for (const q of [a, b]) { q.task = undefined; q.bruk = undefined; }
    s.ting = s.ting!.filter(t => t.k !== 'benspade');
    for (let i = 0; i < 40; i++) SIM.addTool(s, 'benspade', a);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen).length;
    const lust = [...SIM.handelslust(s).values()].reduce((x, y) => x + y, 0);
    SIM.marknadDygn(s); const m = s.marknad as SIM.Marknad | undefined, liten = !!m;
    if (m) { s.now = m.t + SIM.HOUR; m.lust[b.id] = 30; } // en stor vinst för den som saknar
    const vikt = SIM.marknadVikt(s, b);
    // en stor by där ingen saknar något: den yngsta testbyn med minst fem vuxna hemma
    const stor5 = (b: SIM.State) => SIM.living(b).filter(q => !q.gast && SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen).length >= 5;
    const t = SIM.cloneState(testBy(25, stor5)); t.marknad = undefined; t.foretag = [];
    for (const k of SIM.klanerOf(t)) k.inst = SIM.KLAN.handelMin - 1; // inga gäster från grannbyarna (steg 15.2.15): det är byns egen vinst som prövas
    const stora = SIM.living(t).filter(q => !q.gast && SIM.ageOf(q, t.now) >= SIM.ALDER.vuxen).length;
    for (const q of SIM.living(t)) q.bruk = { t: Math.floor(t.now / SIM.HOUR), k: [] };
    SIM.marknadDygn(t); const stor = !!t.marknad;
    return [
      [`byn med ${vuxna} vuxna och mycket att byta (lust ${lust.toFixed(0)}) håller marknad`, vuxna === 2 && liten],
      [`lusten att gå dit följer vinsten utan tak (${vikt.toFixed(2)} för en vinst på 30 silver)`, Math.abs(vikt - 30 * SIM.MARKNAD.vikt) < 1e-9 && vikt > 2],
      [`den stora byn (${stora} vuxna) utan något att byta håller ingen`, stora >= 5 && !stor],
    ];
  },
};

SCENARIER.lonrest = {
  text: 'Steg 15.1.157: lönen avrundas uppåt. En lön som är värd två och en halv sak betalas med tre hela saker och räknas som betald',
  kor: () => {
    const s = SIM.createState(6, START), [q, p] = SIM.living(s).filter(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen);
    SIM.setAmount(s, 'silver', 0);
    // q har inget silver, bara en sorts sak över: en hel lön är två och en halv av dem
    const k = ['skinn', 'rep', 'ben', 'virke'].find(x => SIM.grundvarde(x) > 0.5)!, v = SIM.grundvarde(k), lon = Math.round(2.5 * v);
    for (const t of SIM.tingOf(s)) if (t.agare === q.id) t.agare = -1;
    SIM.laggIn(s, k, 40, q.id);
    s.anst = [{ av: q.id, arb: 'vard', p: p.id, lon, verk: 2, t: s.now }];
    const fore = SIM.ownsId(s, p.id, k), qFore = SIM.ownsId(s, q.id, k);
    SIM.lonDygn(s);
    const fick = SIM.ownsId(s, p.id, k) - fore, gav = qFore - SIM.ownsId(s, q.id, k);
    return [
      [`lönen ${lon} silver är ${(lon / v).toFixed(2)} ${k} (${v.toFixed(2)} var)`, lon / v > 2 && lon / v < 3],
      [`den anställda fick ${fick} hela, och den som betalade gav ${gav}`, fick === Math.ceil(lon / v - 1e-9) && Number.isInteger(fick) && gav === fick],
      [`lönen räknas som betald (${p.lonObetald ?? 'betald'})`, p.lonObetald === undefined && (s.stat?.lonBetald ?? 0) >= 1 && !p.thoughts.some(t => t.k === 'lonObetald')],
    ];
  },
};

SCENARIER.uppror2 = {
  text: 'Steg 15.1.158: upproret räknar bara de andra. I en by med starkt envälde där de flesta är missnöjda blir det ett uppror som lyckas, fast ledaren själv väger nästan allt',
  kor: () => {
    const s = SIM.createState(6, START), v = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), l = v[0];
    for (const p of v) (p.tek ??= {}).ledarskap = 1;
    s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Ålderman', fran: s.now }], oppna: ['rang'], ledare: l.id, sedan: s.now, titel: 'Ålderman', satt: 1, pabud: {} as never, lugn: 0 };
    SIM.oppnaSed(s, 'fejd');
    s.seder.v.rang = 1; s.seder.v.fortjanst = -0.5; s.seder.v.fejd = 0.8; // starkt envälde, och byn slåss om makten
    const form = SIM.styrelseform(s).namn, vikter = SIM.vikter(s), ledVikt = vikter.find(x => x.p === l)?.andel ?? 0;
    for (const p of v.slice(1)) p.missnoje = 1;
    for (const r of Object.keys(s.rels)) s.rels[r].op = -50;
    s.styre.frak = { led: v[1].id, med: v.slice(1).map(p => p.id) };
    const medVikt = vikter.reduce((a, x) => a + (v.slice(1).includes(x.p) ? x.andel : 0), 0), leg = SIM.legitimitet(s).v;
    SIM.missnojeTimme(s);
    const uppror = (s.stat?.uppror ?? 0) >= 1;
    korTills(s, () => !SIM.kartStrider(s).length, 1800);
    const ny = s.styre?.ledare;
    return [
      [`styret är ${form}, och ledaren väger ${(100 * ledVikt).toFixed(0)} % (de missnöjda ${(100 * medVikt).toFixed(1)} %, legitimiteten ${leg.toFixed(2)}): de andra väger lite`, ledVikt > 0.5 && medVikt < 0.1],
      [`det blir ett uppror (${s.stat?.uppror ?? 0})`, uppror],
      [`upproret lyckas: ${l.name} leder inte längre (${ny === undefined ? 'ingen ledare' : SIM.byId(s, ny)?.name})`, uppror && ny !== l.id],
    ];
  },
};

SCENARIER.sedfoljd = {
  text: 'Steg 15.1.159: sedernas följder åt båda hållen. Fejd, Natur, Pratsamhet, Förtjänst och Arbete har följder i sedernas register, och en by där många skadas i slagsmål rör sig mot Förlikning',
  kor: () => {
    const { SEDER, upplevelseSed } = SIM;
    const rader = (['fejd', 'natur', 'prat', 'fortjanst', 'arbete'] as const).map(k => ({ k, f: (SEDER[k].foljder ?? []).map(f => upplevelseSed(f as SIM.UpplevelseTyp)?.[k] ?? 0) }));
    const f = (k: string) => rader.find(r => r.k === k)!.f, bada = ['fejd', 'natur', 'fortjanst'].every(k => f(k).some(v => v > 0) && f(k).some(v => v < 0)) && f('prat').some(v => v < 0) && f('arbete').some(v => v < -1); // pratsamheten mot tystnad, och överflödet starkare mot vilan
    // slagsmål där någon skadas
    const s = SIM.createState(5, START); SIM.oppnaSed(s, 'fejd');
    while (SIM.living(s).length < 12) nyInvanare(s, SIM.living(s).length % 2 ? 'm' : 'k', 25);
    const fore = SIM.sederTarget(s).fejd, folk = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    for (let i = 0; i + 1 < folk.length; i += 2) {
      const [a, b] = [folk[i], folk[i + 1]];
      const g = SIM.kartStridBorja(s, 'slagsmal', [[a], [b]], 'prov');
      for (let n = 0; n < 600 && !g.st.slut; n++) SIM.step(s, 1);
    }
    for (let n = 0; n < 30; n++) SIM.step(s, 2);
    const skadade = SIM.living(s).filter(p => p.upp?.some(u => u.k === 'skadadSlagsmal')).length, efter = SIM.sederTarget(s).fejd;
    return [
      [`följderna drar åt båda hållen (${rader.map(r => `${r.k}: ${r.f.join(' ')}`).join(', ')})`, bada],
      [`${skadade} som skadades i ett slagsmål minns det`, skadade > 0],
      [`byn rör sig mot Förlikning (målet för Fejd ${fore.toFixed(3)} → ${efter.toFixed(3)})`, efter < fore],
    ];
  },
};

SCENARIER.troutifran = {
  text: 'Steg 15.1.160: tron kommer utifrån. En världslig by som får en troende inflyttare från en grannby med tro har en tro med fler än en troende inom 20 dygn (20 år i spelet), och tron är ny i byn',
  lang: true,
  kor: () => {
    // en by i lugn med folk att tala med: en strid eller ett rövargäng som pågår i den sparade byn tar folkets tid, och i en liten by är de som kan börja tro för få
    const bybor0 = (b: SIM.State) => SIM.living(b).filter(p => !p.gast).length;
    const s = SIM.cloneState(testBy(30, b => naraGranne(b) && bybor0(b) > 9 && !SIM.kartStrider(b).length && !SIM.rovarFlockar(b).length)), vl = s.varld!, invanare = bybor0(s), strider = SIM.kartStrider(s).length;
    s.tron = []; for (const p of s.people) { p.tro = undefined; p.troStyrka = undefined; }
    const rt = { namn: 'Älvens tro', andel: 100, krig: 30 };
    for (const r of vl.rader ?? []) if (r.nr !== vl.huvud && SIM.lever(vl, r)) { r.tro = { ...rt }; r.tal.folk = Math.max(r.tal.folk, 20); }
    const forut = new Set(SIM.living(s).map(q => q.id));
    let p: SIM.Person | undefined;
    for (let i = 0; i < 6 && !p?.tro; i++) p = SIM.immigrate(s, false);
    const tr = p?.tro !== undefined ? SIM.troOf(s, p.tro) : undefined, ny = !!tr && s.now - tr.bekr < SIM.DAY;
    const t0 = s.now, troende = () => tr ? SIM.living(s).filter(q => q.tro === tr.id).length : 0, bybor = () => tr ? SIM.living(s).filter(q => q.tro === tr.id && forut.has(q.id)).length : 0; // byborna som börjat tro, utan de som flyttade in
    korTills(s, () => bybor() >= 1, 20 * 24 * 3600);
    const dygn = (s.now - t0) / SIM.DAY;
    return [
      [`byn har fler än nio bybor (${invanare}) och ingen strid (${strider})`, invanare > 9 && strider === 0],
      [`byn var världslig, och inflyttaren ${p?.name} bär ${tr ? SIM.troNamn(tr, s) : 'ingen tro'}`, !!tr && SIM.troNamn(tr, s) === rt.namn],
      ['tron är ny i byn: den sprids lite lättare i början', ny],
      [`tron har ${troende()} troende efter ${dygn.toFixed(1)} dygn, varav ${bybor()} som bodde i byn förut`, troende() > 1 && bybor() >= 1 && dygn <= 20],
    ];
  },
};

SCENARIER.trokedja = {
  text: 'Steg 15.1.160: länkarna i tron som kommer utifrån, var för sig. Inflyttaren från en grannby med tro bär den, tron är ny i byn, varje bybo som är andlig nog kan börja tro och lättare medan tron är ny, och den som hör predikan tillräckligt många gånger börjar tro. Om det händer inom 20 dygn prövas i troutifran',
  kor: () => {
    const s = SIM.cloneState(testBy(30, naraGranne)), vl = s.varld!;
    s.tron = []; for (const p of s.people) { p.tro = undefined; p.troStyrka = undefined; }
    for (const r of vl.rader ?? []) if (r.nr !== vl.huvud && SIM.lever(vl, r)) { r.tro = { namn: 'Älvens tro', andel: 100, krig: 30 }; r.tal.folk = Math.max(r.tal.folk, 20); }
    const bybor = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    let p: SIM.Person | undefined;
    for (let i = 0; i < 6 && !p?.tro; i++) p = SIM.immigrate(s, false);
    const tr = p?.tro !== undefined ? SIM.troOf(s, p.tro) : undefined;
    if (!p || !tr) return [['en inflyttare bär grannbyns tro', false]];
    const bar = p, ny = s.now - tr.bekr < SIM.DAY, kan = bybor.filter(q => SIM.andlighet(s, q) >= SIM.TRO.spridMin);
    const chans = (q: SIM.Person) => SIM.spridChans(s, tr, bar, q, SIM.getRel(s, bar, q), 1);
    const nu = kan.map(chans), bekr = tr.bekr;
    tr.bekr = s.now - (SIM.TRO.bekrTid + 1) * SIM.DAY; const sedan = kan.map(chans); tr.bekr = bekr;
    // samma samtal om och om igen, tills lyssnaren tror
    const b = [...kan].sort((x, y) => chans(y) - chans(x))[0]; let n = 0;
    if (b) for (; n < 100000 && b.tro === undefined; n++) SIM.predika(s, bar, b, SIM.getRel(s, bar, b), 'småprat');
    return [
      [`inflyttaren ${bar.name} bär ${SIM.troNamn(tr, s)}, och tron är ny i byn`, SIM.troNamn(tr, s) === 'Älvens tro' && ny],
      [`alla ${kan.length} bybor som är andliga nog kan börja tro (chansen per samtal ${Math.min(...nu).toFixed(5)}–${Math.max(...nu).toFixed(5)})`, kan.length > 0 && nu.every(c => c > 0)],
      ['tron sprids lättare medan den är ny', nu.length > 0 && nu.every((c, i) => c > sedan[i]!)],
      [`${b?.name} börjar tro när hen hört det tillräckligt många gånger (${n} samtal)`, !!b && b.tro === tr.id],
    ];
  },
};
