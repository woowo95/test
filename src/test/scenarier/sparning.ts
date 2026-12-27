// Scenarier. Sparning, historik och slumpföljder.
import { GRAFER, grafHtml, rikVal } from '../../ui/graf';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { Person, createState, addTool, getRel, step, living, serializeParts, joinParts, serialize, cloneState, amountOf, ageOf, DAY, State, migrate, die, housesOf, sumOf, setAmount, STACK_ORDER, rnd, STROMMAR, Strom, spar, SPARVERSION, tingOf, fnId, ALDER, stepFire, chooseTask, WEEK } from '../../sim';
import * as SIM from '../../sim';
import { BEAT, DOK_KB, START, STEG_DYGN, korBy } from '../kor';
import { kanonisk, korSkript } from '../pool';
import type { Priser } from '../priser-en';
import { fileURLToPath } from 'node:url';
import { setItems, setFood, Koll, kor, SCENARIER, testBy, utanWebblasare } from './hjalp';
import { setByn } from '../../ui/lage';
import { tal as talFlik, talVal } from '../../ui/flikar/tal';
import { lasBy, lasFel, minnesBas, sparaBy, tolka, tolkaText } from '../../ui/lagring';
import { type MolnDb, lasMoln, nyttMoln, sparaMoln } from '../../ui/molnspar';

SCENARIER.historik = {
  lang: true,
  text: 'Byns historik: nyckeltalen varje timme den senaste veckan, sedan ett värde per dygn, och viktiga händelser i krönikan. Den sparas i en del per vecka och ändrar inget i byn',
  kor: () => {
    // en by från npm test (steg 10.2.106), och samma by utan historik, ett dygn framåt
    const s = cloneState(testBy(10)), t = cloneState(s); t.hist = undefined; // båda från samma sparade (avrundade) by
    for (let i = 0; i < STEG_DYGN; i++) { step(s, BEAT); step(t, BEAT); t.hist = undefined; } // t: utan historik
    const veckor = Math.floor((s.now - s.founded) / WEEK) + 1;
    const h = s.hist!, i = (id: string) => h.tal.indexOf(id) + 1;
    const timOk = h.tim.length >= 7 * 24 && h.tim.length <= 8 * 24 && h.tim[0][0] >= s.now - 8 * DAY;
    const dagar = h.dygn.map(r => Math.floor(r[0] / DAY)), ettPerDygn = dagar.every((d, k) => k === 0 || d === dagar[k - 1] + 1);
    const fortsatt = h.dygn.length > 0 && Math.floor(h.tim[0][0] / DAY) === dagar[dagar.length - 1] + 1;
    const folkOk = [...h.tim, ...h.dygn].every(r => r[i('folk')] >= 0 && r[i('folk')] <= 40 && r[i('humor')] >= 0 && r[i('humor')] <= 1 && r[i('skog')] > 0 && r[i('skog')] < 1);
    const sist = h.tim[h.tim.length - 1], fodda = h.kronika.filter(k => k[2] === 'k_fodd').length;
    const delar = serializeParts(s), hd = Object.keys(delar).filter(d => d.startsWith('historik-'));
    const storst = Math.max(...hd.map(d => new TextEncoder().encode(delar[d]).length)); // byte, som molndokumentet räknar
    // huvudbyns delar, som lasBy läser dem: en väckt by i världen har sin egen historik i delarna vackt<nr>-historik-N
    const ater = JSON.parse(joinParts(Object.entries(delar).filter(([d]) => !SIM.arVacktDel(d)).map(([, t]) => t))).hist;
    const utan = JSON.parse(serialize(s)); delete utan.hist;
    // krönikans text beror inte på historiken: samma händelse ger samma text fast krönikan är kortare (kronikaBer)
    const ka = cloneState(s), kb = cloneState(s), p0 = living(s)[0];
    kb.hist!.kronika = kb.hist!.kronika.slice(0, 1);
    for (const k of [ka, kb]) for (let n = 0; n < 8; n++) SIM.kronikaBer(k, 'k_forstaEld', p0.id + n, SIM.personFalt(p0));
    const eldSerie = SIM.historikSerie(s, 'eld');
    const sammaText = isDeepStrictEqual(ka.hist!.kronika.slice(-8).map(r => r[1]), kb.hist!.kronika.slice(-8).map(r => r[1]));
    // byns rikedom per dygn (steg 6.9.13): en rad per dygn sedan byns början, med delarna, var och ens förmögenhet och sakerna
    const rik = h.rik ?? [], rdagar = rik.map(r => Math.floor(r[0] / DAY)), nuRad = SIM.rikRad(s), nuDel = SIM.rikedomDelar(s);
    const rikOk = rik.length >= 10 && rdagar.every((d, k) => k === 0 || d === rdagar[k - 1] + 1) && rik.every(r => r[1] >= 0 && r[2] >= 0 && r[3] >= 0 && Object.values(r[4]).every(Number.isInteger) && Object.values(r[5]).every(v => Number.isInteger(v) && v > 0));
    const rikSerie = SIM.rikSerie(s, r => r[1] + r[2] + r[3]);
    // graferna i Byns tal (steg 11.1.36–11.1.37): en rad med tidsfönstret överst, inga rader under varje graf, "tryck eller dra" en
    // gång, talen med sin enhet, axeln med 0 nere och Matlagningen förklarad vid ett tryck
    utanWebblasare(); setByn(cloneState(s)); talVal.vy = 'grafer';
    const g = talFlik.html();
    const grafOk = (g.match(/data-graflangd=/g) ?? []).length === 4 && /grafallaval/.test(g) && (g.match(/tryck eller dra för värdet/g) ?? []).length === 1
      && /Humör <b>\d+ %<\/b>|class="grafserie">\d+ %/.test(g) && /\d+ st</.test(g) && /(sym_vag|⚖)/.test(g) && /class="grafnoll">0</.test(g) && /data-hjalp="graf-matlagning"/.test(g);
    // talens enheter (steg 16.3.331): värdena i huvudet och förklaringen, och talet överst på axeln
    const forut = { ...rikVal }, eb = cloneState(s); setAmount(eb, 'ved', 3); eb.fire.fuel = 4; setByn(eb);
    const talen = (id: string) => { const t = grafHtml(id); return { varden: [...t.matchAll(/<b>([\s\S]*?)<\/b>|<span class="grafserie">(?!<i)([\s\S]*?)<\/span>/g)].map(m => m[1] ?? m[2]), topp: t.match(/class="grafmax">([^<]*)</)?.[1] ?? '' }; };
    const vag = /sym_vag|⚖/, visat = (g: { varden: string[] }) => g.varden.map(v => v.replace(/<[^>]*>/g, '[symbol]')).join(', ');
    const pa = talen('eld');
    rikVal.vy = 'byn'; const hela = talen('rik');
    rikVal.vy = 'person'; const enPerson = talen('rik');
    rikVal.vy = 'sak'; rikVal.sak = 'ved'; const enSak = talen('rik');
    Object.assign(rikVal, { person: undefined, sak: undefined }, forut); setByn(s);
    // hirden och de beroende (steg 16.1.136): en by med tre hirdmän och en beroende visar 3 och 1 i graferna
    const hb = cloneState(s), hv = living(hb).filter(p => SIM.ageOf(p, hb.now) >= SIM.ALDER.vuxen);
    for (const p of living(hb)) { p.hird = undefined; p.ber = undefined; }
    for (const p of hv.slice(0, 3)) p.hird = { ed: hv[3]?.id ?? -1, t: hb.now };
    if (hv[3]) hv[3].ber = { bolmort: { v: 1, t: hb.now } };
    SIM.historikSteg(hb);
    const hrad = hb.hist!.tim[hb.hist!.tim.length - 1]!, hi = (id: string) => hb.hist!.tal.indexOf(id) + 1;
    const hirdG = !!GRAFER.hird && GRAFER.hird.forkl, berG = !!GRAFER.beroende && GRAFER.beroende.forkl;
    return [
      [`graferna Hirden och De beroende visar 3 och 1 (${hrad[hi('hird')]} och ${hrad[hi('beroende')]})`, hrad[hi('hird')] === 3 && !!hirdG],
      [`och De beroende har sin förklaring (${hrad[hi('beroende')]} st)`, hrad[hi('beroende')] === 1 && !!berG],
      ['graferna har en rad med tidsfönstret överst, "tryck eller dra" en gång, talen med enhet, 0 nere och Matlagningen förklaras (steg 11.1.36–11.1.37)', grafOk],
      [`Trä på elden skriver ved efter talet (${visat(pa)}; steg 16.3.331)`, pa.varden.length === 2 && pa.varden.every(v => v === '4 ved')],
      [`En sak med ved skriver st utan vågens symbol (${visat(enSak)}), och axeln har ett helt tal (${enSak.topp})`, enSak.varden.length === 2 && enSak.varden.every(v => v === '3 st') && /^\d+$/.test(enSak.topp)],
      [`Hela byn (${visat(hela)}) och En person (${visat(enPerson)}) har vågens symbol och inget st`, hela.varden.length === 4 && enPerson.varden.length === 2 && [...hela.varden, ...enPerson.varden].every(v => vag.test(v) && !/ st$/.test(v))],
      [`en rad i timmen den senaste veckan (${h.tim.length} timmar)`, timOk],
      [`äldre timmar är ett värde per dygn, utan luckor och fram till timmarna (${h.dygn.length} dygn)`, h.dygn.length >= 2 && ettPerDygn && fortsatt],
      ['nyckeltalen är rimliga (invånare, humör 0–1, skog som andel)', folkOk],
      [`födda och döda räknas upp som i byns statistik (${sist[i('fodda')]} födda, ${sist[i('doda')]} döda)`, sist[i('fodda')] === (s.stat?.fodda ?? 0) && sist[i('doda')] === (s.stat?.doda ?? 0)],
      [`krönikan har byns födslar och första eld (${h.kronika.length} rader)`, fodda === (s.stat?.fodda ?? 0) && h.kronika.some(k => k[2] === 'k_forstaEld') === s.fire.lightings > 0],
      // en stor del delas av sparningen i molnet i dokument om 80 KB (BIT i ui/spara.ts), så delens storlek har ingen gräns
      [`historiken sparas i en del per vecka (${hd.length} delar på ${veckor} veckor; största ${Math.round(storst / 1024)} KB, i dokument om högst ${DOK_KB} KB)`, hd.length === veckor && !delar.byn.includes('"hist"')],
      ['delarna blir samma historik igen', isDeepStrictEqual(ater, JSON.parse(serialize(s)).hist)],
      ['historiken ändrar inget i byn', JSON.stringify(utan) === serialize(t)],
      ['krönikans text beror inte på hur lång krönikan är', sammaText],
      // graferna (steg 5.4.1) läser serien: ett värde per dygn och sedan per timme, i tidsordning, från byns början till nu
      [`byns rikedom sparas en gång per dygn med delarna, förmögenheterna och sakerna (${rik.length} dygn, ${Object.keys(rik.at(-1)?.[5] ?? {}).length} slags saker)`, rikOk],
      [`raden just nu stämmer med sidhuvudet och folket (${nuRad[1] + nuRad[2] + nuRad[3]} ≈ ${Math.round(nuDel.forrad + nuDel.redskap + nuDel.hus)})`, nuRad[1] === Math.round(nuDel.forrad) && nuRad[2] === Math.round(nuDel.redskap) && nuRad[3] === Math.round(nuDel.hus) && Object.keys(nuRad[4]).length === living(s).length && (nuRad[5].ved ?? 0) === Math.round(amountOf(s, 'ved'))],
      [`rikedomens serie går från byns början till nu (${rikSerie.length} punkter)`, rikSerie.length === rik.length + 1 && rikSerie[0][0] < s.founded + DAY && rikSerie.at(-1)![0] === s.now],
      [`grafens serie för veden på elden går från byns början till nu (${eldSerie.length} punkter)`, eldSerie.length === h.dygn.length + h.tim.length + (sist[0] < s.now ? 1 : 0) && eldSerie.every((p, k) => k === 0 || p[0] > eldSerie[k - 1][0]) && eldSerie[0][0] < s.founded + DAY && eldSerie[eldSerie.length - 1][0] === s.now && eldSerie[eldSerie.length - 1][1] === Math.round(SIM.HISTORIK_TAL.find(t => t.id === 'eld')!.varde(s) * 1000) / 1000],
    ];
  },
};

SCENARIER.notisispelet = {
  text: 'Notiserna i spelet (steg 5.4.3.3): det som händer i byn (födslar, död, ny kunskap, nya hus, flyttar, ledare, faror) blir notiser, och de ligger kvar när byn laddas igen',
  lang: true,
  kor: () => {
    const s = createState(3, START);
    for (let i = 0; i < 8 * STEG_DYGN; i++) step(s, BEAT);
    const L = s.notiser?.lista ?? [], st = s.stat ?? {}, har = (id: string) => L.some(n => n.id === id);
    const rader = (id: string) => L.filter(n => n.id === id).reduce((a, n) => a + n.n, 0);
    const tek = Object.keys(st).filter(k => k.startsWith('tek_')).length;
    const delar = serializeParts(s), ater = migrate(JSON.parse(joinParts(Object.values(delar))));
    const kvar = isDeepStrictEqual(ater.notiser, JSON.parse(serialize(s)).notiser);
    return [
      [`byn har fått notiser (${L.length} st: ${[...new Set(L.map(n => n.id))].join(', ')})`, L.length > 0],
      [`varje födsel är en rad i en notis (${rader('fodd')} rader, ${st.fodda ?? 0} födda)`, rader('fodd') === (st.fodda ?? 0)],
      [`varje död är en rad i en notis (${rader('dod')} rader, ${st.doda ?? 0} döda)`, rader('dod') === (st.doda ?? 0)],
      [`ny kunskap blir en notis (${tek} tekniker)`, har('teknik') === tek > 0],
      [`ett nytt hus blir en notis (${housesOf(s).filter(h => h.klar || h.varKlar).length} färdiga hus)`, har('hus') === housesOf(s).some(h => h.klar || h.varKlar)],
      ['ingen notis har fler rader än den rymmer', L.every(n => n.rader.length <= SIM.NOTIS.rader && n.n >= n.rader.length)],
      ['notiserna ligger kvar när byn laddas igen', !!delar.notiser && kvar],
    ];
  },
};

SCENARIER.notiser = {
  text: 'Notiserna (steg 5.4.3.1, sim/notiser.ts): samma sort samma dygn blir en notis med flera rader, en ny dygn eller sort blir en ny, de är olästa tills de läses, den viktigaste kommer först, och de sparas i en egen del och blir samma igen',
  kor: () => {
    const s = createState(3, START);
    for (let i = 0; i < STEG_DYGN / 4; i++) step(s, BEAT);
    s.notiser = undefined; // byns egna notiser (steg 5.4.3.3) tas bort, så att bara scenariots räknas
    const [a, b] = living(s), utan = serialize(s);
    SIM.notis(s, 'fodd', `${a.name} fick ett barn.`, [a.id]);
    SIM.notis(s, 'fodd', `${b.name} fick ett barn.`, [b.id, a.id]);
    SIM.notis(s, 'byte', 'Ett byte.');
    const ett = s.notiser!.lista.length, f = s.notiser!.lista[0];
    s.now += DAY;
    SIM.notis(s, 'fodd', 'Ännu ett barn.');
    SIM.notis(s, 'dod', `${a.name} dog.`, [a.id], { x: 3, y: 4 });
    const olasta = SIM.olasta(s), forst = SIM.notiserNu(s)[0];
    SIM.lasNotis(s, f.nr);
    const efterLas = SIM.olasta(s);
    for (let i = 0; i < SIM.NOTIS.rader + 5; i++) SIM.notis(s, 'byte', `Byte ${i}.`);
    const byte = s.notiser!.lista.find(n => n.id === 'byte' && n.ar === SIM.kalender(s).ar)!;
    const delar = serializeParts(s), ater = JSON.parse(joinParts(Object.values(delar))).notiser, sammaIgen = isDeepStrictEqual(ater, JSON.parse(serialize(s)).notiser);
    let fel = false; try { SIM.notis(s, 'finnsinte', 'x'); } catch { fel = true; }
    const fore = s.notiser!.lista.length; SIM.taBortNotis(s, f.nr); const enMindre = s.notiser!.lista.length === fore - 1;
    SIM.taBortNotis(s); const tomma = s.notiser!.lista.length === 0;
    return [
      ['samma sort samma dygn blir en notis med flera rader och alla som den gäller', ett === 2 && f.n === 2 && f.rader.length === 2 && f.ids.length === 2],
      [`ett nytt dygn eller en ny sort blir en ny notis (${s.notiser ? fore : 0} st)`, fore === 5],
      [`de är olästa tills de läses (${olasta} olästa, ${efterLas} efter en läst)`, olasta === 4 && efterLas === 3],
      ['den viktigaste kommer först (döden)', forst.id === 'dod' && !!forst.plats],
      [`en ihopslagen notis behåller de senaste raderna men räknar alla (${byte.n} st)`, byte.rader.length === SIM.NOTIS.rader && byte.n === SIM.NOTIS.rader + 5 && byte.rader[byte.rader.length - 1] === `Byte ${SIM.NOTIS.rader + 4}.`],
      ['de sparas i en egen del och blir samma igen', !!delar.notiser && !delar.byn.includes('"notiser"') && sammaIgen],
      ['en by utan notiser sparas som förut', !utan.includes('"notiser"')],
      ['en okänd sort är ett fel', fel],
      ['de tas bort en och en eller alla', enMindre && tomma],
    ];
  },
};

// steg 16.1.15: en falsk databas som kastar fel på dokumentet "byn" vid den andra sparningen. Efter inläsningen är krönikans
// största tid högst byns tid, och den som dog efter den första sparningen lever
async function molnProv(): Promise<Koll[]> {
  const dok = new Map<string, object>(); let kasta = false;
  const db: MolnDb = { doc: (vag: string) => ({ get: async () => ({ exists: dok.has(vag), data: () => dok.get(vag) }), set: async (v: object) => { if (kasta && vag.endsWith('/byn')) throw new Error('avbruten'); dok.set(vag, v); } }) };
  const s = createState(11, START), m = nyttMoln();
  kor(s, 24);
  await sparaMoln(db, 'u', serializeParts(s), m);
  const p = living(s).find(q => ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
  die(s, p, 'olycka'); SIM.kronika(s, `${p.name} dog.`); kor(s, 2);
  kasta = true;
  let kastade = false;
  try { await sparaMoln(db, 'u', serializeParts(s), m); } catch { kastade = true; }
  const r = await lasMoln(db, 'u'), by = r && 'delar' in r ? tolka({ delar: r.delar }) ?? undefined : undefined; // som readDb i spara.ts
  const kr = by?.hist?.kronika ?? [], sist = kr.reduce((a, k) => Math.max(a, k[0]), -Infinity);
  const lever = !!by && living(by).some(q => q.id === p.id);
  const namn = [...dok.keys()].filter(k => k.includes('historik-'));
  // en by med en väckt grannby (steg 11.13.9) kommer tillbaka ur molnet som den sparades: huvudbyns folk är huvudbyns, och den
  // väckta byn läses ur sina egna delar
  const v = SIM.cloneState(testBy(10)), m2 = nyttMoln(); dok.clear(); kasta = false;
  // en grannby väcks (som testknappen gör) och går sex timmar i slagen med huvudbyn: om ett sällskap råkar ge sig av och väcka en
  // by hänger på byns utveckling, och det som prövas här är att den väckta byn kommer tillbaka ur molnet
  { const vl = v.varld!, r = vl.rader!.filter(q => q.sort === 'by' && SIM.lever(vl, q) && q.nr !== vl.huvud && q.tal.folk >= 1)[0]; if (r) SIM.vackTest(v, r.nr); }
  kor(v, 6);
  await sparaMoln(db, 'v', serializeParts(v), m2);
  const r2 = await lasMoln(db, 'v'), v2 = r2 && 'delar' in r2 ? tolka({ delar: r2.delar }) : null;
  const ids = (x: State | null | undefined) => (x?.people ?? []).map(q => q.id).join();
  return [
    [`en by med ${v.vackta?.length ?? 0} väckt grannby kommer tillbaka ur molnet med samma folk (${v2?.people.length ?? '?'} av ${v.people.length}) och sina väckta byar (${v2?.vackta?.length ?? 0})`, (v.vackta?.length ?? 0) > 0 && !!v2 && ids(v2) === ids(v) && v2.now === v.now && v2.vackta?.length === v.vackta?.length && ids(v2.vackta?.[0]) === ids(v.vackta?.[0])],
    ['den andra sparningen kastar fel och den hela uppsättningen är den första', kastade && !!r && 'slot' in r && r.slot === 'b'],
    [`krönikans största tid är högst byns tid efter inläsningen (${by ? Math.round((sist - by.now) / 60000) : '?'} minuter efter)`, !!by && sist <= by.now],
    [`den som dog efter den första sparningen lever i den inlästa byn (${p.name})`, lever],
    [`historikens delar heter del-<uppsättning>-historik-… (${namn.slice(0, 2).join(', ')})`, namn.length > 0 && namn.every(k => /\/del-[ab]-historik-/.test(k))],
    [`skrivet för den nya uppsättningen töms när sparningen kastar fel (${m.skrivet.has('a') ? 'kvar' : 'tömd'})`, !m.skrivet.has('a')],
  ];
}
// det i den osparade byn a som saknas eller har ett annat värde i den inlästa b, på alla nivåer (personer, hus, saker, listornas längd).
// Talen får skilja det som avrundningen till tre decimaler ger (högst en tusendel, som när ägarnas delar avrundas nedåt)
function tappadeFalt(a: unknown, b: unknown, vag = 'byn', ut = new Set<string>()) {
  if (a === null || typeof a !== 'object') return a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 0.0015) ? ut : ut.add(`${vag} (värdet)`);
  if (ArrayBuffer.isView(a)) return ut;
  if (b === null || typeof b !== 'object') return ut.add(vag);
  if (Array.isArray(a)) { if (a.length !== (b as unknown[]).length) ut.add(`${vag} (antalet)`); a.forEach((q, i) => tappadeFalt(q, (b as unknown[])[i], `${vag}[]`, ut)); return ut; }
  for (const [k, v] of Object.entries(a)) if (v !== undefined) { const w = (b as Record<string, unknown>)[k], n = `${vag}.${/^-?\d/.test(k) ? '*' : k}`; if (w === undefined) ut.add(n); else tappadeFalt(v, w, n, ut); }
  return ut;
}

SCENARIER.sparning = {
  lang: true,
  text: 'Byn sparas i delar som var och en ryms i ett dokument i molnet, och delarna blir samma by igen. Steg 16.1.15: historiken sparas i samma uppsättning som byn, så att en sparning som avbryts inte blandar folket från en sparning med historiken från en senare',
  kor: async () => {
    const s = createState(11, START); // by 7, 9 och 10 svälter ut efter några dygn (2.10.9, 2.12.4); byn ska inte vara på väg att dö
    kor(s, 3 * 24);
    const delar = serializeParts(s), hel = serialize(s);
    const ater = JSON.parse(joinParts(Object.values(delar))), ny = migrate(JSON.parse(joinParts(Object.values(delar))));
    const kb = Object.fromEntries(Object.entries(delar).map(([d, t]) => [d, Math.round(t.length / 1024)]));
    // en by sparad i v378 (sparversion 24, den äldsta som går att öppna) uppgraderas en gång, i nummerordning; en äldre by
    // går inte att öppna, och felet säger att den är för gammal (steg 12.1.71)
    const gammal = JSON.parse(hel); gammal.v = SIM.ALDSTA_SPARNING;
    migrate(gammal);
    const uppgr = gammal.v === SPARVERSION;
    const igen = JSON.stringify(gammal); migrate(gammal);
    const forGammal = (v: number | undefined) => { const o = JSON.parse(hel); o.v = v; try { migrate(o); return ''; } catch (e) { return e instanceof SIM.ForGammalBy ? e.message : String(e); } };
    const avvisad = [SIM.ALDSTA_SPARNING - 1, 1, undefined].map(forGammal);
    const gTxt = JSON.parse(hel); gTxt.v = SIM.ALDSTA_SPARNING - 1; lasFel.forGammal = '';
    const spelet = tolkaText(JSON.stringify(gTxt)) === null && lasFel.forGammal.includes('för gammal'); lasFel.forGammal = '';
    // sparningen bara läser: en by som sparas varje timme som gränssnittet gör (serialize och serializeParts) blir samma
    // by som en som aldrig sparas. Två döda med en relation: den städas bort i timblocket (compact, steg.ts) i båda
    const sparaSomUI = (v: State) => { serialize(v); serializeParts(v); };
    const a = createState(8, START), b = createState(8, START);
    for (const v of [a, b]) { const [x, y] = living(v); getRel(v, x, y).op = 30; die(v, x, 'olycka'); die(v, y, 'olycka'); }
    const relDoda = Object.keys(a.rels).length;
    for (let h = 0; h < 3 * 24; h++) { kor(a, 1); kor(b, 1); sparaSomUI(b); }
    // oavsett i vilken ordning fälten skrivs (kanonisk): sparningen lägger kartorna packade i byn (packGround), och det första sparandet bestämmer var i texten
    const sparLika = kanonisk(serialize(a)) === kanonisk(serialize(b)), dodaStadat = Object.keys(a.rels).every(k => k.split('-').map(Number).some(id => living(a).some(q => q.id === id)));
    // en by från före steg 10.3.3: trons högtider blir bud som redan antagits
    const forTro = JSON.parse(hel); forTro.v = 40;
    forTro.tron = [{ id: 1, grundare: 0, gnamn: 'X', t: 0, ar: 1, k: 'drom', bakom: '', vill: '', svek: '', natur: 50, manga: 50, bekr: 0, sk: { fest: 10 }, ...{ niva: 2 } as {} }];
    const forTroNy = migrate(forTro).tron?.[0], hogBud = (forTroNy?.bud ?? []).filter(b => b.id === 'hogtid');
    const nr = SIM.UPPGRADERING_NR, fel = nr.filter((n, i) => i > 0 && n <= nr[i - 1]!);
    const forst: Koll[] = [
      [`uppgraderingarnas nummer är unika och stigande (${nr.length} stycken, till ${nr.at(-1)}; fel: ${fel.join(', ') || 'inga'}), och sparversionen är det högsta (${SPARVERSION})`, !fel.length && SPARVERSION === Math.max(...nr)],
      [`trons högtider i en sparad by blir bud (${hogBud.map(b => SIM.hogtidNamn(b.v)).join(', ')})`, hogBud.length === 4 && hogBud.every(b => SIM.hogtidAv(b.v).form === 'gille')],
      ['den sparade nivån tas bort ur tron (steg 10.3.8)', !!forTroNy && !('niva' in forTroNy)],
      [`en by som sparas varje timme blir samma by som en som inte sparas (tre dygn)`, sparLika],
      [`relationer mellan två döda städas bort i simuleringen (${relDoda} relationer före)`, dodaStadat],
      [`byn delas i ${Object.keys(delar).join(', ')} (${Object.entries(kb).map(([d, n]) => `${d} ${n} KB`).join(', ')})`, ['byn', 'folket', 'kartor', 'loggen'].every(d => d in delar) && delar.folket.includes('"people"') && !delar.byn.includes('"people"')],
      ['delarna blir samma by igen', isDeepStrictEqual(ater, JSON.parse(hel)) && ny.people.length === s.people.length && ny.now === s.now],
      [`en by från v378 uppgraderas till sparversion ${SPARVERSION}`, uppgr],
      [`en by sparad före v378 går inte att öppna, och felet säger att den är för gammal (${avvisad[0]})`, avvisad.every(m => m.includes('för gammal')) && spelet],
      ['en uppgraderad by ändras inte av att uppgraderas igen', JSON.stringify(gammal) === igen],
      [`en ny by har den senaste sparversionen (${s.v})`, s.v === SPARVERSION],
      // näringsvärdena och mättnaden avrundas var för sig; profilen får inte jämnas ut till mättnaden vid inläsningen
      ['näringsvärdena är kvar efter inläsningen', ny.people.every((p: Person) => !p.naring || SIM.naringNu(p) === p.naring) && ny.people.some((p: Person) => p.naring && new Set(Object.values(p.naring)).size > 1)],
    ];
    // En sparad och inläst by (sparad och läst in) fortsätter giltig med samma folk, förråd, hus och
    // redskap. Den fortsätter inte exakt som den som aldrig sparades: sparfilen avrundar talen till tre decimaler, och det
    // som räknas fram på nytt efter inläsningen kan skilja lite. Därför prövas att inget fält tappas eller får ett annat värde, att båda är giltiga och att de
    // ligger nära varandra i minst fyra av fem byar: i en enda by kan ett rövaranfall eller en björn slå olika av avrundningen
    const txt = serialize(s), inl = migrate(JSON.parse(txt)), tappade = [...tappadeFalt(s, inl)];
    const folk = (q: State) => living(q).map(p => `${p.id} ${p.name}`).join();
    const saker = (q: State) => JSON.stringify([housesOf(q).map(h => [h.id, h.klar, fnId(h)]), tingOf(q).map(g => [g.k, g.agare]).sort()]);
    const forrad = STACK_ORDER.every(k => Math.abs(amountOf(s, k) - amountOf(inl, k)) < 0.01);
    const sammaFil = kanonisk(serialize(inl)) === kanonisk(txt), sammaBy = folk(s) === folk(inl) && forrad && saker(s) === saker(inl), n0 = living(inl).length;
    // stacken och ägarnas delar avrundas var för sig: delarna får ändå aldrig bli mer än stacken i den inlästa byn
    const kop = cloneState(s), st0 = kop.stackar![0], [ag1, ag2] = living(kop);
    st0.n = 6.2494; st0.ag = { [ag1.id]: 0.5806, [ag2.id]: 5.6688 };
    const st1 = cloneState(kop).stackar![0], agSum = sumOf(st1.ag);
    const vakter: string[] = [], nara: { rad: string; ok: boolean }[] = [];
    for (const fro of [11, 12, 13, 14, 15]) {
      const o = fro === 11 ? s : createState(fro, START); if (fro !== 11) kor(o, 3 * 24);
      const l = fro === 11 ? inl : migrate(JSON.parse(serialize(o)));
      vakter.push(...korBy(fro, 2, undefined, o).vakter, ...korBy(fro, 2, undefined, l).vakter);
      nara.push({ rad: `${living(o).length} och ${living(l).length}`, ok: Math.abs(living(o).length - living(l).length) <= 2 });
    }
    const moln = await molnProv();
    return [
      ...moln,
      ...forst,
      ['en sparad och inläst by blir samma sparfil igen', sammaFil],
      [`ägarnas delar blir inte mer än stacken efter avrundningen (${agSum.toFixed(3)} av ${st1.n})`, agSum <= st1.n + 1e-9],
      [`den inlästa byn har samma folk (${n0}), förråd, hus och redskap`, sammaBy],
      [`inget fält tappas eller får ett annat värde när byn sparas (${tappade.slice(0, 8).join(', ') || 'alla är kvar'})`, !tappade.length],
      [`båda fortsätter två dygn (två år i spelet) utan vaktlarm${vakter.length ? `: ${vakter.join('; ')}` : ''}`, !vakter.length],
      [`och ligger nära varandra, högst två invånares skillnad, i minst fyra av fem byar (invånare: ${nara.map(n => n.rad).join(', ')})`, nara.filter(n => n.ok).length >= 4],
    ];
  },
};

// hur många slumptal f drar ur byns följd k (varje tal flyttar följden lika långt, slump.ts)
function drag(s: State, k: Strom, f: () => void) {
  rnd(s, k); // följden finns
  const fore = s.rngs![k]!; f();
  let x = fore, n = 0;
  while (x !== s.rngs![k] && n < 1e5) { x = (x + 0x6d2b79f5) | 0; n++; }
  return n;
}
SCENARIER.slump = {
  lang: true,
  text: 'Varje system och varje person har en egen slumpföljd, och det som bara syns i spelet rör aldrig byns följder',
  kor: () => {
    const serie = (s: State, k: Strom, p?: Person) => Array.from({ length: 5 }, () => rnd(s, k, p));
    const a = createState(5, START), b = createState(5, START), pa = living(a)[0], pb = living(b)[0];
    for (let i = 0; i < 100; i++) rnd(b, 'eld'); // ett system drar fler tal i den ena byn
    const lika = isDeepStrictEqual(serie(a, 'val'), serie(b, 'val')) && isDeepStrictEqual(serie(a, 'arbete', pa), serie(b, 'arbete', pb));
    const c = createState(5, START), olika = new Set([...Object.keys(STROMMAR).map(k => serie(c, k as Strom)[0]), ...living(c).map(p => serie(c, 'val', p)[0])]);
    // spelet spelar in vägen folk går för att rita den (spar), och det får inte ändra något i byn
    const d = createState(9, START), e = createState(9, START);
    spar.pa = true; spar.v = new WeakMap();
    for (let i = 0; i < 12 * 24; i++) step(d, BEAT);
    spar.pa = false;
    for (let i = 0; i < 12 * 24; i++) step(e, BEAT);
    const inspelning = serialize(d) === serialize(e);
    // nattvakten är ett jobb (steg 16.3.317): den som tar vakten drar sin chans ur sin egen följd, inte ur byns. Den som tänder elden väljer det själv i valet av aktivitet (sättet tanda i VARMA, steg 12.1.76),
    // med sin egen följd: byns följd för elden rörs inte
    const g = createState(5, START), vuxna = () => living(g).filter(q => ageOf(q, g.now) >= ALDER.vaktFran && ageOf(q, g.now) < ALDER.vaktTill);
    while (vuxna().length < 4) g.people.push({ ...structuredClone(vuxna()[0]), id: g.nextId++, task: undefined, rngs: undefined });
    g.now = new Date(g.now).setHours(23, 0, 0, 0);
    for (const q of living(g)) Object.assign(q, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, task: undefined });
    vuxna()[0]!.pot.mod = 20; Object.assign(g.fire, { lit: true, fuel: 10 }); // så modig och utvilad att chansen är hel, och elden brinner
    const vd = drag(g, 'val', () => chooseTask(g, vuxna()[0])), vaktAkt = vuxna()[0]!.task?.act;
    Object.assign(g.fire, { lit: false, fuel: 0, emberUntil: undefined, ring: true });
    setItems(g, { torrgras: 10, grenar: 10, flinta: 2 }); setAmount(g, 'ved', 10);
    for (const q of living(g)) { q.task = undefined; q.warm = SIM.KROPP.kallt - 0.05; } // elden tänds som ett sätt att bli varm (VARMA, varme.ts): de fryser
    const ed = drag(g, 'eld', () => { stepFire(g, 1, living(g)); for (const q of living(g)) if (ageOf(q, g.now) >= ALDER.ansvar) chooseTask(g, q); });
    const tande = living(g).some(q => q.task?.act === 'tanda');
    // var en person går (promenad, strand, flinta, trädet som fälls) väljs med personens egen följd, inte byns
    const h = createState(6, START), hv = () => living(h).filter(q => ageOf(q, h.now) >= ALDER.vuxen);
    h.now = new Date(h.now).setHours(10, 0, 0, 0); Object.assign(h.fire, { lit: true, fuel: 4, ring: true });
    h.delning = { andel: 1 }; // byn delar all mat, så att ingen familj behöver samla egen mat (maten läggs hos byn här)
    for (const q of h.people) q.tek = { ...q.tek, yxa: 1 };
    const sett = new Set<string>();
    const hd = drag(h, 'val', () => {
      for (const [mat, flinta, ved] of [[200, 1, 50], [200, 0, 300], [200, 1, 0]]) { // utan flinta och med ved nog letar man flinta (raden leta, steg 12.1.39)
        setFood(h, mat); setItems(h, { flinta, torrgras: 20, grenar: 20 }); setAmount(h, 'ved', ved);
        for (const q of hv()) addTool(h, 'yxa', q);
        for (let i = 0; i < 200; i++) {
          const p = hv()[i % hv().length];
          Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1, task: undefined });
          chooseTask(h, p); if (p.task) sett.add(p.task.sok ? 'flinta' : p.task.act); p.task = undefined; h.sport = undefined;
        }
      }
    });
    const valen = ['promenad', 'strand', 'flinta', 'falla'];
    return [
      [`var en person går väljs med personens egen slumpföljd (${hd} tal ur byns, för ${valen.filter(a => sett.has(a)).join(', ')})`, hd === 0 && valen.every(a => sett.has(a))],
      [`den som tar nattens vakt väljer det med sin egen följd (${vd} tal ur byns, ${vaktAkt ?? 'inget'})`, vd === 0 && vaktAkt === 'vakt'],
      [`den som tänder elden väljer det själv, med sin egen följd (${tande ? 'någon tänder' : 'ingen tänder'}, ${ed} tal ur byns följd för elden)`, tande && ed === 0],
      ['fler slumptal i ett system ändrar inte slumpen i de andra', lika],
      [`varje system och varje person får egna tal (${olika.size} olika av ${Object.keys(STROMMAR).length + living(c).length})`, olika.size === Object.keys(STROMMAR).length + living(c).length],
      ['spelets inspelning av gångvägarna ändrar inget i byn (ett dygn)', inspelning],
    ];
  },
};

SCENARIER.karta = {
  lang: true,
  text: 'Steg 2.10.9: en ny by får kartan 120 × 120. En äldre by (80 × 50) får den stora kartan när den laddas: den gamla kartan ligger kvar i mitten och ser ut som förut, och allt i byn flyttas lika mycket',
  kor: () => {
    const ny = createState(4, START), nyOk = ny.W === 120 && ny.H === 120 && !ny.kart;
    const s = createState(4, START, { W: 80, H: 50 });
    kor(s, 30);
    for (let d = 0; d < 120 && !Object.keys(s.sjoar ?? {}).length; d++) kor(s, 1); // tills någon fiskat i en sjö (upp till fem dygn: sedan steg 3.10.9 fiskar byn mindre när förrådet räcker)
    // har ingen fiskat i en sjö (fisket räknas efter vad det ger, steg 15.1.212), räknas ett försök vid en sjö: provet gäller att sjöns tal följer med kartan
    if (!Object.keys(s.sjoar ?? {}).length) { const p0 = living(s)[0]; let gjort = false; for (let y = 0; y < 50 && !gjort; y++) for (let x = 0; x < 80 && !gjort; x++) if (SIM.sjoVid(s, x, y) >= 0) { SIM.sjoRakna(s, x, y, 'fisk', p0); gjort = true; } }
    SIM.useMap(s);
    const txt = serialize(s), m0 = SIM.getMap(s.seed), f0 = { ...m0.fire }, tiles0 = m0.tiles.slice(), g0 = SIM.groundOf(s);
    const cover0 = g0.cover.slice(), trees0 = g0.trees.slice(), tagen0 = SIM.takenOf(s), sjo0 = SIM.sjoarna(s.seed).id.slice();
    const folk0 = s.people.map(p => ({ x: p.x, y: p.y, tx: p.task?.tx, ty: p.task?.ty }));
    const stack0 = (s.stackar ?? []).map(a => ({ x: a.x, y: a.y }));
    const iOmrade = (l: SIM.Lardom) => l.k !== 'ort' && l.k !== 'uppdrag' && l.k !== 'pris'; // platserna i världen, uppdragen och priserna har inget område på kartan
    const lard0 = s.people.map(p => (p.lardomar ?? []).filter(iOmrade).map(l => ({ x: (l.a % 10) * 8, y: Math.floor(l.a / 10) * 8 })));
    const sjoar0 = Object.keys(s.sjoar ?? {}).map(Number).map(k => sjo0.indexOf(k));
    const t = migrate(JSON.parse(txt)), ox = t.kart?.x ?? 0, oy = t.kart?.y ?? 0, ny0 = (i: number) => (i % 80 + ox) + (Math.floor(i / 80) + oy) * 120;
    const m1 = SIM.getMap(t.seed), g1 = SIM.groundOf(t), tagen1 = SIM.takenOf(t), sjo1 = SIM.sjoarna(t.seed).id;
    const storlek = t.W === 120 && t.H === 120 && ox % 8 === 0 && oy % 8 === 0 && ox > 0 && oy > 0;
    let fel = 0;
    for (let i = 0; i < 80 * 50; i++) {
      const j = ny0(i);
      if (m1.tiles[j] !== tiles0[i] || Math.abs(g1.cover[j] - cover0[i]) > 0.003 || Math.abs(g1.trees[j] - trees0[i]) > 0.003) fel++;
      for (const k of Object.keys(tagen0) as (keyof typeof tagen0)[]) if (Math.abs(tagen1[k]![j] - tagen0[k]![i]) > 0.003) fel++;
    }
    const eld = m1.fire.x === f0.x + ox && m1.fire.y === f0.y + oy;
    const lika = (a: number, b: number) => Math.abs(a - b) < 0.002; // sparfilen avrundar lägena
    const folk = t.people.every((p, n) => lika(p.x, folk0[n].x + ox) && lika(p.y, folk0[n].y + oy) && (folk0[n].tx === undefined || (lika(p.task!.tx, folk0[n].tx! + ox) && lika(p.task!.ty, folk0[n].ty! + oy))));
    const stackar = (t.stackar ?? []).every((a, n) => lika(a.x, stack0[n].x + ox) && lika(a.y, stack0[n].y + oy)) && stack0.length === (t.stackar ?? []).length;
    const lardomar = t.people.every((p, n) => (p.lardomar ?? []).filter(iOmrade).every((l, k) => SIM.areaOf(lard0[n][k].x + ox, lard0[n][k].y + oy) === l.a));
    const sjoar = sjoar0.length > 0 && sjoar0.every(i => i >= 0 && t.sjoar?.[sjo1[ny0(i)]] !== undefined);
    // utanför den gamla kartan: orörd mark med skog, och sjöar och sten som bruset ger
    let skog = 0, land = 0;
    for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) if (x < ox || y < oy || x >= ox + 80 || y >= oy + 50) { const i = y * 120 + x; if (m1.tiles[i] !== SIM.T.Vatten) land++; if (g1.trees[i] >= 0.5) skog++; }
    // en gång: byn flyttas inte igen när den sparas och laddas på nytt, och den lever vidare på den stora kartan
    const u = migrate(JSON.parse(serialize(t))), engang = u.kart?.x === ox && u.kart?.y === oy && SIM.getMap(u.seed).fire.x === m1.fire.x;
    kor(u, 24);
    const lever = u.people.every(p => p.died !== undefined || p.left !== undefined || (SIM.inMap(p.x, p.y) && Number.isFinite(p.x)));
    return [
      [`en ny by får kartan 120 × 120 (${ny.W} × ${ny.H})`, nyOk],
      [`den äldre byn får kartan 120 × 120 med den gamla kartan i mitten, på hela lärdomsområden (hörnet ${ox}, ${oy})`, storlek],
      [`den gamla kartan ser ut som förut: marken, stigarna, skogen och det som tagits ur platserna (${fel} fel)`, fel === 0],
      ['elden ligger på samma ställe på den gamla kartan', eld],
      ['människorna och det de är på väg till flyttas lika mycket', folk],
      [`stackarna flyttas lika mycket (${stack0.length})`, stackar],
      ['lärdomarna gäller samma rutor som förut', lardomar],
      [`sjöarnas fiske följer med sjön (${sjoar0.length} sjöar)`, sjoar],
      [`utanför den gamla kartan fortsätter landet med skog (${land} rutor land, ${skog} med skog)`, land > 3000 && skog > 1000],
      ['byn flyttas en gång: den ligger kvar när den sparas och laddas igen', engang],
      ['byn lever vidare på den stora kartan', lever],
    ];
  },
};

SCENARIER.kartminne = {
  text: 'Kartan över tid (steg 5.4.5.2): en bild av kartan per dygn (ett år i spelet) i historiken, med marken, stigarna, skogen, fälten och det som byggts men utan folk. Bilder äldre än fyra veckor glesas ut till en per vecka. De sparas i veckans del och visas i krönikan under Kartan, där ett reglage går fram och tillbaka genom åren',
  kor: () => {
    const s = createState(3, START), e = SIM.eldPlats(s);
    s.hist ??= { tal: [], tim: [], dygn: [], kronika: [] };
    const tom = SIM.kartrutor(s), forstGras = tom.findIndex((k, i) => (k === 'h' || k === 'k') && Math.abs(i % SIM.W - e.x) > 3);
    const wx = forstGras % SIM.W, wy = Math.floor(forstGras / SIM.W);
    (s.byggen ??= []).push({ id: 9001, x: wx, y: wy, k: 'vagg', m: 'timmer', b: 1, mat: 0, c: 1 } as SIM.Bit, { id: 9002, x: wx + 1, y: wy, k: 'golv', m: 'jord', b: 0, mat: 0, c: 1 } as SIM.Bit);
    const r = SIM.kartrutor(s), p = SIM.packaKarta(r);
    const bokstaver = new Set(SIM.KARTRUTA.map(k => k.k));
    // en bild per dygn: samma dygn ger ingen ny, nästa dygn en till
    const t0 = s.now;
    SIM.kartminneSteg(s); SIM.kartminneSteg(s); const n1 = s.hist.kartor!.length;
    s.now += DAY; SIM.kartminneSteg(s); const n2 = s.hist.kartor!.length;
    // 40 dygn (40 år i spelet): de som är äldre än fyra veckor blir en per vecka
    for (let d = 2; d <= 40; d++) { s.now = t0 + d * DAY; SIM.kartminneSteg(s); }
    const k = s.hist.kartor!, grans = s.now - SIM.GLES;
    const gamla = k.filter(b => b[0] < grans), veckor = new Set(gamla.map(b => Math.floor((b[0] - s.founded) / SIM.WEEK)));
    const nya = k.filter(b => b[0] >= grans);
    const delar = SIM.histParts(s, s.hist), ater = SIM.joinHist(Object.values(delar));
    // delraden i Byns tal (steg 11.1.38): namn under symbolerna, Kartan heter Byn över tid, och färgernas förklaring är utfälld
    utanWebblasare(); setByn(cloneState(s)); talVal.vy = 'kartan';
    const km = talFlik.html(); talVal.vy = 'grafer';
    const delOk = /class="pdelar namngivna"/.test(km) && /<span class="delnamn">Byn över tid<\/span>/.test(km) && /<span class="delnamn">Graferna<\/span>/.test(km) && /<details open><summary class="muted">Färgerna/.test(km);
    return [
      ['delraden i Byns tal har namn under symbolerna (Graferna, Byn över tid), och färgernas förklaring är utfälld (steg 11.1.38)', delOk],
      [`bilden packas och läses tillbaka likadant (${Math.round(p.length / 1024 * 10) / 10} KB för ${SIM.W}×${SIM.H} rutor)`, isDeepStrictEqual(SIM.lasKarta(p), r) && p.length < 20 * 1024],
      ['bara registrets slag på bilden (inga människor eller djur)', r.every(x => bokstaver.has(x))],
      ['vatten, gräs och skog finns på bilden', ['v', 's'].every(x => r.includes(x)) && (r.includes('h') || r.includes('k'))],
      ['en byggd vägg syns, ett golv som inte påbörjats syns inte', r[wy * SIM.W + wx] === 'w' && r[wy * SIM.W + wx + 1] !== 'g'],
      ['elden syns där den är', r[Math.floor(e.y) * SIM.W + Math.floor(e.x)] === 'e'],
      [`en bild per dygn (${n1} samma dygn, ${n2} dygnet efter)`, n1 === 1 && n2 === 2],
      [`äldre än fyra veckor en per vecka (${gamla.length} gamla bilder i ${veckor.size} veckor, ${nya.length} nya)`, gamla.length === veckor.size && nya.length >= 28 && nya.length <= 29],
      ['bilderna sparas i veckans del och blir samma igen', isDeepStrictEqual(ater.kartor, k)],
    ];
  },
};

SCENARIER.sparbas = {
  text: 'Sparningen i webbläsarens databas (steg 11.2.1): byn sparas som en post per del och blir exakt samma by igen',
  kor: async () => {
    const s = cloneState(testBy(3)), bas = minnesBas();
    await sparaBy(bas, 'egen', s);
    const fore = serialize(s), delar = serializeParts(s), r = await lasBy(bas, 'egen');
    const nycklar = [...bas.poster.keys()], delposter = nycklar.filter(k => k.startsWith('egen/'));
    const enPerDel = delposter.length === Object.keys(delar).length && nycklar.includes('egen') && delposter.every(k => typeof bas.poster.get(k) === 'string');
    const lika = !!r && kanonisk(serialize(r.by)) === kanonisk(fore);
    // byn som lästs in utvecklas exakt som den som sparades
    let sammaSen = false;
    if (r) { kor(s, 2); kor(r.by, 2); sammaSen = kanonisk(serialize(r.by)) === kanonisk(serialize(s)); }
    // en ny by sparad på samma plats har färre veckor i historiken: de gamla delarna försvinner
    await sparaBy(bas, 'egen', createState(5, START));
    const kvar = [...bas.poster.keys()].filter(k => k.startsWith('egen/')), nyDelar = Object.keys(serializeParts(createState(5, START)));
    return [
      [`en post per del och en för byn (${delposter.length} delar, ${Object.keys(delar).length} i sparningen)`, enPerDel],
      ['byn som läses är exakt den som sparades', lika],
      ['och den utvecklas exakt likadant två timmar framåt', sammaSen],
      [`en ny by på samma plats lämnar inga gamla delar kvar (${kvar.length} delar)`, kvar.length === nyDelar.length && kvar.every(k => nyDelar.includes(k.slice(5)))],
    ];
  },
};

SCENARIER.sparstorlek = {
  text: 'Vakten för sparfilens storlek (steg 11.2.2): varje del av det sparade har en gräns, testbyarnas delar håller sig under den, och veckans kartbilder glesas ut så att historikens del håller sin',
  kor: () => {
    const s = testBy(40), delar = SIM.sparStorlek(s);
    const utan = delar.filter(d => !(d.grans > 0)), over = delar.filter(d => d.kb > d.grans);
    const visa = delar.map(d => `${d.del} ${Math.round(d.kb)}/${d.grans}`).join(', ');
    // veckans bilder: åtta stora bilder samma vecka glesas ut till högst VECKA_KB, och den första och den nyaste blir kvar
    const stor = 'x'.repeat(60 * 1024), k: [number, string][] = Array.from({ length: 8 }, (_, i) => [i * DAY, stor]);
    const fore = [...k];
    SIM.glesaVeckan(k, () => 0);
    const sum = k.reduce((a, b) => a + b[1].length, 0) / 1024;
    // en annan veckas bilder rörs inte
    const k2: [number, string][] = [[0, stor], [DAY, stor], [2 * DAY, stor], [8 * DAY, 'kort'], [9 * DAY, 'kort']];
    SIM.glesaVeckan(k2, b => Math.floor(b[0] / WEEK));
    return [
      [`varje del har en gräns (${delar.map(d => d.del).join(', ')})`, !utan.length],
      [`testbyns delar ligger under sina gränser i KB (${visa})`, !over.length],
      [`veckans bilder glesas ut till högst ${SIM.VECKA_KB} KB (${fore.length} → ${k.length} bilder, ${Math.round(sum)} KB)`, sum <= SIM.VECKA_KB && k[0] === fore[0] && k[k.length - 1] === fore[fore.length - 1]],
      ['en tidigare veckas bilder rörs inte', k2.length === 5],
    ];
  },
};

SCENARIER.logglos = {
  text: 'Steg B.76: en sparad by som saknar händelseloggen och notiserna går att öppna och räkna ikapp. Delarna loggen och notiser tas bort ur sparfilen, och byn läses in och går ett dygn (ett år i spelet) utan fel',
  kor: async () => {
    const s = createState(11, START);
    kor(s, 6);
    const delar = serializeParts(s);
    delete delar.loggen; delete delar.notiser;
    let ny: State | undefined, fel = '';
    try { ny = SIM.franOverlamning(delar); kor(ny, 24); } catch (e) { fel = String(e); }
    // i webbläsarens databas: en by vars post nämner loggen men där delen saknas läses inte, som i molnet
    const bas = minnesBas(); await sparaBy(bas, 'egen', s);
    bas.poster.delete('egen/loggen');
    let lastes = true; try { await lasBy(bas, 'egen'); } catch { lastes = false; }
    return [
      [`byn utan loggen och notiserna läses in (${fel || 'utan fel'})`, !!ny && !fel],
      [`och har en logg efter ett dygn (${ny?.log.length ?? 0} rader)`, !!ny && Array.isArray(ny.log) && ny.log.length > 0],
      ['en by i webbläsarens databas som saknar delen loggen går inte att läsa (byn i molnet vinner)', !lastes],
    ];
  },
};

// byarna i test/ är sparade av de publicerade versionerna (samma by, frö 1511 på dygn 10): v547 är Björns by före v548 och v548 den efter
SCENARIER.gamlasparningar = {
  lang: true,
  text: 'En by som sparats av den publicerade v547 (sparversion 72) och en av v548 (85) öppnas i dagens spel: varje uppgradering med ett högre nummer än byns körs precis en gång, i nummerordning, och inga andra. Öppnas byn igen körs ingen. Byn lever sedan vidare i sex timmar med samma folk',
  kor: () => {
    const ut: Koll[] = [], U = SIM.UPPGRADERINGAR as [number, string, (s: State) => void][];
    for (const [fil, version] of [['by-v547', 72], ['by-v548', 85]] as const) {
      const s = JSON.parse(gunzipSync(readFileSync(new URL(`../../../test/${fil}.json.gz`, import.meta.url))).toString('utf8')) as State, v0 = s.v, folk = living(s).map(p => p.name).sort().join();
      const korda: number[] = [], egna = U.map(r => r[2]);
      U.forEach((r, i) => { r[2] = b => { if (b === s) korda.push(r[0]); egna[i]!(b); }; });
      let igen = -1;
      try { migrate(s); const n = korda.length; migrate(s); igen = korda.length - n; } finally { U.forEach((r, i) => { r[2] = egna[i]!; }); }
      const vantat = U.map(r => r[0]).filter(n => n > version), efter = living(s).map(p => p.name).sort().join();
      ut.push([`${fil}: byn är sparad med sparversion ${v0}, och ${korda.length} uppgraderingar körs en gång var, i ordning (${korda.join(', ')})`, v0 === version && korda.join() === vantat.join() && s.v === SPARVERSION]);
      ut.push([`${fil}: öppnas den igen körs ${igen}`, igen === 0]);
      SIM.useMap(s); kor(s, 6);
      ut.push([`${fil}: folket är detsamma efter uppgraderingen (${efter.split(',').length} invånare), och byn lever vidare i sex timmar (${living(s).length})`, efter === folk && living(s).length > 0]);
    }
    return ut;
  },
};

SCENARIER.sparadepriser = {
  lang: true,
  text: 'Steg 16.3.455: husen och varorna i världens byar mäts mot ett nytt mål per person (RAD.rikPer, förut 200), och i en by sparad av v547 eller v548 följer det byarna har med. Priserna i varje grannby är desamma direkt efter uppgraderingen som med det gamla målet, och efter tre dygn (tre år i spelet) har de inte glidit mer än där. De ligger då som i en ny värld',
  kor: async () => {
    const NOG = 10, ut: Koll[] = [], snitt = (m: Record<string, number>) => sumOf(m) / Object.keys(m).length;
    const las = async (fil?: string, mal?: number) => { const u = await korSkript('priser-en.ts', fil ? [fileURLToPath(new URL(`../../../test/${fil}.json.gz`, import.meta.url))] : [], mal ? { BALANS: `rad.rikPer=${mal}` } : {}); if (u.code) throw new Error(u.err); return JSON.parse(u.out) as Priser; };
    const nya = snitt((await las()).sedan);
    for (const fil of ['by-v547', 'by-v548']) {
      const [utan, med] = await Promise.all([las(fil, 200), las(fil)]), nr = Object.keys(utan.forst), olika = (k: string) => Math.abs(utan.forst[k]! - med.forst[k]!);
      // varorna är hela tal: har byn bara några få av ett slag flyttar avrundningen priset mer, men lika ofta uppåt som nedåt
      const nog = nr.filter(k => med.har[k]! >= NOG), mest = Math.max(...nog.map(olika));
      ut.push([`${fil}: av ${nr.length} priser i grannbyarna är de ${nog.length} där byn har minst ${NOG} av varorna desamma efter uppgraderingen som med det gamla målet (som mest ${mest.toFixed(3)} från varandra), och alla i snitt (${snitt(utan.forst).toFixed(3)} och ${snitt(med.forst).toFixed(3)})`, nog.length >= 50 && nog.length > nr.length / 2 && mest <= 0.05 && Math.abs(snitt(utan.forst) - snitt(med.forst)) <= 0.02]);
      ut.push([`${fil}: rikedomen är husen, varorna och maten i varje rad`, med.delarna]);
      const gUtan = snitt(utan.sedan) - snitt(utan.forst), gMed = snitt(med.sedan) - snitt(med.forst);
      ut.push([`${fil}: efter tre dygn har priserna glidit ${gMed.toFixed(3)} i snitt, mot ${gUtan.toFixed(3)} med det gamla målet`, Math.abs(gMed - gUtan) <= 0.05]);
      ut.push([`${fil}: och de ligger som i en ny värld (${snitt(med.sedan).toFixed(2)} mot ${nya.toFixed(2)})`, Math.abs(snitt(med.sedan) - nya) <= 0.15]);
    }
    // varorna på väg hem till en by från ett läger som brutits upp följer med till det nya målet; maten och silvret gör det inte
    const s = JSON.parse(gunzipSync(readFileSync(new URL('../../../test/by-v548.json.gz', import.meta.url))).toString('utf8')) as State, vl = s.varld!, r = vl.rader!.find(q => q.nr !== vl.huvud && q.sort === 'by' && q.tal.folk > 10)!;
    const saker = r.tal.rikedom, data = { n: 1, silver: 40, v_virke: Math.round(saker / 10), v_mat: 60 };
    SIM.laggIKo(vl, s.now + SIM.HOUR, 'hemTill', { sak: r.nr, data }); migrate(s);
    const post = vl.ko!.filter(q => q.typ === 'hemTill' && q.sak === r.nr).at(-1)!.data!, del = post.v_virke! / SIM.radSaker(r);
    ut.push([`virke på väg hem värt en tiondel av byns hus och varor är det också efter uppgraderingen (${(100 * del).toFixed(1)} %), och maten och silvret är lika mycket (${post.v_mat} och ${post.silver})`, Math.abs(del - 0.1) < 0.005 && post.v_mat === 60 && post.silver === 40]);
    // en by från före världens rader: grannarna görs av dagens spel, och uppgraderingen efteråt ändrar dem inte
    const g = SIM.createState(4, START), U = SIM.UPPGRADERINGAR, kor1 = (n: number) => U.find(u => u[0] === n)![2](g); delete g.varld;
    const klan = (id: number) => ({ id, namn: `Grannby ${id}`, folk: 12, styrka: 8, resurser: 264, inst: 10, hem: '', sallsynt: [], personer: [], dygn: 2 });
    (g as { klaner?: unknown }).klaner = [1, 2, 3].map(klan); kor1(56); kor1(107);
    const gr = g.varld!.rader!.filter(q => /^Grannby/.test(q.namn));
    ut.push([`grannbyarna i en by från före världens rader har kvar sina hus och varor för 264 (${gr.map(q => SIM.radSaker(q)).join(', ')}), och maten räknas en gång`, gr.length === 3 && gr.every(q => Math.abs(SIM.radSaker(q) - 264) <= 1 && q.tal.rikedom === SIM.radRikedomUr(q))]);
    return ut;
  },
};
