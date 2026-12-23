// Scenarier för fas 16.2: arbetet, jakten och kläderna i början (steg 16.2.1–16.2.15).
import * as SIM from '../../sim';
import { SCENARIER, byggare, klockan, korTills, setFood, setMat, slakteri, testBy } from './hjalp';

const { living, ageOf, ALDER } = SIM;
// fritiden: handlingarna i FRITID som inte är arbete för byn
const FRITIDSAKT = new Set(SIM.FRITID.flatMap(r => r.akt));
const arArbete = (a: SIM.Act) => !!SIM.ACTS[a]?.arbete || a === 'bygga';

// en by mitt på dagen med mat och ved över bufferten, alla vuxna byggare och ett planerat hus med materialet framme
function byggBy() {
  const s = testBy(10); klockan(s, 10);
  byggare(s); s.byggSok = undefined;
  // lagret är redan ordnat: ingen sorterar om det medan valen prövas (lager.flyttMarg i env)
  for (const z of SIM.zonesOf(s)) { if (z.slag !== 'utlager') z.slag = undefined; z.bara = undefined; }
  SIM.planBuild(s);
  const h = SIM.housesOf(s).find(q => !q.klar);
  if (h) for (const b of SIM.bitsOf(s)) if (b.hus === h.id) b.mat = SIM.MATERIAL[b.m]?.n ?? 0;
  setFood(s, 50 * living(s).length); SIM.touch(s);
  return { s, h };
}

SCENARIER.arbetsam = {
  text: 'Steg 16.2.1: hur akut byn behöver arbete räknas ur allt arbete som väntar (vantar i arbBehov): projekten, flintan, fröna, kolet och bygget, inte bara maten och veden. Ett hus med väggar kvar gör vantar minst FORRAD.behovTomt × husets akut, och fler väljer arbete och färre fritid på dagen när det väntar arbete',
  env: { BALANS: 'lager.flyttMarg=1000000' },
  kor: () => {
    // en by utan yxor där alla vuxna kan göra yxor och väva, och sängarna saknar kuddar
    const t = testBy(10); byggare(t);
    t.ting = SIM.tingOf(t).filter(x => x.k !== 'yxa' && x.k !== 'jarnyxa');
    for (const p of living(t)) (p.tek ??= {}).vavstol = 1;
    t.arbTim = { hugga: 4 }; // byn har arbetat med det: ett redskap är värt den tid det sparar (steg 16.3.314), och den nya byn har inga timmar ännu
    const p0 = SIM.projektAkut(t, {}), py = SIM.projektAkut(t, { yxa: 1 }), pk = SIM.projektAkut(t, { kudde: 1 });
    const { s, h } = byggBy();
    SIM.arbetsTimme(s);
    const akut = h ? SIM.clamp(SIM.fnOf(h).akut?.(s).v ?? 0, 0, 1) : 0, vantar = s.arbBehov?.vantar ?? 0;
    const val = (v: number) => {
      const k = SIM.cloneState(s); SIM.arbetsTimme(k); k.arbBehov!.vantar = v;
      const vuxna = living(k).filter(p => !p.gast && ageOf(p, k.now) >= ALDER.vuxen);
      let arb = 0, fri = 0;
      for (let i = 0; i < 200; i++) {
        const p = vuxna[i % vuxna.length]; p.task = undefined; p.hunger = p.rest = p.social = 1;
        SIM.chooseTask(k, p);
        const a = (p.task as SIM.Task | undefined)?.act; if (!a) continue;
        if (arArbete(a)) arb++; else if (FRITIDSAKT.has(a)) fri++;
      }
      return { arb, fri };
    };
    const med = val(SIM.FORRAD.behovTomt), utan = val(0);
    return [
      [`projektAkut är 0 för en tom brist (${p0})`, p0 === 0],
      [`projektAkut är 1 för en yxa som saknas (${py})`, py === 1],
      [`projektAkut är 0,3 för en kudde som saknas (${pk})`, Math.abs(pk - 0.3) < 1e-9],
      [`ett hus med väggar kvar och materialet framme (akut ${akut.toFixed(2)}) gör vantar minst ${SIM.FORRAD.behovTomt} × akut (${vantar})`, !!h && akut > 0 && vantar >= SIM.r3(SIM.FORRAD.behovTomt * akut) - 1e-9],
      [`fler arbetar och färre har fritid av 200 val när arbete väntar (arbete ${med.arb} mot ${utan.arb}, fritid ${med.fri} mot ${utan.fri})`, med.arb > utan.arb && med.fri < utan.fri],
    ];
  },
};

SCENARIER.snaratidig = {
  text: 'Steg 16.2.3: snaran tidigt. Tekniken Snara kräver bara repet och kommer man på genom jakten, utan försök vid fångstbänken. Snaran görs för hand var som helst, och vid fångstbänken fortare och bättre; en snara av högre kvalitet slits långsammare per fångst. En by utan fångstbänk kommer på snaran, gör snaror för hand och sätter ut dem, och en snara från fångstbänken håller fler fångster',
  lang: true,
  kor: () => {
    const { TEK, STATIONER, knows, HOUR_S } = SIM;
    const tek = TEK.snara, krav = tek.krav.length === 1 && tek.krav[0] === 'rep' && tek.niva === 2 && !tek.forsok;
    const bank = STATIONER.fangstbank.gor.includes('snara') && !(STATIONER.fangstbank.bara as readonly string[]).includes('snara');
    // en by utan fångstbänk där ingen kan snaran: den vuxne jägaren som kan repet tänker på den medan hen jagar
    const s = testBy(10); klockan(s, 10);
    s.stationer = SIM.stationerOf(s).filter(t => t.k !== 'fangstbank'); SIM.touch(s);
    for (const q of living(s)) if (q.tek) { delete q.tek.snara; delete q.tek.fangstbank; }
    const p = living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen)[0];
    (p.tek ??= {}).rep = 1; p.tek.kniv = 1;
    SIM.setStock(s, { rep: 6, grenar: 12, ben: 6 }); // materialet till snaran finns (hasMaterial)
    let jaktTim = 0;
    while (!knows(p, 'snara') && jaktTim < 200) { SIM.thinkWhileWorking(s, p, 'jakt', HOUR_S); jaktTim++; }
    const kom = knows(p, 'snara');
    // snarorna görs för hand och sätts ut: spelet får gå tills någon satt ut en snara (högst två dygn)
    const ut0 = s.stat?.fallaUt_snara ?? 0;
    const tim = korTills(s, () => (s.stat?.fallaUt_snara ?? 0) > ut0, 48 * HOUR_S) / HOUR_S;
    const utan = !SIM.stationerOf(s).some(t => t.k === 'fangstbank'), satt = (s.stat?.fallaUt_snara ?? 0) > ut0;
    // en snara från fångstbänken (stationens kv) mot en för hand: medeltalet fångster den håller, av 400 med samma görare
    const fangster = (kv: number) => { let n = 0; for (let i = 0; i < 400; i++) n += 1 / SIM.slitPer({ id: 0, k: 'snara', x: 0, y: 0, ag: p.id, fisk: {}, n: 0, q: SIM.rullaKvalitet(s, p, kv, 'jakt') }); return n / 400; };
    const hand = fangster(0), vid = fangster(STATIONER.fangstbank.kv ?? 0);
    return [
      ['tekniken Snara kräver bara repet (nivå 2) och har inget försök vid fångstbänken', krav],
      ['snaran görs vid fångstbänken men inte bara där', bank],
      [`den som kan repet kommer på snaran medan hen jagar (efter ${jaktTim} timmars jakt)`, kom],
      [`en by utan fångstbänk gör en snara för hand och sätter ut den (efter ${tim.toFixed(1)} timmar)`, utan && satt],
      [`en snara från fångstbänken håller fler fångster än en gjord för hand (${vid.toFixed(2)} mot ${hand.toFixed(2)})`, vid > hand],
    ];
  },
};

SCENARIER.hararna = {
  text: 'Steg 16.2.4: hararna efter marken. Antalet hargrupper på kartan följer hur mycket bra harmark kartan har (där viltkartan låter en grupp börja), en grupp per KANINER.ytaPerGrupp rutor, med taket KANINER.grupperMax. En karta där det mesta är vatten eller berg har färre grupper än en vanlig karta, och ingen har fler än taket',
  kor: () => {
    const { KANINER, kaningrupper, harmarkRutor, grupperOf } = SIM;
    // två kartor med samma frö och lika stora: en vanlig (som huvudbyns, utan marksort) och en i bergen (världsrutans mark,
    // MARKTROSKEL) där det mesta är vatten eller berg. De är små: i spelets storlek når alla kartor taket, också de med mycket
    // berg, och det är rätt (v548x)
    const kargAv = (seed: number, varldmark?: string) => { SIM.useMap({ W: 64, H: 64, varldmark }); const rutor = SIM.getMap(seed).tiles; return rutor.filter(t => t === SIM.T.Vatten || t === SIM.T.Sten).length / rutor.length; };
    const kartan = (seed: number, varldmark?: string) => { const andel = kargAv(seed, varldmark), s = { seed } as SIM.State; return { andel, m: harmarkRutor(s), n: kaningrupper(s) }; };
    let fro = 1, kargast = 0; // den kargaste av 300 bergskartor
    for (let i = 1; i <= 300; i++) { const a = kargAv(i, 'berg'); if (a > kargast) { kargast = a; fro = i; } }
    const karg = kartan(fro, 'berg'), vanlig = kartan(fro);
    // kartorna 1–80 i spelets storlek (useMap: kartan ett scenario före i samma körning valde gäller annars)
    SIM.useMap({ W: SIM.KARTA.bredd, H: SIM.KARTA.hojd });
    const kartor = Array.from({ length: 80 }, (_, i) => ({ seed: i + 1 } as SIM.State)).map(s => ({ s, n: kaningrupper(s) }));
    const s = testBy(10), n = kaningrupper(s);
    let flest = 0;
    for (let h = 0; h < 48; h++) { s.now += SIM.HOUR; flest = Math.max(flest, grupperOf(s).length); }
    return [
      [`en karta där det mesta är vatten eller berg (${Math.round(karg.andel * 100)} %, ${karg.m} rutor harmark) har färre grupper (${karg.n}) än en vanlig karta (${Math.round(vanlig.andel * 100)} %, ${vanlig.m} rutor: ${vanlig.n})`, karg.andel > 0.5 && vanlig.andel < 0.5 && karg.m < vanlig.m && karg.n < vanlig.n],
      [`ingen av 80 kartor har fler grupper än taket ${KANINER.grupperMax}, och alla har minst en`, kartor.every(k => k.n >= 1 && k.n <= KANINER.grupperMax)],
      [`i en by finns som mest ${flest} grupper på kartan under två dygn, som kartans ${n}`, flest >= 1 && flest <= n],
    ];
  },
};

SCENARIER.harbestand = {
  text: 'Steg 16.2.5: haren förökar sig fort. Hur fort beståndet växer tillbaka (vaxer och invandrar) är en kolumn per art, så att haren växer tillbaka mycket fortare än rådjuret och vildsvinet. Efter en jakt som tömt beståndet till hälften är hararna tillbaka inom tre dygn (tre år i spelet), och rådjuren långsammare',
  kor: () => {
    const s = testBy(10), v = (s.vilt ??= {});
    for (const art of ['kanin', 'radjur', 'vildsvin']) v[art] = { b: 0.5 };
    // tre dygn som viltets rad i TAKTER räknar dem: var tionde minut
    for (let i = 0; i < 3 * 24 * 6; i++) { s.now += 600 * SIM.SEC; SIM.viltSteg(s, 600); }
    const kanin = SIM.viltBestand(s, 'kanin'), radjur = SIM.viltBestand(s, 'radjur'), svin = SIM.viltBestand(s, 'vildsvin');
    return [
      [`hararna är tillbaka (beståndet minst 0,95) inom tre dygn efter att ha jagats ner till hälften (${kanin.toFixed(2)})`, kanin >= 0.95],
      [`rådjuren och vildsvinen växer långsammare (${radjur.toFixed(2)} och ${svin.toFixed(2)})`, radjur < kanin && svin < kanin && radjur < 0.95],
      [`haren växer fortare än rådjuret i registret (${SIM.KANINER.vaxer} mot ${SIM.RADJUR.vaxer})`, SIM.KANINER.vaxer > SIM.RADJUR.vaxer && SIM.KANINER.vaxer > SIM.VILDSVIN.vaxer],
    ];
  },
};

SCENARIER.jaktpavag = {
  text: 'Steg 16.2.7: det som är på väg räknas för alla jägare. Den som jagar efter mat bär också hem skinn och ben, så projektets arv (arv i projekt.ts) skickar ingen extra jägare efter skinnet när någon annan redan jagar. När ingen annan jagar och inget vilt ligger blir skinnet något att hämta. Steg 16.3.58: det fällda viltet räknas i skinn (en hare är två vilt och ett skinn), så med två vilt i förrådet och två skinn som saknas jagar någon',
  kor: () => {
    const s = testBy(10); klockan(s, 10);
    SIM.setAmount(s, 'vilt', 0);
    s.projektSaknar = { skinn: { beh: 1, n: 1, b: 1 } };
    const folk = living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen), [p, q] = folk, f = { kyla: false, gras: 0 };
    for (const r of living(s)) r.task = undefined;
    const ingen = SIM.arv(s, p, 'skinn', f);
    q.task = { act: 'jakt', phase: 'go', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0 }; // jagar efter mat: inget hamtar
    const annan = SIM.arv(s, p, 'skinn', f), andra = SIM.paVagAv(s, p, 'jakt', 'vilt', 'skinn');
    // steg 16.3.58: det som är på väg räknas i skinn. Två fällda vilt är en hare och ett skinn, så när två skinn saknas och byn
    // kan slakta (slaktbänk och kniv) jagar någon efter det andra
    q.task = undefined; slakteri(s, p);
    SIM.setAmount(s, 'vilt', 2); s.projektSaknar = { skinn: { beh: 2, n: 2, b: 1 } };
    const tva = SIM.arv(s, p, 'skinn', f), skinnPaVag = SIM.paVagAv(s, p, 'jakt', 'vilt', 'skinn'), benPaVag = SIM.paVagAv(s, p, 'jakt', 'vilt', 'ben');
    return [
      [`när ingen annan jagar och inget vilt ligger blir skinnet något att hämta (${JSON.stringify(ingen)})`, ingen?.sak === 'skinn'],
      [`när en annan bybo jagar efter mat skickas ingen till (${JSON.stringify(annan)})`, annan === undefined],
      [`paVagAv räknar den andra jägaren (${andra})`, andra === 1],
      [`två fällda vilt i förrådet är ett skinn på väg (${skinnPaVag}) och två ben (${benPaVag})`, skinnPaVag === 1 && benPaVag === 2],
      [`med två fällda vilt i förrådet och två skinn som saknas jagar någon (${JSON.stringify(tva)})`, tva?.sak === 'skinn'],
    ];
  },
};

SCENARIER.jaktvarde = {
  text: 'Steg 16.2.8: jakten väger allt den ger. Köttet väger som mat, och skinnet, benen, talgen och repet av senorna var och en efter vad byn saknar av den (bitarPerPortion i redskap.ts, materialVikt i val.ts). En by med maten under målet, spjut, slaktbänk och kniv, där en annan bybo redan jagar efter mat: av 200 val jagar fler av dem som skaffar mat åt byn när projekten saknar två skinn, och lika många som utan brist när de saknar ett (den andra jägaren bär hem det)',
  env: { BALANS: 'lager.flyttMarg=1000000' },
  kor: () => {
    // en by där jakten ger något: de vuxna känner till vilt nära
    const s = testBy(10, b => living(b).some(q => !q.gast && SIM.prospectFor(b, q, 'jakt') > 0.3)); klockan(s, 10);
    for (const z of SIM.zonesOf(s)) { if (z.slag !== 'utlager') z.slag = undefined; z.bara = undefined; } // lagret är redan ordnat
    const folk = living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen), [q] = folk;
    slakteri(s, q);
    for (const p of folk) { SIM.newTing(s, 'flintspjut', 1, p.id); p.skill.jakt = 15; p.skill.samla = 0; } // vana jägare: jakten och samlandet ligger nära
    // maten strax under målet: byn delar allt, och byns mat är 40 % av bufferten
    s.delning = { ...(s.delning ?? {}), andel: 1 } as SIM.State['delning'];
    s.stackar = (s.stackar ?? []).filter(a => SIM.isStored(s, a.x, a.y)); SIM.touch(s); // inget ligger ute som ska bäras in
    SIM.setAmount(s, 'vilt', 0); setMat(s, { bar: 1000 });
    { const { fdBy, malBy } = SIM.matTal(s, SIM.foodDays(s)); setMat(s, { bar: Math.round(1000 * 0.4 * malBy / Math.max(1e-6, fdBy)) }); }
    const ai = SIM.ageIndex(s), bit = SIM.bitarPerPortion(s, 'vilt', ai);
    const andel = (saknar: SIM.State['projektSaknar']) => {
      const k = SIM.cloneState(s); k.projektSaknar = saknar;
      const jagare = living(k).find(r => r.id === q.id)!, valjare = living(k).filter(r => r !== jagare && !r.gast && ageOf(r, k.now) >= ALDER.vuxen);
      let jakt = 0, mat = 0;
      for (let i = 0; i < 200; i++) {
        jagare.task = { act: 'jakt', phase: 'go', tx: jagare.x, ty: jagare.y, until: k.now + SIM.HOUR, carry: 0 };
        const p = valjare[i % valjare.length]; p.task = undefined; p.hunger = p.rest = p.social = p.toa = p.torst = 1;
        SIM.chooseTask(k, p);
        // matraden (Byn behöver mat): det matarbete den som skaffar mat åt byn tar
        const tk = p.task as SIM.Task | undefined, a = tk?.act; if (!a || !tk?.why?.startsWith('Byn behöver mat')) continue;
        mat++; if (a === 'jakt') jakt++;
      }
      return { jakt, mat, v: mat ? jakt / mat : 0 };
    };
    const utan = andel(undefined), tva = andel({ skinn: { beh: 1, n: 2, b: 1 } }), en = andel({ skinn: { beh: 1, n: 1, b: 1 } });
    const vis = (r: { jakt: number; mat: number }) => `${r.jakt} av ${r.mat}`;
    return [
      [`utanför istiden (${ai})`, !SIM.iIstiden(ai)],
      [`kaninen ger ben 2/3, skinn 1/3, talg 1/3 och rep 0,05 per portion kött (${JSON.stringify(bit)})`, Math.abs((bit.ben ?? 0) - 2 / 3) < 1e-9 && Math.abs((bit.skinn ?? 0) - 1 / 3) < 1e-9 && Math.abs((bit.talg ?? 0) - 1 / 3) < 1e-9 && (bit.rep === undefined || Math.abs(bit.rep - 0.05) < 1e-9)],
      [`fler jagar bland matarbetena när projekten saknar två skinn (${vis(tva)}) än utan brist (${vis(utan)})`, tva.mat > 0 && tva.v > utan.v],
      [`lika många när de saknar ett skinn och en annan redan jagar (${vis(en)} mot ${vis(utan)})`, utan.mat > 0 && Math.abs(en.v - utan.v) < 1e-9],
    ];
  },
};

SCENARIER.upptack = {
  text: 'Steg 16.2.9: sättet att komma på en teknik står i teknikens rad (upptack), som tid i ett arbete eller ett tillfälle. Varje rad har sina sätt, och raderna med ett eget tillfälle har det. Hantverk ger framsteg mot leksaken (nivå 2, tid) men inget mot skinnfällen (försöket), och slakt ger framsteg mot grillen men inte mot leksaken',
  kor: () => {
    const { TEKNIK, TEK } = SIM;
    const alla = TEKNIK.every(t => Array.isArray(t.upptack));
    const medTillfalle = ['ol', 'mjod', 'sadesodling', 'kompost', 'odling', 'skogsvard', 'ledarskap', 'lag', 'lon'];
    const tillf = medTillfalle.every(id => !!SIM.tillfalle(TEK[id])) && TEKNIK.filter(t => SIM.tillfalle(t)).length === medTillfalle.length;
    const forsokTom = TEKNIK.filter(t => !t.upptack.length).every(t => !!t.forsok); // raderna utan sätt kommer bara av försöket
    const s = testBy(5);
    const p = living(s).find(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen)!;
    p.tek = { kniv: 1, rep: 1, slaktbank: 1, halmbadd: 1, skinnklader: 1, flatarbank: 1 };
    // materialet till de tre teknikerna finns i byn
    for (const id of ['leksak', 'grill', 'skinnfall']) for (const g of SIM.materialOf(TEK[id])) { const k = g[0]; if (SIM.isTool(k)) SIM.newTing(s, k, 1, 0); else SIM.setAmount(s, k, Math.max(5, SIM.amountOf(s, k))); }
    SIM.touch(s);
    const tank = (act: SIM.Act, id: string) => { const k = SIM.cloneState(s), q = living(k).find(r => r.id === p.id)!; SIM.thinkWhileWorking(k, q, act, 3600); return q.tek?.[id] ?? 0; };
    const hLeksak = tank('hantverk', 'leksak'), hFall = tank('hantverk', 'skinnfall'), sGrill = tank('slakta', 'grill'), sLeksak = tank('slakta', 'leksak');
    return [
      [`varje rad i TEKNIK har upptack (${TEKNIK.length})`, alla],
      [`raderna som hade ett eget tillfälle har det (${medTillfalle.join(', ')})`, tillf],
      ['raderna utan något sätt har en försöksplats', forsokTom],
      [`en timmes hantverk ger framsteg mot leksaken (${hLeksak.toFixed(3)}) men inget mot skinnfällen (${hFall})`, hLeksak > 0 && hFall === 0],
      [`en timmes slakt ger framsteg mot grillen (${sGrill.toFixed(3)}) men inte mot leksaken (${sLeksak})`, sGrill > 0 && sLeksak === 0],
    ];
  },
};

SCENARIER.antal = {
  text: 'Steg 16.2.10: ett antal blir det tredje sättet att komma på en teknik. När byns statistik vuxit med ett antal medan tekniken är öppen kommer alla vuxna som kan kraven lika långt, gånger nyfikenheten och intelligensen. Släden med antal-sättet virkeBuret 40: den nyfiknaste och klokaste kommer på den när virkeBuret vuxit med 40 / (nyfikenhet / 10 × intelligens / 10); virket som burits innan tekniken var öppen räknas inte, och den som inte kan snickarbänken och repet och barnet får inget',
  kor: () => {
    const { TEK, stat } = SIM, t = TEK.slade, forr = t.upptack;
    t.upptack = [{ slag: 'antal', stat: 'virkeBuret', antal: 40, text: 'burit hem {n} virken' }];
    try {
      const s = testBy(5);
      const vuxna = living(s).filter(q => !q.gast && ageOf(q, s.now) >= ALDER.uppfinner).sort((a, b) => f(b) - f(a));
      function f(q: SIM.Person) { return stat(q, 'nyfikenhet', s.now) / 10 * stat(q, 'intelligens', s.now) / 10; }
      const [a, b, utan] = vuxna, barn = living(s).find(q => !q.gast && ageOf(q, s.now) < ALDER.uppfinner);
      for (const q of living(s)) q.tek = {};
      for (const q of [a, b, barn]) if (q) q.tek = { snickarbank: 1, rep: 1 };
      const mat = SIM.materialOf(t);
      const ge = () => { for (const g of mat) { const k = g[0]; if (SIM.isTool(k)) SIM.newTing(s, k, 1, 0); else SIM.setAmount(s, k, Math.max(5, SIM.amountOf(s, k))); } SIM.touch(s); };
      const ta = () => { for (const g of mat) for (const k of g) if (!SIM.isTool(k)) SIM.setAmount(s, k, 0); s.ting = (s.ting ?? []).filter(x => !mat.some(g => g.includes(x.k))); SIM.touch(s); };
      s.stat ??= {}; s.stat.virkeBuret = 200; delete s.tekAntal;
      ge(); SIM.antalSteg(s);
      const forst = a.tek?.slade ?? 0; // första gången sparas bara värdet
      ta(); const oppen = SIM.hasMaterial(s, t);
      s.stat.virkeBuret += 40; SIM.antalSteg(s);
      const stangd = a.tek?.slade ?? 0; // virket som bars när tekniken inte var öppen
      ge();
      const behov = 40 / f(a);
      s.stat.virkeBuret += behov * 0.9; SIM.antalSteg(s);
      const nastan = a.tek?.slade ?? 0, kanNastan = SIM.knows(a, 'slade'), bNastan = b.tek?.slade ?? 0;
      s.stat.virkeBuret += behov * 0.2; SIM.antalSteg(s);
      const kan = SIM.knows(a, 'slade');
      return [
        [`första timmen sparas bara värdet: inget framsteg för de 200 virken byn burit förut (${forst})`, forst === 0],
        [`40 virken burna när materialet saknades och tekniken inte var öppen (${oppen ? 'öppen' : 'stängd'}) ger inget (${stangd})`, !oppen && stangd === 0],
        [`${a.name} (nyfikenhet × intelligens ${f(a).toFixed(2)}) har kommit ${nastan.toFixed(2)} av vägen efter 90 % av ${behov.toFixed(1)} virken och kan den inte än`, Math.abs(nastan - 0.9) < 0.01 && !kanNastan],
        [`${a.name} kommer på släden när virkeBuret vuxit med ${behov.toFixed(1)}`, kan],
        [`${b.name} (${f(b).toFixed(2)}) har kommit kortare (${bNastan.toFixed(2)})`, f(b) < f(a) ? bNastan < nastan : bNastan <= nastan],
        [`den som inte kan snickarbänken och repet (${utan?.name}) får inget (${utan?.tek?.slade ?? 0})`, !!utan && !(utan.tek?.slade)],
        [`barnet under ALDER.uppfinner (${barn?.name ?? 'inget'}) får inget (${barn?.tek?.slade ?? 0})`, !barn || !(barn.tek?.slade)],
        [`raden räknas i tekAntal_slade medan ingen kommit på den (${(s.stat.tekAntal_slade ?? 0).toFixed(1)})`, (s.stat.tekAntal_slade ?? 0) > 0],
      ];
    } finally { t.upptack = forr; }
  },
};

// scenariot passiv (steg 16.2.11–16.2.13): en vuxen som kan kraven, med materialet och det byn haft, och tekniken öppen
function passivBy() {
  const s = testBy(5), p = living(s).find(q => !q.gast && ageOf(q, s.now) >= ALDER.vuxen)!;
  for (const q of living(s)) q.tek = {};
  const f = SIM.stat(p, 'nyfikenhet', s.now) / 10 * SIM.stat(p, 'intelligens', s.now) / 10;
  const forbered = (id: string) => {
    const t = SIM.TEK[id];
    for (const k of t.krav) p.tek![k] = 1;
    delete p.tek![id];
    for (const g of SIM.materialOf(t)) { const k = g[0]; if (SIM.isTool(k)) SIM.newTing(s, k, 1, 0); else SIM.setAmount(s, k, Math.max(5, SIM.amountOf(s, k))); }
    for (const k of t.haft ?? []) { s.stat ??= {}; s.stat[k + 'Haft'] = 1; }
    SIM.touch(s);
    return t;
  };
  // tid: timmar i handlingen act tills p kommer på den (radens tid / f), med en procent till godo
  const timmar = (id: string, act: SIM.Act) => { const t = forbered(id); SIM.thinkWhileWorking(s, p, act, (t.tid / f) * 1.01 * 3600); return SIM.knows(p, id); };
  // en timme i act: hur långt p kommer
  const enTimme = (id: string, act: SIM.Act) => { forbered(id); const k = SIM.cloneState(s), q = living(k).find(r => r.id === p.id)!; SIM.thinkWhileWorking(k, q, act, 3600); return q.tek?.[id] ?? 0; };
  // antal: statistiken växer med radens antal / f, med en procent till godo
  const antal = (id: string) => {
    const t = forbered(id), u = t.upptack.find(x => x.slag === 'antal');
    if (!u || u.slag !== 'antal') return false;
    delete s.tekAntal; SIM.antalSteg(s);
    s.stat![u.stat] = (s.stat![u.stat] ?? 0) + u.antal / f * 1.01; SIM.antalSteg(s);
    return SIM.knows(p, id);
  };
  return { s, p, timmar, enTimme, antal };
}
SCENARIER.passiv = {
  text: 'Steg 16.2.11–16.2.13: teknikerna för jakt, fiske, mat, dryck, hantverk, möbler, vård, hus, kläder, tyg, metall, skrift och strid på nivå 4 och uppåt kommer man på av sig själv, med tid i ett arbete eller ett antal ur byns statistik (Teknikernas passiva sätt). En by som fiskar kommer på mjärden utan försök, en by som fällt så många rådjur som raden säger kommer på fångstgropen, en by som mjölkat så många gånger som raden säger kommer på osten, och den som slaktar kommer närmare torkställningen. Den som bygger en station kommer närmare hyllan, en by som burit hem virke kommer på släden, en by där någon mist ett ben kommer på protesen och den som går avsides kommer närmare latrinen. Den som garvar kommer närmare pergamentet, den som gör pergament (men inte den som garvar läder) närmare boken och skrivpulpeten (steg 16.3.315), den som sätter staket eller matar djuren (men inte den som täljer) närmare fågelskrämman (steg 16.3.316), den som spinner närmare vävstolen, en by som grävt malm kommer på blästerugnen och en by som köpt järn på smidet',
  kor: () => {
    const { TEK } = SIM;
    const grupp = ['grop', 'bur', 'mjarde', 'nat', 'brygga', 'bikupa', 'bryggkar', 'sprit', 'laggkar', 'bakugn', 'kokgrop', 'stekhall', 'rokeri', 'tork', 'syrning', 'ost'];
    const utanSatt = grupp.filter(id => !TEK[id].upptack.some(u => u.slag === 'tid' || u.slag === 'antal'));
    const b = passivBy();
    const mjarde = b.timmar('mjarde', 'fiske'), grop = b.antal('grop'), ost = b.antal('ost'), tork = b.enTimme('tork', 'slakta');
    // steg 16.2.12: hantverk, möbler, vård och hus
    const grupp12 = ['hylla', 'sang', 'stol', 'protes', 'bagborr', 'slade', 'vagn', 'plog', 'ridning', 'lyra', 'drejskiva', 'oljelampa', 'fyrfat', 'byggsten', 'latrin', 'utedass', 'brunn', 'sjukstuga', 'orte', 'lakesalva'];
    utanSatt.push(...grupp12.filter(id => !TEK[id].upptack.some(u => u.slag === 'tid' || u.slag === 'antal')));
    const hylla = b.enTimme('hylla', 'station'), slade = b.antal('slade'), protes = b.antal('protes'), latrin = b.enTimme('latrin', 'toa');
    // steg 16.2.13: kläder, tyg, metall, skrift och strid
    const grupp13 = ['skinnfall', 'talt', 'ryggsack', 'vavstol', 'matta', 'fargning', 'kolmila', 'blasterugn', 'smedja', 'las', 'vapensmide', 'pergament', 'bok', 'skrivpulpet', 'skold', 'bage', 'docka'];
    utanSatt.push(...grupp13.filter(id => !TEK[id].upptack.some(u => u.slag === 'tid' || u.slag === 'antal')));
    const pergament = b.enTimme('pergament', 'garva'), vavstol = b.enTimme('vavstol', 'spinna'), blasterugn = b.antal('blasterugn');
    // steg 16.3.315: den som gör pergament kommer närmare boken och skrivpulpeten, den som garvar läder inte
    const bokPerg = b.enTimme('bok', 'gora_pergament'), pulpetPerg = b.enTimme('skrivpulpet', 'gora_pergament'), bokGarva = b.enTimme('bok', 'garva'), pulpetGarva = b.enTimme('skrivpulpet', 'garva');
    // steg 16.3.316: allt fältarbete räknas som odla, så den som sätter staket kommer närmare fågelskrämman, den som täljer inte
    const skrammaStaket = b.enTimme('fagelskramma', 'staket'), skrammaMata = b.enTimme('fagelskramma', 'mata'), skrammaTalja = b.enTimme('fagelskramma', 'gor_leksak');
    const allaSatt = SIM.TEKNIK.filter(t => t.niva >= 4 && !t.upptack.length && !t.utan).map(t => t.id);
    const dubbelt = SIM.TEKNIK.filter(t => t.forsok && SIM.tidSatt(t) && (SIM.tidSatt(t)!.omr ?? t.omr).some(a => a === 'hantverk' || a === 'forsok')).map(t => t.id);
    // smidet: järn som byn köper eller får räknas i jarnIn, och ett antal av det ger smidet
    const fore = b.s.stat?.jarnIn ?? 0, ut = { id: -1, namn: 'handlaren' } as unknown as SIM.Part;
    SIM.genomfor(b.s, SIM.personPart(b.s, b.p), ut, [{ k: 'jarn', n: 3 }], [], 'handel', false, false, undefined, true);
    const jarnIn = (b.s.stat?.jarnIn ?? 0) - fore;
    const smide = (() => {
      const t = SIM.TEK.smedja, u = t.upptack.find(x => x.slag === 'antal' && x.stat === 'jarnIn');
      if (!u || u.slag !== 'antal') return false;
      for (const k of t.krav) b.p.tek![k] = 1; delete b.p.tek!.smedja;
      for (const g of SIM.materialOf(t)) { const k = g[0]; if (SIM.isTool(k)) SIM.newTing(b.s, k, 1, 0); else SIM.setAmount(b.s, k, Math.max(5, SIM.amountOf(b.s, k))); }
      for (const k of t.haft ?? []) b.s.stat![k + 'Haft'] = 1;
      SIM.touch(b.s); delete b.s.tekAntal; SIM.antalSteg(b.s);
      const f = SIM.stat(b.p, 'nyfikenhet', b.s.now) / 10 * SIM.stat(b.p, 'intelligens', b.s.now) / 10;
      b.s.stat!.jarnIn = (b.s.stat!.jarnIn ?? 0) + u.antal / f * 1.01; SIM.antalSteg(b.s);
      return SIM.knows(b.p, 'smedja');
    })();
    return [
      [`varje rad i gruppen har ett tid- eller antal-sätt (saknas: ${utanSatt.join(', ') || 'inga'})`, utanSatt.length === 0],
      [`den som fiskar kommer på mjärden utan försök`, mjarde],
      [`en by som fällt ${TEK.grop.upptack[0].slag === 'antal' ? TEK.grop.upptack[0].antal : '?'} rådjur medan någon kunde ${TEK.grop.krav.join(' och ')} kommer på fångstgropen`, grop],
      [`en by som mjölkat ${TEK.ost.upptack[0].slag === 'antal' ? TEK.ost.upptack[0].antal : '?'} gånger kommer på osten`, ost],
      [`en timmes slakt för närmare torkställningen (${tork.toFixed(3)})`, tork > 0],
      [`en timmes stationsbygge för närmare hyllan (${hylla.toFixed(3)})`, hylla > 0],
      [`en by som burit hem ${(TEK.slade.upptack[0] as { antal: number }).antal} virken medan någon kunde snickarbänken och repet kommer på släden`, slade],
      ['en by där någon mist ett ben kommer på protesen', protes],
      [`den som går avsides kommer närmare latrinen (${latrin.toFixed(3)})`, latrin > 0],
      [`en timmes garvning för närmare pergamentet (${pergament.toFixed(3)})`, pergament > 0],
      [`en timmes spinning för närmare vävstolen (${vavstol.toFixed(3)})`, vavstol > 0],
      [`en timme att göra pergament för närmare boken (${bokPerg.toFixed(3)}) och skrivpulpeten (${pulpetPerg.toFixed(3)})`, bokPerg > 0 && pulpetPerg > 0],
      [`en timmes garvning av läder för inte närmare boken (${bokGarva.toFixed(3)}) eller skrivpulpeten (${pulpetGarva.toFixed(3)})`, bokGarva === 0 && pulpetGarva === 0],
      [`en timme att sätta staket för närmare fågelskrämman (${skrammaStaket.toFixed(3)})`, skrammaStaket > 0],
      [`en timme att mata djuren för närmare fågelskrämman (${skrammaMata.toFixed(3)})`, skrammaMata > 0],
      [`en timme att tälja för inte närmare fågelskrämman (${skrammaTalja.toFixed(3)})`, skrammaTalja === 0],
      [`en by som grävt ${(TEK.blasterugn.upptack[0] as { antal: number }).antal} malm medan någon kunde ${TEK.blasterugn.krav.join(' och ')} kommer på blästerugnen`, blasterugn],
      [`varje teknik på nivå 4 och uppåt har ett sätt eller ett skäl i utan (saknas: ${allaSatt.join(', ') || 'inga'})`, allaSatt.length === 0],
      [`ingen rad med försöksplats har ett tid-sätt i hantverket, så försöket räknas inte två gånger (${dubbelt.join(', ') || 'inga'})`, dubbelt.length === 0],
      [`järn som byn köper räknas i jarnIn (${jarnIn})`, jarnIn === 3],
      ['en by som köpt järn kommer på smidet', smide],
    ];
  },
};
