// Scenarier. Byns projekt (steg 2.2.7): byn väljer vad den bygger och gör efter vad den saknar.
import { createState, living, ageOf, ALDER, chooseTask, dangers, GORS, STATION_LIST, PROJEKT, PROJEKT_LIST, projekt, bastaProjekt, projektVarde, addTool, setAmount, State } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { setItems, samlarTur, klockan, setFood, SCENARIER, medBank, kor, byggKlart, nyInvanare, tandEld } from './hjalp';
import { setByn } from '../../ui/lage';
import { pabudKort } from '../../ui/flikar/styre';

// en by där alla vuxna kan allt, med material till allt och elden tänd mitt på dagen
function by(seed: number) {
  const s = createState(seed, START);
  s.now = new Date(s.now).setHours(10, 0, 0, 0); Object.assign(s.fire, { lit: true, fuel: 3, ring: true });
  for (const q of s.people) q.tek = { ...q.tek, kniv: 1, korg: 1, rep: 1, yxa: 1, fiskespjut: 1 };
  setItems(s, { flinta: 30, torrgras: 30, grenar: 30, sten: 30 }); setAmount(s, 'ved', 300);
  for (const k of SIM.FROSORTER) setAmount(s, k, 50); // stenarna, flintan och fröna i förrådet (steg 13.8.6): annars tar raderna leta och fron platsen före projekten
  return s;
}
const vuxna = (s: State) => living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen);
// de vuxna väljer på dagen n gånger, utan egna behov; räknar hur ofta ett projekt blir valt som arbete (inte på fritiden)
function valjer(s: State, n: number, warm = 1) {
  const acts = new Set([...Object.keys(GORS), 'station', 'tvinna', 'lera']); // (leran till krukorna, steg 10.2.12)
  let proj = 0;
  for (let i = 0; i < n; i++) {
    const p = vuxna(s)[i % vuxna(s).length];
    Object.assign(p, { toa: 1, torst: 1, warm, rest: 1, health: 1, hunger: 1, social: 1, task: undefined });
    chooseTask(s, p); if (p.task && acts.has(p.task.act) && p.task.why?.startsWith('Byn saknar')) proj++;
  }
  for (const q of vuxna(s)) q.task = undefined; // valen står kvar under varven, så att raderna får sina arbetare (steg 13.8.6)
  return proj;
}

// byn har arbetat två timmar om dygnet i varje arbete som har redskap: ett redskap är värt den tid det sparar (steg 16.3.314), och en ny by
// har inga timmar ännu
const arbetat = (s: State) => { s.arbTim = Object.fromEntries(Object.entries(SIM.ACTS).filter(([, d]) => (d as { redskap?: unknown }).redskap).map(([a]) => [a, 2])); };
SCENARIER.projekt = {
  text: 'Allt byn kan bygga eller göra av handarbete står i ett register med vad det väger och vad det kostar. Det byn saknar mest per arbete och material görs först, och tävlar med arbetet när ingen fara går före',
  kor: () => {
    const allt = Object.keys(GORS).every(g => PROJEKT[g]) && STATION_LIST.every(k => PROJEKT[k]) && !!PROJEKT.rep;
    const s = by(4); arbetat(s); const lista = projekt(s);
    const sorterad = lista.every((r, i) => i === 0 || lista[i - 1].varde >= r.varde);
    const p = vuxna(s)[0], b = bastaProjekt(s, p, dangers(s));
    const forsta = lista.find(r => PROJEKT[r.k].kan(s, p, dangers(s)));
    // har byn knivar nog saknar den inga
    const knivFore = projektVarde(s, 'kniv');
    for (let i = 0; i < 4; i++) addTool(s, 'kniv', p);
    const knivEfter = projektVarde(s, 'kniv'), ejListad = !projekt(s).some(r => r.k === 'kniv');
    // har byn slaktbänken saknar den ingen
    medBank(s, 'slaktbank');
    const bank = projektVarde(s, 'slaktbank') === 0;
    // på dagen tävlar projekten med arbetet när maten räcker, men inte när byn svälter eller fryser
    const m = by(5); setFood(m, 0); for (const q of living(m)) SIM.gain(m, q, 'bar', 120); setAmount(m, 'torrkott', 300); // byn och familjerna har mat (steg 6.2.20: var och en har sin buffert). Torkat kött: bufferten är drygt sju dygn och taket sexton (9.9.4), och bär ruttnar långt innan dess. Familjernas bär först, medan förrådet är under taket: det som läggs till över taket hamnar utanför förrådet (steg 15.1.45), och setAmount lägger köttet där det räknas
    const mett = valjer(m, 200);
    const h = by(5); setFood(h, 0.1);
    const svalt = valjer(h, 200);
    const k = by(5); setFood(k, 200); Object.assign(k.fire, { lit: false, fuel: 0, emberUntil: undefined });
    for (const q of k.people) q.warm = 0.1; // alla fryser och elden är släckt: kylan är en fara
    // kylan dämpar inget projekt (steg B.74): den som fryser värmer sig först, så att inget projekt görs. Det är valet som prövas
    const kyla = dangers(k).kyla, iKyla = valjer(k, 200, 0.1);
    return [
      ['varje redskap, varje station och repet är ett projekt', allt],
      [`listan har det mest värda först (${lista.map(r => r.d.namn).join(', ')})`, lista.length >= 3 && sorterad],
      // eller ett mer värt projekt hen inte kan göra än, genom det som fattas till det (steg 6.2.19)
      [`den som har tid gör det mest värda hen kan (${b?.k ?? 'inget'}${b && b.k !== forsta?.k ? `, genom ${b.u?.act ?? b.sak}` : ''})`, !!b && (b.k === forsta?.k || !PROJEKT[b.k].kan(s, p, dangers(s)) && (!!b.u || !!b.sak))],
      [`när byn har knivar nog saknar den ingen (${knivFore.toFixed(2)} → ${knivEfter.toFixed(2)})`, knivFore > 0 && knivEfter === 0 && ejListad],
      ['när byn har en slaktbänk står den inte längre bland projekten', bank],
      [`på dagen görs projekt när maten räcker (${mett} av 200), inte när byn svälter (${svalt})`, mett > 0 && svalt === 0],
      [`när kylan är en fara görs inga redskap eller stationer: den som fryser värmer sig först (${iKyla} av 200)`, kyla && iKyla === 0],
    ];
  },
};

SCENARIER.jaget = {
  text: 'Jaget och familjen i projekten (steg 6.1.16, "Arbetsstationer och möbler" i designdokumentet): varje projekt räknar både vad byn saknar och vad personen själv och familjen saknar. Personens värde = byns värde × omtanken om byn + det egna (steg 10.5.2), och omtanken stiger med empatin och seden Sammanhållning och sjunker med Självförsörjning',
  kor: () => {
    const { personVarde, omtankeMed, familjOf, OMTANKE } = SIM;
    const s = by(4), p = vuxna(s)[0], fam = familjOf(s, p.id);
    s.arbTim = Object.fromEntries(SIM.actsOf('kniv').map(a => [a, 2])); // byn har arbetat med det: ett redskap är värt den tid det sparar (steg 16.3.314), och den nya byn har inga timmar ännu
    // ingen i familjen har en kniv: det egna läggs till byns värde
    const by0 = projektVarde(s, 'kniv'), mitt = personVarde(s, 'kniv', fam, 1);
    // en annan familj äger knivar nog för byn: byn saknar ingen, men p:s familj saknar en
    const annan = vuxna(s).find(q => !fam.includes(q))!;
    for (let i = 0; i < 6; i++) addTool(s, 'kniv', annan);
    const byEfter = projektVarde(s, 'kniv'), egenEfter = personVarde(s, 'kniv', fam, 1);
    // när p äger en kniv saknar familjen ingen
    addTool(s, 'kniv', p);
    const harEgen = personVarde(s, 'kniv', fam, 1);
    // omtanken: empatin och seden
    const e = { ...p.pot }, sed = s.seder.v.gemenskap;
    p.pot.empati = 18; s.seder.v.gemenskap = 1; const sam = omtankeMed(s, p, 0);
    p.pot.empati = 3; s.seder.v.gemenskap = -1; const sjalv = omtankeMed(s, p, 0);
    p.pot = e; s.seder.v.gemenskap = sed;
    return [
      [`det egna läggs till byns värde (${by0.toFixed(2)} → ${mitt.toFixed(2)})`, mitt > by0],
      [`när byn har knivar nog men inte familjen är kniven ändå värd något för p (${byEfter.toFixed(2)}, ${egenEfter.toFixed(2)})`, byEfter === 0 && egenEfter > 0],
      [`när p äger en kniv saknar familjen ingen (${harEgen.toFixed(2)})`, harEgen === 0],
      [`omtanken om byn är hög med hög empati i en sammanhållen by (${sam.toFixed(2)}, högst ${OMTANKE.max}) och låg med låg empati och självförsörjning (${sjalv.toFixed(2)})`, sam > 1.4 && sam <= OMTANKE.max && sjalv < 0.6],
    ];
  },
};
SCENARIER.material = {
  text: 'Material som saknas (steg 6.1.17, "Arbetsordningen" i designdokumentet): projekten ligger på nivån Förbättra, och fattas ett material som går att hämta (skaffa.act i SAKER, hamtas i projekt.ts) blir hämtningen arbetet i stället för att projektet hoppas över, och det som saknas ärver nivån (steg 6.2.19)',
  kor: () => {
    const s = by(4); arbetat(s); const p = vuxna(s)[0], f = dangers(s);
    const med = bastaProjekt(s, p, f);
    setItems(s, { flinta: 0, torrgras: 0, grenar: 0 }); setAmount(s, 'ved', 0); setAmount(s, 'lera', 50); // (leran till krukorna finns: den grävs utan material, steg 10.2.12)
    const utan = bastaProjekt(s, p, f), yxa = SIM.fattas(s, p, 'yxa', f);
    const ho = (hamtar?: string) => { const t = by(4), q = vuxna(t)[0]; setItems(t, { torrgras: Math.ceil(SIM.materialBuffert(t, 'torrgras')) + 1, grenar: 50 }); klockan(t, 10); return samlarTur(t, q.id, { hamtar }).med.torrgras ?? 0; };
    // höet ligger över bufferten men under taket (steg 6.2.14): över taket plockar ingen
    const hoFatt = ho('torrgras'), hoUtan = ho();
    return [
      [`med material finns ett projekt att göra (${med?.k}, uppgift ${med?.u?.act})`, !!med?.u],
      [`utan material blir det mest värda projektet en hämtning (${utan?.k} saknar ${utan?.sak}, arbetet ${utan?.sak ? SIM.hamtas(utan.sak)?.act : '-'})`, !!utan?.sak && !!SIM.hamtas(utan.sak) && !utan.u],
      [`yxan saknar flinta (${yxa})`, yxa === 'flinta'],
      // den som hämtar hö får hö också när förrådet har tändmaterial nog (annars plockade hen bär utan slut, knapphet efter 6.1.17)
      [`den som hämtar hö får hö fast förrådet har tändmaterial (${hoFatt.toFixed(2)} hö, ${hoUtan.toFixed(2)} för den som samlar mat)`, hoFatt > 0 && hoUtan === 0],
    ];
  },
};
// en tur till matförrådet (steg 16.3.679): maten ligger mellan bufferten och taket, och bara arbetet act ger mat, R portioner i arbetstimmen med p:s
// händer. Det raden fyllaMat väljer, hur mycket en full tur ger (portioner) och turens värde, med samma slump för alla arbeten
function matTur(act: SIM.Act, R: number) {
  const s = by(4), p = vuxna(s)[0]!; s.delning = { andel: 1 };
  while (living(s).length < 20) nyInvanare(s, living(s).length % 2 ? 'k' : 'm', 30);
  const z = SIM.zoneOf(s); s.lagren = [{ ...z, w: 12, h: 4, slag: 'mat' }, { x: z.x, y: z.y + 4 + 2 * SIM.LAGER.bredvid + 1, w: 12, h: 4, slag: 'material', namn: 'Materiallager', prio: 1 }]; SIM.touch(s); // plats för en full tur av vilket arbete som helst
  for (const q of living(s)) q.task = undefined; for (const h of SIM.stacksOf(s)) h.n = h.dold = 0; SIM.tidy(s); // inget annat är på väg in
  for (let i = 0, n = 200; i < 8; i++) { setFood(s, Math.round(n)); n *= (SIM.buffert(s, 'mat') + SIM.lyxtak(s, 'mat')) / 2 / SIM.foodDaysAll(s); }
  s.matTimmar = {};
  for (const a of Object.keys(SIM.ACTS) as SIM.Act[]) if (SIM.ACTS[a].behov === 'mat') for (const r of [undefined, ...Object.keys(SIM.ACTS[a].redskap ?? {})])
    s.matTimmar[r ? `${a}:${r}` : a] = { n: 1e6 * (a === act ? R / SIM.kunnaFart(s, p, a, r) : 1e-3), h: 1e6 };
  Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1, task: undefined, rngs: { val: 7 } });
  s.arbBehov = undefined; SIM.arbetsTimme(s);
  const rad = SIM.forbattraKandidater(s, p).find(k => k.id === 'fyllaMat'), f = SIM.fullTur(s, p, { act });
  return { valt: rad?.gor().act, sc: rad?.sc ?? 0, tur: f.n * Object.values(SIM.matAv(f.k)).reduce((n, m) => n + m!, 0), ryms: SIM.turDel(s, p, { act }), mellan: SIM.foodDaysAll(s) > SIM.buffert(s, 'mat') && SIM.foodDaysAll(s) < SIM.lyxtak(s, 'mat') };
}
// slåttern bland förbättringarna (steg 16.3.679): så många arbetstimmar ett hö kostar när rutan slås, och så många som raden slatterForb räknar med
// (nyttan av en full börda hö, delad med radens värde och bördans hö; medel av många dragningar)
function slatterTur() {
  const s = by(5), p = vuxna(s)[0]!, m = SIM.bynsMitt(s); klockan(s, 10);
  (p.tek ??= {}).staket = 1; SIM.setAmount(s, 'grenar', 800); SIM.setAmount(s, 'rep', 2); SIM.setAmount(s, 'torrgras', 0);
  for (let i = 0; i < 4; i++) SIM.nyttTamdjur(s, 'far', m.x + i % 2, m.y + (i >> 1), undefined, s.now - 3 * SIM.DAY);
  SIM.hageKlar(s, p, -1); for (let v = SIM.hageVal(s, p), n = 0; v && n < 400; v = SIM.hageVal(s, p), n++) SIM.hageKlar(s, p, v.i);
  if (SIM.angUppgift(s, p)) SIM.angKlar(s, p);
  s.kal = SIM.nyKalender(s.now, SIM.SOMMAR); const g = SIM.groundOf(s); for (const i of SIM.angRutor(SIM.angarOf(s)[0]!)) g.cover[i] = Math.max(g.cover[i]!, SIM.HIGH);
  SIM.addTool(s, 'skara', p); SIM.setAmount(s, 'torrgras', 0);
  let sc = 0; for (let i = 0; i < 200; i++) sc += (SIM.forbattraKandidater(s, p).find(k => k.id === 'slatterForb')?.sc ?? 0) / 200;
  const tur = SIM.fullTur(s, p, { act: 'samla', hamtar: 'torrgras' }).n;
  return { slar: SIM.VINTER.slaMin / 60 / (1 - SIM.VAL.turGang) / SIM.kunnaFart(s, p, 'slatter') / SIM.VINTER.ho, raknar: SIM.VAL.forbHo * SIM.materialKvar(s, p, 'torrgras') / sc / tur };
}
SCENARIER.forbattra = {
  text: 'Förbättra är aldrig tom (steg 6.1.18): när maten och veden räcker och inget projekt finns prövar man sig fram mot en teknik, arbetar där en öppen teknik kan komma eller går i lära. Påfyllningen av förrådet värderas efter hur mycket turen ger (steg 16.3.679): en liten och en stor tur som ger lika mycket i timmen väger lika',
  lang: true,
  kor: () => {
    const s = createState(4, START);
    let sett = 0;
    kor(s, 12 * 24, v => { for (const p of living(v)) if (p.task?.why?.startsWith('Byn har det den behöver')) sett++; });
    const n = s.stat?.forbattra ?? 0, ho = slatterTur();
    const lika = [2, 10].map((R): [string, boolean] => {
      const liten = matTur('jakt', R), stor = matTur('samla', R), kvot = liten.sc / stor.sc;
      const ratt = liten.valt === 'jakt' && stor.valt === 'samla' && liten.mellan && stor.mellan && liten.ryms === 1 && stor.ryms === 1 && liten.tur * 4 < stor.tur;
      return [`${R} portioner i timmen: jaktturen på ${liten.tur} och bärturen på ${stor.tur} portioner väger lika per arbetstimme (${kvot.toFixed(2)} gånger)`, ratt && Math.abs(kvot - 1) < 0.01];
    });
    return [[`på 12 dygn (12 år i spelet) valdes Förbättra ${n} gånger (${sett} steg med skälet "Byn har det den behöver")`, n > 0 && sett > 0], ...lika,
      [`slåttern räknar med det arbete en slagen ruta kostar (${(ho.raknar * 60).toFixed(1)} minuter per hö mot ${(ho.slar * 60).toFixed(1)})`, Math.abs(ho.raknar / ho.slar - 1) < 0.05]];
  },
};
SCENARIER.arbetspabud = {
  text: 'Påbuden i arbetsordningen (steg 6.1.19): Bygg före allt låter bygget gå före Försörjningen med chansen påbudet, och Samla för vintern ger maten och veden fler arbetare',
  kor: () => {
    const s = by(4), l = vuxna(s)[0];
    setFood(s, 1); setAmount(s, 'ved', 1);
    s.styre = { historia: [], oppna: [], ledare: l.id, sedan: s.now, pabud: { bygg: -1, vinter: -1 } };
    SIM.arbetsTimme(s); const utan = { ...s.arbBehov!.arb }, byggUtan = SIM.pabud(s, 'bygg');
    s.styre.pabud = { bygg: 1, vinter: 1, matlager: 1, vedlager: 1 };
    SIM.arbetsTimme(s); const med = { ...s.arbBehov!.arb }, byggMed = SIM.pabud(s, 'bygg');
    // i ord i Styre (steg 9.2.123): hur ofta och hur många fler, inte procent; ledaren vill under det lägsta värdet: ingen pil
    setByn(s); const html = pabudKort();
    s.styre.pabud = { bygg: -1, vinter: -1 }; const lag = pabudKort();
    const ord = /<b>(alltid|ofta|ibland)<\/b>/.test(html) && /<b>(många fler|några fler)<\/b>/.test(html);
    return [
      [`påbuden står i ord i Styre (${html.match(/<b>[^<]*<\/b>/g)?.join(' ').replace(/<\/?b>/g, '') ?? '–'})`, ord],
      [`förrådsmålen står i år ("mat för N år", steg 11.1.65)`, /<b>mat för [\d,]+ år<\/b>/.test(html) && /<b>ved för [\d,]+ år<\/b>/.test(html)],
      ['ledaren vill under det lägsta värdet: ingen pil', !/[▲▼]/.test(lag.replace(/title="[^"]*"/g, ''))],
      [`Samla för vintern ger fler händer (mat ${utan.mat} → ${med.mat}, ved ${utan.ved} → ${med.ved})`, med.mat > utan.mat && med.ved >= utan.ved],
      [`Bygg före allt gäller bara när ledaren vill (${byggUtan.toFixed(2)} → ${byggMed.toFixed(2)})`, byggUtan <= 0 && byggMed > 0],
    ];
  },
};
SCENARIER.fullaforrad = {
  // byn delar all mat hela provet (steg 15.2.10): andelen räknas om varje timme ur rikedomen (delning.ts), och en by som kan alla
  // tekniker är så rik att den bara delar en åttondel. Då är byns buffert en åttondel av hela och familjerna fyller sin egen
  env: { BALANS: 'delning.rik=1000000000' },
  text: 'Förråden till taket (steg 6.2.15, mjukt tak i steg 10.2.4): på Förbättra fylls förråden mellan bufferten och taket i FORRADSMAL, allt mer sällan ju närmare taket, och inte alls vid det; en by med fulla förråd arbetar vidare mot nästa teknik. I en by som kan alla tekniker och inte saknar något projekt (projektens brist sätts till noll under provet, och vedens buffert halveras och taket sänks till bufferten, så att det ryms i lagret, alla har en sovplats under tak och byn delar all mat) fyller ingen på maten eller veden under en arbetsdag (8 timmar) när förråden nått taken, ingen samlar grenar eller hö över taket, och de vuxna får fritid. I samma by vars förråd bara når bufferten fylls de',
  lang: true,
  kor: () => {
    const brist = PROJEKT_LIST.map(k => PROJEKT[k].brist), egen = PROJEKT_LIST.map(k => PROJEKT[k].egen), ved = SIM.FORRADSMAL.ved as { matt: number; dygn: number }, vedMatt = ved.matt, vedDygn = ved.dygn;
    // inget projekt saknas, varken för byn eller för någon själv (det egna: en egen kista, egna kläder, som sedan steg 12.1.20 går att göra av läder)
    for (const k of PROJEKT_LIST) { PROJEKT[k].brist = () => 0; PROJEKT[k].egen = undefined; }
    ved.matt = 1; ved.dygn = vedDygn / 2;
    try {
      const fyll = (full: boolean, fro = 4) => {
        const s = by(fro);
        for (const q of s.people) for (const t of SIM.TEKNIK) q.tek = { ...q.tek, [t.id]: 1 };
        s.delning = { andel: 1 }; // byn delar all mat, så att ingen familj fyller sin egen buffert (bufferten per jag, steg 6.2.20)
        // alla har en sovplats under tak från början och inget nytt hus planeras, så att bygget (nivå 7) inte tar tiden som provet gäller
        for (let i = 0; i < 6; i++) { s.byggSok = undefined; SIM.planBuild(s); if (!byggKlart(s)) break; }
        s.byggSok = { [SIM.ALLA_BYGGEN]: Number.MAX_SAFE_INTEGER };
        SIM.arbetsTimme(s);
        // maten utanför lagret tas bort (steg 15.2.10): fröna som inte fick plats (nötterna) bärs annars in den första timmen, och
        // byn som skulle ligga mellan bufferten och taket hamnar över taket
        for (const q of s.stackar ?? []) if ((SIM.FOOD as readonly string[]).includes(q.k) && !SIM.isStored(s, q.x, q.y)) q.n = 0;
        s.stackar = (s.stackar ?? []).filter(q => q.n > 0); SIM.changed(s);
        const mat = full ? 1.5 * SIM.lyxtak(s, 'mat') : 1.1 * SIM.buffert(s, 'mat'), vd = full ? 1.3 * SIM.lyxtak(s, 'ved') : 0.8 * SIM.buffert(s, 'ved');
        setFood(s, 100); for (let i = 0; i < 40 && SIM.foodDaysAll(s) < mat; i++) setFood(s, SIM.foodOf(s) * 1.1);
        if (!full) for (let i = 0; i < 40 && SIM.foodDays(s) > mat; i++) setFood(s, SIM.foodOf(s) * 0.9);
        SIM.setAmount(s, 'ved', Math.ceil(vd * SIM.hearthOf(s.fire).burn * 24));
        // veden räknas i dygn som förråden gör det (woodDays: alla eldar), inte bara den här eldens förbrukning
        for (let i = 0; i < 40 && (full ? SIM.woodDays(s) < vd : SIM.woodDays(s) > vd) && SIM.amountOf(s, 'ved') > 1; i++) SIM.setAmount(s, 'ved', full ? Math.ceil(SIM.amountOf(s, 'ved') * 1.1) : Math.floor(SIM.amountOf(s, 'ved') * 0.9));
        SIM.arbetsTimme(s);
        if (full) setItems(s, { flinta: 6, torrgras: Math.ceil(SIM.materialTak(s, 'torrgras')) + 5, grenar: Math.ceil(SIM.materialTak(s, 'grenar')) + 5 });
        return s;
      };
      const full = fyll(true), halv = fyll(false);
      const vuxen = (q: SIM.Person, v: State) => ageOf(q, v.now) >= ALDER.vuxen;
      // det som fyller förråden mellan bufferten och taket (raden fylla). Den egna maten (bufferten per jag, steg 6.2.20), redskapen och
      // sängarna är andra rader; sängarna och repet drar hö och grenar, och taket för dem följer förbrukningen (steg 6.2.14)
      // förrådet som det var när slaget började: valet görs mitt i slaget, och andras bördor kan läggas in efter det i samma slag
      const prov = (s: State) => { const r = { matVed: 0, mer: 0, overTak: 0, alla: 0 }; const sett = new WeakSet<object>(), fore = { grenar: SIM.amountOf(s, 'grenar'), torrgras: SIM.amountOf(s, 'torrgras') }; kor(s, 8, v => { for (const q of living(v)) if (vuxen(q, v) && q.task && !sett.has(q.task)) {
        sett.add(q.task); r.alla++; const why = q.task.why ?? '';
        if (/^Mer (mat|ved) /.test(why)) r.matVed++;
        if (why.startsWith('Mer ')) r.mer++;
        const k = /^Mer (grenar|hö) /.exec(why)?.[1];
        const m = k === 'hö' ? 'torrgras' : 'grenar';
        if (k && fore[m] > SIM.materialTak(v, m) + 1e-9) r.overTak++; // över taket redan när slaget började
      } fore.grenar = SIM.amountOf(v, 'grenar'); fore.torrgras = SIM.amountOf(v, 'torrgras'); }); return r; };
      // en by med fulla förråd arbetar vidare mot nästa teknik (steg 10.2.4): en teknik som kommer i arbetet glöms, och de vuxna arbetar där den kan komma
      // summan över fyra byar, alltid samma fyra: i en enda by hänger det på några få val om åtta timmar
      let tekUpp = 0, oppen: (typeof SIM.TEKNIK)[number] | undefined;
      for (const fro of [4, 5, 6, 7]) {
      const tek = fyll(true, fro), en = living(tek).find(q => vuxen(q, tek))!;
      const nasta = SIM.TEKNIK.find(x => { const sp = { ...en.tek }; for (const q of tek.people) if (q.tek) delete q.tek[x.id]; const ok = !!SIM.tekArbete(tek, en, a => SIM.WORK.includes(a)); if (!ok) for (const q of tek.people) q.tek = { ...(q.tek ?? {}), [x.id]: sp[x.id] ?? 1 }; return ok; });
      oppen ??= nasta; if (nasta) { const sett = new WeakSet<object>(); kor(tek, 8, v => { for (const q of living(v)) if (vuxen(q, v) && q.task && !sett.has(q.task)) { sett.add(q.task); if (/Kanske kommer/.test(q.task.why ?? '') || q.task.act === 'forsok') tekUpp++; } }); }
      }
      // grenarna mot taket (steg 13.8.4 och 16.3.585): en tur är värd det som fattas upp till taket, så den väljs allt mer sällan ju närmare
      // taket byn är, och vid taket är den värd noll. Grenarna är också bränsle, så veden är under sitt tak här (byn vid bufferten); med full
      // ved hämtas de bara till sin egen buffert (mjukttak). Poängen för raden fylla_grenar, medel av 200 dragningar av bruset
      const tak = fyll(false), tq = living(tak).find(q => vuxen(q, tak))!;
      ved.matt = vedMatt; ved.dygn = vedDygn; SIM.setAmount(tak, 'ved', 1); SIM.arbetsTimme(tak); // vedens vanliga mål och nästan ingen ved, så att det är grenarnas eget tak som mäts
      const fyllPoang = (n: number) => { setItems(tak, { grenar: Math.ceil(n) }); let sum = 0; for (let i = 0; i < 200; i++) sum += SIM.forbattraKandidater(tak, tq).find(x => x.id === 'fylla_grenar')!.sc; return sum / 200; };
      const bG = SIM.materialBuffert(tak, 'grenar'), tG = Math.max(bG + 1, SIM.materialTak(tak, 'grenar')), kurva = [fyllPoang(bG / 2), fyllPoang((bG + tG) / 2), fyllPoang(tG), fyllPoang(2 * tG)], vedVidTak = (setItems(tak, { grenar: Math.ceil(tG) }), SIM.woodDays(tak)), vedTak = SIM.lyxtak(tak, 'ved');
      ved.matt = 1; ved.dygn = vedDygn / 2; // provets mål igen
      const pf = prov(full), ph = prov(halv);
      const fri = (v: State) => v.stat?.fullaForrad ?? 0;
      return [
        // det mjuka taket (steg 10.2.4): över taket fyller man sällan på
        [`i den fulla byn fyller man sällan på maten eller veden (${pf.matVed} uppgifter av ${pf.alla}), i byn vid bufferten fylls förråden (${ph.mer})`, pf.matVed <= pf.alla * 0.15 && ph.mer > 0],
        [`i byn vars förråd ligger mellan bufferten och taket fylls maten eller veden på (steg 15.2.10: ${ph.matVed} uppgifter av ${ph.alla})`, ph.matVed > 0],
        [`en by med fulla förråd arbetar vidare mot nästa teknik (${oppen?.namn ?? 'ingen öppen teknik'}: ${tekUpp} uppgifter i arbetet där den kan komma, i fyra byar)`, !!oppen && tekUpp > 0],
        [`grenarna fylls allt mer sällan ju närmare taket byn är, och inte alls vid det (poängen ${kurva.map(x => x.toFixed(3)).join(' → ')} vid halva bufferten, mellan bufferten och taket, vid taket och vid dubbla taket; ${pf.overTak + ph.overTak} turer över taket)`, vedVidTak < vedTak && kurva[1] > 0 && kurva[1] < 0.7 * kurva[0] && kurva[2] === 0 && kurva[3] === 0],
        // också byn vid bufferten når taken under dagen när den fyllt på, så antalen jämförs inte (steg 6.2.21)
        [`de vuxna i den fulla byn får fritid när inget finns kvar att göra (${fri(full)} gånger; ${fri(halv)} i byn vid bufferten när den fyllt på)`, fri(full) > 0],
      ];
    } finally {
      PROJEKT_LIST.forEach((k, i) => { PROJEKT[k].brist = brist[i]; PROJEKT[k].egen = egen[i]; });
      ved.matt = vedMatt; ved.dygn = vedDygn;
    }
  },
};

SCENARIER.omtanke = {
  lang: true,
  text: 'Steg 10.5.2: omtanken. Det egna och familjens väger alltid 1, och byns arbete väger byns brist gånger omtanken om byn: 1 för en vanlig person, högre med empati, seden Sammanhållning och goda relationer i byn, lägre med Självförsörjning och osämja. Mot en bestämd person räknas samma tal med relationen till just hen, så att man hellre bygger på en väns hus än på en oväns',
  kor: () => {
    const s = by(4), p = vuxna(s)[0], fam = SIM.familjOf(s, p.id), andra = SIM.living(s).filter(q => q !== p);
    // en vanlig person med neutrala relationer i en by utan sed
    s.seder.v.gemenskap = 0; p.pot.empati = SIM.SED.mitt; for (const q of andra) { const r = s.rels[SIM.relKey(p.id, q.id)]; if (r) r.op = 0; }
    SIM.omtankeTimme(s); const vanlig = SIM.omtanke(s, p);
    // alla har sina kläder, så att kniven är det enda familjen saknar (scenarierna börjar utan kläder)
    for (const q of SIM.living(s)) for (const k of ['rock', 'byxor', 'skor', 'mossa', 'snoskor', 'barnklader']) addTool(s, k + '_kaninskinn', q);
    // osams med byn: det egna går före byns. Byn saknar inga knivar men p:s familj saknar en
    const annan = vuxna(s).find(q => !fam.includes(q))!;
    for (let i = 0; i < 6; i++) addTool(s, 'kniv', annan);
    s.arbTim = Object.fromEntries(SIM.actsOf('kniv').map(a => [a, 2])); // byn har arbetat med det: ett redskap är värt den tid det sparar (steg 16.3.314), och den nya byn har inga timmar ännu
    const f = dangers(s), vanligVal = bastaProjekt(s, p, f);
    for (const q of andra) if (!fam.includes(q)) SIM.getRel(s, p, q).op = -100;
    SIM.omtankeTimme(s); const osams = SIM.omtanke(s, p);
    const e0 = p.pot.empati; p.pot.empati = 3; s.seder.v.gemenskap = -1; SIM.omtankeTimme(s); const osamsSjalv = SIM.omtanke(s, p), osamsVal = bastaProjekt(s, p, f); p.pot.empati = e0; s.seder.v.gemenskap = 0;
    // en vän och en ovän: omtanken om var och en
    const [van, ovan] = andra.filter(q => !fam.includes(q));
    SIM.getRel(s, p, van).op = 80; SIM.getRel(s, p, ovan).op = -80;
    const omVan = SIM.omtankeOm(s, p, van.id), omOvan = SIM.omtankeOm(s, p, ovan.id), omFam = SIM.omtankeOm(s, p, p.id);
    // två hus på samma avstånd: p bygger på vännens
    const b = SIM.createState(4, START); b.now = new Date(b.now).setHours(10, 0, 0, 0);
    for (const q of b.people) q.tek = { ...q.tek, yxa: 1, timmervagg: 1, timmer: 1 };
    b.byggSok = undefined; SIM.planBuild(b); const h1 = SIM.housesOf(b).find(h => !h.klar);
    let h2: SIM.Hus | undefined;
    if (h1) { const kopia = SIM.bitsOf(b).filter(x => x.hus === h1.id); h2 = { ...h1, id: h1.id + 1000, namn: 'Kopian' }; SIM.housesOf(b).push(h2); for (const x of kopia) SIM.bitsOf(b).push({ ...x, id: x.id + 100000, hus: h2.id }); }
    const bp = vuxna(b)[0], bf = SIM.familjOf(b, bp.id), [bv, bo] = SIM.living(b).filter(q => q !== bp && !bf.includes(q) && SIM.ageOf(q, b.now) >= 18);
    if (h1 && h2) { h1.ag = bo.id; h2.ag = bv.id; SIM.getRel(b, bp, bv).op = 80; SIM.getRel(b, bp, bo).op = -80; }
    const jobb = SIM.buildJob(b, bp), paVan = !!jobb && jobb.bit.hus === h2?.id;
    // byns ved: samma vuxna i samma stund, med Sammanhållning och med Självförsörjning. Hur ofta väljer hen byns ved, i VALEN dragningar? Timmarna
    // över ett dygn säger inget: när veden är nästan slut hugger alla så mycket de hinner, och när bördorna på väg in fyller bufferten går
    // ingen fler (steg 16.3.480). Byn har en tredjedel av sin buffert och ingen annan är ute efter ved, och delningen är densamma
    const VALEN = 15;
    const vedVal = (g: number) => [4, 5, 6].reduce((a, fro) => {
      const v = by(fro); for (const r of Object.values(v.rels)) r.op = 0;
      v.seder.v.gemenskap = 0; SIM.step(v, 5); setFood(v, 400); // timmens räkning är gjord med samma sed, så att byn delar lika mycket i båda (delning.ts) och bara omtanken skiljer
      setItems(v, { torrgras: 40, grenar: 12 }); // det som behövs för att tända elden, så att byn bara saknar ved
      setAmount(v, 'ved', Math.round(0.3 * SIM.buffert(v, 'ved') * SIM.vedPerDygn(v)));
      v.stackar = (v.stackar ?? []).filter(q => SIM.isStored(v, q.x, q.y)); SIM.changed(v); // inget ligger utanför lagret och ska bäras in
      v.seder.v.gemenskap = g; SIM.omtankeTimme(v); SIM.arbetsTimme(v);
      for (const p of vuxna(v)) for (let n = 0; n < VALEN; n++) {
        const q = SIM.cloneState(v), w = q.people.find(x => x.id === p.id)!, st = Object.keys(SIM.STROMMAR);
        w.rngs = Object.fromEntries(st.map((k, i) => [k, Math.imul(n * 1009 + i + 1, 0x9e3779b1) | 0]));
        for (const x of SIM.living(q)) { Object.assign(x, { hunger: 1, torst: 1, rest: 1, warm: 1, toa: 1, social: 1, health: 1 }); x.task = x === w ? undefined : { act: 'vila', phase: 'do', tx: x.x, ty: x.y, until: q.now + 5 * SIM.HOUR, carry: 0, why: '', dark: false } as SIM.Task; }
        SIM.step(q, 5); a.n++; if (w.task?.why?.startsWith('Byn behöver ved')) a.ved++; if (w.task?.why?.startsWith('Behöver egen')) a.egen++;
      }
      return a;
    }, { n: 0, ved: 0, egen: 0 });
    const vedSam = vedVal(1), vedSjalv = vedVal(-1);
    return [
      [`en vanlig person med neutrala relationer i en by utan sed har omtanken 1 (${vanlig.toFixed(2)})`, Math.abs(vanlig - 1) < 1e-9],
      [`osämja sänker omtanken (${osams.toFixed(2)}), och den som är osams med en självförsörjande by och har låg empati (${osamsSjalv.toFixed(2)}) gör det familjen saknar först (${osamsVal?.k}, annars ${vanligVal?.k})`, osams < 1 && osamsSjalv < osams && !!osamsVal && (PROJEKT[osamsVal.k].egen?.(s, fam, p) ?? 0) > 0 && osamsVal.k !== vanligVal?.k],
      [`omtanken om en vän är större än om en ovän, och familjen väger 1 (${omVan.toFixed(2)}, ${omOvan.toFixed(2)}, ${omFam})`, omVan > omOvan && omFam === 1],
      [`två hus på samma avstånd: man bygger på vännens (${jobb ? SIM.housesOf(b).find(h => h.id === jobb.bit.hus)?.namn : 'inget'})`, paVan],
      [`med Sammanhållning väljer man oftare byns ved än med Självförsörjning (${vedSam.ved} mot ${vedSjalv.ved} av ${vedSam.n} val), och mer sällan det egna (${vedSam.egen} mot ${vedSjalv.egen})`, vedSam.ved > vedSjalv.ved && vedSam.egen < vedSjalv.egen],
    ];
  },
};
// steg 16.3.598: en by som jagar och fiskar, har så många spjut som den vill ha men ingen kniv, och slaktbänk, slöjdbänk
// och material. lage håller folket mätt och materialet kvar, så att det är projektens värde som avgör vad som görs. djur = fällda djur i förrådet
function slaktby(djur: number) {
  const s = createState(1, START); klockan(s, 9); medBank(s, 'slaktbank'); medBank(s, 'flatarbank');
  (s.stat ??= {}).prod_jakt = 3; s.arbTim = { jakt: 4, fiske: 2 }; s.ting = SIM.tingOf(s).filter(t => !['kniv', 'spjut'].includes(SIM.gruppOf(t.k)));
  const lage = (x: State) => {
    for (const p of living(x)) { if (!p.tek?.kniv) p.tek = { ...p.tek, fiskespjut: 1, yxa: 1, kniv: 1, rep: 1, slaktbank: 1, flatarbank: 1 }; Object.assign(p, { hunger: 0.9, torst: 0.9, toa: 0.9, rest: 0.9, warm: 0.9, social: 0.9 }); }
    for (const p of living(x)) { const n = SIM.ownsAmount(x, p, 'torrkott'); if (n < 30) SIM.laggIn(x, 'torrkott', Math.ceil(30 - n), p.id); }
    SIM.setStock(x, Object.fromEntries(Object.entries({ grenar: 40, flinta: 10, ved: 60, torrgras: 30, torrkott: 200 }).map(([k, m]) => [k, Math.max(m, SIM.amountOf(x, k))])));
    x.vargar = []; delete x.rovare; delete x.bjornJakt;
  };
  lage(s); if (djur) setAmount(s, 'vilt', djur);
  const p = vuxna(s)[0]!; for (let i = SIM.harAv(s, 'spjut'); i < SIM.villAv(s, 'spjut'); i++) addTool(s, 'fiskespjut', p);
  timmen(s);
  return { s, lage, p };
}
// timmens räkning i klockans ordning: vikterna, det projekten saknar och bristen
function timmen(s: State) { s.arbBehov = undefined; SIM.redskapVikter(s); SIM.projektSaknarRakna(s); SIM.arbetsTimme(s); }
SCENARIER.verktygvantar = {
  lang: true,
  text: 'Steg 16.3.598: ett verktyg ärver värdet av det arbete som väntar på det, och varje extra av samma sort är värt mindre. Samma by i fem slumpföljder, med och utan fyrtio fällda vilt i förrådet, utan kniv och med så många spjut som den vill ha: med djuren är den första kniven mer värd för byn än ett spjut till, byn gör en kniv innan den gjort fler än ett spjut till, och djuren slaktas. Utan djur väger kniven bara tiden den sparar, som före steget. Varje kniv och varje spjut till är värt mindre än det förra redan samma timme, och familjens eget spjut väger bara tiden familjen själv jagar. Regeln är allmän: benspaden väger mer när en fångstgrop väntar på att grävas och sågen när plankor väntar på att klyvas',
  kor: () => {
    const T = SIM.PROJEKT_TAL, f3 = (x: readonly number[]) => x.map(v => v.toFixed(3)).join(', ');
    const prov = (n: number, djur: number) => {
      const n0 = SIM.slumpSkift.n; SIM.slumpSkift.n = (n0 + Math.imul(n, 0x2545f491)) | 0;
      try {
        const { s, lage } = slaktby(djur), kniv = projektVarde(s, 'kniv'), spjut = projektVarde(s, 'spjut'), fore = SIM.harAv(s, 'spjut');
        let min: number | undefined, till = 0; const t0 = s.now;
        kor(s, 3, x => { lage(x); if (min === undefined) { till = SIM.harAv(x, 'spjut') - fore; if (SIM.harAv(x, 'kniv') > 0) min = (x.now - t0) / SIM.MIN; } });
        return { kniv, spjut, min, till, slaktat: s.stat?.slaktat ?? 0 };
      } finally { SIM.slumpSkift.n = n0; }
    };
    const N = [0, 1, 2, 3, 4], med = N.map(n => prov(n, 40)), utan = N.map(n => prov(n, 0));
    // tid = de mätta timmarna gånger den sparade delen gånger tidVarde, som före steget. hela = byns vikt på kniven, där det som väntar
    // räknas in: det andra som väntar på kniven (det hen täljer) är lika i alla, så djuren är skillnaden mot byn utan djur
    const vikt = (djur: number, tim: number) => { const { s } = slaktby(djur); s.arbTim = { ...s.arbTim, slakta: tim }; SIM.redskapVikter(s); return { tid: SIM.redskapVikt(s, 'kniv'), hela: SIM.viktNu(s, PROJEKT.kniv!) }; };
    const v0 = vikt(0, 0), v2 = vikt(0, 2), v40 = vikt(40, 0), v80 = vikt(80, 0);
    // ingen slaktbänk och ingen som kan bygga den: då slaktas inget med kniven heller, och djuren väntar inte på den
    const utanBank = (djur: number) => { const { s } = slaktby(djur); s.stationer = s.stationer!.filter(t => t.k !== 'slaktbank'); for (const q of living(s)) delete q.tek!.slaktbank; SIM.touch(s); s.arbTim = {}; timmen(s); return SIM.viktNu(s, PROJEKT.kniv!); };
    const ub0 = utanBank(0), ub200 = utanBank(200); // (många djur, så att också kön till bänken syns över det andra som väntar på kniven)
    // en till av samma sort i samma timme i en större by: bara klockans rad efter ett redskap går (bristEfterBygge), och ingen ny timme.
    // Byns del av värdet: med omtanken 1 minus utan omtanke
    const rad = (g: string, k: string, antal: number) => {
      const { s, p } = slaktby(40); for (let i = 0; i < 12; i++) nyInvanare(s, i % 2 ? 'k' : 'm', 25);
      s.ting = SIM.tingOf(s).filter(q => SIM.gruppOf(q.k) !== g); timmen(s);
      const ut: number[] = [], fam = SIM.familjOf(s, p.id);
      for (let i = 0; i <= antal; i++) { if (i) { addTool(s, k, p); SIM.bristEfterBygge(s); } ut.push(SIM.personVarde(s, g, fam, 1, p) - SIM.personVarde(s, g, fam, 0, p)); }
      return { ut, vill: SIM.villAv(s, g) };
    };
    const knivar = rad('kniv', 'kniv', 3), spjuten = rad('spjut', 'fiskespjut', 6), faller = (x: number[]) => x[0]! > 0 && x.every((v, i) => !i || v < x[i - 1]! || v === 0 && x[i - 1] === 0) && x.at(-1) === 0;
    // familjens eget spjut: en familj jagar och en gör det inte, och alla familjerna tillsammans har byns timmar
    const fb = slaktby(0).s; for (let i = 0; i < 6; i++) nyInvanare(fb, i % 2 ? 'k' : 'm', 25);
    fb.ting = SIM.tingOf(fb).filter(q => SIM.gruppOf(q.k) !== 'spjut');
    const familjer: number[][] = []; for (const q of living(fb)) if (!familjer.some(x => x.includes(q.id))) familjer.push(SIM.familjOf(fb, q.id).map(x => x.id));
    fb.arbTim = { jakt: 4 }; const [j1, j2] = [familjer[0]!, familjer[1]!].map(x => living(fb).find(q => q.id === x[0])!);
    SIM.addHabit(j1!, 'jakt', 1, 3); SIM.addHabit(j2!, 'jakt', 1, 1);
    const fv = familjer.map(x => SIM.redskapVikt(fb, 'fiskespjut', x)), hela = SIM.redskapVikt(fb, 'fiskespjut');
    // andra redskap: spaden till fångstgropen byn vill gräva, och sågen till plankorna som väntar
    // (någon måste kunna gräva gropen: utan kunskapen väntar inget på spaden)
    const larda = (s: State, ...tek: string[]) => { for (const q of living(s)) q.tek = { ...q.tek, ...Object.fromEntries(tek.map(k => [k, 1])) }; };
    const spade = ((kan: boolean) => { const { s, p } = slaktby(0); if (kan) larda(s, 'grop'); s.ting = SIM.tingOf(s).filter(q => q.k !== 'benspade'); s.arbTim = {}; timmen(s); const utanS = SIM.viktNu(s, PROJEKT.benspade!), brist = PROJEKT.grop!.brist(s); addTool(s, 'benspade', p); timmen(s); return { brist, utanS, medS: SIM.viktNu(s, PROJEKT.benspade!) }; });
    const medGrop = spade(true), utanGrop = spade(false);
    const sag = (n: number) => { const { s } = slaktby(0); larda(s, 'klyvplats'); medBank(s, 'klyvplats'); s.arbTim = {}; s.projektSaknar = undefined; setAmount(s, 'plankor', n); s.arbBehov = undefined; SIM.redskapVikter(s); SIM.arbetsTimme(s); SIM.redskapVikter(s); return SIM.viktNu(s, PROJEKT.sag!); };
    const p8 = sag(8), p4 = sag(4), p0 = sag(0);
    return [
      [`med fyrtio fällda vilt är den första kniven värd ${f3(med.map(q => q.kniv))} för byn och ett spjut till ${f3(med.map(q => q.spjut))}; utan djur är kniven värd ${f3(utan.map(q => q.kniv))}`, med.every((q, i) => q.kniv > q.spjut && q.kniv > utan[i]!.kniv + 0.1)],
      [`med djuren gör byn en kniv inom tre timmar (efter ${med.map(q => q.min?.toFixed(0) ?? 'ingen').join(', ')} minuter) och högst ett spjut till dessförinnan (${med.map(q => q.till).join(', ')})`, med.every(q => q.min !== undefined && q.till <= 1)],
      [`djuren slaktas (${med.map(q => q.slaktat.toFixed(0)).join(', ')} av 20)`, med.every(q => q.slaktat >= 5)],
      [`de mätta timmarna väger som före steget (${f3([v0.tid, v2.tid])} när byn slaktar noll och två timmar om dygnet, också med djur ${v40.tid.toFixed(3)}), och djuren som väntar läggs till i byns vikt på kniven: ${f3([v0, v40, v80].map(q => q.hela))} med noll, fyrtio och åttio, dubbelt för dubbelt så många`, v0.tid === 0 && v40.tid === 0 && Math.abs(v2.tid - 2 * T.tidVarde) < 1e-9 && v40.hela - v0.hela > 1 && Math.abs(v80.hela - v0.hela - 2 * (v40.hela - v0.hela)) < 0.01],
      [`utan slaktbänk, och utan någon som kan bygga den, ger djuren inte kniven något värde (${f3([ub0, ub200])} med noll och tvåhundra)`, ub0 === ub200],
      [`varje kniv till är värd mindre redan samma timme (${f3(knivar.ut)}, byn vill ha ${knivar.vill}), och varje spjut (${f3(spjuten.ut)}, byn vill ha ${spjuten.vill})`, faller(knivar.ut) && faller(spjuten.ut) && spjuten.vill >= 2],
      [`familjens eget spjut väger tiden familjen själv jagar (${f3(fv)}), tillsammans byns (${hela.toFixed(3)})`, fv[0]! > fv[1]! && fv[1]! > 0 && fv.slice(2).every(x => x === 0) && Math.abs(fv.reduce((x, y) => x + y, 0) - hela) < 1e-9],
      [`benspaden väger mer än noll när gropen väntar (${medGrop.utanS.toFixed(3)}, gropens brist ${medGrop.brist.toFixed(2)}), inget när byn har en (${medGrop.medS.toFixed(3)}) och inget när ingen kan gropen (${utanGrop.utanS.toFixed(3)})`, medGrop.brist > 0 && medGrop.utanS > 0 && medGrop.medS === 0 && utanGrop.utanS === 0],
      [`sågen väger inget när plankorna räcker och mer ju fler som väntar på att klyvas (${f3([p8, p4, p0])} med 8, 4 och 0 plankor i förrådet)`, p8 === 0 && p4 > 0 && p0 > p4],
    ];
  },
};

// steg 16.3.604: valen i samma by och samma stund. n fällda vilt i förrådet, knivar i byn, flintor i förrådet och en eld som brinner med veden
// eller är släckt. andra = så många andra vuxna gör redan en kniv; då väljs det en minut senare varje rond, eftersom det mjuka taket
// (enTill i folk.ts) drar en gång i minuten. Var och en av de vuxna väljer rond gånger ensam: hur många gånger hen slaktar, gör en kniv till slakten, och valets poäng
const TILL_SLAKT = /^Det finns vilt att slakta/;
function slaktVal(o: { kniv?: boolean; flinta?: number; eld?: boolean; ved?: number; vilt?: number; borr?: boolean; andra?: number }, rond = 20) {
  const { s, p } = slaktby(o.vilt ?? 40);
  if (o.eld ?? true) tandEld(s, o.ved === 0 ? 0.1 : 3); else { s.fire.lit = false; s.fire.emberUntil = undefined; }
  setAmount(s, 'flinta', o.flinta ?? 10); if (o.ved === 0) for (const k of SIM.bransleSlag()) setAmount(s, k, k === 'grenar' ? 1 : 0); // en gren till skaftet
  if (o.kniv) addTool(s, 'kniv', p); if (o.borr) { addTool(s, 'bagborr', p); p.tek = { ...p.tek, bagborr: 1 }; }
  timmen(s);
  const ut = { slakt: 0, gor: 0, letar: 0, skal: '', val: 0, poang: 0, dygn: SIM.vantarTim(s, 'kniv'), eldTim: SIM.tandTim(s, 'flinta'), kan: vuxna(s).some(q => SIM.canMake(s, q, 'kniv')), yxa: SIM.eldReserv(s, 'flinta') };
  for (let i = 0; i < rond; i++, s.now += o.andra === undefined ? 0 : SIM.MIN) for (const q of vuxna(s)) {
    for (const r of living(s)) r.task = undefined;
    for (const r of vuxna(s).filter(x => x !== q).slice(0, o.andra ?? 0)) r.task = { act: 'kniv', phase: 'do', tx: r.x, ty: r.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
    SIM.chooseTask(s, q); const t = q.task as SIM.Task | undefined; ut.val++;
    if (t?.act === 'samla' && t.sok === 'flinta' && / till kniv/.test(t.why ?? '')) { ut.letar++; ut.skal ||= t.why!; } // flintan till kniven (steg 16.3.632)
    if (t && TILL_SLAKT.test(t.why ?? '')) { if (t.act === 'slakta') ut.slakt++; else if (t.act === 'kniv') ut.gor++; ut.poang = Math.max(ut.poang, t.poang ?? 0); }
    SIM.tidyTools(s);
  }
  return ut;
}
// steg 16.3.646: en vuxen letar flinta vid stenarna i slaktby och alla andra vilar. djur = fällda vilt i förrådet, flinta = så många hen redan bär,
// och vem = vilken av de vuxna
function flinttur(o: { djur: number; flinta?: number; vem?: number }) {
  const { s } = slaktby(o.djur), p = vuxna(s)[(o.vem ?? 0) % vuxna(s).length]!; tandEld(s, 6);
  setAmount(s, 'flinta', 0);
  const fler = SIM.flintSpot(s, p)!;
  for (const q of living(s)) q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + 9 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
  p.x = fler.x; p.y = fler.y;
  const t = p.task = { act: 'samla', phase: 'do', sok: 'flinta', tx: fler.x, ty: fler.y, until: s.now + 2 * SIM.HOUR, dark: false, carry: 0, why: '', ...(o.flinta ? { items: { flinta: o.flinta } } : {}) } as SIM.Task;
  timmen(s);
  return { s, p, t };
}
SCENARIER.flintahem = {
  lang: true,
  text: 'Steg 16.3.646: en sten till på en letartur är värd det som ännu fattas till det som väntar på den (Förråden, i fliken Människan). Bär den som letar redan flintan till kniven, och ligger djuren hemma och väntar på den, drar det hem, och hen vänder tidigare än i samma by utan djur. Bär hen ingen drar djuren inte alls. Väntar något mer på nästa sten letar hen vidare när vägen hem och tillbaka tar längre tid än att söka lite till. Den som väljer vad hen ska göra går inte ut efter flintan till kniven när någon redan bär hem den, och den som arbetar åt ett företag vänder för varorna ägaren väntar på efter samma regel. (Att ingen i de fattiga byarna bär långt mer än det som fattas, och att kniven inte saknas oftare, prövas i slaktredskap)',
  kor: () => {
    const f3 = (x: readonly number[]) => x.map(v => v.toFixed(3)).join(', '), snitt = (x: readonly number[]) => x.reduce((a, b) => a + b, 0) / x.length;
    // draget för varje vuxen med 0, 1 och 3 flintor: djuren gör skillnaden, och bara för den som bär det kniven behöver
    const drag = (djur: number, flinta: number) => [0, 1, 2, 3].map(vem => { const { s, p, t } = flinttur({ djur, flinta, vem }); return { ut: SIM.rundDrag(s, p, t).ut, hem: SIM.hemMedStenen(s, t, 'flinta') }; });
    const [d0, d1, d3] = [0, 1, 3].map(n => drag(40, n)) as [ReturnType<typeof drag>, ReturnType<typeof drag>, ReturnType<typeof drag>], [u0, u1] = [0, 1].map(n => drag(0, n)) as [ReturnType<typeof drag>, ReturnType<typeof drag>];
    // turen som den blir: hur många minuter hen letar vidare efter den första flintan, och hur många hen vänder hem med
    const tur = (djur: number, n: number) => {
      const n0 = SIM.slumpSkift.n; SIM.slumpSkift.n = (n0 + Math.imul(n + 1, 0x2545f491)) | 0;
      try {
        const { s, p, t } = flinttur({ djur, vem: n }), t0 = s.now; let forst: number | undefined, max = 0;
        while (p.task === t && t.phase === 'do' && s.now - t0 < 2 * SIM.HOUR) {
          Object.assign(p, { hunger: 0.9, torst: 0.9, toa: 0.9, rest: 0.9, warm: 0.9, social: 0.9 });
          SIM.step(s, SIM.nastaSteg(s)); max = Math.max(max, t.items?.flinta ?? 0); if (max) forst ??= s.now;
        }
        return { vidare: forst === undefined ? undefined : (s.now - forst) / SIM.MIN, max };
      } finally { SIM.slumpSkift.n = n0; }
    };
    const N = Array.from({ length: 24 }, (_, i) => i), turer = (djur: number) => N.map(n => tur(djur, n)).filter(q => q.vidare !== undefined);
    const med = turer(40), utan = turer(0), vid = (x: typeof med) => snitt(x.map(q => q.vidare!));
    // yxan väntar också på flinta: den som bär bara knivens sten, fyrtio rutor bort och vid byn. fler = nästa sten väntar någon på
    const yxan = (bort: boolean, fler: boolean) => {
      const { s, p, t } = flinttur({ djur: 40, flinta: 1 }), L = s.projektSaknar!.flinta!, kniv = L.ko!.find(q => q.k === 'kniv')!, m = SIM.bynsMitt(s);
      L.ko = [kniv, ...(fler ? [{ k: 'yxa', n: 1, v: kniv.v / 4 }] : [])];
      t.tx = m.x + (bort ? 40 : 2); t.ty = m.y;
      return { ut: SIM.rundDrag(s, p, t).ut, avst: Math.hypot(t.tx - m.x, t.ty - m.y) };
    };
    const yb = yxan(true, true), yn = yxan(false, true), yi = yxan(true, false);
    // valet: en annan bär redan hem flintan till kniven. bar = så många hen bär
    const valt = (bar: number) => {
      const { s } = slaktby(40), [q, ...andra] = vuxna(s) as [SIM.Person, ...SIM.Person[]]; tandEld(s, 6); setAmount(s, 'flinta', 0); let n = 0, av = 0;
      const hem = () => { for (const r of living(s)) r.task = undefined; if (bar) q.task = { act: 'samla', phase: 'back', sok: 'flinta', tx: q.x + 30, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: '', items: { flinta: bar } } as SIM.Task; };
      hem(); timmen(s);
      for (let i = 0; i < 30; i++) for (const r of andra) { hem(); SIM.chooseTask(s, r); av++; const t = r.task as SIM.Task | undefined; if (t?.act === 'samla' && t.sok === 'flinta') n++; SIM.tidyTools(s); }
      return { n, av };
    };
    const ingen = valt(0), bars = valt(3);
    // den anställda: ägaren säljer knivar och har inga. Hen bär flintan till dem, eller ingen
    const anst = (salt: number, flinta: number) => {
      const { s } = slaktby(0), [p, ag] = vuxna(s) as [SIM.Person, SIM.Person], salt0 = SIM.saljKrok.salt;
      SIM.saljKrok.salt = (x, a) => x === s && a === ag.id ? { kniv: salt } : salt0(x, a);
      try { const t = { act: 'samla', phase: 'do', sok: 'flinta', at: ag.id, tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: '', items: { flinta } } as SIM.Task; p.task = t; return SIM.hemMedStenen(s, t, 'flinta'); } finally { SIM.saljKrok.salt = salt0; }
    };
    const a = { utan: anst(6, 0), med: anst(6, 40), inget: anst(0, 40) };
    return [
      [`med fyrtio fällda djur hemma drar det hem för den som bär en flinta (${f3(d1.map(q => q.ut))}) eller tre (${f3(d3.map(q => q.ut))}), och mer än utan djur (${f3(u1.map(q => q.ut))} med en)`, d1.every((q, i) => q.ut < 0 && q.ut < u1[i]!.ut) && d3.every(q => q.ut < 0)],
      [`bär hen ingen drar djuren inte hem (${f3(d0.map(q => q.ut))} med djur, ${f3(u0.map(q => q.ut))} utan)`, d0.every((q, i) => q.hem === 0 && Math.abs(q.ut - u0[i]!.ut) < 1e-9)],
      [`efter den första flintan letar hen vidare i ${vid(med).toFixed(1)} minuter när djuren väntar och ${vid(utan).toFixed(1)} utan djur, och bär hem ${snitt(med.map(q => q.max)).toFixed(1)} mot ${snitt(utan.map(q => q.max)).toFixed(1)} (${med.length} och ${utan.length} turer som gav flinta)`, med.length >= 8 && utan.length >= 8 && vid(med) < vid(utan) && snitt(med.map(q => q.max)) < snitt(utan.map(q => q.max))],
      [`väntar yxan också, vänder den som bär knivens sten vid byn (${yn.ut.toFixed(3)}) men letar vidare ${yb.avst.toFixed(0)} rutor bort (${yb.ut.toFixed(3)}), där resan hem och tillbaka kostar mer än en sten till; väntar ingen på nästa sten vänder hen där också (${yi.ut.toFixed(3)})`, yn.ut < -SIM.RUNDA.hem && yb.ut > -SIM.RUNDA.hem && yi.ut < -SIM.RUNDA.hem],
      [`ingen går ut efter flinta när en annan bär hem det som behövs (${bars.n} av ${bars.av} val), men när ingen gör det (${ingen.n} av ${ingen.av})`, bars.n === 0 && ingen.n > 0],
      [`den anställda dras hem med flintan till knivarna ägaren har för få av (${a.med.toFixed(2)}), inte utan flinta (${a.utan.toFixed(2)}) och inte när ägaren inte väntar på något (${a.inget.toFixed(2)})`, a.med > 0 && a.utan === 0 && a.inget === 0],
    ];
  },
};
// 24 fattiga byar (fattigBy, slumpföljderna 0 till 23: i nio väntade djuren för sällan för att ge något att mäta) och det de jämförs med: 24 följder före steget (7aa4c17d). Där saknades kniven i 39 av de 67 timmarna med
// minst tio fällda djur i förrådet (del), och efter steget i 3 av 48. Maten var 5,36 dygn. Före steg 16.3.646 saknades den i 13 % av timmarna (del646), och de som letade gick kvar med upp till elva flintor medan djuren väntade på kniven. Var femte by jagar aldrig hem något, och där finns inget att slakta
const FATTIG_N = Array.from({ length: 24 }, (_, i) => i), FATTIG_FORE = { del: 39 / 67, del646: 0.13, mat: 5.36 };
SCENARIER.slaktredskap = {
  lang: true,
  text: 'Steg 16.3.604: den som ska slakta och saknar kniv gör den först, som en del av arbetet (Arbetsordningen, i fliken Människan). I samma by i samma stund slaktar folk när det finns en kniv, och gör den med samma skäl när den saknas, med poängen sänkt efter tiden det tar. Den som är ensam och gjort kniven slaktar sedan med den, och inte alla gör var sin. Byns enda flinta går till kniven när djuren blir dåliga innan elden behöver tändas, och sparas till elden när den är släckt eller snart slut. I 24 fattiga byar saknas kniven i högst en tredjedel så stor del av timmarna då djur väntar som före steget, och maten blir inte mindre. Steg 16.3.646: den som letar flinta bär inte långt mer än det som fattas medan djuren väntar på en kniv, och kniven saknas inte oftare än förut',
  env: { BALANS: 'bjornmote.hotNara=-1000' }, // som fulltlagermat
  kor: async () => {
    const { korJson, pool } = await import('../pool');
    const x: { djur: number[]; utan: number[]; knivar: number[]; slaktade: number; mat: number; flinta: number; mer: number; mest: number }[] = [];
    await pool(FATTIG_N.map((n, i) => async () => { x[i] = await korJson('fattigby.ts', [String(n)], `den fattiga byn (slumpföljd ${n})`); }), 4);
    const sum = (a: readonly number[]) => a.reduce((b, c) => b + c, 0), tim = x.map(q => q.utan.filter(v => v >= 10).length), djur = x.map(q => q.djur.filter((v, h) => v >= 10 || q.utan[h]! >= 10).length), vantat = x.filter((_q, i) => djur[i]! >= 2), mat = sum(x.map(q => q.mat)) / x.length, sprid = 1.09;
    const med = slaktVal({ kniv: true }), utan = slaktVal({}), inga = slaktVal({ vilt: 0 });
    const en = slaktVal({ flinta: 1 }), slackt = slaktVal({ flinta: 1, eld: false }), slut = slaktVal({ flinta: 1, ved: 0 }), borr = slaktVal({ flinta: 1, eld: false, borr: true });
    const noll = slaktVal({ flinta: 0 }), nollUtan = slaktVal({ flinta: 0, vilt: 0 }), nollKniv = slaktVal({ flinta: 0, kniv: true });
    // det mjuka taket (Arbetarna växer med byn): en till gör kniven med chansen en tredjedel upphöjt till så många som redan gör en
    const [tak0, tak1, tak3] = [0, 1, 3].map(andra => slaktVal({ andra }, 400).gor) as [number, number, number];
    // samma by lever två timmar, alla lediga från början: vem som gör kniven och vem som slaktar, och hur många som gör en samtidigt
    // ensam: bara en väljer och de andra vilar, så att det syns att den som gjort kniven sedan slaktar med den (annars tar den som väljer först kniven).
    // I 40 följder gjorde hen det i 38 med steget och i 11 utan; de andra hann inte på två timmar. Därför minst åtta av tio
    const lev = (n: number, ensam = false) => {
      const n0 = SIM.slumpSkift.n; SIM.slumpSkift.n = (n0 + Math.imul(n, 0x2545f491)) | 0;
      try {
        const { s, lage } = slaktby(40); tandEld(s); for (const q of living(s)) q.task = undefined;
        const gjort = new Set<number>(), slaktare = new Set<number>(); let samtidigt = 0, min: number | undefined; const t0 = s.now;
        for (const till = s.now + 2 * SIM.HOUR; till - s.now > 1e-3 && !(ensam && s.stat?.slaktat);) {
          if (ensam) for (const q of living(s)) if (q !== vuxna(s)[0]) q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task;
          lage(s); SIM.step(s, Math.min(SIM.nastaSteg(s), till - s.now)); // varje steg: en kniv tar bara fyra minuter
          samtidigt = Math.max(samtidigt, living(s).filter(q => q.task?.act === 'kniv').length);
          for (const q of SIM.tingOf(s)) if (q.k === 'kniv' && q.av !== undefined) gjort.add(q.av);
          for (const q of living(s)) if (q.task?.act === 'slakta' && q.task.phase === 'do') { slaktare.add(q.id); min ??= (s.now - t0) / SIM.MIN; }
        }
        return { samtidigt, min, vuxna: vuxna(s).length, sjalv: [...slaktare].some(i => gjort.has(i)), slaktat: s.stat?.slaktat ?? 0 };
      } finally { SIM.slumpSkift.n = n0; }
    };
    const l = [0, 1, 2, 3, 4].map(n => lev(n)), e = Array.from({ length: 10 }, (_, n) => lev(n, true)), andel = (q: { slakt: number; gor: number; val: number }) => `${q.slakt} slaktar och ${q.gor} gör en kniv av ${q.val} val`;
    return [
      [`i de ${x.length} fattiga byarna låg minst tio fällda djur i förrådet i ${djur.join(', ')} timmar av sex, och kniven saknades i ${tim.join(', ')} av dem: ${(100 * sum(tim) / Math.max(1, sum(djur))).toFixed(0)} % (före steg 16.3.604 ${(100 * FATTIG_FORE.del).toFixed(0)} %, och före 16.3.646 ${(100 * FATTIG_FORE.del646).toFixed(0)} %)`, sum(djur) >= 6 && sum(tim) / sum(djur) <= FATTIG_FORE.del646],
      [`medan minst tio djur väntade på en kniv bar någon hem flinta i ${sum(x.map(q => q.flinta)).toFixed(0)} minuter, högst ${Math.max(...x.map(q => q.mest))} åt gången, och i ${sum(x.map(q => q.mer)).toFixed(0)} av dem mer än dubbelt så många som fattades`, x.every(q => q.mer === 0)],
      [`de ${vantat.length} byarna där djuren låg i minst två timmar slaktade ${vantat.map(q => q.slaktade.toFixed(0)).join(', ')} djur och stycken, och byarna hade till slut ${x.map(q => q.knivar.at(-1)).join(', ')} knivar`, vantat.length >= 2 && vantat.every(q => q.slaktade > 0) && x.every(q => q.knivar.every(k => k <= 3))],
      [`maten den sista timmen: ${x.map(q => q.mat.toFixed(2)).join(', ')} dygn, i snitt ${mat.toFixed(2)} (före ${FATTIG_FORE.mat}, minst ${(FATTIG_FORE.mat - 2 * sprid / Math.sqrt(x.length)).toFixed(2)} med slumpen)`, mat >= FATTIG_FORE.mat - 2 * sprid / Math.sqrt(x.length)],
      [`i samma stund: med en kniv ${andel(med)}; utan kniv ${andel(utan)}; utan djur ${andel(inga)}`, med.slakt > 0 && med.gor === 0 && utan.slakt === 0 && utan.gor > 0 && inga.gor === 0],
      [`tiden att göra kniven räknas in: slakten har poängen ${med.poang.toFixed(3)}, och med kniven att göra först ${utan.poang.toFixed(3)}`, utan.poang > 0 && utan.poang < med.poang],
      [`i byn som lever slaktar någon efter ${l.map(q => q.min?.toFixed(0) ?? 'aldrig').join(', ')} minuter, och högst ${l.map(q => q.samtidigt).join(', ')} av ${l[0]!.vuxna} vuxna gör en kniv samtidigt`, l.every(q => q.min !== undefined && q.slaktat > 0 && q.samtidigt < q.vuxna)],
      [`en till gör kniven med chansen en tredjedel för var och en som redan gör en: ${tak0} av 1600 val när ingen gör en, ${tak1} när en gör det och ${tak3} när de tre andra gör det`, tak0 > 0 && tak1 > 0 && tak1 < tak0 / 2 && tak3 < tak0 / 9],
      [`den som är ensam om att välja gör kniven och slaktar sedan själv med den i minst åtta av tio följder, efter ${e.map(q => q.min?.toFixed(0) ?? 'aldrig').join(', ')} minuter (${e.map(q => q.sjalv ? 'ja' : 'nej').join(', ')})`, e.filter(q => q.sjalv && q.slaktat > 0).length >= 8],
      [`byns enda flinta: djuren blir dåliga om ${en.dygn.toFixed(0)} timmar och elden behöver tändas om ${en.eldTim.toFixed(0)}, och ${en.gor} av ${en.val} val gör kniven. Är elden släckt (${slackt.eldTim.toFixed(0)} timmar) sparas flintan (${slackt.gor}), och också när veden är slut och djuren håller längre än glöden (${slut.dygn.toFixed(0)} mot ${slut.eldTim.toFixed(0)}: ${slut.gor}). Tänder byn med en bågborr görs kniven fast elden är släckt (${borr.gor})`,
        en.dygn < en.eldTim && en.gor > 0 && en.kan && slackt.gor === 0 && !slackt.kan && slut.dygn > slut.eldTim && slut.gor === 0 && borr.gor > 0],
      [`finns ingen flinta hämtas den till kniven, som ärver slaktens värde (steg 16.3.632: ${noll.letar} av ${noll.val} val, "${noll.skal}"), men inte utan djur (${nollUtan.letar}) eller när kniven finns (${nollKniv.letar})`, noll.letar > 0 && nollUtan.letar === 0 && nollKniv.letar === 0 && noll.gor === 0],
      [`det som inget väntar på tar aldrig eldens flinta (${en.yxa} sparas till elden)`, en.yxa === SIM.TROSKEL.flintaSparas],
    ];
  },
};

// steg 16.3.640: valen i samma by och samma stund när maten är knapp och samlandet ger lite, med tre knivar och så många spjut som byn vill ha.
// vilt = djuren som väntar, turer = hur det gått för jägarna nyss: varje sann tur gav byte och varje falsk slutade tomhänt, en timme var, och
// sedan = timmarna sedan den sista. Var och en av de vuxna väljer 40 gånger. annat = de andra arbetena som ger mat
function knappMat(s: State, p: SIM.Person) { // maten är knapp, samlandet ger lite, och byn har tre knivar
  tandEld(s); for (let i = 0; i < 3; i++) addTool(s, 'kniv', p);
  for (const k of Object.keys(SIM.SAKER)) if (SIM.isFood(k) && k !== 'vilt') setAmount(s, k, 0);
  for (const q of living(s)) q.hunger = 0.7;
  setAmount(s, 'torrkott', 6); s.matTimmar = { ...s.matTimmar, samla: { n: 200, h: 100 } }; timmen(s);
}
function enTur(s: State, p: SIM.Person, gav: boolean, tim = 1) { // en tur som den räknas i spelet: starten, bytet i förrådet (eller inget) och slutet
  const kvar = p.task, t = { act: 'jakt', phase: 'back', tx: p.x, ty: p.y, until: s.now + 9 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
  p.task = undefined; SIM.turTid(s, p); p.task = t; SIM.turTid(s, p); s.now += tim * SIM.HOUR;
  if (gav) SIM.matHem(s, t, { vilt: 1 });
  p.task = undefined; SIM.turTid(s, p); p.task = kvar;
}
function jaktVal(o: { vilt?: number; turer?: boolean[]; sedan?: number }) {
  const { s, p } = slaktby(o.vilt ?? 0), turer = o.turer ?? [];
  knappMat(s, p);
  const nu = s.now; s.now -= (turer.length + (o.sedan ?? 0)) * SIM.HOUR; for (const gav of turer) enTur(s, p, gav); s.now = nu; // alla väljer i samma stund
  const ut = { jakt: 0, slakt: 0, annat: 0, val: 0, utsikt: SIM.turUtsikt(s, 'jakt') };
  for (let i = 0; i < 40; i++) for (const q of vuxna(s)) {
    for (const r of living(s)) r.task = undefined;
    SIM.chooseTask(s, q); const t = q.task as SIM.Task | undefined; ut.val++;
    if (t?.act === 'jakt') ut.jakt++; else if (t?.act === 'slakta') ut.slakt++; else if (t && SIM.ACTS[t.act].behov === 'mat') ut.annat++;
    SIM.tidyTools(s);
  }
  return ut;
}
// riktiga jakter: samma by lever tim timmar med ett flintspjut till varje vuxen, och folk väljer, går ut, kastar och bär hem som i spelet. Provet ser bara på
// uppgifterna och det folk bär: en tur räcker från att uppgiften börjar, eller från det förra bytet, tills bytet lämnats eller uppgiften slutar utan. Ur dem räknar
// det ut timmarna byn borde minnas (borde), som jämförs med dem den minns. kast = spjutet var ur handen under turen
// En börda som läggs på marken ute i skogen, när jakten avbryts för något bråttom, är inget byte som lämnats: det är den bara vid förrådet (vidLager)
const vidLager = (s: SIM.State, q: { x: number; y: number }) => { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (SIM.isStored(s, Math.round(q.x) + x, Math.round(q.y) + y)) return true; return false; };
function riktigaJakter(n: number, tim: number) {
  const n0 = SIM.slumpSkift.n; SIM.slumpSkift.n = (n0 + Math.imul(n, 0x2545f491)) | 0;
  try {
    const { s, p } = slaktby(0), turer: { gav: boolean; min: number; kast: boolean; steg: number }[] = [], borde = { byte: 0, h: 0 }; let skiljer = 0;
    knappMat(s, p); for (const q of vuxna(s)) { q.tek = { ...q.tek, flintspjut: 1 }; addTool(s, 'flintspjut', q); }
    for (const q of living(s)) q.task = undefined;
    const bar = (t: SIM.Task) => t.carry + Object.entries(t.items ?? {}).reduce((a, [k, m]) => a + (SIM.portioner(k) > 0 ? m : 0), 0);
    const ute = new Map<number, { t: SIM.Task; fran: number; kast: boolean; bar: number }>();
    for (const till = s.now + tim * SIM.HOUR; till - s.now > 1e-3;) {
      const fore = SIM.turTraff(s, 'jakt'), t0 = s.now, slut: { gav: boolean; min: number; kast: boolean }[] = [];
      SIM.step(s, Math.min(SIM.nastaSteg(s), till - s.now));
      const bleknat = Math.pow(0.5, (s.now - t0) / SIM.HOUR / SIM.UTSIKT.halv); borde.byte *= bleknat; borde.h *= bleknat;
      for (const [id, o] of ute) {
        const q = SIM.byId(s, id), nu = q?.task, gav = o.bar > 0 && bar(o.t) === 0 && !!q && vidLager(s, q); o.bar = bar(o.t); o.kast ||= o.t.tool === undefined;
        if (!gav && nu === o.t) continue;
        const h = (s.now - o.fran) / SIM.HOUR; borde.h += h; if (gav) borde.byte += h;
        slut.push({ gav, min: h * 60, kast: o.kast });
        if (nu === o.t) Object.assign(o, { fran: s.now, kast: false }); else ute.delete(id);
      }
      for (const q of living(s)) if (q.task?.act === 'jakt' && ute.get(q.id)?.t !== q.task) ute.set(q.id, { t: q.task, fran: q.task.valt ?? s.now, kast: q.task.tool === undefined, bar: bar(q.task) });
      for (const x of slut) turer.push({ ...x, steg: SIM.turTraff(s, 'jakt') - fore });
      const m = s.turUtfall?.jakt, kvar = m ? Math.pow(0.5, (s.now - m.t) / SIM.HOUR / SIM.UTSIKT.halv) : 0;
      if (slut.length) skiljer = Math.max(skiljer, 60 * Math.abs((m?.byte ?? 0) * kvar - borde.byte), 60 * Math.abs((m?.h ?? 0) * kvar - borde.h));
    }
    return { turer, skiljer };
  } finally { SIM.slumpSkift.n = n0; }
}
// bänken med fullt omkring sig: på varje ruta runt platsen där man slaktar ligger stenar, så att bara den är tom, och 40 djur väntar i förrådet. framme = det
// någonsin låg något på platsen, slaktat = djuren efter tre timmar
function trangBank() {
  const { s, p, lage } = slaktby(40), bank = SIM.stationerOf(s).find(t => t.k === 'slaktbank')!, fram = SIM.framfor(bank); let framme = false;
  addTool(s, 'kniv', p); timmen(s);
  const full = () => { for (let y = bank.y - 5; y <= bank.y + 7; y++) for (let x = bank.x - 5; x <= bank.x + 7; x++) if (SIM.usable(s, x, y) && !fram.some(q => q.x === x && q.y === y) && !SIM.stationAt(s, x, y) && !SIM.isStored(s, x, y) && !SIM.stacksOf(s).some(q => q.x === x && q.y === y)) SIM.stacksOf(s).push({ x, y, k: 'sten', n: 1, c: 1 }); SIM.touch(s); };
  full(); const fore = s.stat?.slaktat ?? 0;
  kor(s, 3, x => { lage(x); full(); framme ||= SIM.stacksOf(x).some(q => q.n > 0 && fram.some(r => r.x === q.x && r.y === q.y)); });
  return { slaktat: (s.stat?.slaktat ?? 0) - fore, framme };
}
// en vägg på rutan där man står vid slaktbänken: byn ska flytta bänken, och den nya platsen ska inte ha en vägg framför sig
function vaggFramfor() {
  const { s } = slaktby(0), t = SIM.stationerOf(s).find(q => q.k === 'slaktbank')!, vagg = (q: { x: number; y: number }) => { SIM.bitsOf(s).push({ id: s.nextBit = (s.nextBit ?? 0) + 1, x: q.x, y: q.y, k: 'vagg', m: 'timmer', b: 1, mat: 5, c: 1 }); SIM.touch(s); };
  for (const p of living(s)) { p.task = undefined; p.y += 6; }
  SIM.stepStationer(s); const fore = !!(t.flytt ?? t.isar);
  SIM.framfor(t).forEach(vagg); SIM.stepStationer(s); const mal = t.flytt ? { ...t.flytt } : undefined, isar = t.isar;
  const ny = SIM.stationSite(s, t.k), fram = ny ? SIM.framfor({ ...t, ...ny }) : [];
  return { fore, ska: mal?.skal === 'vagen' || isar === 'vagen', fri: fram.length > 0 && fram.every(q => SIM.bitAt(s, q.x, q.y)?.k !== 'vagg') };
}
// de fattiga byarna (fattigBy, slumpföljderna 0 till 23) före steget (9aa63b5b): minuterna av jakt per by på sex timmar och dygnen maten räcker, med
// spridningen i maten mellan följderna som i fulltlagermat. När steget skrevs jagade de plan minuter
const JAKT_FORE = { jakt: 590, mat: 5.19, spridning: 1.09, plan: 1110 };
SCENARIER.jaktutsikt = {
  lang: true,
  text: 'Steg 16.3.640: värdet av en jakttur räknar med hur ofta jakten nyligen gett ett byte, och med de fällda djuren som redan väntar på att styckas (Förråden, i fliken Bygga, odla och äta). Kommer jägarna hem tomhänta jagar färre och fler skaffar annan mat, och ger jakten byte igen stiger värdet. Med tre knivar och minst 22 djur som väntar väljs styckningen före jakten. Fattiga byar jagar mindre än före steget och har lika mycket mat, och där jakten lyckas jagar byn som förut. Riktiga jakter med spjut som kastas och hämtas räknas som en tur, med byte eller utan. Platsen där man står vid slaktbänken hålls fri från högar och väggar',
  env: { BALANS: 'bjornmote.hotNara=-1000' }, // utan björnen, som i fulltlagermat
  async kor() {
    const { korJson, pool } = await import('../pool');
    const x: { jakt: number; mat: number; slaktat: number }[] = [];
    await pool(Array.from({ length: 24 }, (_, n) => async () => { x[n] = await korJson('fattigby.ts', [String(n)], `den fattiga byn (slumpföljd ${n})`); }), 4);
    const sum = (l: number[]) => l.reduce((a, b) => a + b, 0), jakt = sum(x.map(q => q.jakt)) / x.length, mat = sum(x.map(q => q.mat)) / x.length, minst = JAKT_FORE.mat - 2 * JAKT_FORE.spridning / Math.sqrt(x.length);
    const T = [true, true, true, true], F = T.map(() => false), text = (q: ReturnType<typeof jaktVal>) => `${q.jakt} jagar, ${q.slakt} slaktar och ${q.annat} skaffar annan mat av ${q.val} val (värdet gånger ${q.utsikt.toFixed(2)})`;
    const ny = jaktVal({}), gav = jaktVal({ turer: T }), tom = jaktVal({ turer: F }), igen = jaktVal({ turer: [...F, ...T] });
    const steg = [0, 1, 2, 4, 8].map(n => jaktVal({ turer: F.concat(F).slice(0, n) }).utsikt), sedan = [0, 6, 24].map(h => jaktVal({ turer: F, sedan: h }).utsikt);
    const vantar = [0, 5, 10, 22, 40, 80].map(vilt => ({ vilt, ...jaktVal({ vilt }) })), manga = vantar.filter(q => q.vilt >= 22);
    const { s, p } = slaktby(0), kort = SIM.turUtsikt(s, 'jakt'); enTur(s, p, false, 1 / 60); const avbruten = SIM.turUtsikt(s, 'jakt');
    const riktiga = [0, 1, 2, 3].map(n => riktigaJakter(n, 2)), alla = riktiga.flatMap(q => q.turer), byten = alla.filter(q => q.gav), tomma = alla.filter(q => !q.gav), kastade = byten.filter(q => q.kast), trang = trangBank(), vagg = vaggFramfor();
    const sjunker = (l: number[]) => l.every((v, i) => !i || v < l[i - 1]!);
    return [
      [`i samma stund: efter fyra tomhänta turer ${text(tom)}; efter fyra med byte ${text(gav)}`, tom.jakt < gav.jakt * 0.8 && tom.annat > gav.annat && tom.jakt > 0],
      [`ju fler turer utan byte desto lägre värde, men aldrig noll: ${steg.map(v => v.toFixed(2)).join(', ')} efter 0, 1, 2, 4 och 8 timmar`, sjunker(steg) && steg.at(-1)! > 0],
      [`ger jakten byte igen stiger värdet från ${tom.utsikt.toFixed(2)} till ${igen.utsikt.toFixed(2)}, och ${igen.jakt} jagar`, igen.utsikt > tom.utsikt && igen.jakt > tom.jakt],
      [`det byn sett bleknar, så att den prövar igen: ${sedan.map(v => v.toFixed(2)).join(', ')} 0, 6 och 24 timmar efter de tomhänta turerna`, sjunker([...sedan].reverse()) && sedan[2]! > 0.9],
      [`en tur som avbryts efter en minut säger nästan inget (${kort.toFixed(3)} mot ${avbruten.toFixed(3)})`, avbruten < kort && avbruten > kort - 0.02],
      [`en by där jakten lyckas jagar som en där värdet inte ändras: ${gav.jakt} och ${ny.jakt} av ${ny.val} val, värdet gånger ${gav.utsikt} och ${ny.utsikt}`, gav.utsikt === 1 && ny.utsikt === 1 && gav.jakt === ny.jakt && gav.jakt > 30],
      [`ju fler djur som väntar på att styckas desto mindre är ett till värt, men aldrig noll: ${vantar.map(q => `${q.utsikt.toFixed(2)} med ${q.vilt}`).join(', ')}`, sjunker(vantar.map(q => q.utsikt)) && vantar.at(-1)!.utsikt > 0],
      [`med tre knivar och minst 22 djur väljs styckningen före jakten: ${manga.map(q => `med ${q.vilt} djur ${text(q)}`).join('; ')}`, manga.every(q => q.slakt > q.jakt)],
      [`i fyra byar där folk jagar med flintspjut i två timmar minns byn hela tiden från turens start till bytet som en tur med byte, och resten som tomhänt (${byten.length} med byte och ${tomma.length} utan, som mest ${Math.max(...riktiga.map(q => q.skiljer)).toFixed(2)} minuter fel)`, riktiga.every(q => q.skiljer < 1 && q.turer.length >= 5)],
      [`värdet sjunker inte av en jakt som gav byte, inte heller när spjutet varit ur handen (${kastade.length} turer på ${kastade.map(q => q.min.toFixed(0)).join(', ')} minuter)`, kastade.length >= 10 && byten.every(q => q.steg >= 0)],
      [`varje jakt som slutar utan byte sänker det (${tomma.map(q => q.steg.toFixed(3)).join(', ')})`, tomma.length >= 3 && tomma.every(q => q.steg < 0)],
      [`är det fullt runt slaktbänken lägger den som hämtar djuren inget där man står (${trang.framme ? 'där låg något' : 'fritt'}), och de slaktas (${trang.slaktat.toFixed(0)} på tre timmar)`, !trang.framme && trang.slaktat >= 5],
      [`en slaktbänk med en vägg där man står ska flyttas (före väggen: ${vagg.fore ? 'ja' : 'nej'}, efter: ${vagg.ska ? 'ja' : 'nej'}), till en plats utan vägg framför`, !vagg.fore && vagg.ska && vagg.fri],
      [`fattiga byar jagar ${jakt.toFixed(0)} minuter på sex timmar i snitt över 24 följder (före steget ${JAKT_FORE.jakt}, och ${JAKT_FORE.plan} när det skrevs): ${x.map(q => q.jakt.toFixed(0)).join(', ')}`, jakt < JAKT_FORE.jakt && jakt < JAKT_FORE.plan],
      [`och maten räcker ${mat.toFixed(2)} dygn i snitt (före steget ${JAKT_FORE.mat}, minst ${minst.toFixed(2)} med slumpen): ${x.map(q => q.mat.toFixed(1)).join(', ')}`, mat >= minst],
    ];
  },
};
