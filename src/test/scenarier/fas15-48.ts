// Scenarier för fas 15, grupp 48: rus och syner (steg 15.6.1–15.6.7).
import * as SIM from '../../sim';
import { START } from '../kor';
import { PAL, PIX } from '../../ikoner';
import { KARTBILDER } from '../../kartbilder';
import { SCENARIER, klockan, kor, medBank, nyInvanare, samlarTur, setFood, styreTimme, tandEld, vidStack } from './hjalp';
import type { Person, State } from '../../sim';
import { laggTill, perSlag, rusGrupp, tomRusgrupp } from '../strid-rus';

// p tar rusmedlet n gånger, från början varje gång (frisk, nykter och med kunskapen kan): svarar med hur ofta hen förgiftades
function prova(s: State, p: Person, id: SIM.RusmedelId, k: string, kan: number, n: number) {
  let gift = 0, syn = 0;
  for (let i = 0; i < n; i++) {
    Object.assign(p, { sjuk: undefined, syn: undefined, health: 1, poisonUntil: undefined, kunskap: kan ? { [(SIM.RUSMEDEL[id] as SIM.Rusmedel).kunskap!]: { v: kan, t: s.now } } : undefined });
    SIM.setAmount(s, 'torrgiftsvamp', k === 'torrgiftsvamp' ? 5 : 0); SIM.setAmount(s, 'giftsvamp', k === 'giftsvamp' ? 5 : 0);
    const r = SIM.taRusmedel(s, p, id);
    if (r?.gift) gift++;
    syn += SIM.synAv(p);
  }
  return { gift: gift / n, syn: syn / n };
}

// det som står i registren och bilderna: alla nycklar och texter, också i radernas funktioner, i det sim.ts och bilderna exporterar
function medOrdet(ord: RegExp, rot: Record<string, unknown>): string[] {
  const fel: string[] = [], sett = new Set<unknown>();
  const ga = (v: unknown, vag: string) => {
    if (typeof v === 'string' || typeof v === 'function') { if (ord.test(typeof v === 'string' ? v : v.toString())) fel.push(vag); return; }
    if (!v || typeof v !== 'object' || sett.has(v) || ArrayBuffer.isView(v)) return;
    sett.add(v);
    for (const [k, w] of v instanceof Map ? [...v].map(([k, w]) => [String(k), w] as const) : Object.entries(v)) { if (ord.test(k)) fel.push(`${vag}.${k}`); ga(w, `${vag}.${k}`); }
  };
  for (const [k, v] of Object.entries(rot)) if (typeof v !== 'function') { if (ord.test(k)) fel.push(k); ga(v, k); }
  return fel;
}

SCENARIER.giftsvamp = {
  text: 'Steg 16.3.466 (15.6.1, 16.1.89): två sorters svamp. Giftsvampen växer bland matsvampen. Den som känner igen den tar med den när byn vill ha ett rusmedel och låter den annars stå, och den som inte gör det får med den av misstag. Rå förgiftar den, och ingen tar den som rus. Torkad på torkställningen berusar den, och den som lärt sig torka den förgiftas sällan. Ett sparat spel med flugsvampar får lika många giftsvampar med samma ägare',
  kor: () => {
    const s = SIM.createState(6, START);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const vaxer = (b: State) => { let n = 0; for (let i = 0; i < SIM.W * SIM.H; i++) if (SIM.vaxerAt(b, 'giftsvamp', i) > 0) n++; return n; };
    const vid = (ai: number) => { const b = SIM.createState(6, START); b.kal = SIM.nyKalender(b.now, ai); return b; };
    const host = vid(SIM.HOST), rutor = vaxer(host), rutorIs = vaxer(vid(SIM.ISTID));
    // rundan: samlaren börjar på en ruta där giftsvampen står och plockar en kort stund, åtta gånger på var sin ruta. kan = hen känner igen den
    klockan(host); setFood(host, 400); tandEld(host); for (const k of SIM.tandSlag()) SIM.setAmount(host, k, 400);
    const falt: { x: number; y: number }[] = [], samlare = SIM.living(host).find(q => q.id === p.id)!, N = 8;
    for (let y = 0; y < SIM.H; y++) for (let x = 0; x < SIM.W; x++) if (falt.length < N && SIM.sakerPaMarken(host, 'samla', x, y).some(q => q.k === 'giftsvamp' && q.n > 0)) falt.push({ x: x + 0.5, y: y + 0.5 });
    const plocka = (kan: boolean, torr: number, extra: Partial<SIM.Task> = {}) => {
      SIM.setAmount(host, 'giftsvamp', 0); SIM.setAmount(host, 'torrgiftsvamp', torr);
      samlare.skill.samla = 0; samlare.pot.intelligens = kan ? 20 : 1; samlare.kunskap = kan ? { svamp: { v: 1, t: host.now } } : undefined;
      const med: Record<string, number> = {};
      for (const at of falt) for (const [k, n] of Object.entries(samlarTur(host, p.id, extra, 8, at).med)) med[k] = (med[k] ?? 0) + n;
      return { giftsvamp: med.giftsvamp ?? 0, gomd: med.svampgift ?? 0, svamp: med.svamp ?? 0, slag: Object.keys(med).filter(k => med[k]! > 0) };
    };
    const kanner = plocka(true, 0), nog = plocka(true, 20), okand = plocka(false, 0), tur = plocka(true, 0, { hamtar: 'giftsvamp' });
    // rå, bland maten: den som äter av svampen förgiftas
    const g = SIM.createState(6, START), at = SIM.living(g)[0]!;
    for (const k of SIM.SAK_LIST) if (SIM.isFood(k)) SIM.setAmount(g, k, 0);
    SIM.setAmount(g, 'svamp', 12); SIM.setAmount(g, 'svampgift', 10);
    for (let i = 0; i < 50 && !g.stat?.forgiftad; i++) SIM.eatPoison(g, at);
    const raGift = at.sjuk?.k;
    const okunnig = prova(s, p, 'giftsvamp', 'torrgiftsvamp', 0, 60), kunnig = prova(s, p, 'giftsvamp', 'torrgiftsvamp', 1, 60);
    // den som förgiftas lär sig
    Object.assign(p, { sjuk: undefined, syn: undefined, kunskap: undefined }); SIM.setAmount(s, 'torrgiftsvamp', 40);
    for (let i = 0; i < 40 && SIM.kn(p, 'giftsvamp') === 0; i++) { Object.assign(p, { sjuk: undefined, syn: undefined }); SIM.taRusmedel(s, p, 'giftsvamp'); }
    const larde = SIM.kn(p, 'giftsvamp');
    // ingen tar den råa som rus (steg 16.1.89), varken den som kan eller den som inte kan
    SIM.setAmount(s, 'torrgiftsvamp', 0); SIM.setAmount(s, 'giftsvamp', 5);
    Object.assign(p, { kunskap: undefined, syn: undefined }); const okunnigRa = SIM.rusmedelFor(s, p, 'giftsvamp');
    Object.assign(p, { kunskap: { giftsvamp: { v: 1, t: s.now } } }); const kunnigRa = SIM.rusmedelFor(s, p, 'giftsvamp');
    Object.assign(p, { syn: 1 }); const faktor = SIM.rusFaktor(p);
    // ett sparat spel från förut: flugsvampen har en egen sak, kunskap och ett eget lager i skogen framför bolmörtens
    const f = SIM.createState(6, START), a = SIM.living(f).find(q => SIM.ageOf(q, f.now) >= SIM.ALDER.vuxen)!;
    SIM.setAmount(f, 'giftsvamp', 0); SIM.setAmount(f, 'torrgiftsvamp', 0);
    SIM.put(f, 'giftsvamp', 4, { [a.id]: 3 }); SIM.put(f, 'torrgiftsvamp', 6, { [a.id]: 2 });
    a.kunskap = { giftsvamp: { v: 0.6, t: f.now } }; (a.ber ??= {}).giftsvamp = { v: 0.1, t: f.now };
    a.task = { act: 'samla', phase: 'back', tx: a.x, ty: a.y, until: f.now, carry: 0, why: '', items: { svamp: 2, doltmatt: 1 } } as SIM.Task;
    const ruta = 40 * SIM.W + 40; SIM.takenOf(f).bolmort![ruta] = 1; SIM.takenOf(f).giftsvamp![ruta + 1] = 1;
    const txt = SIM.serialize(f).replace(/giftsvamp/g, 'flugsvamp').replace(/doltmatt/g, 'giftsvamp');
    const gammal = JSON.parse(txt) as State, n = SIM.W * SIM.H, plats = SIM.UTTAG_IDS.indexOf('bolmort') * n, bin = SIM.fyndBin(gammal);
    gammal.v = 91; gammal.fynd = btoa(bin.slice(0, plats) + '\xff'.repeat(n) + bin.slice(plats));
    const ny = SIM.migrate(gammal), na = ny.people.find(q => q.id === a.id)!, agda = (k: string) => (ny.stackar ?? []).filter(q => q.k === k).reduce((m, q) => m + (q.ag?.[a.id] ?? 0), 0);
    const kvarOrd = JSON.stringify(ny).match(/flugsvamp/gi)?.length ?? 0;
    const tagna = [SIM.takenOf(ny).bolmort![ruta], SIM.takenOf(ny).bolmort!.reduce((m, v) => m + v, 0), SIM.takenOf(ny).giftsvamp![ruta + 1]];
    // (uppgraderingarna räknas inte: de säger vad som ändrades i gamla sparade byar, och där hette den så)
    const ordet = medOrdet(/flugsvamp/i, { ...SIM, UPPGRADERINGAR: undefined, PIX, PAL, KARTBILDER });
    return [
      [`giftsvampen växer på hösten (${rutor} rutor) men inte i istiden (${rutorIs})`, rutor > 20 && rutorIs === 0],
      [`den som känner igen giftsvampen tar med den när byn vill ha den (${kanner.giftsvamp} på ${falt.length} turer, ${kanner.gomd} gömda bland svampen)`, falt.length === N && kanner.giftsvamp >= N - 1 && kanner.gomd <= 1],
      [`har byn nog lämnas den (${nog.giftsvamp} tagna, ${nog.gomd} av misstag)`, nog.giftsvamp === 0 && nog.gomd <= 1],
      [`den som inte känner igen den får med den bland svampen (${okand.gomd} gömda bland ${okand.svamp} svampar, ${okand.giftsvamp} kända och tagna)`, okand.gomd >= N / 2 && okand.gomd > okand.giftsvamp && okand.svamp >= okand.gomd],
      [`den som gått ut efter giftsvampen tar den och inget annat (${tur.giftsvamp} på ${falt.length} turer, slagen ${tur.slag.join(', ')})`, tur.giftsvamp >= N - 1 && tur.slag.join() === 'giftsvamp'],
      [`rå bland maten förgiftar den (${raGift ?? 'ingen sjuk'})`, raGift === 'svampforgiftning'],
      ['giftsvampen torkas på torkställningen', SIM.TORKAS.some(r => r.ra === 'giftsvamp' && r.blir === 'torrgiftsvamp')],
      [`torkad berusar den (ruset ${SIM.kortTal(okunnig.syn)}) och förgiftar den okunnige ibland (${SIM.kortTal(okunnig.gift * 100)} %)`, okunnig.syn > 0.3 && okunnig.gift > 0.1],
      [`den som kan förgiftas sällan (${SIM.kortTal(kunnig.gift * 100)} %)`, kunnig.gift < 0.1],
      [`den förgiftade lär sig (kunskapen ${SIM.kortTal(larde)})`, larde > 0],
      [`ingen tar den råa som rus (den okunnige: ${okunnigRa ?? 'inget'}, den som kan: ${kunnigRa ?? 'inget'})`, okunnigRa === undefined && kunnigRa === undefined],
      [`ruset sänker förmågorna (${SIM.kortTal(faktor)})`, faktor < 0.8],
      [`ett sparat spel får lika många giftsvampar med samma ägare (${SIM.amountOf(ny, 'giftsvamp')} råa, ägaren ${agda('giftsvamp')}, och ${SIM.amountOf(ny, 'torrgiftsvamp')} torkade, ägaren ${agda('torrgiftsvamp')})`, SIM.amountOf(ny, 'giftsvamp') === 4 && agda('giftsvamp') === 3 && SIM.amountOf(ny, 'torrgiftsvamp') === 6 && agda('torrgiftsvamp') === 2],
      [`kunskapen (${na.kunskap?.giftsvamp?.v}) och beroendet (${na.ber?.giftsvamp?.v}) följer med, den gömda i bördan är fortfarande gömd (${na.task?.items?.svampgift ?? 0}), och ordet finns inte kvar (${kvarOrd})`, na.kunskap?.giftsvamp?.v === 0.6 && na.ber?.giftsvamp?.v === 0.1 && na.task?.items?.svampgift === 1 && !na.task?.items?.giftsvamp && kvarOrd === 0],
      [`det som plockats i skogen ligger kvar på sina rutor (bolmörten ${tagna[0]} av ${tagna[1]}, giftsvampen ${tagna[2]})`, tagna[0] === 1 && tagna[1] === 1 && tagna[2] === 1],
      [`ordet flugsvamp finns inte i registren eller bilderna (${ordet.slice(0, 5).join(', ') || 'inget'})`, !ordet.length],
    ];
  },
};

SCENARIER.bolmort = {
  text: 'Steg 15.6.2: bolmörten växer på öppen mark nära husen på sommaren, samlas eller odlas i krukan, och fröna kokas i örtköket till en dryck i en lerkruka eller läggs i ölet. Den ger kraftiga syner och är farlig i för stor mängd. Ölet ger bolmörtens syner och tecken (steg 16.1.86)',
  kor: () => {
    const s = SIM.createState(6, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const sommar = SIM.cloneState(s); for (let i = 0; i < 40 && SIM.ageIndex(sommar) !== SIM.SOMMAR; i++) sommar.now += SIM.DAY;
    let nara = 0, langt = 0;
    for (let i = 0; i < SIM.W * SIM.H; i++) if (SIM.vaxerAt(sommar, 'bolmort', i) > 0) { if (SIM.utanforByn(sommar, i % SIM.W, Math.floor(i / SIM.W)) <= SIM.FANGST.bolmortR) nara++; else langt++; }
    // kokningen i örtköket: utan en liten lerkruka ingen dryck, med en hamnar drycken i den
    const koka = () => { SIM.setAmount(s, 'bolmort', 4); const sack = SIM.addTool(s, 'vattensack', p); sack.hos = undefined; SIM.fyllVatska(s, 'vatten', 5, sack); SIM.KLAR_FOR.koka_bolmort!(s, p, { act: 'koka_bolmort', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' }, 0); };
    koka(); const utan = SIM.vatskaAv(s, 'bolmortsdryck');
    const k = SIM.addTool(s, 'lerkruka_liten', p); k.hos = undefined; koka();
    const med = k.inne?.v === 'bolmortsdryck' ? k.inne.n : 0, kvar = SIM.amountOf(s, 'bolmort');
    // en dos ger kraftiga syner, och den andra på en gång förgiftar oftare
    const dos = (n: number) => { let gift = 0; for (let i = 0; i < 40; i++) { Object.assign(p, { sjuk: undefined, syn: undefined, health: 1 }); for (let j = 0; j < n; j++) { SIM.fyllVatska(s, 'bolmortsdryck', 1, k); const r = SIM.taRusmedel(s, p, 'bolmort'); if (j === n - 1 && r?.gift) gift++; } } return gift / 40; };
    const en = dos(1), syn1 = SIM.synAv(p), tva = dos(2);
    // ölet med bolmört ger syner utöver ruset
    Object.assign(p, { syn: undefined, rus: undefined }); const kar = SIM.addTool(s, 'lerkruka_stor', p); kar.hos = undefined; SIM.fyllVatska(s, 'bolmortsol', 2, kar);
    SIM.drickAlkohol(s, p, 'bolmortsol');
    const synK = p.synK, olRus = SIM.rusAv(p), olSyn = SIM.synAv(p);
    // synerna i ölet är bolmörtens (steg 16.1.86): upplevelsen gäller bolmört och tecknen är bolmortsyn, aldrig svampsyn
    const sv0 = s.stat?.tecken_svampsyn ?? 0, bo0 = s.stat?.tecken_bolmortsyn ?? 0; let synBolmort = 0, synAnnat = 0;
    for (let i = 0; i < 40; i++) {
      Object.assign(p, { syn: undefined, synK: undefined, rus: undefined, upp: [], sjuk: undefined, health: 1 }); SIM.fyllVatska(s, 'bolmortsol', 1, kar); SIM.drickAlkohol(s, p, 'bolmortsol');
      let h = 0; while (p.syn && h < 48) { SIM.synerSteg(s, 600); h += 1 / 6; }
      for (const u of p.upp ?? []) if (u.k === 'syn') { if (u.om === 'bolmört') synBolmort++; else synAnnat++; }
    }
    const svamp = (s.stat?.tecken_svampsyn ?? 0) - sv0, bolm = (s.stat?.tecken_bolmortsyn ?? 0) - bo0;
    return [
      [`bolmörten växer nära byn på sommaren (${nara} rutor) och inte långt bort (${langt})`, nara > 5 && langt === 0],
      [`den odlas i krukan som röllekan`, (SIM.GRODOR as Record<string, SIM.GrodaDef>).bolmort?.plats === 'kruka'],
      [`den kokas i örtköket (${SIM.STATIONER.ortkok.gor.includes('koka_bolmort') ? 'ja' : 'nej'})`, SIM.STATIONER.ortkok.gor.includes('koka_bolmort')],
      [`utan en ledig liten lerkruka blir ingen dryck (${utan}), med en hamnar drycken i den (${med}) och två bolmörter går åt (${kvar} kvar av 4)`, utan === 0 && med === 1 && kvar === 2],
      [`en dos ger kraftiga syner (${SIM.kortTal(syn1)}) och förgiftar sällan (${SIM.kortTal(en * 100)} %)`, syn1 >= 0.8 && en < 0.15],
      [`två doser på en gång förgiftar oftare (${SIM.kortTal(tva * 100)} %)`, tva > en + 0.2],
      [`bolmörtsölet bryggs i karet och ger både rus och syner (rus ${SIM.kortTal(olRus)}, syner ${SIM.kortTal(olSyn)})`, !!SIM.BRYGD.bolmortsol && olRus > 0 && olSyn > 0],
      [`synerna i ölet är bolmörtens (${synK ?? 'ingen'}): ${synBolmort} syner om bolmört och ${synAnnat} andra, ${bolm} tecken bolmortsyn och ${svamp} svampsyn`, synK === 'bolmort' && synBolmort > 0 && synAnnat === 0 && bolm > 0 && svamp === 0],
    ];
  },
};

SCENARIER.rusdos = {
  text: 'Steg 16.1.85: varje dos av ett rusmedel räknas en gång, och loggen säger vem som tog byns första giftsvamp. En andra dos räknas som 2 och ger ingen ny loggrad',
  kor: () => {
    const s = SIM.createState(6, START), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    if (s.stat) { delete s.stat.rus_giftsvamp; delete s.stat.rusForsta_giftsvamp; }
    const rader = () => s.log.filter(l => /tog byns första giftsvamp/.test(l.text)).length;
    const ta = () => { Object.assign(p, { sjuk: undefined, syn: undefined, health: 1, kunskap: { giftsvamp: { v: 1, t: s.now } } }); SIM.setAmount(s, 'torrgiftsvamp', 1); SIM.taRusmedel(s, p, 'giftsvamp'); };
    const r0 = rader(); ta(); const n1 = s.stat?.rus_giftsvamp ?? 0, r1 = rader() - r0; ta(); const n2 = s.stat?.rus_giftsvamp ?? 0, r2 = rader() - r0;
    return [
      [`en dos räknas en gång (${n1})`, n1 === 1],
      [`loggen säger vem som tog byns första giftsvamp (${r1} rad)`, r1 === 1],
      [`en andra dos ger 2 (${n2}) och ingen ny loggrad (${r2})`, n2 === 2 && r2 === 1],
    ];
  },
};

SCENARIER.bolmortsol = {
  text: 'Steg 16.1.87: bolmörten i ölet gör samma sak som bolmörtsdrycken. Den som dricker tre bolmörtsöl i rad kan förgiftas, den som setts dricka det döms där lagen Förbud mot rus gäller, och ett barn i en by med öl och vatten dricker vatten mot törsten',
  kor: () => {
    const t = SIM.createState(11, START);
    klockan(t, 11);
    for (const [x, a] of [['m', 33], ['k', 29], ['m', 26], ['k', 31]] as const) nyInvanare(t, x, a);
    const vuxna = SIM.living(t).filter(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen), [l, dr] = vuxna;
    (l!.tek ??= {}).ledarskap = 1;
    for (const q of vuxna) if (q !== l) SIM.getRel(t, l!, q).op = 40;
    styreTimme(t);
    const kar = SIM.addTool(t, 'lerkruka_stor', dr!); kar.hos = undefined;
    // tre öl i rad, 40 gånger: giftet, humöret och räkningen
    const g0 = t.stat?.rusGift_bolmortsdryck ?? 0, n0 = t.stat?.rus_bolmort ?? 0; let humor = 0;
    for (let i = 0; i < 40; i++) {
      Object.assign(dr!, { syn: undefined, synK: undefined, rus: undefined, sjuk: undefined, health: 1, thoughts: [] });
      for (let j = 0; j < 3; j++) { SIM.fyllVatska(t, 'bolmortsol', 1, kar); SIM.drickAlkohol(t, dr!, 'bolmortsol'); }
      if (dr!.thoughts.some(q => q.k === 'synGlad' || q.k === 'synRadd')) humor++;
    }
    const gift = (t.stat?.rusGift_bolmortsdryck ?? 0) - g0, doser = (t.stat?.rus_bolmort ?? 0) - n0;
    // den som setts dricka det döms när lagen gäller
    Object.assign(dr!, { syn: undefined, rus: undefined, sjuk: undefined, health: 1 });
    let forsok = 0;
    for (; forsok < 10 && !(t.stat?.straff ?? 0); forsok++) {
      t.now += SIM.DAY; klockan(t, 11);
      t.styre!.lagar = [{ id: 'rusforbud', t: t.now - SIM.DAY, straff: 1, av: l!.id, om: '' } as never];
      for (const q of vuxna) { q.x = l!.x + 1; q.y = l!.y; }
      Object.assign(dr!, { syn: undefined, rus: undefined, sjuk: undefined, health: 1 });
      SIM.fyllVatska(t, 'bolmortsol', 1, kar); SIM.drickAlkohol(t, dr!, 'bolmortsol');
      klockan(t, SIM.STR.timme); styreTimme(t);
    }
    const domd = (t.stat?.straff ?? 0) > 0 && (t.styre?.ratt ?? []).some(r => r.om === dr!.id && r.b.h === 'rus');
    // barnet: öl och vatten i byn, och barnet tycker om ölets smak
    const b = SIM.createState(6, START), barn = nyInvanare(b, 'k', 8);
    const bk = SIM.addTool(b, 'lerkruka_stor', barn); bk.hos = undefined; SIM.fyllVatska(b, 'ol', 3, bk);
    const vk = SIM.addTool(b, 'lerkruka_mellan', barn); vk.hos = undefined; SIM.fyllVatska(b, 'vatten', 3, vk); // vattnet dricks ur en lerkruka
    (barn.smak ??= {})['m:ol'] = 1;
    const vuxen = SIM.living(b).find(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen)!; (vuxen.smak ??= {})['m:ol'] = 1;
    const barnetsDryck = SIM.dryckFor(b, barn), vuxnasDryck = SIM.dryckFor(b, vuxen);
    return [
      [`tre bolmörtsöl i rad kan förgifta (${gift} av 40), och varje öl är en dos bolmört (${doser})`, gift > 0 && doser === 120],
      [`ölet ger det starka humöret (${humor} av 40)`, humor === 40],
      [`den som setts dricka det döms där lagen gäller (efter ${forsok} dygn)`, domd],
      [`ett barn som tycker om öl dricker ${barnetsDryck ?? 'inget'} mot törsten, en vuxen ${vuxnasDryck ?? 'inget'}`, barnetsDryck === 'vatten' && vuxnasDryck === 'ol'],
    ];
  },
};

SCENARIER.torrsvamprus = {
  text: 'Steg 16.1.89: rusmedlet är den torkade giftsvampen. En by med giftsvamp och torkställning har efter några dygn torkad svamp i förrådet, och den som tar den får syner; den råa tas inte som rus',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s); tandEld(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const t = medBank(s, 'tork');
    const hang = () => (t.tork ?? []).filter(q => q.k === 'giftsvamp').reduce((a, q) => a + q.n, 0);
    // svampen hängs upp och tas ner torkad
    SIM.setAmount(s, 'giftsvamp', 6); vidStack(s, p, 'giftsvamp'); SIM.torka(s, p, 1);
    const upp = hang();
    s.now += (SIM.TORK.dygn + 0.5) * SIM.DAY; SIM.touch(s); SIM.torka(s, p, 1);
    const torr = SIM.amountOf(s, 'torrgiftsvamp');
    // några kvällar i byn: de som tar rusmedlet tar den torkade, och synerna kommer; den råa ligger kvar
    SIM.setAmount(s, 'giftsvamp', 10); SIM.setAmount(s, 'torrgiftsvamp', 20);
    const rus0 = s.stat?.rus_giftsvamp ?? 0, syn0 = s.stat?.synSedd ?? 0;
    let raTagen = 0;
    kor(s, 24 * 8, b => { const r = SIM.amountOf(b, 'giftsvamp'); if (r < 10) { raTagen += 10 - r; SIM.setAmount(b, 'giftsvamp', 10); } });
    const rus = (s.stat?.rus_giftsvamp ?? 0) - rus0, syn = (s.stat?.synSedd ?? 0) - syn0;
    return [
      [`giftsvampen hängs på torkställningen (${upp}) och tas ner torkad (${torr})`, upp > 0 && torr > 0],
      [`på åtta dygn tar byn den torkade svampen (${rus} doser), och synerna kommer (${syn})`, rus > 0 && syn > 0],
      [`den råa svampen tas inte som rus (den råa minskade med ${raTagen}, doserna ur den torkade)`, SIM.rusmedelFor(s, p, 'giftsvamp') !== 'giftsvamp'],
    ];
  },
};

SCENARIER.rusval = {
  text: 'Steg 16.1.92: den som har både giftsvamp och bolmört väljer det hen helst vill ha: synerna, smaken och beroendet av just det. Den beroende av bolmört tar bolmörtsdrycken; en utan beroende tar ibland det ena och ibland det andra',
  kor: () => {
    const s = SIM.createState(6, START); s.now = new Date(s.now).setHours(21, 0, 0, 0);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), ber = vuxna[0]!, fri = vuxna[1]!;
    const kruka = SIM.addTool(s, 'lerkruka_liten', ber); kruka.hos = undefined;
    const fyll = () => { SIM.setAmount(s, 'torrgiftsvamp', 5); SIM.fyllVatska(s, 'bolmortsdryck', 1, kruka); };
    ber.ber = { bolmort: { v: 0.8, t: s.now } };
    fyll(); const berVal = SIM.rusmedelVal(s, ber, true);
    // den utan beroende: 60 kvällar, och ruset blir glatt eller skrämmande, så smaken ändras
    const tog: Record<string, number> = { giftsvamp: 0, bolmort: 0 };
    for (let i = 0; i < 60; i++) {
      Object.assign(fri, { syn: undefined, sjuk: undefined, health: 1, ber: undefined, poisonUntil: undefined, kunskap: { giftsvamp: { v: 1, t: s.now } } }); fyll();
      const id = SIM.rusmedelVal(s, fri, true); if (!id) continue;
      tog[id]++; SIM.taRusmedel(s, fri, id);
    }
    // smaken väger: med avsmak för bolmörten tar man giftsvampen
    Object.assign(fri, { smak: { 'm:bolmortsdryck': -1 }, ber: undefined }); fyll(); const avsmak = SIM.rusmedelVal(s, fri, true);
    return [
      [`den beroende av bolmört tar bolmörtsdrycken (${berVal ?? 'inget'})`, berVal === 'bolmort'],
      [`en utan beroende tar ibland det ena och ibland det andra (giftsvamp ${tog.giftsvamp}, bolmört ${tog.bolmort} av 60)`, tog.giftsvamp > 0 && tog.bolmort > 0],
      [`med avsmak för bolmörten tar man giftsvampen (${avsmak ?? 'inget'})`, avsmak === 'giftsvamp'],
    ];
  },
};

SCENARIER.bolmortol = {
  text: 'Steg 16.1.93: en by som brygger öl vill ha bolmörtsöl och samlar bolmört till det, också utan örtkök. Målet för bolmörtsölet frågar efter tekniken öl, och bolmörtens mål gäller för den som kan örtköket eller ölet',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    for (const q of SIM.living(s)) if (q.tek) { delete q.tek.ortkok; delete q.tek.ol; }
    const utan = SIM.MATERIALMAL.bolmortsol.min(s);
    p.tek = { ...(p.tek ?? {}), bryggkar: 1, ol: 1 };
    const kan = SIM.living(s).some(q => SIM.knows(q, 'ortkok'));
    const olMal = SIM.MATERIALMAL.bolmortsol.min(s), bolmortMal = SIM.MATERIALMAL.bolmort.min(s), dryckMal = SIM.MATERIALMAL.bolmortsdryck.min(s);
    const kar = { id: 997, k: 'bryggkar', x: 3, y: 3, kvar: 0 } as SIM.Station; s.stationer = [...(s.stationer ?? []), kar];
    SIM.setAmount(s, 'malt', 4); SIM.setAmount(s, 'rolleka', 0); SIM.setAmount(s, 'bolmort', 0);
    const utanBolmort = SIM.bryggVal(s, p, { utanVatten: true });
    SIM.setAmount(s, 'bolmort', 1);
    const med = SIM.bryggVal(s, p, { utanVatten: true });
    return [
      [`utan ölet vill byn inget bolmörtsöl (${utan})`, utan === 0],
      [`med ölet men utan örtkök (${kan ? 'någon kan örtköket' : 'ingen kan örtköket'}) har bolmörtsölet ett mål (${olMal}) och bolmörten ett (${bolmortMal}), men inte drycken (${dryckMal})`, !kan && olMal > 0 && bolmortMal > 0 && dryckMal === 0],
      [`utan bolmört bryggs inget bolmörtsöl (${utanBolmort?.v ?? 'inget'}), med bolmörten bryggs det (${med?.act ?? 'inget'} ${med?.v ?? ''})`, utanBolmort?.v !== 'bolmortsol' && med?.act === 'brygga' && med.v === 'bolmortsol'],
    ];
  },
};

SCENARIER.rusigen = {
  text: 'Steg 16.1.88: den som har stark lust till rus kan ta en dos till medan ruset sitter i, och då kan förgiftningen av för stor mängd hända i byn. Ruset man har gör lusten mindre; en beroende tar ibland en andra dos på kvällen och några förgiftas, en utan beroende tar sällan en andra',
  kor: () => {
    const b = SIM.createState(6, START); b.now = new Date(b.now).setHours(21, 0, 0, 0);
    const kruka = SIM.addTool(b, 'lerkruka_liten', SIM.living(b)[0]!); kruka.hos = undefined;
    const kvall = (q: SIM.Person, syn: number | undefined) => {
      Object.assign(q, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, syn, synK: syn ? 'bolmort' : undefined, sjuk: undefined, health: 1 });
      if (q.ber?.bolmort) q.ber.bolmort.t = b.now;
      for (const o of SIM.living(b)) o.task = undefined; // ingen annan berättar just nu
      const vakten = SIM.living(b).filter(o => o !== q && SIM.ageOf(o, b.now) >= SIM.ALDER.vuxen).pop(); // en annan håller vakt: annars väger byns behov av en vakt tyngre än lusten (steg 16.3.317)
      if (vakten) vakten.task = { act: 'vakt', phase: 'do', tx: vakten.x, ty: vakten.y, until: b.now + SIM.HOUR, carry: 0, why: '' };
      SIM.fyllVatska(b, 'bolmortsdryck', 1, kruka); SIM.chooseTask(b, q);
      return (q.task as SIM.Task | undefined)?.act;
    };
    // två vuxna som inte håller vakt i natt: den ena beroende av bolmört, den andra inte
    const vuxna = SIM.living(b).filter(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen && kvall(q, undefined) !== 'vakt'), ber = vuxna[0]!, nykter = vuxna[1]!;
    ber.ber = { bolmort: { v: 1, t: b.now } };
    const forsta = SIM.RUSMEDEL.bolmort.syn, N = 1500, andra: Record<number, number> = { [ber.id]: 0, [nykter.id]: 0 };
    for (let i = 0; i < N; i++) for (const q of [ber, nykter]) if (kvall(q, forsta) === 'rusa') andra[q.id]++;
    const vikt = (q: SIM.Person, syn: number | undefined) => { q.syn = syn; return SIM.rusmedelVikt(b, q); };
    const utan = vikt(nykter, undefined), med = vikt(nykter, forsta), berMed = vikt(ber, forsta);
    // förgiftningen: en andra dos ovanpå ruset förgiftar oftare än den första
    const gift = (syn: number | undefined) => { let n = 0; for (let i = 0; i < 400; i++) { Object.assign(ber, { syn, synK: syn ? 'bolmort' : undefined, sjuk: undefined, health: 1 }); SIM.fyllVatska(b, 'bolmortsdryck', 1, kruka); if (SIM.taRusmedel(b, ber, 'bolmort')?.gift) n++; } return n; };
    const giftForsta = gift(undefined), giftAndra = gift(forsta);
    return [
      [`ruset gör lusten mindre (${SIM.kortTal(utan * 1000)} utan rus mot ${SIM.kortTal(med * 1000)} i ruset), och den beroende väger upp det (${SIM.kortTal(berMed * 1000)})`, med < utan && med > 0 && berMed > med],
      [`den beroende tar ibland en andra dos (${andra[ber.id]} av ${N} kvällar)`, andra[ber.id] > 0],
      [`den utan beroende tar sällan en andra dos (${andra[nykter.id]} av ${N})`, andra[nykter.id] < andra[ber.id]],
      [`den andra dosen förgiftar oftare (${giftAndra} av 400 mot ${giftForsta} av 400 för den första)`, giftAndra > giftForsta],
    ];
  },
};

SCENARIER.syner = {
  text: 'Steg 15.6.3: synernas rus. Den som tagit torkad giftsvamp får oftare en andeupplevelse eller ett tecken, humöret blir starkt åt ena eller andra hållet, och hen arbetar sämre tills ruset gått över. Synen minns som en stor händelse, och på kvällen tar den som vill ett rusmedel vid elden',
  kor: () => {
    const s = SIM.createState(6, START);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!;
    const fore = SIM.handighet(p);
    // 40 gånger: ta en dos och låt timmarna gå tills ruset gått över; räkna synerna, mot lika många nyktra timmar
    let syner = 0, tecken = 0, glad = 0, radd = 0, langst = 0;
    for (let i = 0; i < 40; i++) {
      Object.assign(p, { sjuk: undefined, syn: undefined, health: 1, upp: [], kunskap: { giftsvamp: { v: 1, t: s.now } }, thoughts: [] });
      SIM.setAmount(s, 'torrgiftsvamp', 1); SIM.taRusmedel(s, p, 'giftsvamp');
      const t0 = (s.stat?.synSedd ?? 0), tk0 = s.stat?.tecken_svampsyn ?? 0;
      let h = 0; while (p.syn && h < 48) { SIM.synerSteg(s, 600); h += 1 / 6; }
      langst = Math.max(langst, h);
      syner += (s.stat?.synSedd ?? 0) - t0; tecken += (s.stat?.tecken_svampsyn ?? 0) - tk0;
    }
    const minns = (p.upp ?? []).filter(u => u.k === 'syn').length;
    Object.assign(p, { syn: 1 }); const under = SIM.handighet(p); Object.assign(p, { syn: undefined }); const efter = SIM.handighet(p);
    // humöret: tankarna åt båda hållen
    const tankar: string[] = [];
    for (let i = 0; i < 30; i++) { Object.assign(p, { syn: undefined, thoughts: [], sjuk: undefined }); SIM.setAmount(s, 'torrgiftsvamp', 1); SIM.taRusmedel(s, p, 'giftsvamp'); for (const t of p.thoughts) if (t.k === 'synGlad' || t.k === 'synRadd') tankar.push(t.k); }
    glad = tankar.filter(k => k === 'synGlad').length; radd = tankar.filter(k => k === 'synRadd').length;
    // kvällen: byn har torkad giftsvamp, och någon tar den vid elden
    const b = SIM.createState(6, START); SIM.setAmount(b, 'torrgiftsvamp', 30); b.now = new Date(b.now).setHours(21, 0, 0, 0); Object.assign(b.fire, { lit: true, fuel: 4, ring: true });
    let tog = 0;
    for (let i = 0; i < 60 && !tog; i++) { for (const q of SIM.living(b)) { if (SIM.ageOf(q, b.now) < SIM.ALDER.vuxen) continue; Object.assign(q, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, syn: undefined }); q.task = undefined; q.x = SIM.eldPlats(b).x + 1; q.y = SIM.eldPlats(b).y + 1; SIM.chooseTask(b, q); if ((q.task as SIM.Task | undefined)?.act === 'rusa') tog++; } }
    for (let i = 0; i < 12; i++) SIM.step(b, SIM.BEAT);
    const togs = b.stat?.rus_giftsvamp ?? 0;
    return [
      [`ruset ger syner: ${syner} på 40 doser, ${tecken} av dem tecken`, syner >= 15 && tecken >= 3],
      [`synen minns som en upplevelse (${minns})`, minns >= 1 && !!(SIM.UPPLEVELSER as Record<string, { tung?: boolean }>).syn?.tung],
      [`humöret blir starkt åt båda hållen (${glad} glada, ${radd} skrämmande)`, glad > 0 && radd > 0],
      [`hen arbetar sämre i ruset (händigheten ${SIM.kortTal(under)} mot ${SIM.kortTal(efter)}) och ruset går över (efter ${SIM.kortTal(langst)} timmar)`, under < efter * 0.8 && Math.abs(efter - fore) < 1e-9 && langst < 12],
      [`på kvällen tar någon ett rusmedel vid elden (${tog} valde det, ${togs} tog det)`, tog > 0 && togs > 0],
    ];
  },
};

SCENARIER.beroende = {
  text: 'Steg 15.6.7: beroendet och abstinensen. Den som dricker varje kväll i flera dygn blir beroende och mår sämre utan (abstinensen: en tanke, sämre förmågor och större lust), och den som tar svamp någon gång blir det inte. Hur lätt man blir beroende står på rusmedlets rad i BEROENDE',
  kor: () => {
    const s = SIM.createState(6, START);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!, q = vuxna[1]!;
    const kar = SIM.addTool(s, 'lerkruka_stor', p); kar.hos = undefined;
    const timmar = (n: number) => { for (let i = 0; i < n; i++) { s.now += SIM.HOUR; SIM.beroendeSteg(s, 3600); } };
    // p dricker två krus vin varje kväll i sex dygn; q tar torkad giftsvamp var tredje dygn
    for (let d = 0; d < 6; d++) {
      for (let i = 0; i < 2; i++) { SIM.fyllVatska(s, 'vin', 1, kar); SIM.drickAlkohol(s, p, 'vin'); }
      if (d % 3 === 0) { SIM.setAmount(s, 'torrgiftsvamp', 1); Object.assign(q, { kunskap: { giftsvamp: { v: 1, t: s.now } }, sjuk: undefined }); SIM.taRusmedel(s, q, 'giftsvamp'); }
      if (d < 5) timmar(24);
      p.rus = undefined; p.bak = undefined;
    }
    const berP = p.ber?.alkohol?.v ?? 0, berQ = q.ber?.giftsvamp?.v ?? 0, arP = SIM.arBeroende(p, 'alkohol'), arQ = SIM.arBeroende(q);
    const lustMed = SIM.rusLust(s, p), faktorFore = SIM.rusFaktor(p);
    // två dygn utan
    timmar(48);
    const abst = !!p.abst, tanke = p.thoughts.some(t => t.k === 'abstinens'), faktorUtan = SIM.rusFaktor(p);
    // ett krus till: abstinensen går över
    SIM.fyllVatska(s, 'vin', 1, kar); SIM.drickAlkohol(s, p, 'vin'); const efter = !p.abst;
    // länge utan: beroendet går över till slut
    p.rus = undefined; timmar(24 * 10); const kvar = SIM.arBeroende(p);
    return [
      [`raderna: alkoholen och bolmörten ger lätt beroende, giftsvampen knappt (${Object.entries(SIM.BEROENDE).map(([k, r]) => `${k} ${r.latt}`).join(', ')})`, SIM.BEROENDE.alkohol.latt > 10 * SIM.BEROENDE.giftsvamp.latt && SIM.BEROENDE.bolmort.latt > 10 * SIM.BEROENDE.giftsvamp.latt],
      [`den som dricker varje kväll i sex dygn blir beroende (${SIM.kortTal(berP)})`, berP >= SIM.BER.grans && arP],
      [`den som tar svamp någon gång blir det inte (${SIM.kortTal(berQ)})`, berQ < SIM.BER.grans / 5 && !arQ],
      [`den beroende längtar mer (lusten ${SIM.kortTal(lustMed)})`, lustMed > 1.2],
      [`utan får hen abstinens: ${abst ? 'ja' : 'nej'}, tanken ${tanke ? 'ja' : 'nej'}, förmågan ${SIM.kortTal(faktorUtan)} mot ${SIM.kortTal(faktorFore)}`, abst && tanke && faktorUtan < faktorFore],
      [`abstinensen går över med en dos (${efter ? 'ja' : 'nej'}), och beroendet efter lång tid utan (${SIM.kortTal(p.ber?.alkohol?.v ?? 0)})`, efter && !kvar],
    ];
  },
};

SCENARIER.synrit = {
  text: 'Steg 15.6.4: riten. En tro kan göra rusmedlet heligt med ett bud (Rusmedlet är heligt), och då tar prästen, völvan i en tro utan präster, svampen eller bolmörten i synriten för att se det som kommer: den som tar det anar en motgång som kommer. Budet Inget rus förbjuder det: tron har högst ett av dem, och den som följer det tar inget rusmedel på kvällen',
  kor: () => {
    const s = SIM.createState(6, START);
    // en tid då en motgång som någon kan ana kommer om två till tre dygn
    const t0 = s.now; let hittad: ReturnType<typeof SIM.motgangNasta> | undefined;
    for (let h = 0; h < 24 * 400 && !hittad; h += 6) { s.now = t0 + h * SIM.HOUR; const n = SIM.motgangNasta(s); if (n && SIM.motgangDef(n.id).varsel && n.start - s.now > 2 * SIM.DAY && n.start - s.now < 3 * SIM.DAY) hittad = n; }
    s.now = new Date(s.now).setHours(10, 0, 0, 0);
    const v = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), pr = v[0]!;
    const tr: SIM.Tro = { id: 1, grundare: pr.id, gnamn: pr.name, t: s.now - SIM.TYNGD.alderDygn * SIM.DAY, ar: 1, k: 'svampsyn', bakom: 'Rösten', vill: 'att man lyssnar', svek: 'det blir tyst', natur: 60, manga: 40, bekr: s.now, x: Math.floor(pr.x), y: Math.floor(pr.y), namn: 'Synernas tro', prast: pr.id };
    s.tron = [tr]; tr.bud = [{ id: 'synrit', t: s.now }];
    for (const p of v) { p.tro = 1; p.troStyrka = 20; p.varsel = undefined; }
    const utanSvamp = SIM.BUD.synrit.finns!(s);
    SIM.setAmount(s, 'torrgiftsvamp', 3); const medSvamp = SIM.BUD.synrit.finns!(s);
    SIM.kultTimme(s);
    const r = s.ritual, med = r ? SIM.RITUALER.synrit.vem(s, r) : [];
    for (const p of med) { p.task = { act: 'ritual', phase: 'do', tx: r!.x, ty: r!.y, until: r!.slut, carry: 0, why: '' } as SIM.Task; p.x = r!.x; p.y = r!.y; }
    s.now = r?.slut ?? s.now; SIM.ritualTimme(s);
    const tog = SIM.amountOf(s, 'torrgiftsvamp') === 2 && SIM.synAv(pr) > 0, sag = pr.varsel?.k === hittad?.id && pr.varsel?.t === hittad?.start;
    // budet Inget rus: i samma grupp, och den som följer det tar inget på kvällen
    const grupp = SIM.BUD.ingetRus.grupp === SIM.BUD.synrit.grupp && !!SIM.BUD.synrit.grupp;
    tr.bud = [{ id: 'ingetRus', t: s.now }]; const q = v[1]!; q.syn = undefined; q.troStyrka = 100; // en stark troende följer budet
    const kvall = new Date(s.now).setHours(22, 0, 0, 0); s.now = kvall;
    const forbjudet = SIM.rusmedelVal(s, q, true) === undefined;
    q.tro = undefined; const utanTro = SIM.rusmedelVal(s, q, true);
    return [
      [`en motgång kommer om två till tre dygn (${hittad?.id ?? 'ingen'})`, !!hittad],
      [`budet kan föreslås bara när byn har ett rusmedel (utan ${utanSvamp ? 'ja' : 'nej'}, med ${medSvamp ? 'ja' : 'nej'})`, !utanSvamp && medSvamp],
      [`synriten samlar de troende (${med.length})`, r?.k === 'synrit' && med.length === v.length],
      [`prästen tar giftsvampen i riten (${tog ? 'ja' : 'nej'}) och ser motgången som kommer (${pr.varsel?.k ?? 'inget'})`, tog && sag],
      [`budet Inget rus står i samma grupp (${SIM.BUD.synrit.grupp})`, grupp],
      [`den som följer Inget rus tar inget på kvällen (${forbjudet ? 'inget' : 'tar'}), den utan tro tar (${utanTro ?? 'inget'})`, forbjudet && utanTro === 'giftsvamp'],
    ];
  },
};

SCENARIER.ruslag = {
  text: 'Steg 15.6.5: seden Droger och rus, lagen och påbudet. Seden låses upp när byn tagit sitt första rusmedel. I en fri by tas svampen oftare, mest på festen; i en sträng by läggs lagen Förbud mot rus fram, den som setts ta svampen döms, och prästen får ta den i synriten utan att det är ett brott. Påbudet Rusmedel säger inte om raden rusmedel i FRITID',
  kor: () => {
    const t = SIM.createState(11, START);
    klockan(t, 11);
    for (const [x, a] of [['m', 33], ['k', 29], ['m', 26], ['k', 31]] as const) nyInvanare(t, x, a);
    const vuxna = SIM.living(t).filter(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen), [l, tar, pr] = vuxna;
    (l!.tek ??= {}).ledarskap = 1;
    for (const q of vuxna) if (q !== l) SIM.getRel(t, l!, q).op = 40;
    styreTimme(t);
    const lastFore = SIM.sedOppen(t, 'rus');
    SIM.setAmount(t, 'torrgiftsvamp', 20);
    Object.assign(tar!, { kunskap: { giftsvamp: { v: 1, t: t.now } } }); SIM.taRusmedel(t, tar!, 'giftsvamp'); tar!.syn = undefined;
    styreTimme(t); const oppen = SIM.sedOppen(t, 'rus');
    // fri mot sträng: vikten på kvällen, och på festdagen i den fria byn
    const vikt = (v: number, fest: boolean) => { t.seder.v.rus = v; t.fest = fest ? { tro: 1, namn: 'Gillet', dag: SIM.dagNr(t.now), x: 0, y: 0, at: t.now, fram: [], vann: {} } : undefined; return SIM.rusmedelVikt(t, tar!); };
    const fri = vikt(-0.8, false), friFest = vikt(-0.8, true), strang = vikt(0.8, false), strangFest = vikt(0.8, true);
    t.fest = undefined;
    // den sträng byn: lagen väcks av ruset som syns
    t.seder.v.rus = 0.8; (t.stat ??= {}).rykte_rus = 6;
    const prio = SIM.LAGAR.rusforbud.prio(t), prioFri = (() => { t.seder.v.rus = -0.8; const v = SIM.LAGAR.rusforbud.prio(t); t.seder.v.rus = 0.8; return v; })();
    // den som setts ta svampen döms när lagen gäller
    let forsok = 0;
    for (; forsok < 10 && !(t.stat?.straff ?? 0); forsok++) {
      t.now += SIM.DAY; klockan(t, 11);
      t.styre!.lagar = [{ id: 'rusforbud', t: t.now - SIM.DAY, straff: 1, av: l!.id, om: '' } as never];
      for (const q of vuxna) { q.x = l!.x + 1; q.y = l!.y; }
      SIM.setAmount(t, 'torrgiftsvamp', 20); tar!.syn = undefined; tar!.sjuk = undefined;
      SIM.taRusmedel(t, tar!, 'giftsvamp');
      klockan(t, SIM.STR.timme); styreTimme(t);
    }
    const domd = (t.stat?.straff ?? 0) > 0 && (t.styre?.ratt ?? []).some(r => r.om === tar!.id && r.b.h === 'rus');
    // i riten är det inget brott: prästen tar det utan att någon ser ett rus
    const fore = t.stat?.rykte_rus ?? 0;
    t.tron = [{ id: 1, grundare: pr!.id, gnamn: pr!.name, t: t.now - SIM.TYNGD.alderDygn * SIM.DAY, ar: 1, k: 'svampsyn', bakom: 'Rösten', vill: 'att man lyssnar', svek: 'det blir tyst', natur: 60, manga: 40, bekr: t.now, x: 0, y: 0, namn: 'Synernas tro', prast: pr!.id, bud: [{ id: 'synrit', t: t.now }] }];
    for (const q of vuxna) q.tro = 1;
    SIM.synritSlut(t, t.tron[0]!, vuxna, pr);
    const ritFri = (t.stat?.rykte_rus ?? 0) === fore && (t.stat?.synrit ?? 0) > 0;
    // påbudet: det säger inte om raden rusmedel, och den som lyder tar det mer sällan
    const utanPabud = SIM.rusmedelVikt(t, tar!);
    t.styre!.pabud = { ...(t.styre!.pabud ?? {}), rus: 1 } as never; t.styre!.lyder = 1;
    const medPabud = SIM.rusmedelVikt(t, tar!);
    return [
      [`seden är låst tills byn tagit sitt första rusmedel (före ${lastFore ? 'öppen' : 'låst'}, efter ${oppen ? 'öppen' : 'låst'})`, !lastFore && oppen],
      [`i en fri by tas det oftare (vikten ${SIM.kortTal(fri * 100)} mot ${SIM.kortTal(strang * 100)} i en sträng), mest på festen (${SIM.kortTal(friFest * 100)}, i den stränga ${SIM.kortTal(strangFest * 100)})`, fri > strang && friFest > fri * 2 && strangFest === strang],
      [`lagen väcks i den stränga byn (${SIM.kortTal(prio)}) men inte i den fria (${SIM.kortTal(prioFri)})`, prio > 0.5 && prioFri === 0],
      [`den som setts ta svampen döms (${forsok} försök, ${t.stat?.straff ?? 0} straff, ${t.stat?.lag_ej_efterlevd ?? 0} ej efterlevd)`, domd],
      [`prästen tar det i synriten utan att det blir ett brott (${ritFri ? 'ja' : 'nej'})`, ritFri],
      [`påbudet Rusmedel gör lusten mindre för den som lyder (${SIM.kortTal(medPabud * 100)} mot ${SIM.kortTal(utanPabud * 100)})`, medPabud < utanPabud * 0.9],
    ];
  },
};

// steg 16.3.185: samma person och vän mot två, i samma strider (samma slump), nykter och berusad. Svarar med hur ofta hen flydde
// och hur många sår hen tog, och hur ofta hen dog
// (utanFara: berusad men med faran som den är, kämpens fara borttagen)
function striderMedRus(s: State, vuxna: Person[], rus: number, n: number, utanFara = false) {
  const [a, b, c, d] = vuxna; let flykt = 0, sar = 0, dog = 0;
  for (let i = 0; i < n; i++) {
    a!.rus = rus || undefined; const ka = SIM.personKampe(s, a!, 1, 0, 3, 4); a!.rus = undefined;
    if (utanFara) delete ka.fara;
    const kampar = [ka, SIM.personKampe(s, b!, 2, 0, 3, 6), SIM.personKampe(s, c!, 3, 1, 9, 4), SIM.personKampe(s, d!, 4, 1, 9, 6)];
    for (const k of kampar.slice(2)) k.st = { ...k.st, styrka: k.st.styrka + 4 }; // motståndarna är starkare, så att någon flyr
    const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 12, h: 8, kampar }, 104729 * (i + 1)));
    const k = st.kampar.find(q => q.pid === a!.id)!;
    if (k.lage === 'flykt' || k.lage === 'borta' || k.lage === 'ger') flykt++;
    sar += k.skador.length; if (k.lage === 'dod') dog++;
  }
  return { flykt, sar, dog };
}

SCENARIER.stridrus = {
  text: 'Steg 16.1.91: npm run strid visar kämparna med synernas rus mot de nyktra. I strider där någon gått bärsärkagång har raden för ruset färre träffar per slag och färre som flydde än de nyktra. Steg 16.3.185: samma person nykter och berusad i samma strider, där hen berusad ser faran som mindre, flyr mer sällan och tar fler sår; berusad men med faran som den är (kämpens fara borttagen) flyr hen inte mer sällan',
  kor: () => {
    const s = SIM.createState(6, START);
    // ruset gör faran mindre (steg 16.3.185): samma person nykter och berusad i samma strider
    const alla = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), N = 200;
    const nykter1 = striderMedRus(s, alla, 0, N), full = striderMedRus(s, alla, 1, N);
    const utan = striderMedRus(s, alla, 1, N, true);
    const faraNykter = SIM.personKampe(s, alla[0]!, 1, 0, 3, 4).fara; alla[0]!.rus = 1;
    const faraFull = SIM.personKampe(s, alla[0]!, 1, 0, 3, 4).fara; alla[0]!.rus = undefined;
    const rusRader: [string, boolean][] = [
      [`den berusade ser faran som mindre (${SIM.kortTal(faraFull ?? 1)} av den, nykter ${SIM.kortTal(faraNykter ?? 1)})`, (faraFull ?? 1) < 1 && faraNykter === undefined],
      [`berusad flyr eller ger hen upp mer sällan: ${full.flykt} av ${N} mot ${nykter1.flykt} nykter`, full.flykt < nykter1.flykt * 0.8],
      [`och tar fler sår: ${full.sar} mot ${nykter1.sar} nykter (dog ${full.dog} mot ${nykter1.dog} gånger)`, full.sar > nykter1.sar],
      [`det är faran som ser mindre ut: berusad med faran som den är flyr hen ${utan.flykt} gånger, inte mer sällan än nykter (${nykter1.flykt})`, utan.flykt >= nykter1.flykt * 0.9],
    ];

    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
    const rus = tomRusgrupp(), nykter = tomRusgrupp();
    // två mot två, hundra gånger: på byns sida har den ena synernas rus, och den andra sidan är nykter
    for (let i = 0; i < 100; i++) {
      const [a, b, c, d] = vuxna;
      a!.syn = 1; const ka = SIM.personKampe(s, a!, 1, 0, 3, 3); a!.syn = undefined;
      const kampar = [ka, SIM.personKampe(s, b!, 2, 0, 3, 5), SIM.personKampe(s, c!, 3, 1, 9, 3), SIM.personKampe(s, d!, 4, 1, 9, 5)];
      const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 12, h: 8, kampar }, 7919 * (i + 1)));
      laggTill(rus, rusGrupp(st, true)); laggTill(nykter, rusGrupp(st, false));
    }
    const fl = (r: typeof rus) => r.flykt / Math.max(1, r.n);
    return [
      [`ruset slår sämre: ${SIM.kortTal(perSlag(rus))} träffar per slag mot ${SIM.kortTal(perSlag(nykter))} för de nyktra`, rus.n > 0 && perSlag(rus) < perSlag(nykter)],
      [`och flyr mer sällan: ${rus.flykt} av ${rus.n} mot ${nykter.flykt} av ${nykter.n}`, fl(rus) < fl(nykter)],
      ...rusRader,
    ];
  },
};

SCENARIER.barsark = {
  text: 'Steg 15.6.6: bärsärkagången. Den som tagit ett rusmedel i striden är modigare och känner mindre smärta (faller mer sällan) men slår sämre, och de som såg hen slåss får intrycket bärsärk (binamnet Bärsärken, 15.3.16)',
  kor: () => {
    const s = SIM.createState(6, START);
    const vuxna = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!, q = vuxna[1]!;
    const nykter = SIM.personKampe(s, p, 1, 0, 3, 5);
    p.syn = 1; const rusig = SIM.personKampe(s, p, 1, 0, 3, 5); p.syn = undefined;
    // stridsmodet när striden börjar, och samma sår: den nyktra faller av smärtan, den med syner står kvar
    const mot = SIM.personKampe(s, q, 2, 1, 8, 5);
    const u = (k: typeof nykter) => ({ avsikt: 'skada' as const, w: 12, h: 10, kampar: [k, mot] });
    const sa = SIM.nyStrid(u(nykter), 1), sb = SIM.nyStrid(u(rusig), 1);
    const sar = (st: SIM.Strid) => { const k = st.kampar[0]!; k.skador = [{ d: 'bal', k: 'skarsar', g: 0.6, ny: 1 }, { d: 'armV', k: 'skarsar', g: 0.6, ny: 1 }] as never; return SIM.smartaAv(k); };
    const ontNykter = sar(sa), ontRusig = sar(sb);
    // efter striden: de som såg det får intrycket bärsärk
    p.syn = 1; const st = SIM.nyStrid(u(SIM.personKampe(s, p, 1, 0, 3, 5)), 3); const k = st.kampar[0]!; k.traffar = 2;
    for (const o of vuxna) { o.x = p.x + 1; o.y = p.y; }
    SIM.efterStrid(s, st, k, p, [q], [], () => undefined, false, 0);
    const sett = vuxna.filter(o => o !== p && SIM.intryckOm(o, p.id, 'barsark')).length;
    return [
      [`modigare (modet ${SIM.kortTal(rusig.st.mod)} mot ${SIM.kortTal(nykter.st.mod)}) och känner mindre smärta (${SIM.kortTal(rusig.dov ?? 1)} av den)`, rusig.st.mod > nykter.st.mod + 3 && (rusig.dov ?? 1) < 0.8 && nykter.dov === undefined],
      [`men slår sämre (skickligheten ${SIM.kortTal(rusig.st.skicklighet)} mot ${SIM.kortTal(nykter.st.skicklighet)})`, rusig.st.skicklighet < nykter.st.skicklighet],
      [`har mer stridsmod när striden börjar (${SIM.kortTal(sb.kampar[0]!.modNu)} mot ${SIM.kortTal(sa.kampar[0]!.modNu)})`, sb.kampar[0]!.modNu > sa.kampar[0]!.modNu],
      [`samma sår gör mindre ont (${SIM.kortTal(ontRusig)} mot ${SIM.kortTal(ontNykter)}, faller vid ${SIM.STRID.nere})`, ontRusig < ontNykter * 0.8 && ontNykter > 0],
      [`de som såg det får intrycket bärsärk (${sett} av ${vuxna.length - 1}, ${s.stat?.barsarkagang ?? 0} bärsärkagång)`, sett > 0 && (s.stat?.barsarkagang ?? 0) === 1],
    ];
  },
};
