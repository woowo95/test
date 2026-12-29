// Scenarier för fas 15, grupp 9 (steg 15.1.96–15.1.104).
import * as SIM from '../../sim';
import { SCENARIER, klockan, testBy } from './hjalp';
import { foretagBy } from './fas14';
import { START } from '../kor';

SCENARIER.affarstyrka = {
  text: 'Steg 15.1.96: affären byggs på det ägaren kan. En skicklig hantverkare som kan göra vattensäckar av skinnen i byn (det alla saknar) öppnar en affär som säljer dem och heter efter dem, och en bybo som varken har något över eller kan göra något öppnar ingen',
  kor: () => {
    // en by med kunder nog att bära en affär (minst sex vuxna), utan företag och utan det byn lärt sig av ett som stängts (stangning.ts)
    const s = SIM.cloneState(testBy(25, b => SIM.living(b).filter(x => !x.gast && SIM.ageOf(x, b.now) >= SIM.ALDER.vuxen).length >= 6)); s.foretag = []; s.foretagLart = undefined;
    const K = 'vattensack', tek = SIM.SAKER[K]!.skaffa!.tek!;
    const vux = SIM.living(s).filter(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    const p = vux[0]!, q = vux.find(x => x !== p && !SIM.familjOf(s, p.id).includes(x))!;
    for (const x of SIM.living(s)) if (x.tek) delete x.tek[tek]; // bara hantverkaren kan göra vattensäckar
    (p.tek ??= {})[tek] = 1;
    const sk = SIM.fardighetFor(s, p, K); p.skill[sk] = 16; p.skill.handel = 6; q.skill[sk] = 16;
    SIM.setAmount(s, 'skinn', 20); SIM.setAmount(s, 'rep', 10);
    for (const x of vux) SIM.laggIn(s, 'silver', x === p || x === q ? 400 : 200, x.id);
    s.ting = (s.ting ?? []).filter(t => t.k !== K);
    for (const x of SIM.living(s)) x.bruk = undefined;
    const alla = SIM.living(s).filter(x => !x.gast && x !== p && SIM.saknarNu(s, x).includes(K)).length;
    const kan = SIM.kanSkaffaVaror(s, p, [K]).length > 0, kanInte = SIM.kanSkaffaVaror(s, q, [K]).length === 0;
    const varor = SIM.VERKSAMHETER.affar.varor(s, p.id), ingen = SIM.VERKSAMHETER.affar.varor(s, q.id).filter(k => !SIM.personPart(s, q).over([]).some(w => w.k === k));
    const pp = SIM.startPoang(s, p.id, ['affar']).poang;
    // den andra: inget över och inget hen kan göra
    // (och kan ingen teknik: en testby kan ha lärt hen att göra något byborna saknar, som bältet av rep)
    const qOver = () => { q.tek = {}; s.ting = (s.ting ?? []).filter(t => t.agare !== q.id); for (const a of s.stackar ?? []) if (a.ag?.[q.id]) delete a.ag[q.id]; SIM.laggIn(s, 'silver', 400, q.id); };
    qOver(); const qVaror = SIM.VERKSAMHETER.affar.varor(s, q.id), qp = SIM.startPoang(s, q.id, ['affar']).poang;
    p.skill[sk] = 0; const osk = SIM.startPoang(s, p.id, ['affar']).poang; p.skill[sk] = 16;
    const f = SIM.starta(s, p.id, ['affar']);
    return [
      [`${alla} bybor saknar en vattensäck`, alla >= 3],
      [`hantverkaren kan göra vattensäckar, med färdigheten ${sk}; den andra kan inte`, kan && kanInte],
      [`hantverkarens affär kan sälja vattensäckar (${varor.join(', ')})`, varor.includes(K) && !ingen.includes(K)],
      [`den som varken har något över eller kan göra något har inga varor (${qVaror.join(', ') || 'inga'})`, qVaror.length === 0],
      [`hantverkarens poäng är positiv (${pp.toFixed(2)}), den andras inte (${qp.toFixed(2)})`, pp > 0 && qp <= 0],
      [`skickligheten ger mer (${pp.toFixed(2)} mot ${osk.toFixed(2)} utan den)`, pp > osk],
      [`affären heter efter vattensäckarna (${f.namn})`, /vattensäckar$/.test(f.namn)],
    ];
  },
};

SCENARIER.affarmal = {
  text: 'Steg 15.1.97: det en affär sålt av en vara blir ägarens förrådsmål för den, räknat ur försäljningen. Varan som säljer får ett mål och blir ägarens eget projekt, och en vara som aldrig sålt får inget mål. Steg 16.3.235: en vara som sålts en gång och sedan inte säljer har inget mål efter tre dygn (tre år i spelet), och en som säljer varje dygn behåller sitt',
  kor: () => {
    const { s, p, f } = foretagBy(['affar']);
    const fam = SIM.familjOf(s, p.id), F = { kyla: false, gras: 0 };
    // ett redskap ägaren kan göra
    const g = Object.keys(SIM.GORS).find(x => SIM.PROJEKT[x] && SIM.GORS[x]!.some(k => SIM.canMake(s, p, k)) && SIM.kanGoras(s, x as SIM.Act, p) && SIM.enTill(s, x as SIM.Act, p));
    if (!g) return [['ägaren kan göra något redskap', false]];
    const k = SIM.GORS[g]!.find(q => SIM.canMake(s, p, q))!, aldrig = Object.keys(SIM.GORS).find(x => x !== g)!;
    // byn arbetar med redskapet fyra timmar om dygnet och ingen har något: ett redskap väger den tid det sparar (steg 16.3.314), och
    // den sparade byn är äldre än mätningen av arbetstimmarna (s.arbTim) och har redan så många den vill ha
    const acts = (Object.keys(SIM.ACTS) as SIM.Act[]).filter(a => SIM.ACTS[a].redskap?.[k]);
    s.arbTim = Object.fromEntries(acts.map(a => [a, 4 / acts.length]));
    s.ting = (s.ting ?? []).filter(t => !SIM.GORS[g]!.includes(t.k));
    // familjen har redan det den själv behöver av det som görs (en i familjen äger det, inte ägaren): den sparade byn kan ha lämnat
    // familjen utan nål eller skor, och då går det egna behovet före affären. Det scenariot prövar är det affären sålt
    for (const x of SIM.PROJEKT_LIST) if (SIM.GORS[x] && SIM.personVarde(s, x, fam, 0, p) > 0) for (const q of fam) SIM.newTing(s, SIM.GORS[x]![0]!, 1, q === p ? fam.find(y => y !== p)?.id ?? p.id : q.id);
    s.arbTim = Object.fromEntries(SIM.actsOf(k).map(a => [a, 2])); // byn har arbetat med det: ett redskap är värt den tid det sparar (steg 16.3.314), och den nya byn har inga timmar ännu
    f.saltVara = {};
    const utanMal = SIM.foretagMal(s, p.id, k), utanV = SIM.personVarde(s, g, fam, 0, p), utanVill = SIM.wantsTool(s, p, g);
    f.saltVara = { [k]: 4 };
    const mal = SIM.foretagMal(s, p.id, k), medV = SIM.personVarde(s, g, fam, 0, p), medVill = SIM.wantsTool(s, p, g), aldrigMal = SIM.foretagMal(s, p.id, SIM.GORS[aldrig]![0]!);
    const b = SIM.bastaProjekt(s, p, F, true);
    // två varor på varubordet i en annan by: kunderna köper den ena en gång och den andra varje dygn
    const B = foretagBy(['affar']), en = 'sten', ofta = B.fin, v1 = SIM.stationSite(B.s, 'varubord')!;
    B.s.stationer!.push({ id: B.s.nextStation = (B.s.nextStation ?? 0) + 1, k: 'varubord', x: v1.x, y: v1.y, rot: v1.rot, kvar: 0, inne: 1 } as unknown as SIM.Station);
    B.s.stackar!.push({ k: en, n: 4, c: 1, x: v1.x, y: v1.y, ag: { [B.p.id]: 4 } }, { k: ofta, n: 8, c: 1, x: v1.x + (v1.rot ? 0 : 1), y: v1.y + (v1.rot ? 1 : 0), ag: { [B.p.id]: 8 } });
    SIM.touch(B.s);
    const kop = (x: string) => SIM.kopVid(B.s, B.f, B.vux[0]!, { p: B.vux[0]!.id, v: 'affar', k: x, n: 1, t: B.s.now }, B.p);
    const sald = kop(en), malEn = [SIM.foretagMal(B.s, B.p.id, en)], malOfta: number[] = [];
    let kopta = 0;
    for (let i = 0; i < 3; i++) {
      if (kop(ofta)) kopta++;
      B.s.now += SIM.DAY; SIM.foretagDygn(B.s);
      malEn.push(SIM.foretagMal(B.s, B.p.id, en)); malOfta.push(SIM.foretagMal(B.s, B.p.id, ofta));
    }
    return [
      [`en kund köpte ${en} en gång och ägaren fick ett mål för den (${malEn[0]})`, sald && malEn[0] === 1],
      [`utan fler köp har ${en} inget mål efter tre dygn (${malEn.join(' → ')})`, malEn[3] === 0],
      [`${en} är glömd i det sålda (${Object.keys(B.f.saltVara ?? {}).join(', ')})`, B.f.saltVara?.[en] === undefined],
      [`${ofta} säljer varje dygn (${kopta} köp) och behåller sitt mål (${malOfta.join(' → ')})`, kopta === 3 && malOfta.every(n => n >= 1)],
      [`utan försäljning inget mål för ${k} (${utanMal})`, utanMal === 0],
      [`det sålda ger ägaren ett mål (${mal} ${k})`, mal >= 1],
      [`en vara som aldrig sålt får inget mål (${aldrigMal})`, aldrigMal === 0],
      [`projektet är värt mer för ägaren (${utanV.toFixed(3)} → ${medV.toFixed(3)})`, medV > utanV],
      [`ägaren vill göra ${k} (${g}) när den säljer (${utanVill ? 'ville förut också' : 'ville inte förut'})`, medVill],
      [`ägarens eget projekt är det (${b?.k ?? 'inget'})`, b?.k === g],
    ];
  },
};

SCENARIER.prispervara = {
  text: 'Steg 15.1.98: priset gäller per vara. I en affär med två varor, där den ena säljer slut och den andra står kvar, blir den första dyrare och den andra billigare, och de som avstod räknas för varan de ville ha',
  kor: () => {
    const { s, f, vux } = foretagBy(['affar']);
    const G = SIM.saljPart(s, f)!, [a, b] = ['korg', 'rep'], A = SIM.varuNyckel('affar', a), B = SIM.varuNyckel('affar', b);
    const fore = [SIM.prisAv(s, f, 'affar', a, G), SIM.prisAv(s, f, 'affar', b, G)];
    f.pris = undefined; f.dag = { [A]: { salt: 5 } };
    for (const q of vux.slice(0, 3)) for (const g of SIM.fragat) g(s, q, f, 'affar', false, b); // de som ville ha repet men avstod
    const nej = f.dag[B]?.nej?.length ?? 0, nejA = f.dag[A]?.nej?.length ?? 0;
    for (let i = 0; i < 6; i++) { f.dag = { [A]: { salt: 5 }, [B]: { nej: vux.slice(0, 3).map(q => q.id) } }; for (const g of SIM.dygnet) g(s); }
    const efter = [SIM.prisAv(s, f, 'affar', a, G), SIM.prisAv(s, f, 'affar', b, G)], pris = (f as SIM.Foretag).pris;
    return [
      [`de som avstod räknas för repet (${nej}), inte för korgen (${nejA})`, nej === 3 && nejA === 0],
      [`korgen som säljer slut blir dyrare (${fore[0]} → ${efter[0]} silver, ${pris?.[A]?.toFixed(2)})`, (pris?.[A] ?? 1) > 1 && efter[0]! >= fore[0]!],
      [`repet som står kvar blir billigare (${pris?.[B]?.toFixed(2)})`, (pris?.[B] ?? 1) < 1],
      [`verksamheten har inget gemensamt pris (${Object.keys(f.pris ?? {}).join(', ')})`, pris?.affar === undefined],
    ];
  },
};

SCENARIER.hyllval = {
  text: 'Steg 15.1.99: hyllan väljs efter poäng. En vara på ett fullt varubord som ingen vill ha bärs tillbaka till förrådet och byts mot maten byborna saknar, och den som säljer vid hyllan övar handel som i andra byten',
  kor: () => {
    const { s, p, f, vux, fin } = foretagBy(['affar']);
    for (const q of s.people) q.task = undefined;
    for (const m of SIM.FOOD) if (m !== fin) SIM.setAmount(s, m, 0); // bara ägaren har mat, och de andra är hungriga
    const v1 = SIM.stationSite(s, 'varubord')!;
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: v1.x, y: v1.y, rot: v1.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    const X = 'sten', rutor = v1.rot ? [{ x: v1.x, y: v1.y }, { x: v1.x, y: v1.y + 1 }] : [{ x: v1.x, y: v1.y }, { x: v1.x + 1, y: v1.y }];
    for (const r of rutor) s.stackar!.push({ k: X, n: 3, c: 1, x: r.x, y: r.y, ag: { [p.id]: 3 } }); // varubordet är fullt av sten
    SIM.touch(s);
    for (const q of vux) { SIM.laggIn(s, 'silver', 60, q.id); q.hunger = 0.3; q.bruk = undefined; }
    const val = SIM.attStalla(s, f), fullt = SIM.hyllan(s, f).filter(h => h.k === X).length;
    let tillbaka = false;
    for (let i = 0; i < 3 * 360 && !(SIM.hyllan(s, f).some(h => h.k === fin) && !SIM.hyllan(s, f).some(h => h.k === X)); i++) { SIM.step(s, 10); if (SIM.living(s).some(q => q.task?.act === 'stallaFram' && q.task.ref === f.id && q.task.tillbaka)) tillbaka = true; }
    const kvar = SIM.hyllan(s, f).filter(h => h.k === X).length, mat = SIM.hyllan(s, f).find(h => h.k === fin);
    // köpet vid hyllan är ett byte: säljaren övar handel och relationen växer. Kunderna är hungriga igen och utan egen mat (under
    // timmarna medan varubordet byttes har de ätit och samlat)
    for (const q of vux) { for (const m of SIM.FOOD) { const n = SIM.ownsId(s, q.id, m); if (n > 0) SIM.use(s, undefined, m, n, true, q.id); } q.hunger = 0.3; q.bruk = undefined; }
    const k = vux.find(q => SIM.erbjudandet(s, q, 'affar')), e = k && SIM.erbjudandet(s, k, 'affar');
    let hFore = 0, hEfter = 0, rFore = 0, rEfter = 0, kopt = false;
    if (k && e) {
      // kunden och säljaren känner varandra lite (relationen 0, som två som inte är släkt och inte pratat): i den sparade byn kan
      // relationen redan vara så hög den kan bli, och då syns det inte att den växer (steg 16.3.190)
      SIM.getRel(s, k, p).op = 0;
      hFore = p.skill.handel; rFore = SIM.getRel(s, k, p).op;
      kopt = SIM.kopVid(s, f, k, { p: k.id, v: 'affar', k: e.k, n: e.n, t: s.now }, p);
      hEfter = p.skill.handel; rEfter = SIM.getRel(s, k, p).op;
    }
    return [
      [`varubordet är fullt av sten (${fullt} rutor), och det som ger minst ska bäras tillbaka (${val?.tillbaka ? val.k : 'inget'})`, fullt === 2 && !!val?.tillbaka && val.k === X],
      [`ägaren eller någon i familjen bar tillbaka stenen (${kvar} rutor kvar)`, tillbaka && kvar < 2],
      [`maten byborna saknar kom upp i stället (${mat ? `${mat.n} ${mat.k}` : 'ingen'})`, !!mat],
      [`en kund köpte vid hyllan (${e ? `${e.n} ${e.k}` : 'ingen kund'})`, kopt],
      [`säljaren övade handel (${hFore.toFixed(3)} → ${hEfter.toFixed(3)})`, hEfter > hFore],
      [`relationen växte (${rFore.toFixed(1)} → ${rEfter.toFixed(1)})`, rEfter > rFore],
    ];
  },
};

SCENARIER.affarkropp = {
  text: 'Steg 15.1.100: affärsarbetet viker för kroppen. En hungrig ägare med en kund vid disken äter först och betjänar sedan, och en kund som fryser värmer sig innan hen handlar',
  kor: () => {
    const { s, p, f, vux } = foretagBy(['affar']);
    klockan(s, 11);
    // förrådet i ordning, så att inget behöver bäras in eller sorteras före affären: en hage över materiallagret gör att det som
    // ligger där inte räknas som lagrat (steg 15.1.148), och silvret som scenarierna lagt in ligger i matförrådet
    // (och inga slåtterängar eller fält: en testby med äng slår gräset i slåttertiden och skördar en mogen gröda, och provet gäller kroppen mot affären)
    s.hagar = []; s.angar = []; s.falt = []; SIM.touch(s); SIM.changed(s);
    for (const a of s.stackar ?? []) if (a.k === 'silver') { const d = SIM.dropSpot(s, 'silver'); a.x = Math.floor(d.x); a.y = Math.floor(d.y); SIM.touch(s); SIM.changed(s); }
    // och det som ligger på marken utanför lagret i den sparade testbyn (grenar och annat som väntar på att bäras in) är borta
    s.stackar = (s.stackar ?? []).filter(a => SIM.isStored(s, a.x, a.y)); SIM.touch(s); SIM.changed(s);
    for (const q of s.people) q.task = undefined;
    // bara ägaren har mat, och den ligger på varubordet: de andra saknar den
    const { fin } = { fin: SIM.FOOD.find(k => SIM.maltidsNiva(k) === 'fin')! };
    for (const m of SIM.FOOD) if (m !== fin) SIM.setAmount(s, m, 0);
    SIM.setAmount(s, 'ved', 300);
    const v1 = SIM.stationSite(s, 'varubord')!;
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: v1.x, y: v1.y, rot: v1.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    s.stackar!.push({ k: fin, n: 10, c: 1, x: v1.x, y: v1.y, ag: { [p.id]: 10 } }); SIM.touch(s);
    const kropp = (q: SIM.Person) => { Object.assign(q, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); q.bruk = undefined; q.task = undefined; };
    const kund = (q: SIM.Person) => { kropp(q); q.hunger = 0.3; }; // kunderna är lite hungriga och har ingen egen mat
    for (const q of vux) { SIM.laggIn(s, 'silver', 60, q.id); kund(q); }
    // (inte ägarens familj, som hens vuxna barn: de får äta av hens mat och behöver inte köpa den)
    // (och friska: testbyn kan ha sparats mitt i en farsot, och den sjuka ligger för sig, vad hen än vill köpa)
    const kunder = vux.filter(q => !SIM.isSick(q, s.now) && SIM.farTaSjalv(s, q, fin) < 1 && SIM.erbjudandet(s, q, 'affar')), k = kunder[0], c = kunder[1];
    if (!k || !c) return [[`två kunder vill köpa mat (${kunder.length})`, false]];
    const e = SIM.erbjudandet(s, k, 'affar')!, ko = SIM.stallIKo(s, k, e);
    k.task = { act: 'koaDisk', phase: 'do', tx: ko.spot.x, ty: ko.spot.y, until: s.now + ko.dur, carry: 0, ref: f.id, why: ko.why };
    const val = (q: SIM.Person) => { SIM.chooseTask(s, q); const tk = (q as { task?: SIM.Task }).task, a = tk?.act ?? 'inget'; skal.push(`${a}: ${tk?.why ?? ''}`); q.task = undefined; return a; }, skal: string[] = [];
    // ägaren: byn har mat för en tid, så att försörjningen inte brådskar
    // (och stenar i förrådet: med gott om ved vill byn ha en lägereld till, och stenarna till den ska inte behöva samlas först)
    SIM.setAmount(s, 'rotter', 300); SIM.setAmount(s, 'ved', 200); SIM.setAmount(s, 'sten', Math.max(SIM.amountOf(s, 'sten'), 40));
    kropp(p); p.hunger = 0.05; const hungrig = val(p);
    kropp(p); const matt = val(p);
    SIM.setAmount(s, 'rotter', 0);
    kund(c); c.warm = 0.05; const fryser = val(c);
    kund(c); const varm = val(c);
    const rader = ['betjana', 'affar', 'stallaFram', 'kopaMat'].map(id => SIM.ARBETEN.find(r => r.id === id)?.niva);
    return [
      [`betjäna, affären och ställa fram står på samma nivå som att köpa mat (${rader.join(', ')})`, rader.every(n => n === rader[3])],
      [`den hungriga ägaren äter först (${hungrig}) fast en kund väntar vid disken`, hungrig !== 'betjana'],
      [`och betjänar när hen ätit (${skal[1]})`, matt === 'betjana'],
      [`kunden som fryser värmer sig först (${fryser})`, fryser !== 'koaDisk'],
      [`och handlar när hen är varm (${varm}; ${skal[3]})`, varm === 'koaDisk' || varm === 'bytHos'],
    ];
  },
};

// en vuxen med ett sår och en vuxen bredvid som kan vårda (steg 15.1.101–15.1.104)
function sarBy(sar: Partial<SIM.Skada>[], seed = 1) {
  const s = SIM.createState(seed, START);
  const vux = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen && !r.gast), q = vux[0]!, g = vux[1]!;
  for (const r of SIM.living(s)) r.task = undefined;
  q.skador = sar.map(w => ({ d: 'bal', k: 'sticksar', g: 0.9, b: 1, ...w } as SIM.Skada)); q.skador.forEach(w => { w.g0 ??= w.g; }); q.blod = 1;
  g.x = q.x + 1; g.y = q.y;
  return { s, q, g, vux };
}

SCENARIER.tryck = {
  text: 'Steg 15.1.101 och 16.1.53: trycket halverar flödet medan man trycker. Ett stort sår blöder hälften så mycket medan någon trycker på det och fullt när hen släpper, och ett medelstort slutar blöda, vem som än trycker (tryckPa): också den som ligger vaken i kartstriden',
  kor: () => {
    const { s, q, g } = sarBy([{ g: 0.9 }, { d: 'armV', k: 'skarsar', g: 0.4 }]);
    const [stort, medel] = q.skador!;
    const fullt = SIM.blodning(q);
    g.task = { act: 'varda', phase: 'do', tx: q.x, ty: q.y, until: s.now + 600, carry: 0, ref: q.id, why: '' };
    for (const w of q.skador!) if (SIM.VARD.trycka.krav(s, q, w, g)) SIM.VARD.trycka.gor(s, g, q, w);
    SIM.halsaSteg(s, q, 1);
    const stortFullt = SIM.blodning({ skador: [{ ...stort!, tr: undefined }] } as unknown as SIM.Person), med = SIM.blodning(q), trNu = stort!.tr;
    g.task = undefined; SIM.halsaSteg(s, q, 1);
    const slappt = SIM.blodning(q);
    const stridTr = SIM.HALSA.tryck;
    // i kartstriden: den som ligger vaken trycker på sina sår själv, med samma verkan som hjälparen (halsaBlod, steg 16.1.53)
    const k = sarBy([{ g: 0.9 }, { d: 'armV', k: 'skarsar', g: 0.4 }], 2), [kStor, kMedel] = k.q.skador!, fiende = k.vux[2]!;
    fiende.x = k.q.x + 1.2; fiende.y = k.q.y; k.q.pot.mod = 18; fiende.pot.mod = 18;
    const ks = SIM.kartStridBorja(k.s, 'skada', [[k.q], [fiende]], 'för att pröva');
    const ett = () => { k.s.now += 500; SIM.kartStridSteg(k.s, 0.5); };
    ett(); const kq = ks.st.kampar.find(x => x.pid === k.q.id); if (kq) { kq.lage = 'nere'; kq.fallT = 0; } k.q.svimmat = undefined;
    ett();
    return [
      [`det stora såret blöder hälften (${med.toFixed(3)} mot ${stortFullt.toFixed(3)}) medan någon trycker`, Math.abs(med - stortFullt * stridTr) < 1e-3 * stortFullt && trNu === g.id],
      [`det medelstora slutade blöda (${medel!.b})`, medel!.b === 0],
      [`när hen släpper blöder det stora fullt igen (${slappt.toFixed(3)}; båda såren från början ${fullt.toFixed(3)})`, Math.abs(slappt - stortFullt) < 1e-3 * stortFullt && !stort!.tr],
      [`i kartstriden slutar den som ligger vaken med ett medelstort sår att blöda (${kMedel!.b}), och det stora blöder hälften (trycker ${kStor!.tr === k.q.id})`, !!kq && kMedel!.b === 0 && kStor!.tr === k.q.id],
      [`det finns ingen extra halvering i striden: ${'stridBlod' in SIM.HALSA ? 'stridBlod finns kvar' : 'stridBlod är borttagen'}`, !('stridBlod' in SIM.HALSA)],
    ];
  },
};

SCENARIER.forbandflode = {
  text: 'Steg 15.1.102: förbandet tar det mesta av ett stort sår. Ett stort sår under mossa blöder 0,4 av flödet, ett gammalt förband blöder igenom, och avsnörningen lossas när förbandet ligger, utan men',
  kor: () => {
    const { s, q, g } = sarBy([{ g: 0.9 }]), w = q.skador![0]!;
    const fullt = SIM.blodning(q);
    w.f = 1; w.fT = s.now; SIM.halsaSteg(s, q, 1); const mossa = SIM.blodning(q);
    s.now += (SIM.HALSA.bytaTim + 1) * SIM.HOUR; SIM.halsaSteg(s, q, 1); const gammalt = SIM.blodning(q), byta = SIM.VARD.byta.krav(s, q, w, g);
    // avsnörningen: ett stort sår i benet snörs av, förbandet läggs och avsnörningen lossas
    const b = sarBy([{ d: 'benV', k: 'skarsar', g: 0.9 }], 3), v = b.q.skador![0]!;
    SIM.setAmount(b.s, 'rep', 3); SIM.setAmount(b.s, 'mossa', 3);
    b.g.task = { act: 'varda', phase: 'do', tx: b.q.x, ty: b.q.y, until: b.s.now + 600, carry: 0, ref: b.q.id, why: '' };
    const snor = SIM.VARD.avsnora.krav(b.s, b.q, v, b.g); if (snor) SIM.VARD.avsnora.gor(b.s, b.g, b.q, v);
    const snortB = v.b, inteForst = !SIM.VARD.lossa.krav(b.s, b.q, v, b.g);
    if (SIM.VARD.forband.krav(b.s, b.q, v, b.g)) SIM.VARD.forband.gor(b.s, b.g, b.q, v);
    const intePaNytt = !SIM.VARD.avsnora.krav(b.s, b.q, v, b.g), lossa = SIM.VARD.lossa.krav(b.s, b.q, v, b.g);
    if (lossa) SIM.VARD.lossa.gor(b.s, b.g, b.q, v);
    b.g.task = undefined; b.q.blod = 1;
    for (let i = 0; i < 4; i++) { SIM.halsaSteg(b.s, b.q, (SIM.HALSA.avsnoraTim + 0.5) * 3600 / 4); b.q.blod = 1; }
    const men = (b.q.men ?? []).length, flode = SIM.blodning(b.q), stortBen = SIM.blodning({ skador: [{ ...v, f: undefined, fg: undefined }] } as unknown as SIM.Person);
    return [
      [`ett stort sår under mossa blöder ${(mossa / fullt).toFixed(2)} av flödet`, Math.abs(mossa / fullt - SIM.HALSA.forbandStor[1]!) < 1e-3],
      [`ett gammalt förband blöder igenom (${(gammalt / fullt).toFixed(2)}) och ska bytas (${byta})`, Math.abs(gammalt / fullt - 1) < 0.01 && byta],
      [`avsnörningen stoppar blödningen (${snortB}) och lossas inte förrän förbandet ligger`, snor && snortB === 0 && inteForst],
      [`när förbandet ligger snörs det inte av igen, och avsnörningen lossas`, intePaNytt && lossa && v.av === undefined],
      [`såret blöder sedan under förbandet (${(flode / stortBen).toFixed(2)} av flödet)`, flode > 0 && flode < stortBen * 0.5],
      [`benet fick inget men (${men})`, men === 0],
    ];
  },
};

SCENARIER.levra = {
  text: 'Steg 15.1.103: levringen räknas ur sårets första grad. Ett sår på 0,6 levrar sig inte fast det läker, ett på 0,2 levrar sig långsamt och ett på 0,1 fort',
  kor: () => {
    const { s, q } = sarBy([{ d: 'armV', k: 'skarsar', g: 0.6 }, { d: 'armH', k: 'skarsar', g: 0.2 }, { d: 'benV', k: 'skarsar', g: 0.1 }]);
    const [stort, medel, litet] = q.skador!;
    const storlek = q.skador!.map(w => SIM.sarStorlek(w)).join(', ');
    const nar: (number | undefined)[] = [undefined, undefined, undefined];
    for (let m = 1; m <= 8 * 60; m++) { SIM.halsaSteg(s, q, 60); q.blod = 1; for (const [i, w] of [stort, medel, litet].entries()) if (w!.b === 0 && nar[i] === undefined) nar[i] = m / 60; }
    const sw = { d: 'bal', k: 'sticksar', g: 0.9, g0: 0.9, b: 1 } as SIM.Skada; SIM.setAmount(s, 'rep', 2); SIM.VARD.sy.gor(s, q, q, sw); const sytt = SIM.sarStorlek(sw);
    const tim = (x?: number) => x === undefined ? 'aldrig' : `${x.toFixed(1)} h`;
    return [
      [`storlekarna efter första graden: ${storlek}`, storlek === 'stort, medelstort, litet'],
      [`såret på 0,6 levrar sig inte på 8 timmar (${tim(nar[0])}), fast det läkt till ${stort!.g.toFixed(2)}`, nar[0] === undefined && stort!.b > 0],
      [`såret på 0,2 levrar sig långsamt (${tim(nar[1])})`, nar[1] !== undefined && nar[1] > 2],
      [`såret på 0,1 levrar sig fort (${tim(nar[2])})`, nar[2] !== undefined && nar[2] < 1.5 && nar[2] < nar[1]!],
      [`det sydda såret räknas inte som stort (${sytt})`, sytt !== 'stort'],
    ];
  },
};

SCENARIER.vardturer = {
  text: 'Steg 15.1.104: vården är en behandling i taget, och hjälpen kommer. Förbandet verkar när det lagts och inte först när hela vården är slut, en annan kommer medan den skadade trycker på sitt sår, och den som svimmar ropar och får hjälp',
  kor: () => {
    const { s, q, g } = sarBy([{ g: 0.9 }]), w = q.skador![0]!;
    SIM.setAmount(s, 'mossa', 3);
    const t: SIM.Task = { act: 'varda', phase: 'do', tx: q.x, ty: q.y, until: s.now, carry: 0, ref: q.id, why: '' };
    g.task = t;
    const tid0 = SIM.vardTid(s, g, t);
    SIM.vardKlar(s, g, t); const forst = { tr: w.tr, f: w.f, till: (t.until - s.now) / SIM.MIN, kvar: g.task === t };
    s.now = t.until; SIM.vardKlar(s, g, t); const sedan = { f: w.f };
    SIM.halsaSteg(s, q, 1); const flode = SIM.blodning(q), fullt = SIM.blodning({ skador: [{ ...w, f: undefined, tr: undefined }] } as unknown as SIM.Person);
    // en annan kommer medan den skadade trycker på sitt eget sår
    const b = sarBy([{ g: 0.9 }], 2);
    b.q.task = { act: 'varda', phase: 'do', tx: b.q.x, ty: b.q.y, until: b.s.now + 600, carry: 0, ref: b.q.id, why: '' };
    const hjalp = SIM.vardVal(b.s, b.g, false);
    // den som svimmar ropar
    const c = sarBy([{ g: 0.9 }], 3); c.q.blod = SIM.HALSA.svim - 0.01; c.q.ropT = undefined;
    SIM.halsaSteg(c.s, c.q, 1);
    const ropar = !!c.q.svimmat && c.q.ropT === c.s.now, kommer = SIM.vardVal(c.s, c.g, false);
    return [
      [`vården börjar med den mest brådskande behandlingen (${tid0} min, att trycka)`, tid0 === SIM.VARD.trycka.tid],
      [`först trycks det (${forst.tr === g.id ? 'trycker' : 'trycker inte'}), och förbandet väntar (${forst.f ?? 'inget'}) ${forst.till} minuter`, forst.tr === g.id && forst.f === undefined && forst.kvar && Math.abs(forst.till - SIM.VARD.forband.tid) < 1e-9],
      [`sedan ligger förbandet (${sedan.f}) och verkar genast (${(flode / fullt).toFixed(2)} av flödet)`, sedan.f !== undefined && flode < fullt * 0.5],
      [`en annan kommer medan den skadade trycker själv (${hjalp ? 'kommer' : 'kommer inte'})`, hjalp?.ref === b.q.id],
      [`den som svimmar ropar (${ropar}) och får hjälp (${kommer ? 'kommer' : 'kommer inte'})`, ropar && kommer?.ref === c.q.id],
    ];
  },
};
