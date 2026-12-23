// Scenarier för fas 16.3: rummen och husen (steg 16.3.1–16.3.29, 16.3.408, 16.3.47, 16.3.53, 16.3.54, 16.3.55, 16.3.59, 16.3.84, 16.3.85, 16.3.105, 16.3.106, 16.3.107, 16.3.108, 16.3.109, 16.3.113, 16.3.114, 16.3.115, 16.3.116, 16.3.117, 16.3.118, 16.3.119, 16.3.120, 16.3.122, 16.3.124, 16.3.125, 16.3.126, 16.3.169, 16.3.127 16.3.96, 16.3.145, 16.3.146, 16.3.147, 16.3.148, 16.3.149, 16.3.150, 16.3.151, 16.3.152, 16.3.153 16.3.156, 16.3.157, 16.3.159, 16.3.168, 16.3.171, 16.3.172, 16.3.173, 16.3.174, 16.3.175, 16.3.184, 16.3.186, 16.3.187, 16.3.382, 16.3.383, 16.3.384, 16.3.385, 16.3.387, 16.3.388 och 16.3.389).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as SIM from '../../sim';
import { BEAT, START, STEG_TIM } from '../kor';
import { helAffar, utanVantan, vanligBy } from './agande';
import { findPath } from '../../sim/vag';
import { jaktPlatsVid } from '../../sim/rovdjursjakt';
import { START as VID_START } from '../../sim/paborjat';
import { teknikUtanStart } from '../ihaligt';
import { provAv } from '../teknik';
import { troMatare, troMalRader } from '../tromal';
import { husIMening, sakOrd } from '../../sim/ord';
import { foretagBy } from './fas14';
import { medJarnBehov, myrBy, myrRutorI } from './fas12';
import { husPa } from './byggnader';
import { ARBETSRORELSER, REDSKAP, RORELSER, STRIDBILD, arbeteAv, arbeteNu, arbetsBild } from '../../ui/arbetsbild';
import { drag, glomArv, skapad } from '../../ui/utseende';
import { KARNA } from '../../portrattkarna';
import { type BildSteg, bildSteg, figurLage, garNu, stalle, vidArbetet } from '../../ui/stalle';
import { foljdKrok } from '../../sim/foljdkrok';
import { medTro } from './kultur';
import { DJUPNATT, FARGER, MORKARE, PALETT } from '../../palett';
import { gaHem, gaIn, nyBild, setByn, ui } from '../../ui/lage';
import { naraPlatser, valtTrad } from '../../ui/markerat';
import { MAX_FOLK, ljusIVyn } from '../../ui/ljusvy';
import { NATT_FRAG, morkerKvar, morkerPa, morkerSteg, nattPalett, sattMorker, skenLjus } from '../../ui/natt';
import { fallNu, vaderMork } from '../../ui/nederbord';
import { SKUGG_FRAG } from '../../ui/skugga';
import { BIT, FALT_GRAVD, FALT_ORJD, FALT_ROJD, rakna, stallMark } from '../../ui/mark';
import { medLagar, setItems, SCENARIER, utanFarder, utanWebblasare, korTills, bearbetaVid, setMat, rikBy, byggKlart, byggare, flyttaKlart, klockan, kor, medBank, slakteri, medHus, nyInvanare, setFood, tandEld, tandOchFlinta, testBy, rovarGang, utanStartKlader, medVatten, medVatska, vidStack, STOCKHOLM } from './hjalp';
import { utanHandelser } from './fas15-11';
import { grannby, handlarenKommer } from './fas11';
import { gaster } from '../../ui/gaster';
import { PRATORD, addTalks, folkPa, pratNu } from '../../ui/prat';
import { person } from '../../ui/flikar/person';
import { skyltFolk } from '../../ui/namnskyltar';
import { GUPP, SYMBOLER, SYMBOL_LUFT, figurR, skakarHand, staTopp, stallFigur, symbolOver, symbolRuta, tomFigurer, tommaRader, uppgiftIkon } from '../../ui/symbolplats';

const { living, ageOf, ALDER, HOUR, housesOf, bitsOf } = SIM;
const vuxna = (s: SIM.State) => living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen);
// rummet där p sover och huset det ligger i
const hemma = (s: SIM.State, p: SIM.Person) => { const r = SIM.sovrum(s, p); return r && { r, h: SIM.husById(s, r.hus) }; };
// rumBrist så att finBrist(s, r) blir b (steg 16.3.2)
const MATTOR_ID = () => SIM.PYNT_LIST.filter(k => !!SIM.stationDef(k)?.golv);
const medBrist = (s: SIM.State, r: SIM.Rum, b: number) => { (s.rumBrist ??= {})[SIM.rumNyckel(r)] = b * SIM.FORVANTAN.bristTim / SIM.FORVANTAN.brist; };

SCENARIER.mattor = {
  text: 'Steg 16.3.3: mattan är rummets och ingens egen. Den vävs till det rum där bristen på finhet är störst bland dem vävaren får bygga i (familjens hus och byns hus). En by med vävstol, lintyg och tekniken Matta, ett familjehus och ett hus utan ägare där folk sover under sin förväntan (finBrist 0,8 i båda): inom två dygn (två år i spelet) ligger en matta utan ägare i båda, den i familjens hus vävd av någon i familjen, och ett rum utan brist får ingen',
  kor: () => {
    const s = testBy(10, b => { const h = vuxna(b).map(p => hemma(b, p)?.h).filter(h => h?.klar); return h.some(x => x!.ag !== undefined) && h.some(x => x!.ag === undefined); });
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000); SIM.setAmount(s, 'lintyg', 40);
    if (!SIM.stationerOf(s).some(t => t.k === 'vavstol' && SIM.isKlar(t))) medBank(s, 'vavstol');
    for (const q of vuxna(s)) q.tek = { ...q.tek, vavstol: 1, matta: 1 };
    const v = vuxna(s), fp = v.find(p => hemma(s, p)?.h?.ag !== undefined)!, bp = v.find(p => { const x = hemma(s, p); return x?.h?.klar && x.h.ag === undefined; })!;
    const fam = hemma(s, fp)!, by = hemma(s, bp)!, familj = SIM.familjOf(s, fam.h!.ag!);
    const annat = SIM.gridOf(s).rooms.find(r => r !== fam.r && r !== by.r && r.tiles.length > 3 && SIM.husById(s, r.hus)?.klar);
    s.rumBrist = {}; medBrist(s, fam.r, 0.8); medBrist(s, by.r, 0.8);
    const fore = [SIM.finBrist(s, fam.r), SIM.finBrist(s, by.r)];
    const gamla = new Set(SIM.stationerOf(s).map(t => t.id)); // mattorna som redan låg i byn räknas inte
    const mattaI = (r: SIM.Rum) => { const set = new Set(r.tiles); return SIM.stationerOf(s).find(t => !gamla.has(t.id) && !!SIM.stationDef(t.k)?.golv && SIM.isKlar(t) && set.has(t.y * SIM.W + t.x)); };
    // ett rum utan brist: ingen där sover under sin förväntan (det som de som sover där lägger till tas bort)
    const utan = () => { if (annat) delete s.rumBrist![SIM.rumNyckel(annat)]; };
    const vikt = MATTOR_ID().map(k => SIM.PROJEKT[k]!.vikt); for (const k of MATTOR_ID()) SIM.PROJEKT[k]!.vikt = 200; // pyntet väger lite mot maten; här väger det mer, så att det hinns på två dygn
    let h = 0;
    try { while (!(mattaI(fam.r) && mattaI(by.r)) && h < 48) { kor(s, 1, utan); h++; if (SIM.amountOf(s, 'lintyg') < 10) SIM.setAmount(s, 'lintyg', 40); } } finally { MATTOR_ID().forEach((k, i) => { SIM.PROJEKT[k]!.vikt = vikt[i]; }); }
    const mf = mattaI(fam.r), mb = mattaI(by.r), ma = annat && mattaI(annat);
    const avFam = !!mf?.vem?.length && mf.vem.some(id => familj.some(q => q.id === id));
    return [
      [`familjens och byns rum saknar finhet (${fore.map(x => x.toFixed(2)).join(', ')})`, fore.every(x => Math.abs(x - 0.8) < 1e-9)],
      [`inom två dygn ligger en matta i familjens rum (${mf ? `${mf.k} efter ${h} timmar` : 'ingen'}) och i byns (${mb?.k ?? 'ingen'})`, !!mf && !!mb],
      [`mattorna har ingen ägare (${mf?.ag}, ${mb?.ag})`, !!mf && !!mb && mf.ag === undefined && mb.ag === undefined],
      [`mattan i familjens hus är vävd av någon i familjen (${mf?.vem?.map(id => SIM.byId(s, id)?.name).join(', ') ?? 'ingen'})`, avFam],
      [`ett rum utan brist får ingen matta (${annat ? ma?.k ?? 'ingen' : 'inget sådant rum'})`, !!annat && !ma],
    ];
  },
};

SCENARIER.kokrum = {
  text: 'Steg 16.3.5: köket blir ett rum där ingen sover. Ett familjehus delas med en mellanvägg med en öppning, och bygget ger det ena rummet funktionen kök (Hus.rumNy): när väggen är byggd är rummet ett kök utan sovplatser, en härd som byggs hamnar där, en halmbädd som stod där bärs till det andra rummet, och rummet är ett kök efter en förlängning och efter att huset köpts. En förlängning vars gamla vägg gränsar till båda rummen ger ingen ritning',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s);
    let h = medHus(s)!;
    for (let i = 0; i < 3 && h && Math.max(h.w, h.h) - 2 < 2 * SIM.HUS.minSida + 2; i++) { s.byggSok = undefined; h = medHus(s)!; } // (ett hus som är långt nog att dela)
    const a = SIM.living(s).find(p => ageOf(p, s.now) >= ALDER.vuxen)!;
    h.ag = a.id; h.fn = 'familjehus'; h.namn = SIM.husNamn(a.name); SIM.touch(s);
    const iw = h.w - 2, ih = h.h - 2, lang = iw >= ih, m = SIM.HUS.minSida, tvars = lang ? ih : iw;
    const utFor = (b: SIM.State) => SIM.BYGGATGARDER.byggaUt.foresla(b, { fn: 'familjehus', a: { v: 1, plats: 0, hus: h.id }, sc: 0 }, () => true);
    // åt sidorna som båda rummen ligger mot, med elden långt bort (ett hus byggs inte ut närmare elden än PLAN.utEld)
    const tvarsUt = () => { const at = s.fire.at; s.fire.at = { x: h.x - 12, y: h.y + 2 }; try { return utFor(s).filter(f => lang ? f.h > h.h : f.w > h.w).length; } finally { s.fire.at = at; } };
    const tvarsFore = tvarsUt(); // (ett rum)
    // mellanväggen tvärs över huset, med en öppning i mitten (som Dela upp i byggplan.ts); köket, det större rummet, ligger öster (söder) om den
    for (let i = 0; i < tvars; i++) {
      const x = lang ? h.x + 1 + m : h.x + 1 + i, y = lang ? h.y + 1 + i : h.y + 1 + m;
      SIM.bytMaterial(SIM.bitAt(s, x, y)!, i === Math.floor(tvars / 2) ? 'oppning' : 'timmer');
    }
    const kx = lang ? h.x + 2 + m : h.x + 1, ky = lang ? h.y + 1 : h.y + 2 + m, sx = h.x + 1, sy = h.y + 1; // kökets och sovrummets översta vänstra golvruta
    h.rumNy = { [String(ky * SIM.W + kx)]: 'kok' };
    // en halmbädd i köket, ägarens
    const bx = lang ? h.x + h.w - 2 : h.x + 1, by = lang ? h.y + 1 : h.y + h.h - 2;
    const badd: SIM.Station = { id: 9e5, k: 'halmbadd', x: bx, y: by, kvar: 0, inne: 1, ag: a.id };
    (s.stationer ??= []).push(badd); SIM.touch(s);
    const fore = SIM.rumFnId(s, SIM.roomAt(s, kx, ky)!);
    byggKlart(s, h);
    const kok = () => SIM.roomAt(s, kx, ky);
    const iRum = (r: SIM.Rum | undefined, x: number, y: number) => !!r && r.tiles.includes(y * SIM.W + x); // (rummen räknas om när husen ändras: jämför rutorna)
    const arKok = () => !!kok() && !iRum(kok(), sx, sy) && SIM.rumFnId(s, kok()!) === 'kok';
    const efterVagg = arKok(), platser = kok() ? SIM.sovplatser(s, kok()!) : -1;
    const hard = SIM.stationSite(s, 'harden', a), hardRum = hard && SIM.roomAt(s, hard.x, hard.y);
    kor(s, 1);
    const mal = badd.flytt ? SIM.roomAt(s, badd.flytt.x, badd.flytt.y) : SIM.roomAt(s, badd.x, badd.y);
    const bars = iRum(mal, sx, sy) && !badd.isar;
    // förlängningarna: åt kökets sida går det, och den vars gamla vägg gränsar till båda rummen ger ingen ritning
    const bada = tvarsUt();
    // ett hus av två rektanglar, ett rum i var (som husen i en rad, steg 16.3.6): köket förlängs åt sitt håll
    const v = lang ? 1 + m : 0, u = lang ? 0 : 1 + m;
    SIM.setRek(h, [{ x: h.x, y: h.y, w: lang ? v + 1 : h.w, h: lang ? h.h : u + 1 }, { x: h.x + v, y: h.y + u, w: h.w - v, h: h.h - u }]); SIM.touch(s);
    const fs = utFor(s), kokSida = fs.find(f => lang ? f.x + f.w > h.x + h.w : f.y + f.h > h.y + h.h);
    if (kokSida) { SIM.byggUt(s, kokSida, a, false); byggKlart(s, h); byggKlart(s, h); }
    const efterUt = !!kokSida && !h.ut && arKok();
    h.ag = undefined; SIM.touch(s);
    const kopare = SIM.living(s).find(p => p !== a && ageOf(p, s.now) >= ALDER.vuxen)!;
    SIM.put(s, 'silver', 2000, { [kopare.id]: 2000 });
    const kopt = SIM.kopHus(s, h, kopare.id) !== false && h.ag === kopare.id;
    const efterKop = kopt && arKok();
    return [
      [`före bygget är rummet inget kök (${fore}), när mellanväggen är byggd är det ett kök (${efterVagg ? 'ja' : 'nej'})`, fore !== 'kok' && efterVagg],
      [`köket har inga sovplatser (${platser})`, platser === 0],
      [`en härd som byggs hamnar i köket (${hardRum ? iRum(hardRum, kx, ky) ? 'köket' : 'ett annat rum' : 'ingen plats'})`, iRum(hardRum, kx, ky)],
      [`halmbädden i köket bärs till sovrummet (${badd.isar ? 'plockas isär' : iRum(mal, sx, sy) ? 'sovrummet' : 'står kvar'})`, bars],
      [`köket är ett kök efter en förlängning (${kokSida ? efterUt ? 'ja' : 'nej' : `ingen förlängning åt köket av ${fs.map(f => `${f.x - h.x},${f.y - h.y} ${f.w}×${f.h}`).join('; ')} (hus ${h.w}×${h.h})`})`, efterUt],
      [`och efter att huset köpts (${kopt ? efterKop ? 'ja' : 'nej' : 'inget köp'})`, efterKop],
      [`en förlängning vars gamla vägg gränsar till båda rummen ger ingen ritning (${tvarsFore} före mellanväggen, ${bada} efter)`, tvarsFore > 0 && bada === 0],
    ];
  },
};

// ett par (a kan härden om harden) och barn barn, utan andra släktband i byn
function parMedBarn(barn: number, harden: boolean) {
  const s = SIM.createState(6, START); klockan(s);
  if (s.seder?.v) s.seder.v.forsiktighet = 0; // (huset byggs för dem som finns, utan marginal)
  const [a, b] = SIM.living(s).filter(p => ageOf(p, s.now) >= ALDER.vuxen && p.mother === undefined);
  for (const q of SIM.living(s)) { q.tek = { ...q.tek, harden: 0, ortkok: 0 }; if (q !== a && q !== b && q.partner !== undefined) q.partner = undefined; }
  a.partner = b.id; b.partner = a.id;
  for (const q of SIM.living(s)) if (q !== a && q !== b && (q.mother === a.id || q.father === a.id || q.mother === b.id || q.father === b.id)) { q.mother = undefined; q.father = undefined; }
  for (let i = 0; i < barn; i++) { const c = nyInvanare(s, i % 2 ? 'm' : 'k', 4 + i); c.mother = a.sex === 'k' ? a.id : b.id; c.father = a.sex === 'k' ? b.id : a.id; }
  if (harden) a.tek = { ...a.tek, harden: 1 };
  return { s, a, n: SIM.familjOf(s, a.id).length };
}
// rutorna bredvid biten q som ligger utanför husets rektanglar
const utanfor = (h: SIM.Hus, q: { x: number; y: number }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: q.x + dx, y: q.y + dy })).filter(u => !SIM.iHusRek(h, u.x, u.y));
// når man elden från en ytterdörr i huset h?
const narElden = (s: SIM.State, h: SIM.Hus) => {
  const e = SIM.eldPlats(s), g = SIM.groundOf(s);
  return SIM.bitsOf(s).filter(q => q.hus === h.id && q.k === 'oppning').some(q => utanfor(h, q).some(u => !!findPath(g, u.x + 0.5, u.y + 0.5, e.x + 0.5, e.y + 0.5)));
};

// Nytt rum (steg 16.3.9): ett hus åt familjen i s med ett rum långt nog för en mellanvägg, och förslagen för det
const forbB = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as never;
const nyttRumFor = (s: SIM.State, h: SIM.Hus) => SIM.BYGGATGARDER.nyttRum.foresla(s, forbB, () => true).filter(f => f.hus === h);
// ett hus med ett rum (som en sovsal) där familjen bor
function familjensHus(s: SIM.State, a: SIM.Person, plats = SIM.familjOf(s, a.id).length) {
  const h = SIM.planeraHus(s, 'sovsal', { v: 1, plats })!;
  byggKlart(s, h);
  h.ag = a.id; h.fn = 'familjehus'; h.namn = SIM.husNamn(a.name); SIM.touch(s);
  return h;
}
// mellanväggen byggs som i byggplanen (utfor i byggplan.ts) och huset blir klart
function byggVaggen(s: SIM.State, h: SIM.Hus, f: ReturnType<typeof nyttRumFor>[number]) {
  for (const q of f.ritning) SIM.bytMaterial(SIM.bitAt(s, q.x, q.y)!, q.m);
  if (f.rumNy) h.rumNy = { ...h.rumNy, ...f.rumNy };
  SIM.touch(s); byggKlart(s, h);
}
const husRum = (s: SIM.State, h: SIM.Hus) => SIM.gridOf(s).rooms.filter(r => r.hus === h.id && r.tiles.length);
SCENARIER.nyttrum = {
  text: 'Steg 16.3.9: Nytt rum. Ett familjehus med ett rum, en härd i ena änden och fyra som sover i den andra, får en mellanvägg mellan dem; när den är klar är härdens sida ett kök, ingen sover där och raden Rök där man sover finns inte i husets rum. En familj på fem i ett rum utan kök får ett sovrum med pluset Eget rum, också när familjen är fattig. Ett rum där två sover utan något minus får ingen ritning',
  kor: () => {
    // härden i ena änden av ett hus där fyra sover
    const { s, a, n } = parMedBarn(2, true), h = familjensHus(s, a, 9), lang = h.w >= h.h;
    const hx = lang ? h.x + h.w - 3 : h.x + 1, hy = lang ? h.y + 1 : h.y + h.h - 3;
    (s.stationer ??= []).push({ id: 9e5, k: 'harden', x: hx, y: hy, kvar: 0, inne: 1 }); SIM.touch(s);
    const fore = husRum(s, h).flatMap(r => SIM.rumMinus(s, r).map(m => m.namn));
    const f = nyttRumFor(s, h).find(q => !q.oppnas.length);
    if (f) byggVaggen(s, h, f);
    const kok = SIM.roomAt(s, hx, hy), rum = husRum(s, h).length;
    const folkKok = kok ? SIM.rumInfo(s, kok).folk : -1, rok = husRum(s, h).some(r => SIM.rumMinus(s, r).some(m => m.namn === 'Rök där man sover'));
    // en fattig familj på fem i ett rum utan kök
    const fem = parMedBarn(3, false), h5 = familjensHus(fem.s, fem.a, 8), fam5 = SIM.familjOf(fem.s, fem.a.id);
    for (const q of SIM.living(fem.s)) if (!fam5.includes(q)) SIM.put(fem.s, 'silver', 50, { [q.id]: 50 });
    const over = SIM.hemOverskott(fem.s, fem.a.id), f5 = nyttRumFor(fem.s, h5).find(q => !q.oppnas.length);
    if (f5) byggVaggen(fem.s, h5, f5);
    const eget = SIM.RUM_PLUS.find(p => p.id === 'eget')!, egetRum = husRum(fem.s, h5).some(r => eget.krav(SIM.rumTaggar(fem.s, r) as Set<string>, false) && SIM.rumInfo(fem.s, r).folk >= 1);
    // två som sover i ett rum utan något minus
    const tva = parMedBarn(0, false), h2 = familjensHus(tva.s, tva.a), minus2 = husRum(tva.s, h2).flatMap(r => SIM.rumMinus(tva.s, r).map(m => m.namn)), f2 = nyttRumFor(tva.s, h2);
    return [
      [`fyra sover i huset med härden (${n}), och där är rök där man sover (${fore.join(', ') || 'inget minus'})`, n === 4 && fore.includes('Rök där man sover')],
      [`byggplanen vill bygga en mellanvägg (${f ? `värde ${f.varde.toFixed(2)}, ${f.ritning.length} rutor` : 'ingen ritning'})`, !!f && f.varde > 0],
      [`när den är klar har huset två rum och härdens sida är ett kök (${rum} rum, ${kok ? SIM.rumFnId(s, kok) : 'inget rum'})`, rum === 2 && !!kok && SIM.rumFnId(s, kok) === 'kok' && !h.rumNy],
      [`ingen sover i köket (${folkKok}) och raden Rök där man sover finns inte i husets rum (${rok ? 'finns' : 'finns inte'})`, folkKok === 0 && !rok],
      [`en fattig familj på fem (överskott ${over.toFixed(2)}) i ett rum utan kök får ett sovrum med pluset Eget rum (${f5 ? `värde ${f5.varde.toFixed(2)}` : 'ingen ritning'}, ${egetRum ? 'eget rum' : 'inget eget rum'})`, fam5.length === 5 && over === 0 && !!f5 && egetRum],
      [`ett rum där två sover utan något minus (${minus2.join(', ') || 'inget minus'}) får ingen ritning (${f2.length})`, !minus2.length && f2.length === 0],
    ];
  },
};

SCENARIER.nyttflygel = {
  text: 'Steg 16.3.10: Nytt rum med en flygel. Ett litet hus där ett par sover vid härden och ingen rak mellanvägg går får en flygel; när den är klar är det gamla rummet ett kök, bädden står i flygeln, de som sover där vilar utan raden Rök där man sover, och husFel hittar inget',
  kor: () => {
    const { s, a } = parMedBarn(0, false), h = SIM.planeraHus(s, 'familjehus', { v: 1, plats: 2, ag: a.id });
    if (!h) return [['paret får ett hus', false]];
    byggKlart(s, h);
    const r0 = husRum(s, h)[0], ix = Math.min(...r0.tiles.map(i => i % SIM.W)), iy = Math.min(...r0.tiles.map(i => Math.floor(i / SIM.W)));
    (s.stationer ??= []).push({ id: 9e5, k: 'harden', x: ix, y: iy, kvar: 0, inne: 1 });
    const hard = (i: number) => i % SIM.W - ix < 2 && Math.floor(i / SIM.W) - iy < 2; // (härden tar 2 × 2 rutor i rummets hörn)
    const fri = r0.tiles.find(i => !hard(i) && !hard(i + 1) && r0.tiles.includes(i + 1)) ?? r0.tiles[r0.tiles.length - 2];
    const badd: SIM.Station = { id: 9e5 + 1, k: 'halmbadd', x: fri % SIM.W, y: Math.floor(fri / SIM.W), kvar: 0, inne: 1, ag: a.id };
    s.stationer.push(badd); SIM.touch(s);
    const nyckel = SIM.rumNyckel(r0), fs = nyttRumFor(s, h), vagg = fs.filter(f => !f.oppnas.length), fl = fs.find(f => f.oppnas.length);
    if (fl) { SIM.byggUt(s, fl, a, true); h.rumNy = { ...h.rumNy, ...fl.rumNy }; byggKlart(s, h); byggKlart(s, h); }
    const gamla = () => SIM.gridOf(s).rooms.find(r => r.hus === h.id && SIM.rumNyckel(r) === nyckel);
    const iGamla = (x: number, y: number) => !!gamla()?.tiles.includes(y * SIM.W + x);
    let t = 0;
    while (t < 24 && (badd.flytt || iGamla(badd.x, badd.y))) { kor(s, 1); t++; }
    const kok = gamla(), bRum = SIM.roomAt(s, badd.x, badd.y), rok = !!bRum && SIM.rumMinus(s, bRum).some(m => m.namn === 'Rök där man sover'), fel = SIM.husFel(s);
    return [
      [`ingen rak mellanvägg går (${vagg.length}) men en flygel gör det (${fl ? `värde ${fl.varde.toFixed(2)}` : 'ingen'})`, !vagg.length && !!fl && fl.varde > 0],
      [`när den är klar har huset två rektanglar och det gamla rummet är ett kök (${h.rek.length}, ${kok ? SIM.rumFnId(s, kok) : 'inget rum'})`, h.rek.length === 2 && !h.ut && !!kok && SIM.rumFnId(s, kok) === 'kok'],
      [`bädden står i flygeln (${bRum && !iGamla(badd.x, badd.y) ? `efter ${t} timmar` : 'står kvar i köket'}) och där är ingen rök där man sover (${rok ? 'rök' : 'ingen rök'})`, !!bRum && !iGamla(badd.x, badd.y) && bRum.hus === h.id && !rok],
      [`husFel hittar inget (${fel ?? 'inget fel'})`, !fel],
    ];
  },
};

SCENARIER.husrum = {
  text: 'Steg 16.3.6: nya hus ritas ur sina rum. En familj på fem där någon kan härden får ett familjehus med tre rum (paret, barnen, köket) med öppningar emellan och en ytterdörr som når elden; köket blir ett kök när huset är klart; en familj som inte kan härden eller örtköket får två rum; inget rum saknar öppning, och loggen säger fem sovplatser',
  kor: () => {
    const familj = (harden: boolean) => { const f = parMedBarn(3, harden); return { ...f, h: SIM.planeraHus(f.s, 'familjehus', { v: 1, plats: f.n, ag: f.a.id }) }; };
    const { s, n, h } = familj(true);
    const rek = h?.rek.length ?? 0, nyckel = h?.rumNy && Object.keys(h.rumNy)[0];
    // ytterdörren och öppningarna
    const dorrar = h ? SIM.bitsOf(s).filter(q => q.hus === h.id && q.k === 'oppning') : [];
    const yttre = dorrar.filter(q => utanfor(h!, q).length);
    const e = SIM.eldPlats(s), g = SIM.groundOf(s);
    const ut = yttre[0] && utanfor(h!, yttre[0])[0];
    const nar = !!ut && !!findPath(g, ut.x + 0.5, ut.y + 0.5, e.x + 0.5, e.y + 0.5);
    const loggFore = s.log.length;
    if (h) byggKlart(s, h);
    const kok = nyckel ? SIM.gridOf(s).rooms.find(r => r.hus === h!.id && SIM.rumNyckel(r) === nyckel) : undefined;
    const arKok = !!kok && SIM.rumFnId(s, kok) === 'kok' && !h!.rumNy;
    const rum = h ? SIM.gridOf(s).rooms.filter(r => r.hus === h.id && r.tiles.length).length : 0;
    const fel = SIM.husFel(s), rad = s.log.slice(loggFore).find(l => l.text.includes('sova under tak'))?.text ?? '';
    const utan = familj(false), rek2 = utan.h?.rek.length ?? 0;
    return [
      [`familjen är ${n} och får ett hus med tre rum (${rek} rektanglar, ${rum} rum: ${h?.rek.map(r => `${r.w - 2}×${r.h - 2}`).join(', ')})`, n === 5 && rek === 3 && rum === 3],
      [`öppningar mellan rummen och en ytterdörr som når elden (${dorrar.length - yttre.length} inne, ${yttre.length} ute, ${nar ? 'når elden' : 'når inte elden'})`, dorrar.length - yttre.length >= 2 && yttre.length === 1 && nar], // (två rum som rör vid varandra får en öppning, steg 16.3.7)
      [`det sista rummet blir ett kök när huset är klart (${kok ? SIM.rumFnId(s, kok) : 'inget kök planerat'})`, arKok],
      [`en familj som inte kan härden eller örtköket får två rum (${rek2})`, rek2 === 2],
      [`inget rum saknar öppning (${fel ?? 'inget fel'}), och loggen säger fem sovplatser (${rad})`, !fel && rad.includes('Nu kan fem sova')],
    ];
  },
};

// är rektanglarna något annat än en rektangel (ett L, T eller U)? Den yttre rektangeln har rutor utanför dem
const arL = (reks: SIM.Rek[]) => {
  const x0 = Math.min(...reks.map(q => q.x)), y0 = Math.min(...reks.map(q => q.y)), x1 = Math.max(...reks.map(q => q.x + q.w)), y1 = Math.max(...reks.map(q => q.y + q.h));
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!reks.some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)) return true;
  return false;
};
SCENARIER.husform = {
  text: 'Steg 16.3.7: husets form följer av rummen och platsen. Ett par där en kan härden får ett rum för paret och ett kök. På öppen mark byggs den billigaste formen (husFormer); där bara ett L-format område går att bygga på blir huset ett L med två rektanglar, varje rum har en öppning, dörren når elden och en lagerplats i L:ets tomma hörn står kvar',
  kor: () => {
    // öppen mark
    const o = parMedBarn(0, true), h = SIM.planeraHus(o.s, 'familjehus', { v: 1, plats: o.n, ag: o.a.id });
    const rum = SIM.BYGGNADER.familjehus.rum!(o.s, { v: 1, plats: o.n, ag: o.a.id }, o.n);
    const mat = (k: string) => h ? SIM.bitsOf(o.s).find(q => q.hus === h.id && q.k === k)?.m ?? '' : '';
    const former = h ? SIM.husFormer(rum, mat('vagg'), mat('golv')) : [];
    const nu = h ? SIM.ritningKostnad(SIM.formRitning(h.rek, undefined, mat('vagg'), mat('golv'))) : 0; // (utan dörren, som formerna)
    // ett L: den billigaste formen som inte är en rektangel, och bara dess rutor går att bygga på, någonstans nära elden
    const L = former.find(f => arL(f.form));
    let lh: SIM.Hus | undefined, ls: SIM.State | undefined, horn: { x: number; y: number } | undefined;
    const e0 = SIM.eldPlats(parMedBarn(0, true).s);
    for (let r = 4; r < 16 && !lh && L; r++) for (let dy = -r; dy <= r && !lh; dy++) for (let dx = -r; dx <= r && !lh; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const px = e0.x + dx, py = e0.y + dy, reks = L.form.map(q => ({ x: q.x + px, y: q.y + py, w: q.w, h: q.h }));
      const i = (x: number, y: number) => reks.some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
      const yt = { x: Math.min(...reks.map(q => q.x)), y: Math.min(...reks.map(q => q.y)), w: Math.max(...reks.map(q => q.x + q.w)) - Math.min(...reks.map(q => q.x)), h: Math.max(...reks.map(q => q.y + q.h)) - Math.min(...reks.map(q => q.y)) };
      // en ruta i det tomma hörnet: i den yttre rektangeln men inte i någon av rektanglarna
      let c: { x: number; y: number } | undefined;
      for (let y = yt.y; y < yt.y + yt.h && !c; y++) for (let x = yt.x; x < yt.x + yt.w && !c; x++) if (!i(x, y)) c = { x, y };
      const f = parMedBarn(0, true);
      if (!c || !SIM.inMap(c.x, c.y)) continue;
      SIM.zonesOf(f.s).push({ x: c.x, y: c.y, w: 1, h: 1, namn: 'Hörnlagret' }); SIM.touch(f.s);
      const q = SIM.planeraHus(f.s, 'familjehus', { v: 1, plats: f.n, ag: f.a.id }, t => i(t % SIM.W, Math.floor(t / SIM.W)));
      if (q) { lh = q; ls = f.s; horn = c; }
    }
    const lrek = lh?.rek.length ?? 0, ar = !!lh && arL(lh.rek);
    if (lh && ls) byggKlart(ls, lh);
    const fel = ls ? SIM.husFel(ls) : 'inget hus', kvar = !!ls && SIM.zonesOf(ls).some(z => z.namn === 'Hörnlagret' && z.x === horn!.x && z.y === horn!.y);
    const nar = !!lh && !!ls && narElden(ls, lh);
    return [
      [`paret får ett rum och ett kök (${rum.map(r => r.fn).join(', ')})`, rum.length === 2 && rum.some(r => r.fn === 'kok')],
      [`på öppen mark byggs den billigaste formen (${nu.toFixed(1)}, billigast ${former[0]?.kostnad.toFixed(1)})`, !!h && Math.abs(nu - (former[0]?.kostnad ?? -1)) < 1e-6],
      [`där bara ett L går att bygga på blir huset ett L (${lrek} rektanglar, ${ar ? 'inte en rektangel' : 'en rektangel'}: ${JSON.stringify(lh?.rek)})`, lrek === 2 && ar],
      [`varje rum har en öppning (${fel ?? 'inget fel'}) och dörren når elden (${nar})`, !fel && nar],
      [`lagerplatsen i L:ets tomma hörn står kvar (${JSON.stringify(horn)})`, kvar],
    ];
  },
};


SCENARIER.flygel = {
  text: 'Steg 16.3.8: flygeln. Ett hus vars sidor inte kan förlängas (rutorna vid väggarnas ändar går inte att bygga på) men där en flygel ryms mot mitten av en vägg får en flygel; när den är klar har huset två rektanglar, utbyggnaden är klar, flygeln är ett eget rum med en öppning in i huset, inget rum saknar öppning och fler kan sova under tak. Där både förlängning och flygel ryms väljs den med mest värde per kostnad',
  kor: () => {
    const nytt = () => { const f = parMedBarn(0, false); const h = SIM.planeraHus(f.s, 'familjehus', { v: 1, plats: f.n, ag: f.a.id })!; byggKlart(f.s, h); return { ...f, h }; };
    const { s, a, h } = nytt();
    // rutorna vid ändarna av remsan utanför varje vägg: en förlängning behöver hela remsan, en flygel mitt på väggen inte
    const r = h.rek[0], spärr = new Set<number>();
    for (const [x, y] of [[r.x + r.w, r.y], [r.x + r.w, r.y + r.h - 1], [r.x - 1, r.y], [r.x - 1, r.y + r.h - 1], [r.x, r.y - 1], [r.x + r.w - 1, r.y - 1], [r.x, r.y + r.h], [r.x + r.w - 1, r.y + r.h]]) spärr.add(y * SIM.W + x);
    const okAt = (i: number) => !spärr.has(i) && SIM.byggbart(s).okAt(i);
    const u = { fn: 'familjehus' as SIM.Fn, a: { v: 1, plats: 4, ag: a.id, hus: h.id }, sc: 0 };
    const fs = SIM.BYGGATGARDER.byggaUt.foresla(s, u, okAt);
    const flyglar = fs.filter(f => f.rek!.length > h.rek.length), langre = fs.filter(f => f.rek!.length === h.rek.length);
    const sov0 = SIM.husSovPersoner(s, h), f = flyglar.sort((p, q) => q.varde / q.kostnad - p.varde / p.kostnad)[0];
    if (f) { SIM.byggUt(s, f, a, false); byggKlart(s, h); }
    const rum = SIM.gridOf(s).rooms.filter(q => q.hus === h.id && q.tiles.length);
    const iFlygel = f && rum.find(q => q.tiles.every(i => { const x = i % SIM.W, y = Math.floor(i / SIM.W); return x > f.x && y > f.y && x < f.x + f.w - 1 && y < f.y + f.h - 1; }));
    const oppning = f && SIM.bitsOf(s).some(b => b.hus === h.id && b.k === 'oppning' && f.oppnas.some(o => o.x === b.x && o.y === b.y));
    const fel = SIM.husFel(s), sov1 = SIM.husSovPersoner(s, h);
    // där båda ryms: byggplanen väljer efter värdet per kostnad
    const b2 = nytt(), u2 = { ...u, a: { ...u.a, ag: b2.a.id, hus: b2.h.id } }, alla = SIM.BYGGATGARDER.byggaUt.foresla(b2.s, u2, SIM.byggbart(b2.s).okAt);
    const bast = [...alla].sort((p, q) => q.varde / Math.max(SIM.PROJEKT_TAL.minKostnad, q.kostnad) - p.varde / Math.max(SIM.PROJEKT_TAL.minKostnad, p.kostnad))[0];
    const vald = SIM.planeraHus(b2.s, 'familjehus', u2.a), valdRek = vald?.ut?.rek.length;
    return [
      [`ingen förlängning ryms (${langre.length}) men en flygel gör det (${flyglar.length})`, !langre.length && flyglar.length > 0],
      [`när flygeln är klar har huset två rektanglar och utbyggnaden är klar (${h.rek.length}, ${h.ut ? 'pågår' : 'klar'})`, h.rek.length === 2 && !h.ut],
      [`flygeln är ett eget rum med en öppning in i huset (${rum.length} rum, ${iFlygel ? 'flygeln är ett rum' : 'inget rum i flygeln'}, ${oppning ? 'öppning' : 'ingen öppning'})`, rum.length === 2 && !!iFlygel && !!oppning],
      [`inget rum saknar öppning (${fel ?? 'inget fel'}) och fler kan sova under tak (${sov0} → ${sov1})`, !fel && sov1 > sov0],
      [`där båda ryms (${alla.filter(q => q.rek!.length > b2.h.rek.length).length} flyglar, ${alla.filter(q => q.rek!.length === b2.h.rek.length).length} förlängningar) väljs den med mest värde per kostnad (${bast?.rek!.length === b2.h.rek.length ? 'förlängning' : 'flygel'}, vald ${valdRek === b2.h.rek.length ? 'förlängning' : valdRek ? 'flygel' : 'ingen'})`, !!vald?.ut && valdRek === bast?.rek!.length && vald.ut.x === bast.x && vald.ut.y === bast.y],
    ];
  },
};

SCENARIER.klining = {
  text: 'Steg 16.3.11: den klinade väggen. Lera på insidan av en timmervägg klinas av den som kan Lerklining, på ungefär fem minuter, och rummet håller värmen bättre. Utan lera i förrådet gräver byn den. En klinad vägg tar eld trögare från en brinnande ruta inne än utifrån, klinan slits och klinas om med en lera, och en vägg som rasar tappar klinan',
  kor: () => {
    // ett rum i ett färdigt hus med minst tre hela timmerväggar
    const timmerRum = (b: SIM.State) => { const g = SIM.gridOf(b); for (const r of g.rooms) { if (!r.tiles.length || !SIM.husById(b, r.hus)?.klar) continue; const w = r.walls.map(i => g.at.get(i)!).filter(x => x?.k === 'vagg' && x.m === 'timmer' && x.b >= 1 && x.c >= SIM.BYGG.laga); if (w.length >= 3) return { r, w }; } return undefined; };
    const s = testBy(10, b => !!timmerRum(b)); klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000);
    const { r: rum, w: vaggar } = timmerRum(s)!, h = SIM.husById(s, rum.hus)!;
    const [v1, v2, v3] = vaggar;
    const v = vuxna(s), p = v[0];
    for (const q of v) q.tek = { ...q.tek, yxa: 1, timmervagg: 1, lerklining: q === p ? 1 : 0 };
    // arbetstiden: den som kan tekniken och har leran i händerna
    const isol0 = SIM.insulation(s, rum);
    v1.kl = 0; SIM.touch(s);
    const jobb = SIM.buildJob(s, p), annan = SIM.buildJob(s, v[1]);
    let min = 0;
    while (v1.kl !== 1 && min < 60) { SIM.workOn(s, p, v1, 60, SIM.KLINA.lera); min++; } // (leran i händerna läggs på när klinan är klar)
    const vant = min * SIM.kunnighet(p.skill.hantverk), klar1 = v1.kl === 1;
    const isol1 = SIM.insulation(s, SIM.gridOf(s).rooms.find(r => r.hus === h.id && r.tiles.length)!);
    // utan lera: byn gräver den och klinar väggen
    SIM.setAmount(s, 'lera', 0); v2.kl = 0; SIM.touch(s);
    const fore = s.stat?.klinat ?? 0, vill = SIM.byggVantar(s, 'lera');
    let grov = false;
    for (let k = 0; k < 12 * 24 * 2 && (s.stat?.klinat ?? 0) === fore; k++) { SIM.step(s, 300); if (living(s).some(q => q.task?.act === 'lera')) grov = true; }
    // elden: från en ruta under tak och utifrån
    const inne = (b: SIM.Bit) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (b.y + dy) * SIM.W + b.x + dx).find(i => SIM.gridOf(s).tak[i] >= 0)!;
    const ute = (b: SIM.Bit) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => (b.y + dy) * SIM.W + b.x + dx).find(i => SIM.gridOf(s).tak[i] < 0 && !SIM.bitAt(s, i % SIM.W, Math.floor(i / SIM.W)))!;
    v3.kl = 1; s.brand = undefined;
    const u = SIM.BRAND.vagg[0] * 0.6, i3 = v3.y * SIM.W + v3.x, brinner = () => !!(s.brand as SIM.Brand | undefined)?.r.some(r => r[0] === i3);
    SIM.tand(s, i3, 'gnista', u, undefined, inne(v3)); const tarInne = brinner(); s.brand = undefined;
    SIM.tand(s, i3, 'gnista', u, undefined, ute(v3)); const tarUte = brinner(); s.brand = undefined;
    // slitaget: under BYGG.laga klinas den om med en lera
    v3.kl = SIM.BYGG.laga + 0.01; SIM.wearBuild(s, 0.02 / SIM.KLINA.slit + 1, 0);
    const sliten = SIM.klinas(v3) && SIM.needOf(v3) === SIM.KLINA.lera && SIM.bitItem(v3) === 'lera';
    SIM.rasar(s, v3);
    return [
      [`den som kan Lerklining tar klinjobbet (${jobb?.bit === v1 ? 'ja' : 'nej'}, med ${jobb?.item}), den som inte kan det tar det inte (${annan?.bit === v1 ? 'ja' : 'nej'})`, jobb?.bit === v1 && jobb.item === 'lera' && annan?.bit !== v1],
      [`klinan är klar på ungefär fem minuter (${min} minuter, ${vant.toFixed(1)} vid full skicklighet)`, klar1 && vant >= 4 && vant <= 6.5],
      [`rummet håller värmen bättre (${isol0.toFixed(3)} → ${isol1.toFixed(3)})`, isol1 > isol0],
      [`utan lera vill förrådet ha den (${vill}), byn gräver (${grov ? 'ja' : 'nej'}) och väggen klinas (${v2.kl ?? '–'}, ${(s.stat?.klinat ?? 0) - fore} klinade)`, vill === SIM.KLINA.lera && grov && (s.stat?.klinat ?? 0) > fore && (v2.kl ?? 0) > 0.9], // (klinan slits redan under steget där den blev klar),
      [`den klinade väggen tar eld utifrån (${tarUte ? 'ja' : 'nej'}) men inte från en ruta inne (${tarInne ? 'ja' : 'nej'}) när talet ligger mellan`, tarUte && !tarInne],
      [`klinan slits under ${SIM.BYGG.laga} och klinas om med en lera (${sliten ? 'ja' : 'nej'})`, sliten],
      [`en vägg som rasar tappar klinan (${v3.kl ?? 'ingen'})`, v3.kl === undefined && v3.klp === undefined && v3.klm === undefined],
    ];
  },
};

SCENARIER.klinplan = {
  lang: true,
  text: 'Steg 16.3.12: byggplanen klinar väggarna där folk sover. En by som kan lerklining och har lera planerar klining i rummet där flest sover först (mest värde per kostnad), ett rum där ingen sover får ingen, och de planerade väggarna blir klinade',
  kor: () => {
    // rummen i färdiga hus med oklinade timmerväggar, och hur många som sover i dem
    const rummen = (b: SIM.State) => { const g = SIM.gridOf(b); return g.rooms.filter(r => r.tiles.length && SIM.husById(b, r.hus)?.klar && !SIM.husById(b, r.hus)?.ut && r.walls.some(i => { const q = g.at.get(i); return q?.k === 'vagg' && SIM.MATERIAL[q.m].klina && q.b >= 1 && q.kl === undefined; })).map(r => ({ r, folk: SIM.rumInfo(b, r).folk })); };
    const s = testBy(10, b => rummen(b).some(x => x.folk >= 1) && rummen(b).some(x => x.folk === 0));
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000); SIM.setAmount(s, 'lera', 20);
    for (const q of vuxna(s)) q.tek = { ...q.tek, lerklining: 1 };
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const f = SIM.BYGGATGARDER.klinaA.foresla(s, behov, () => true), rum = rummen(s);
    const nyckel = (x: number, y: number) => y * SIM.W + x;
    const iRum = (r: SIM.Rum, x: number, y: number) => r.walls.includes(nyckel(x, y));
    const tomma = rum.filter(x => x.folk === 0), tomFors = f.filter(q => tomma.some(t => q.ritning.every(a => iRum(t.r, a.x, a.y)) && !rum.some(o => o.folk > 0 && q.ritning.every(a => iRum(o.r, a.x, a.y)))));
    const bast = [...f].sort((p, q) => q.varde / q.kostnad - p.varde / p.kostnad)[0];
    const folkI = (q?: { ritning: { x: number; y: number }[] }) => q ? Math.max(0, ...rum.filter(x => q.ritning.every(a => iRum(x.r, a.x, a.y))).map(x => x.folk)) : 0;
    const perVagg = (q: typeof f[number]) => folkI(q) / Math.max(1, rum.find(x => q.ritning.every(a => iRum(x.r, a.x, a.y)))?.r.walls.length ?? 1);
    const flestPerVagg = f.length > 0 && f.every(q => perVagg(q) <= perVagg(bast) + 1e-9);
    // byggplanen tar förbättringen (när inget behov för byn är akut), och byn klinar
    const fore = s.stat?.klinaPlan ?? 0, vald = SIM.planForbattra(s);
    const planerade = SIM.bitsOf(s).filter(b => b.k === 'vagg' && b.kl === 0 && !!b.forb);
    const planRum = planerade.length ? rum.find(x => planerade.every(b => iRum(x.r, b.x, b.y))) : undefined;
    const ratt = !!planRum && !!bast && bast.ritning.every(a => planerade.some(b => b.x === a.x && b.y === a.y));
    let h2 = 0;
    for (; h2 < 48 && planerade.length && planerade.some(b => (b.kl ?? 0) < 0.9); h2++) { kor(s, 1); if (SIM.amountOf(s, 'lera') < 4) SIM.setAmount(s, 'lera', 20); for (const q of vuxna(s)) q.tek = { ...q.tek, lerklining: 1 }; }
    const klinade = planerade.filter(b => (b.kl ?? 0) >= 0.9).length;
    return [
      [`ett förslag för varje rum där någon sover (${f.length} förslag, ${rum.filter(x => x.folk > 0).length} rum där folk sover)`, f.length > 0 && f.length <= rum.filter(x => x.folk > 0).length],
      [`ett rum där ingen sover får inget förslag (${tomma.length} sådana rum, ${tomFors.length} förslag)`, tomma.length > 0 && tomFors.length === 0],
      [`det bästa förslaget är rummet med flest som sover per vägg (${folkI(bast)} sover där)`, flestPerVagg],
      [`byggplanen väljer klining (${vald ?? 'inget'}, ${(s.stat?.klinaPlan ?? 0) - fore} planerad) av ${planerade.length} väggar i det bästa rummet${planRum ? `, där ${planRum.folk} sover` : ''}`, vald === 'klinaA' && planerade.length > 0 && ratt],
      [`de planerade väggarna blir klinade (${klinade} av ${planerade.length} efter ${h2} timmar till)`, planerade.length > 0 && klinade === planerade.length],
    ];
  },
};

SCENARIER.golvslag = {
  text: 'Steg 16.3.13: lergolv och stengolv. En fläck bleknar dubbelt så fort på lergolvet, lergolvet blir inte lera i en översvämning, stengolvet tar inte eld, den som sover på stengolv utan bädd vilar sämre och den på trägolv bättre än på jord, och stengolvet slits en tiondel så fort som trägolvet',
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 8);
    const h = medHus(s)!, g = SIM.gridOf(s), rum = g.rooms.find(r => r.hus === h.id && r.tiles.length)!, st = SIM.stationRutor(s);
    const golv = rum.tiles.filter(i => !st.at.has(i)).map(i => g.at.get(i)!).filter(b => b?.k === 'golv');
    if (golv.length < 4) return [[`fyra lediga golvrutor i huset (${golv.length})`, false]];
    const satt = (b: SIM.Bit, m: string) => { b.m = m; b.b = 1; b.mat = SIM.MATERIAL[m].n; b.c = 1; };
    const [gl, gj, gs, gt] = golv as [SIM.Bit, SIM.Bit, SIM.Bit, SIM.Bit];
    satt(gl, 'lergolv'); satt(gj, 'jord'); satt(gs, 'stengolv'); satt(gt, 'tra'); SIM.touch(s);
    const ix = (b: SIM.Bit) => b.y * SIM.W + b.x;
    // fläckarna: fyra timmar på lergolvet och på jordgolvet
    s.flackar = [{ k: 'toa', i: ix(gl), n: 1, t: s.now }, { k: 'toa', i: ix(gj), n: 1, t: s.now }];
    for (let k = 0; k < 4; k++) { s.now += SIM.HOUR; SIM.golvSuger(s, 1); }
    const blek = (b: SIM.Bit) => 1 - SIM.flackNu(SIM.flackarOf(s).find(f => f.i === ix(b))!, s.now);
    const bl = blek(gl), bj = blek(gj);
    // översvämningen: ett jordgolv och ett lergolv där vattnet står
    let vi = -1;
    for (let i = 0; i < SIM.W * SIM.H && vi < 0; i++) if (SIM.iVattnetNu(s, i) && SIM.iVattnetNu(s, i + 1)) vi = i;
    const ny = (i: number, m: string): SIM.Bit => { const b: SIM.Bit = { id: s.nextBit!++, x: i % SIM.W, y: Math.floor(i / SIM.W), k: 'golv', m, b: 1, mat: SIM.MATERIAL[m].n, c: 1 }; SIM.bitsOf(s).push(b); return b; };
    const fj = ny(vi, 'jord'), fl = ny(vi + 1, 'lergolv'); SIM.touch(s);
    const flod0 = s.flod; s.flod = { niva: 1 }; SIM.flodGolv(s); s.flod = flod0;
    const floden = [fj.m, fl.m];
    s.byggen = SIM.bitsOf(s).filter(b => b !== fj && b !== fl); SIM.touch(s);
    // elden: en gnista på stengolvet och på trägolvet
    const brinner = (i: number) => !!(s.brand as SIM.Brand | undefined)?.r.some(r => r[0] === i);
    s.brand = undefined; SIM.tand(s, ix(gs), 'gnista', 0); const sten = brinner(ix(gs)); s.brand = undefined;
    SIM.tand(s, ix(gt), 'gnista', 0); const tra = brinner(ix(gt)); s.brand = undefined;
    // vilan: den som sover på golvet utan bädd
    const p = vuxna(s)[0]!;
    const vila = (b: SIM.Bit) => { p.x = b.x + 0.5; p.y = b.y + 0.5; p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as SIM.Task; const tak = SIM.viloTak(s, p, SIM.roomAt(s, p.x, p.y)); return { tak, v: (tak ? SIM.KROPP[tak] : 0) * SIM.takEffekt(s, p, tak) }; };
    const vj = vila(gj), vs = vila(gs), vt = vila(gt);
    // slitaget: tusen timmar
    satt(gs, 'stengolv'); satt(gt, 'tra'); SIM.wearBuild(s, 1000, 0);
    const kvot = (1 - gs.c) / (1 - gt.c);
    return [
      [`en fläck bleknar dubbelt så fort på lergolv (${(bl * 100).toFixed(1)} % mot ${(bj * 100).toFixed(1)} % på jord på fyra timmar)`, Math.abs(bl - 2 * bj) < 1e-6 && bj > 0],
      [`lergolvet blir inte lera i en översvämning, jordgolvet blir det (${floden.join(', ')})`, vi >= 0 && floden[0] === 'lera' && floden[1] === 'lergolv'],
      [`stengolvet tar inte eld (${sten ? 'brinner' : 'brinner inte'}), trägolvet gör det (${tra ? 'brinner' : 'brinner inte'})`, !sten && tra],
      [`på stengolv utan bädd vilar man ${SIM.RUM.kallGolv} sämre än på jord (${vs.v.toFixed(4)} mot ${vj.v.toFixed(4)}), på trägolv bättre (${vt.v.toFixed(4)}, ${vt.tak})`, vs.tak === 'restTak' && vj.tak === 'restTak' && vs.v < vj.v && Math.abs(vj.v - vs.v - SIM.KROPP.restTak * SIM.RUM.kallGolv) < 1e-9 && vt.tak === 'restGolv' && vt.v > vj.v],
      [`stengolvet slits en tiondel så fort som trägolvet (${kvot.toFixed(3)})`, Math.abs(kvot - 0.1) < 1e-6],
    ];
  },
};

SCENARIER.golvval = {
  text: 'Steg 16.3.14 och 16.3.84: golvet väljs efter rummet. I en by som kan lägga trägolv, lergolv och stengolv byter byggplanen golvet ruta för ruta efter nyttan per kostnad tills köket med härd har stengolv, förrådet lergolv och sovrummet trägolv, och ett rum som redan har det bästa golvet får inget förslag. Byggplanen lägger det förslag som ger mest per kostnad',
  kor: () => {
    const { MATERIAL, BYGGATGARDER, gridOf, husById, rumInfo } = SIM;
    // rummen i färdiga hus: sovrum (folk sover, ingen eld) och förråd (saker ligger där, inget folk)
    const rumMed = (b: SIM.State) => gridOf(b).rooms.filter(r => r.tiles.length >= 6 && husById(b, r.hus)?.klar && !husById(b, r.hus)?.ut).map(r => ({ r, i: rumInfo(b, r) }));
    const sovrum = (x: { i: SIM.RumInfo }) => x.i.sov >= 1 && x.i.eld === 0 && x.i.kok === 0;
    const forrad = (x: { i: SIM.RumInfo }) => x.i.sov + x.i.bord + x.i.kok + x.i.eld + x.i.arbete + (x.i.smedja ?? 0) === 0 && x.i.forvar >= 1;
    const s = testBy(10, b => rumMed(b).some(sovrum) && rumMed(b).filter(forrad).length >= 2);
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000); SIM.setAmount(s, 'lera', 20);
    for (const q of vuxna(s)) q.tek = { ...q.tek, klyvplats: 1, lerklining: 1, byggsten: 1 };
    if (SIM.stenFrakt(s) === Infinity) { const m = SIM.bynsMitt(s), g = SIM.newTing(s, 'kalke', 1, SIM.BYN); g.x = Math.floor(m.x); g.y = Math.floor(m.y); }
    const forr = rumMed(s).filter(forrad), sov = rumMed(s).find(sovrum)!, ff = forr[0], kok = forr[1];
    // köket: ett förråd töms och får en härd som brinner
    const kRutor = new Set(kok.r.tiles);
    s.stackar = (s.stackar ?? []).filter(a => !kRutor.has(a.y * SIM.W + a.x));
    s.stationer = SIM.stationerOf(s).filter(t => !SIM.stationRutor(s).at.has(t.y * SIM.W + t.x) || !kRutor.has(t.y * SIM.W + t.x) || !SIM.stationDef(t.k)?.forvar);
    SIM.touch(s);
    const upp = SIM.stationRutor(s).at, plats = kok.r.tiles.find(i => [0, 1, SIM.W, SIM.W + 1].every(d => kRutor.has(i + d) && !upp.has(i + d)));
    if (plats === undefined) return [[`plats för en härd i köket`, false]];
    const hard: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'harden', x: plats % SIM.W, y: Math.floor(plats / SIM.W), kvar: 0, inne: 1 };
    s.stationer.push(hard); SIM.nyEld(s, hard, true); SIM.touch(s);
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    // golven i de tre rummen sätts till jord, så att varje rum får ett förslag
    const g = gridOf(s), golvI = (r: SIM.Rum) => r.tiles.map(t => g.at.get(t)).filter((q): q is SIM.Bit => q?.k === 'golv' && q.b >= 1);
    for (const x of [kok, ff, sov]) for (const q of golvI(x.r)) { q.m = 'jord'; q.mat = 0; }
    SIM.touch(s);
    // golvet byts ruta för ruta när ett annat material gör mer nytta per kostnad (steg 16.3.84): förslagen läggs tills inget
    // rum i de tre får fler, och rummets golv är då det som byggplanen till slut lägger där
    const iRum = (r: SIM.Rum, q: { ritning: { x: number; y: number }[] }) => r.tiles.includes(q.ritning[0].y * SIM.W + q.ritning[0].x);
    const forst = BYGGATGARDER.battreGolv.foresla(s, behov, () => true), forstI = (r: SIM.Rum) => forst.find(q => iRum(r, q))?.ritning[0].m ?? 'inget';
    for (let n = 0; n < 500; n++) {
      const fs = BYGGATGARDER.battreGolv.foresla(s, behov, () => true).filter(q => [kok, ff, sov].some(x => iRum(x.r, q)));
      if (!fs.length) break;
      for (const q of fs) { const b = SIM.bitAt(s, q.ritning[0].x, q.ritning[0].y)!; b.m = q.ritning[0].m; b.mat = 1; b.b = 1; }
      SIM.touch(s);
    }
    const golvetI = (r: SIM.Rum) => { const ms = [...new Set(golvI(r).map(q => q.m))]; return ms.length === 1 ? ms[0] : ms.join('+'); };
    const kInfo = rumInfo(s, kok.r), mKok = golvetI(kok.r), mFor = golvetI(ff.r), mSov = golvetI(sov.r);
    for (const x of [kok, ff]) for (const q of golvI(x.r)) { q.m = 'jord'; q.mat = 0; }
    SIM.touch(s);
    // sovrummet har redan trägolv: inget förslag där
    for (const q of golvI(sov.r)) { q.m = 'tra'; q.mat = 1; }
    SIM.touch(s);
    const f2 = BYGGATGARDER.battreGolv.foresla(s, behov, () => true), sovEfter = f2.filter(q => sov.r.tiles.includes(q.ritning[0].y * SIM.W + q.ritning[0].x)).length;
    // byggplanen tar det förslag som ger mest per kostnad och byter golvet (väggarna är redan klinade, så att golvet prövas för sig)
    for (const q of SIM.bitsOf(s)) if (q.k === 'vagg' && MATERIAL[q.m].klina && q.kl === undefined) q.kl = 1;
    const bast = [...f2].sort((p, q) => q.varde / q.kostnad - p.varde / p.kostnad)[0];
    const vald = SIM.planForbattra(s), lagd = bast && SIM.bitAt(s, bast.ritning[0].x, bast.ritning[0].y);
    return [
      [`köket med härd får till slut stengolv (${mKok}, först ${forstI(kok.r)}; eld ${kInfo.eld}, kök ${kInfo.kok})`, kInfo.eld >= 1 && mKok === 'stengolv'],
      [`förrådet får lergolv (${mFor}, först ${forstI(ff.r)})`, mFor === 'lergolv'],
      [`sovrummet får till slut trägolv (${mSov}, först ${forstI(sov.r)})`, mSov === 'tra'],
      [`ett rum som redan har trägolv får inget förslag (${sovEfter})`, sovEfter === 0],
      [`byggplanen lägger det bästa förslaget (${vald ?? 'inget'}, ${lagd ? `${MATERIAL[lagd.m].namn}, byggt ${lagd.b}` : '–'})`, vald === 'battreGolv' && !!lagd && lagd.m === bast!.ritning[0].m && lagd.b === 0 && !!lagd.forb],
    ];
  },
};

SCENARIER.golvkostnad = {
  text: 'Steg 16.3.84: golvet byts när ett annat material gör mer nytta i rummet per kostnad. I en verkstad (folk arbetar där, ingen sover, ingen eld, inget förråd) ger stengolv lite mer än trägolv men kostar mycket mer: byggplanen föreslår trägolv, eftersom det ger mest per kostnad, och stengolv bara när byn inte kan lägga trägolv',
  kor: () => {
    const { MATERIAL, BYGGATGARDER, gridOf, husById, rumInfo, golvPoang } = SIM;
    const rumMed = (b: SIM.State) => gridOf(b).rooms.filter(r => r.tiles.length >= 6 && husById(b, r.hus)?.klar && !husById(b, r.hus)?.ut).map(r => ({ r, i: rumInfo(b, r) }));
    const forrad = (x: { i: SIM.RumInfo }) => x.i.sov + x.i.bord + x.i.kok + x.i.eld + x.i.arbete + (x.i.smedja ?? 0) === 0 && x.i.forvar >= 1;
    const s = testBy(10, b => rumMed(b).some(forrad));
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000);
    const teknik = (tek: Record<string, number>) => { for (const q of living(s)) { q.tek = { ...q.tek, ...tek }; for (const k of Object.keys(tek)) if (!tek[k]) delete q.tek[k]; } };
    teknik({ byggsten: 1, lerklining: 0 }); // lergolvet är inte med: valet står mellan trägolv och stengolv
    if (SIM.stenFrakt(s) === Infinity) { const m = SIM.bynsMitt(s), g = SIM.newTing(s, 'kalke', 1, SIM.BYN); g.x = Math.floor(m.x); g.y = Math.floor(m.y); }
    // verkstaden: ett förråd töms och får en snickarbänk
    const v = rumMed(s).find(forrad)!, vRutor = new Set(v.r.tiles);
    s.stackar = (s.stackar ?? []).filter(a => !vRutor.has(a.y * SIM.W + a.x));
    s.stationer = SIM.stationerOf(s).filter(t => !vRutor.has(t.y * SIM.W + t.x) || !SIM.stationDef(t.k)?.forvar);
    SIM.touch(s);
    const upp = SIM.stationRutor(s).at, plats = v.r.tiles.find(i => [0, 1].every(d => vRutor.has(i + d) && !upp.has(i + d)));
    if (plats === undefined) return [[`plats för en snickarbänk i verkstaden`, false]];
    s.stationer.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'snickarbank', x: plats % SIM.W, y: Math.floor(plats / SIM.W), kvar: 0, inne: 1 } as SIM.Station);
    const g = gridOf(s);
    for (const t of v.r.tiles) { const q = g.at.get(t); if (q?.k === 'golv') { q.m = 'jord'; q.mat = 0; } }
    SIM.touch(s);
    const i = rumInfo(s, v.r), verkstad = i.arbete >= 1 && i.sov + i.eld + i.forvar + i.kok + (i.smedja ?? 0) + i.tork + i.krubba + i.slakt === 0;
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const forslag = () => BYGGATGARDER.battreGolv.foresla(s, behov, () => true).find(q => vRutor.has(q.ritning[0].y * SIM.W + q.ritning[0].x));
    // utan trägolv: stengolvet gör nytta i verkstaden
    teknik({ klyvplats: 0 }); SIM.touch(s);
    const sten = forslag();
    // med trägolv: trägolvet ger lite mindre men kostar mycket mindre
    teknik({ klyvplats: 1 }); SIM.touch(s);
    const tra = forslag();
    const pS = golvPoang(MATERIAL.stengolv, i), pT = golvPoang(MATERIAL.tra, i);
    const per = (f?: { varde: number; kostnad: number }) => f ? f.varde / f.kostnad : 0, txt = (f?: { varde: number; kostnad: number; ritning: { m: string }[] }) => f ? `${MATERIAL[f.ritning[0].m].namn.toLowerCase()}, värde ${f.varde.toFixed(2)}, kostnad ${f.kostnad.toFixed(2)}` : 'inget';
    return [
      [`rummet är en verkstad (arbete ${i.arbete}, sov ${i.sov}, eld ${i.eld}, förråd ${i.forvar})`, verkstad],
      [`stengolvet har lite högre poäng i rummet än trägolvet (${pS.toFixed(2)} mot ${pT.toFixed(2)})`, pS > pT && pS < 1.5 * pT],
      [`utan trägolv föreslås stengolv (${txt(sten)})`, sten?.ritning[0].m === 'stengolv'],
      [`med trägolv föreslås trägolv och inte det dyra stengolvet (${txt(tra)})`, tra?.ritning[0].m === 'tra'],
      [`trägolvet ger mer per kostnad (${per(tra).toFixed(3)} mot ${per(sten).toFixed(3)}), fast stengolvet ger mer och kostar mer`, !!tra && !!sten && per(tra) > per(sten) && sten.varde > tra.varde && sten.kostnad > tra.kostnad],
    ];
  },
};

SCENARIER.golvmonster = {
  text: 'Steg 16.3.15: golvets kvalitet och mönster. En skicklig byggare lägger mest fina golvrutor och rummets finhet blir högre med dem, en ovan mest normala eller sämre; ett uselt golv slits fortare än ett normalt, och en lagning behåller kvaliteten',
  kor: () => {
    const { MATERIAL, FIN, NORMAL, MASTERVERK, kvOf } = SIM;
    const s = SIM.createState(1, START); klockan(s, 8);
    const h = medHus(s)!, g = SIM.gridOf(s), rum = g.rooms.find(r => r.hus === h.id && r.tiles.length)!;
    const golv = rum.tiles.map(i => g.at.get(i)!).filter(b => b?.k === 'golv');
    const v = vuxna(s);
    if (golv.length < 2 || v.length < 2) return [[`två golvrutor och två vuxna (${golv.length}, ${v.length})`, false]];
    const [skicklig, ovan] = v as [SIM.Person, SIM.Person];
    skicklig.skill = { ...skicklig.skill, hantverk: 20 }; ovan.skill = { ...ovan.skill, hantverk: 3 };
    // samma ruta läggs om och om igen av var och en, med plankorna på plats
    const b0 = golv[0]!;
    const lagg = (p: SIM.Person) => { b0.m = 'tra'; b0.b = 0; b0.mat = MATERIAL.tra.n; b0.c = 1; b0.q = undefined; let n = 0; while (b0.b < 1 && n++ < 500) SIM.workOn(s, p, b0, 60); return kvOf(b0); };
    const N = 40, qs = (p: SIM.Person) => Array.from({ length: N }, () => lagg(p));
    const qS = qs(skicklig), qO = qs(ovan);
    const finS = qS.filter(q => q >= FIN).length, lagO = qO.filter(q => q <= NORMAL).length;
    // rummets finhet: ett trägolv av fina rutor mot ett av normala
    const finhet = (q: number) => { for (const b of golv) { b.m = 'tra'; b.b = 1; b.mat = 1; b.c = 1; b.q = q; } SIM.touch(s); return SIM.finhetDelar(s, rum).tal; };
    const fNormal = finhet(NORMAL), fFin = finhet(FIN);
    // slitaget: en usel ruta och en normal under samma tid
    const [bu, bn] = golv as [SIM.Bit, SIM.Bit];
    bu.q = 0; bn.q = NORMAL; bu.c = bn.c = 1;
    SIM.wearBuild(s, 100, 0);
    const slitU = 1 - bu.c, slitN = 1 - bn.c;
    // lagningen: en sliten fin ruta lagas och är fortfarande fin
    bn.q = MASTERVERK; bn.c = 0.3; bn.lp = bn.lm = undefined;
    let n = 0; while (bn.c < 1 && n++ < 500) SIM.workOn(s, skicklig, bn, 60, SIM.lagKostnad(MATERIAL.tra));
    return [
      [`den skicklige lägger mest fina rutor (${finS} av ${N} fina eller bättre)`, finS > N / 2],
      [`den ovane lägger mest normala eller sämre (${lagO} av ${N})`, lagO > N / 2],
      [`rummets finhet är högre med fina rutor i mönster (${fFin.toFixed(3)} mot ${fNormal.toFixed(3)})`, fFin > fNormal + 1e-6],
      [`ett uselt golv slits fortare än ett normalt (${slitU.toFixed(4)} mot ${slitN.toFixed(4)} på 100 timmar)`, slitU > slitN * 1.5],
      [`en lagning behåller kvaliteten (${SIM.kvNamn(bn)}, ${bn.c === 1 ? 'lagad' : 'inte lagad'})`, bn.c === 1 && bn.q === MASTERVERK],
    ];
  },
};

SCENARIER.stenfot = {
  text: 'Steg 16.3.16: stenfoten. En planerad vägg av timmer på stenfot väntar på en byggsten, sedan två virke, och blir klar på ungefär 25 minuter; foten skyddar träet, så den slits tre tiondelar så fort som en timmervägg (v548b); med seden Förutseende och en stenfrakt som gör stenväggen dyrare per tid den håller väljer byn stenfot, och utan tekniken Byggsten timmer; en stenfot vars vägg rasar har kvar foten och byggs upp med bara virke',
  kor: () => {
    const { MATERIAL, living, bitsOf } = SIM;
    const s = SIM.createState(3, START); klockan(s, 8);
    for (const p of living(s)) Object.assign((p.tek ??= {}), { byggsten: 1 });
    const h = medHus(s)!, vaggar = bitsOf(s).filter(b => b.hus === h.id && b.k === 'vagg' && b.b >= 1);
    const p = vuxna(s)[0]!; p.skill = { ...p.skill, hantverk: SIM.KUNTAL.mitt };
    const [v, vt] = vaggar as [SIM.Bit, SIM.Bit];
    SIM.bytMaterial(v, 'stenfot', false);
    const forst = `${SIM.bitItem(v)} ${SIM.needOf(v)}`, vantar = !SIM.workOn(s, p, v, 60, 0);
    let min = 0;
    while (!SIM.workOn(s, p, v, 60, 1) && min < 60) min++;
    min++;
    const sedan = `${SIM.bitItem(v)} ${SIM.needOf(v)}`, fotLagd = v.fot === 1;
    while (!SIM.workOn(s, p, v, 60, 2) && min < 120) min++;
    min++;
    const klar = v.b >= 1, vantat = (MATERIAL.stenfot.fot!.min + MATERIAL.stenfot.tim * 60) / SIM.kunnighet(p.skill.hantverk);
    // slitaget: timmer och stenfot under samma tid
    vt.m = 'timmer'; vt.c = 1; v.c = 1; v.tj = vt.tj = undefined;
    SIM.wearBuild(s, 100, 0);
    const kvot = (1 - v.c) / (1 - vt.c);
    // valet: Förutseende, och stenen körs på en kälke från berget
    s.seder = { ...(s.seder ?? {}), v: { ...(s.seder?.v ?? {}), forsiktighet: 1 } } as typeof s.seder;
    const m = SIM.bynsMitt(s), k = SIM.newTing(s, 'kalke', 1, SIM.BYN); k.x = Math.floor(m.x); k.y = Math.floor(m.y);
    const val = SIM.vaggVal(s), frakt = SIM.stenFrakt(s);
    const utan = SIM.createState(3, START); klockan(utan, 8);
    utan.seder = s.seder; const k2 = SIM.newTing(utan, 'kalke', 1, SIM.BYN); k2.x = k.x; k2.y = k.y;
    const valUtan = SIM.vaggVal(utan);
    // väggen rasar: foten är kvar, och den byggs upp med bara virke
    v.c = 1; const valt = SIM.VAGGVAL.f; SIM.VAGGVAL.f = () => 'stenfot'; // byn har valt stenfot
    const hus = SIM.rasar(s, v); SIM.VAGGVAL.f = valt;
    const efter = `${v.m}, fot ${v.fot}, ${SIM.bitItem(v)} ${SIM.needOf(v)}`;
    return [
      [`väggen väntar först på en byggsten (${forst}, ${vantar ? 'väntar' : 'väntar inte'}) och sedan på två virke (${sedan})`, forst === 'byggsten 1' && vantar && fotLagd && sedan === 'virke 2'],
      [`den blir klar på ungefär 25 minuter för den vanlige, delat med kunnigheten (${min} minuter, väntat ${vantat.toFixed(0)})`, klar && Math.abs(min - vantat) <= 2],
      [`foten skyddar träet: väggen slits tre tiondelar så fort som en timmervägg (${kvot.toFixed(2)})`, Math.abs(kvot - 0.3) < 0.01],
      [`med Förutseende och stenfrakt (${frakt.toFixed(1)}) väljer byn stenfot (${val}), utan Byggsten timmer (${valUtan})`, val === 'stenfot' && valUtan === 'timmer'],
      [`en stenfot vars vägg rasar har kvar foten och byggs upp med bara virke (${efter})`, !!hus && v.m === 'stenfot' && v.fot === 1 && SIM.bitItem(v) === 'virke' && SIM.needOf(v) === MATERIAL.stenfot.n],
    ];
  },
};

SCENARIER.vaggpoang = {
  text: 'Steg 16.3.83: väggens material väljs med en poäng: värmen och hållbarheten, plus seden Förutseende och väggarna som brunnit per dygn sedan byn grundades, minus frakten av stenarna. Av två väggar som kostar lika väljs den varmare, och en by där många väggar brunnit per dygn väljer sten; lika många brända väggar under mycket längre tid ger inte sten',
  kor: () => {
    const { MATERIAL, living, DAY } = SIM;
    const by = () => {
      const s = SIM.createState(3, START); klockan(s, 8);
      for (const p of living(s)) Object.assign((p.tek ??= {}), { timmervagg: 1, byggsten: 1 });
      s.seder = { ...(s.seder ?? {}), v: { ...(s.seder?.v ?? {}), forsiktighet: 1 } } as typeof s.seder;
      const m = SIM.bynsMitt(s), k = SIM.newTing(s, 'kalke', 1, SIM.BYN); k.x = Math.floor(m.x); k.y = Math.floor(m.y);
      return s;
    };
    // två väggar som är lika i allt (samma material, arbete och frakt) utom värmen
    const s = by(), frakt = SIM.stenFrakt(s), utan = SIM.vaggVal(s);
    MATERIAL.provKall = { ...MATERIAL.stenfot, isol: MATERIAL.stenfot.isol };
    MATERIAL.provVarm = { ...MATERIAL.stenfot, isol: (MATERIAL.stenfot.isol ?? 0) + 0.1 };
    let val = '', kall = 0, varm = 0;
    try { val = SIM.vaggVal(s); kall = SIM.vaggPoang(s, 'provKall'); varm = SIM.vaggPoang(s, 'provVarm'); }
    finally { delete MATERIAL.provKall; delete MATERIAL.provVarm; }
    // bränderna: 10 väggar som brunnit på 5 dygn, och lika många på 200 dygn (år i spelet)
    const brand = (dygn: number) => { const b = by(); (b.stat ??= {})['brand vagg'] = 10; b.founded = b.now - dygn * DAY; return SIM.vaggVal(b); };
    const manga = brand(5), sallan = brand(200);
    return [
      [`utan bränder och med stenfrakt ${frakt.toFixed(1)} väljer den förutseende byn ${utan}, ingen stenvägg`, utan !== 'sten'],
      [`av två väggar som kostar lika väljs den varmare (${val}; poäng ${varm.toFixed(2)} mot ${kall.toFixed(2)})`, val === 'provVarm' && varm > kall],
      [`10 brända väggar på 5 dygn: byn väljer sten (${manga})`, manga === 'sten'],
      [`10 brända väggar på 200 dygn: byn väljer inte sten (${sallan})`, sallan !== 'sten'],
    ];
  },
};

SCENARIER.malarfarg = {
  text: 'Steg 16.3.17: målarfärgen. En vuxen som kan Färgning blandar vid örtköket ett färgbads växter och 1 talg till 4 delar målarfärg i en mellanstor lerkruka, på 3 minuter, i den färg byn tycker bäst om bland dem växterna räcker till. I en by som tycker mest om blått, med 2 rölleka, 2 vejde och 1 talg, blir krukan blå och röllekan ligger kvar; utan en ledig mellanstor kruka blir inget gjort',
  kor: () => {
    const d = SIM.TILLVERKA.blanda_farg;
    const s = SIM.createState(1, START); klockan(s, 12);
    const p = vuxna(s)[0]!; (p.tek ??= {}).fargning = 1;
    medBank(s, 'ortkok');
    for (const q of living(s)) { SIM.fargSmaka(q, 'blatt', 0.8); SIM.fargSmaka(q, 'gult', 0.3); }
    SIM.setAmount(s, 'rolleka', 2); SIM.setAmount(s, 'vejde', 2); SIM.setAmount(s, 'talg', 1);
    const kruka = SIM.addTool(s, 'lerkruka_mellan', p); kruka.hos = undefined;
    const task = () => ({ act: 'blanda_farg', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' }) as SIM.Task;
    const vid = SIM.stationDef('ortkok')?.gor.includes('blanda_farg') && SIM.stationDef('ortkok')?.bara?.includes('blanda_farg');
    p.task = task(); SIM.KLAR_FOR.blanda_farg!(s, p, p.task, 0);
    const inne = kruka.inne, kvar = `${SIM.amountOf(s, 'vejde')} vejde, ${SIM.amountOf(s, 'talg')} talg, ${SIM.amountOf(s, 'rolleka')} rölleka`;
    // utan en ledig mellanstor kruka: krukan är full, och nytt material ligger kvar
    SIM.setAmount(s, 'vejde', 2); SIM.setAmount(s, 'talg', 1);
    p.task = task(); SIM.KLAR_FOR.blanda_farg!(s, p, p.task, 0);
    const utan = SIM.amountOf(s, 'vejde') === 2 && SIM.amountOf(s, 'talg') === 1 && kruka.inne?.n === 4;
    return [
      [`receptet: ${JSON.stringify(d.av)} och ett färgbads växter, ${d.n} delar på ${d.min} minuter, bara vid örtköket, med tekniken ${d.tek}`, d.n === 4 && d.min === 3 && d.av.talg === 1 && d.tek === 'fargning' && !!d.farg && !!vid && SIM.VATSKOR.malarfarg.i.join() === 'lerkruka_mellan'],
      [`krukan har 4 delar målarfärg i byns färg (${inne ? `${inne.n} ${inne.v} ${inne.f}` : 'tom'})`, inne?.v === 'malarfarg' && inne.n === 4 && inne.f === 'blatt'],
      [`vejden och talgen är borta och röllekan kvar (${kvar})`, kvar === '0 vejde, 0 talg, 2 rölleka'],
      [`utan en ledig mellanstor kruka blir inget gjort`, utan],
    ];
  },
};

SCENARIER.malning = {
  text: 'Steg 16.3.18: att måla. En vuxen målar en väggruta med 1 del målarfärg på 3 minuter där rummets brist på finhet är störst, och den målade rutan höjer rummets finhet tills färgen bleknat jämnt på 20 dygn (20 år i spelet). Ett familjehus där familjen sover under sin förväntan (finBrist 0,8) och en kruka med 4 delar blå målarfärg: inom två dygn målar någon i familjen en vägg i rummet, varje målning tar 1 del ur krukan och rummets finhet är högre; med färgen 10 dygn gammal är maladNu 0,5 och med 20 dygn 0; ett rum över allas förväntan målas inte, och ingen utanför familjen målar där',
  kor: () => {
    const s = testBy(10, b => vuxna(b).some(p => { const h = hemma(b, p)?.h; return !!h?.klar && h.ag !== undefined; }));
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000);
    const fp = vuxna(s).find(p => { const h = hemma(s, p)?.h; return !!h?.klar && h.ag !== undefined; })!;
    const fam = hemma(s, fp)!, familj = SIM.familjOf(s, fam.h!.ag!);
    const annat = SIM.gridOf(s).rooms.find(r => r.hus !== fam.h!.id && r.tiles.length > 3 && SIM.husById(s, r.hus)?.klar);
    s.rumBrist = {}; medBrist(s, fam.r, 0.8);
    const kruka = SIM.addTool(s, 'lerkruka_mellan', fp); kruka.hos = undefined; kruka.inne = { v: 'malarfarg', n: 4, f: 'blatt' };
    const fore = SIM.finhetDelar(s, fam.r).tal;
    const malare: { p: SIM.Person; hus?: number }[] = [], klar = SIM.KLAR_FOR.mala!;
    SIM.KLAR_FOR.mala = (s2, p, tk, dt) => { const b = SIM.bitsOf(s2).find(q => q.id === tk.ref); const m = b?.mal; klar(s2, p, tk, dt); if (b?.mal && b.mal !== m) malare.push({ p, hus: b.hus }); };
    const utan = () => { for (const k of Object.keys(s.rumBrist ?? {})) if (k !== SIM.rumNyckel(fam.r)) delete s.rumBrist![k]; };
    const vikt = SIM.PROJEKT.mala!.vikt; SIM.PROJEKT.mala!.vikt = 200; // målningen väger lite mot maten; här väger den mer, så att den hinns på två dygn
    let h = 0; // tre minuter i taget, så att krukan mäts efter den första målningen
    try { while (!malare.length && h < 48) { kor(s, 0.05, utan); h += 0.05; } } finally { SIM.PROJEKT.mala!.vikt = vikt; SIM.KLAR_FOR.mala = klar; }
    const vagg = new Set(fam.r.walls), malad = SIM.bitsOf(s).find(b => b.mal && vagg.has(b.y * SIM.W + b.x));
    const efter = SIM.finhetDelar(s, fam.r).tal;
    let nu10 = -1, nu20 = -1;
    if (malad) { const m = malad.mal!; nu10 = SIM.maladNu(s, { f: m.f, t: s.now - 10 * SIM.DAY }); nu20 = SIM.maladNu(s, { f: m.f, t: s.now - 20 * SIM.DAY }); }
    const iAnnat = annat ? SIM.bitsOf(s).some(b => b.mal && annat.walls.includes(b.y * SIM.W + b.x) && !vagg.has(b.y * SIM.W + b.x)) : true;
    const utanfor = malare.filter(m => m.hus === fam.h!.id && !familj.includes(m.p));
    return [
      [`inom två dygn målar någon i familjen en vägg i rummet (${malare.length ? `${malare[0].p.name} efter ${h.toFixed(1)} timmar` : 'ingen'})`, !!malad && malare.some(m => familj.includes(m.p))],
      [`väggen är blå och varje målning tar 1 del ur krukan: 4 − antalet målningar kvar (${malad?.mal?.f}, ${kruka.inne?.n ?? 0} kvar efter ${malare.length})`, malad?.mal?.f === 'blatt' && malare.length >= 1 && (kruka.inne?.n ?? 0) === 4 - malare.length],
      [`rummets finhet är högre (${fore.toFixed(3)} → ${efter.toFixed(3)})`, efter > fore],
      [`färgen bleknar: maladNu 0,5 efter 10 dygn och 0 efter 20 (${nu10.toFixed(2)}, ${nu20.toFixed(2)})`, Math.abs(nu10 - 0.5) < 1e-9 && nu20 === 0],
      [`ett rum över allas förväntan målas inte (${annat ? (iAnnat ? 'målat' : 'omålat') : 'inget sådant rum'})`, !!annat && !iAnnat],
      [`ingen utanför familjen målar där (${utanfor.map(m => m.p.name).join(', ') || 'ingen'})`, !utanfor.length],
    ];
  },
};

SCENARIER.snideri = {
  text: 'Steg 16.3.19: snideriet. Ett par dörrposter (2 virke, 10 minuter) och ett gavelhuvud (1 virke, 15 minuter) snids bara vid snickarbänken med kniv, av den som kan Snickarbänk, och får kvalitet som pallen och stolen. En vuxen som kan Snickarbänk vid en snickarbänk med kniv och 3 virke får uppgifterna; båda blir ting med kvalitet, och utan snickarbänk görs de inte',
  kor: () => {
    const R = SIM.RECEPT;
    const s = SIM.createState(1, START); klockan(s, 12);
    const p = vuxna(s)[0]!; (p.tek ??= {}).snickarbank = 1;
    const utanBank = SIM.kanGoras(s, 'dorrpost', p) || SIM.kanGoras(s, 'gavel', p);
    const bank = medBank(s, 'snickarbank'); SIM.newTing(s, 'kniv', 1, SIM.BYN).vid = bank.id; SIM.setAmount(s, 'virke', 3); // kniven ligger på bänken
    const kan = SIM.kanGoras(s, 'dorrpost', p) && SIM.kanGoras(s, 'gavel', p) && SIM.canMake(s, p, 'dorrposter') && SIM.canMake(s, p, 'gavelhuvud');
    const d = SIM.makeTask(s, p, 'dorrpost'), g = SIM.makeTask(s, p, 'gavel');
    SIM.toolDone(s, p, 'dorrposter'); SIM.toolDone(s, p, 'gavelhuvud');
    const td = SIM.tingOf(s).find(t => t.k === 'dorrposter'), tg = SIM.tingOf(s).find(t => t.k === 'gavelhuvud');
    const q = (t?: SIM.Ting) => t ? SIM.KVALITET[SIM.kvOf(t)]?.namn ?? '?' : 'ingen';
    return [
      [`recepten: dörrposterna ${JSON.stringify(R.dorrposter.av)} på ${R.dorrposter.min} minuter, gavelhuvudet ${JSON.stringify(R.gavelhuvud.av)} på ${R.gavelhuvud.min}, bara vid snickarbänken med kniv`, R.dorrposter.av.virke === 2 && R.dorrposter.min === 10 && R.gavelhuvud.av.virke === 1 && R.gavelhuvud.min === 15 && [R.dorrposter, R.gavelhuvud].every(r => r.bank === 'snickarbank' && r.bara && r.kniv && r.tek === 'snickarbank')],
      [`utan snickarbänk görs de inte`, !utanBank],
      [`vid snickarbänken med kniv och 3 virke kan hen göra båda`, kan],
      [`uppgifterna: ${d.text} (${d.min} min), ${g.text} (${g.min} min)`, d.act === 'dorrpost' && d.min === 10 && g.act === 'gavel' && g.min === 15],
      [`båda blir ting med kvalitet (${q(td)}, ${q(tg)})`, !!td && !!tg && SIM.kvOf(td) >= 0 && SIM.kvOf(tg) >= 0],
    ];
  },
};

SCENARIER.prydnad = {
  text: 'Steg 16.3.20: prydnaderna på huset. En snidad sak sätts upp på 2 minuter, dörrposterna i en ytterdörr och gavelhuvudet på gaveln, där rummets brist på finhet är störst, och den räknas som pynt i rummet innanför. Ett familjehus under familjens förväntan (finBrist 0,8) och ett par dörrposter och ett gavelhuvud i byn: inom två dygn sätter någon i familjen upp dem, bitarna får sakernas kvalitet, sakerna är borta och rummets finhet stiger; ett hus över allas förväntan får inga, och REDSKAPMAL.dorrpost räknar ytterdörrarna som vill ha dem när inga finns. Steg 16.3.31: med en stockväg utanför ytterdörren är dörren ändå en plats för dörrposterna',
  kor: () => {
    const s = testBy(10, b => vuxna(b).some(p => { const h = hemma(b, p)?.h; return !!h?.klar && h.ag !== undefined; }));
    klockan(s, 8); setFood(s, 5000); SIM.setAmount(s, 'ved', 3000);
    const fp = vuxna(s).find(p => { const h = hemma(s, p)?.h; return !!h?.klar && h.ag !== undefined; })!;
    const fam = hemma(s, fp)!, h = fam.h!, familj = SIM.familjOf(s, h.ag!);
    const annat = SIM.housesOf(s).find(x => x.klar && x.id !== h.id && SIM.PRYDNADER.dorrpost.platser(s, x).length);
    s.rumBrist = {}; medBrist(s, fam.r, 0.8);
    const dorrar = SIM.PRYDNADER.dorrpost.platser(s, h).length, vill = SIM.REDSKAPMAL.dorrpost(s);
    // steg 16.3.31: en stockväg utanför varje ytterdörr; dörrarna är ändå platser för dörrposterna, och gaveln har sin plats
    const ute = SIM.PRYDNADER.dorrpost.platser(s, h).map(b => SIM.prydSidor(s, b)?.ute).filter(u => !!u);
    const vagar = ute.map(u => ({ id: s.nextBit!++, x: u!.x, y: u!.y, k: 'golv' as const, m: 'stockvag', b: 1, mat: 1, c: 1 }));
    SIM.bitsOf(s).push(...vagar); SIM.touch(s);
    const medVag = SIM.PRYDNADER.dorrpost.platser(s, h).length, gavelVag = SIM.PRYDNADER.gavel.platser(s, h).length;
    const vagUte = vagar.every(v => SIM.bitAt(s, v.x, v.y) === v);
    s.byggen = SIM.bitsOf(s).filter(b => !vagar.includes(b as typeof vagar[number])); SIM.touch(s);
    const d = SIM.newTing(s, 'dorrposter', 1, SIM.BYN), g = SIM.newTing(s, 'gavelhuvud', 1, SIM.BYN); d.q = 3; g.q = 4;
    const fore = SIM.finhetDelar(s, fam.r).tal;
    const satte: SIM.Person[] = [], klar = SIM.KLAR_FOR.pryda!;
    SIM.KLAR_FOR.pryda = (s2, p, tk, dt) => { const n = SIM.bitsOf(s2).filter(b => b.pryd).length; klar(s2, p, tk, dt); if (SIM.bitsOf(s2).filter(b => b.pryd).length > n) satte.push(p); };
    const utan = () => { for (const k of Object.keys(s.rumBrist ?? {})) if (k !== SIM.rumNyckel(fam.r)) delete s.rumBrist![k]; };
    const vikt = SIM.PROJEKT.pryda!.vikt; SIM.PROJEKT.pryda!.vikt = 200; // prydnaden väger lite mot maten; här väger den mer, så att den hinns på två dygn
    const iHus = (x: SIM.Hus, k: string) => SIM.bitsOf(s).find(b => b.hus === x.id && b.pryd?.k === k);
    let t = 0;
    try { while (!(iHus(h, 'dorrpost') && iHus(h, 'gavel')) && t < 48) { kor(s, 1, utan); t++; } } finally { SIM.PROJEKT.pryda!.vikt = vikt; SIM.KLAR_FOR.pryda = klar; }
    const bd = iHus(h, 'dorrpost'), bg = iHus(h, 'gavel'), efter = SIM.finhetDelar(s, fam.r).tal;
    const borta = !SIM.tingOf(s).includes(d) && !SIM.tingOf(s).includes(g);
    return [
      [`ytterdörrarna i familjens hus vill ha dörrposter när inga finns (REDSKAPMAL ${vill}, dörrar ${dorrar})`, dorrar >= 1 && vill === dorrar],
      [`med en stockväg utanför varje ytterdörr är dörrarna ändå platser för dörrposterna och gaveln har sin plats (${vagar.length} vägar, ${medVag} av ${dorrar} dörrar, gavel ${gavelVag})`, vagar.length === dorrar && vagUte && medVag === dorrar && gavelVag === 1],
      [`inom två dygn sitter dörrposterna och gavelhuvudet på familjens hus (${t} timmar, ${bd ? 'dörrposter' : '–'}, ${bg ? 'gavel' : '–'})`, !!bd && !!bg],
      [`det är någon i familjen som satte upp dem (${satte.map(p => p.name).join(', ') || 'ingen'})`, satte.length > 0 && satte.every(p => familj.includes(p))],
      [`bitarna har sakernas kvalitet och sakerna är borta (${bd?.pryd?.q}, ${bg?.pryd?.q})`, bd?.pryd?.q === 3 && bg?.pryd?.q === 4 && borta],
      [`rummets finhet stiger (${fore.toFixed(3)} → ${efter.toFixed(3)})`, efter > fore],
      [`ett hus över allas förväntan får inga (${annat ? (iHus(annat, 'dorrpost') || iHus(annat, 'gavel') ? 'fick' : 'inga') : 'inget sådant hus'})`, !!annat && !iHus(annat, 'dorrpost') && !iHus(annat, 'gavel')],
    ];
  },
};

SCENARIER.malapryd = {
  text: 'Steg 16.3.21: målade prydnader. Dörrposterna och gavelhuvudet kan målas med 1 del målarfärg på 3 minuter, som en väggruta, och en målad prydnad räknas ett kvalitetssteg finare som pynt tills färgen bleknat. Ett familjehus med snidade dörrposter under familjens förväntan och en kruka med 4 delar målarfärg: dörrposterna är en plats att måla, de målas med 1 del, rummets finhet stiger mer än med omålade dörrposter, och med färgen 20 dygn (20 år i spelet) gammal är finheten som med omålade',
  kor: () => {
    const s = testBy(10, b => vuxna(b).some(p => { const h = hemma(b, p)?.h; return !!h?.klar && h.ag !== undefined && SIM.PRYDNADER.dorrpost.platser(b, h).length > 0; }));
    klockan(s, 8);
    const fp = vuxna(s).find(p => { const h = hemma(s, p)?.h; return !!h?.klar && h.ag !== undefined && SIM.PRYDNADER.dorrpost.platser(s, h).length > 0; })!;
    const h = hemma(s, fp)!.h!, b = SIM.PRYDNADER.dorrpost.platser(s, h)[0]!, r = SIM.prydSidor(s, b)!.r;
    s.rumBrist = {}; medBrist(s, r, 0.8);
    const utan = SIM.finhetDelar(s, r).tal;
    b.pryd = { k: 'dorrpost', q: 2 }; SIM.touch(s);
    const omalad = SIM.finhetDelar(s, r).tal;
    const kruka = SIM.addTool(s, 'lerkruka_mellan', fp); kruka.hos = undefined; kruka.inne = { v: 'malarfarg', n: 4, f: 'rott' };
    const plats = SIM.malaPlatser(s, fp).find(m => m.b === b && m.pryd);
    const tk = { act: 'mala', phase: 'do', tx: plats?.spot.x ?? 0, ty: plats?.spot.y ?? 0, until: s.now, carry: 0, why: '', ref: -b.id } as SIM.Task;
    fp.task = tk; SIM.KLAR_FOR.mala!(s, fp, tk, 0); fp.task = undefined;
    const malad = SIM.finhetDelar(s, r).tal;
    if (b.pryd.mal) b.pryd.mal.t = s.now - 20 * SIM.DAY;
    const bleknad = SIM.finhetDelar(s, r).tal;
    return [
      [`dörrposterna är en plats att måla (${plats ? `brist ${plats.brist.toFixed(2)}` : 'nej'})`, !!plats],
      [`de målas röda med 1 del, krukan har 3 kvar och väggen målas inte (${b.pryd.mal?.f}, ${kruka.inne?.n}, ${b.mal ? 'väggen målad' : 'väggen omålad'})`, b.pryd.mal?.f === 'rott' && kruka.inne?.n === 3 && !b.mal],
      [`rummets finhet stiger mer med målade dörrposter (${utan.toFixed(3)} utan, ${omalad.toFixed(3)} omålade, ${malad.toFixed(3)} målade)`, omalad > utan && malad > omalad],
      [`med färgen 20 dygn gammal är finheten som med omålade (${bleknad.toFixed(3)})`, Math.abs(bleknad - omalad) < 1e-9],
    ];
  },
};

SCENARIER.lerstig = {
  text: 'Steg 16.3.23: i regn går man långsammare på en bar stig än på en väg bredvid, i snö bromsar inte vägen, under snö och i frost finns ingen lera, och leran är borta när marken torkat',
  kor: () => {
    const s = SIM.createState(4, START), p = living(s)[0], g = SIM.groundOf(s), { DAY, HOUR } = SIM;
    // en bar stig (A) och en stockväg bredvid (B), ute på jorden
    let a = -1;
    for (let i = SIM.W * 5; i < g.tiles.length - SIM.W * 5 && a < 0; i++) { const x = i % SIM.W, y = Math.floor(i / SIM.W), j = i + SIM.W; if (x > 2 && x < SIM.W - 3 && SIM.isSoil(g.tiles[i]) && SIM.isSoil(g.tiles[j]) && !SIM.bitAt(s, x, y) && !SIM.bitAt(s, x, y + 1) && !SIM.roofed(s, x + 0.5, y + 0.5) && Math.hypot(x - p.x, y - p.y) > 3) a = i; }
    const ax = a % SIM.W, ay = Math.floor(a / SIM.W);
    g.cover[a] = 0; g.trees[a] = 0;
    SIM.bitsOf(s).push({ id: s.nextBit!++, x: ax, y: ay + 1, k: 'golv', m: 'stockvag', b: 1, mat: 1, c: 1 }); SIM.touch(s); SIM.gridOf(s);
    const rad = (x: number, y: number, k: string) => { p.x = x + 0.5; p.y = y + 0.5; return 1 + (SIM.gangDelar(s, p).delar.find(d => d.k === k)?.v ?? 0); };
    while (SIM.temperature(s) < 8) s.now += DAY / 12; // varmt
    s.vader = { fukt: 1, sno: 0 };
    const stigRegn = rad(ax, ay, 'lera'), vagRegn = rad(ax, ay + 1, 'lera'), lera = SIM.leraPaMarken(s);
    s.vader = { fukt: 1, sno: 1 };
    const stigSno = rad(ax, ay, 'sno'), vagSno = rad(ax, ay + 1, 'sno'), leraSno = SIM.leraPaMarken(s);
    let frost = -1;
    for (let k = 0; k < 24 * 12 && frost < 0; k++) { s.now += DAY / 24; if (SIM.temperature(s) < 0) { s.vader = { fukt: 1, sno: 0 }; frost = SIM.leraPaMarken(s); } }
    // marken torkar: från blöt jord i varmt torrt väder
    while (SIM.temperature(s) < 8 || SIM.vaderNu(s).nb > 0) s.now += HOUR;
    s.vader = { fukt: 1, sno: 0 };
    let tim = 0;
    for (; tim < 24 * 10 && SIM.leraPaMarken(s) > 0; tim++) { s.now += HOUR; SIM.stepVader(s, 1); }
    return [
      [`i regn är den bara stigen lerig (${lera.toFixed(2)}) och man går långsammare där (${stigRegn.toFixed(3)}) än på vägen bredvid (${vagRegn.toFixed(3)})`, lera > 0.9 && stigRegn < vagRegn && vagRegn === 1],
      [`i snö bromsar snön på stigen (${stigSno.toFixed(3)}) men inte på vägen (${vagSno.toFixed(3)})`, stigSno < 1 && vagSno === 1],
      [`under snö finns ingen lera (${leraSno})`, leraSno === 0],
      [`i frost finns ingen lera (${frost === -1 ? 'ingen frost hittad' : frost})`, frost === 0],
      [`leran är borta när marken torkat (efter ${tim} timmar, ${(tim / 24).toFixed(1)} dygn)`, SIM.leraPaMarken(s) === 0 && tim < 24 * 10],
    ];
  },
};

SCENARIER.vagtid = {
  text: 'Steg 16.3.24 och 16.3.52: den som går på en bar stig i regn och snö lägger nytta på rutorna, och i torrt väder också, men mindre; på en väg läggs den tid vägen sparar; i torrt väder kommer den som går på vägen fram på 1 / GANG.vagFart av tiden på stigen bredvid; nyttan halveras på halvDygn; minnet är detsamma efter att byn sparats och lästs',
  kor: () => {
    const s = SIM.createState(4, START), p = living(s)[0], g = SIM.groundOf(s), { DAY, VAGNYTTA, nyttaNu } = SIM;
    // två rader med sex jordrutor: den övre en bar stig, den undre en stockväg (båda på bar jord), gräs runt om
    const fri = (i: number) => SIM.isSoil(g.tiles[i]) && !g.myr?.[i] && !SIM.bitAt(s, i % SIM.W, Math.floor(i / SIM.W)) && !SIM.roofed(s, i % SIM.W + 0.5, Math.floor(i / SIM.W) + 0.5);
    let a = -1;
    for (let i = SIM.W * 5; i < g.tiles.length - SIM.W * 6 && a < 0; i++) { const x = i % SIM.W; if (x > 2 && x < SIM.W - 9 && [0, 1, 2, 3, 4, 5].every(d => fri(i + d) && fri(i + SIM.W + d) && fri(i - SIM.W + d) && fri(i + 2 * SIM.W + d))) a = i; }
    const ax = a % SIM.W, ay = Math.floor(a / SIM.W);
    for (let d = -1; d <= 6; d++) for (const r of [-1, 0, 1, 2]) { const i = (ay + r) * SIM.W + ax + d; g.trees[i] = 0; g.buske && (g.buske[i] = 0); g.cover[i] = r === 0 || r === 1 ? 0 : 1; } // vägen ligger på upptrampad bar jord
    for (let d = 0; d < 6; d++) SIM.bitsOf(s).push({ id: s.nextBit!++, x: ax + d, y: ay + 1, k: 'golv', m: 'stockvag', b: 1, mat: 1, c: 1 });
    SIM.touch(s); SIM.gridOf(s);
    while (SIM.temperature(s) < 8) s.now += DAY / 12;
    for (const q of living(s)) if (q !== p) { q.x = 1.5; q.y = 1.5; }
    const ga = (y: number) => { // längs raden y, från första till sista rutan
      p.x = ax + 0.5; p.y = y + 0.5;
      const tk = { act: 'vila', phase: 'go', tx: ax + 5.5, ty: y + 0.5, until: s.now + DAY } as unknown as SIM.Task;
      let tid = 0;
      for (let k = 0; k < 400; k++) { const w = SIM.walk(s, p, tk, 0.5); tid += w.used; if (w.framme) break; }
      return tid;
    };
    const rad = (y: number) => [0, 1, 2, 3, 4].reduce((n, d) => n + (s.vagnytta?.[y * SIM.W + ax + d]?.[0] ?? 0), 0);
    s.vader = { fukt: 0.3, sno: 0 }; s.vagnytta = undefined; const tStig = ga(ay);
    const torr = rad(ay), tVag = ga(ay + 1), kvot = tVag / tStig;
    s.vader = { fukt: 1, sno: 0 }; s.vagnytta = undefined; ga(ay);
    const regn = rad(ay); ga(ay + 1);
    const vagRegn = rad(ay + 1);
    s.vader = { fukt: 1, sno: 1 }; s.vagnytta = undefined; ga(ay);
    const sno = rad(ay);
    const e = s.vagnytta?.[ay * SIM.W + ax + 2], halv = e ? nyttaNu(e, e[1] + VAGNYTTA.halvDygn * DAY) / e[0] : 0;
    const fore = JSON.stringify(s.vagnytta), las = SIM.franOverlamning(SIM.overlamna(s)), efter = JSON.stringify(las.vagnytta);
    return [
      [`i torrt väder kommer den som går på vägen fram på 1 / GANG.vagFart av tiden på stigen bredvid (${tVag.toFixed(4)} mot ${tStig.toFixed(4)}, kvoten ${kvot.toFixed(3)}, 1 / ${SIM.GANG.vagFart})`, tStig > 0 && Math.abs(kvot - 1 / SIM.GANG.vagFart) < 0.02],
      [`i torrt väder läggs nytta på den bara stigen (${torr.toFixed(2)} sekunder)`, torr > 0],
      [`i regn läggs nytta på den bara stigen (${regn.toFixed(2)} sekunder), mer än i torrt väder`, regn > torr],
      [`i snö läggs nytta på den bara stigen (${sno.toFixed(2)} sekunder)`, sno > 0],
      [`på vägen läggs den tid vägen sparar (${vagRegn.toFixed(2)}), lika mycket som på stigen bredvid (${regn.toFixed(2)})`, vagRegn > 0 && Math.abs(vagRegn - regn) < 0.15 * regn],
      [`nyttan halveras på ${VAGNYTTA.halvDygn} dygn (${halv.toFixed(3)})`, Math.abs(halv - 0.5) < 1e-9],
      [`minnet är detsamma efter överlämningen (${Object.keys(las.vagnytta ?? {}).length} rutor)`, !!s.vagnytta && fore === efter],
    ];
  },
};

// resorna fram och tillbaka på stråket i torrt väder i scenariot vagnytta (steg 16.3.52): många som går där inom tiden minnet
// halveras på (VAGNYTTA.halvDygn); hur många som behövs i en riktig by prövas i fasens Balans (GANG.vagFart)
const TORRA_RESOR = 20000;
SCENARIER.vagnytta = {
  text: 'Steg 16.3.25: med mycket nytta i minnet på ett stråk föreslår planen en väg där utan virke i förrådet, med lite nytta ingen; rutorna med mest nytta kommer först; en by utan virke i förrådet får en högre kostnad än en med. Steg 16.3.52: ett stråk där många går i torrt väder får en väg, ett där få går ingen',
  kor: () => {
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const by = (sek: number) => {
      const s = SIM.createState(3, START); klockan(s); byggare(s);
      for (const p of living(s)) Object.assign((p.tek ??= {}), { stockvag: 1 });
      SIM.planBuild(s); byggKlart(s);
      SIM.setAmount(s, 'virke', 0);
      // nyttan på stråkets rutor: mer ju längre in i listan, så att ordningen syns
      const st = SIM.straken(s), rutor: number[] = [];
      for (let i = 0; i < SIM.W * SIM.H; i++) if (st.ruta[i] > 0 && !SIM.gridOf(s).at.has(i)) rutor.push(i);
      s.vagnytta = {};
      rutor.forEach((i, k) => { s.vagnytta![i] = [sek * (1 + k / rutor.length), s.now]; });
      return { s, rutor };
    };
    const stockvag = (s: SIM.State) => SIM.BYGGATGARDER.stockvagA.foresla(s, behov, () => true).find(q => q.ritning.every(a => a.m === 'stockvag'));
    const mycket = by(1e6), f = stockvag(mycket.s);
    const lite = by(1), fLite = stockvag(lite.s);
    // rutorna med mest nytta först: den första rutan i ritningen har mer nytta än alla stråkrutor som inte kom med
    const n = (i: number) => SIM.nyttaPerDygn(mycket.s, i), forsta = f ? n(f.ritning[0].y * SIM.W + f.ritning[0].x) : 0;
    const med = new Set(f?.ritning.map(a => a.y * SIM.W + a.x)), utan = mycket.rutor.filter(i => !med.has(i)).map(n);
    const forstMest = !!f && utan.every(v => v <= forsta);
    const kostUtan = f?.kostnad ?? 0;
    SIM.setAmount(mycket.s, 'virke', 50);
    const kostMed = stockvag(mycket.s)?.kostnad ?? 0;
    // steg 16.3.52: folk går fram och tillbaka längs ett stråk i torrt väder (rutor bredvid varandra på stråket), och nyttan de
    // lägger när de går (walk i steg.ts) ger en väg där
    const torrt = (resor: number) => {
      const { s, rutor } = by(0), p = living(s)[0], pa = new Set(rutor);
      SIM.setAmount(s, 'virke', 50); // virket finns i förrådet
      s.vader = { fukt: 0.3, sno: 0 }; s.vagnytta = undefined;
      const kedja = [rutor[0]];
      for (let n = 0; n < 12; n++) { const i = kedja[kedja.length - 1], j = [i + 1, i - 1, i + SIM.W, i - SIM.W].find(q => pa.has(q) && !kedja.includes(q)); if (j === undefined) break; kedja.push(j); }
      const ga = (i: number) => {
        const tk = { act: 'vila', phase: 'go', tx: i % SIM.W + 0.5, ty: Math.floor(i / SIM.W) + 0.5, until: s.now + SIM.DAY } as unknown as SIM.Task;
        for (let k = 0; k < 200; k++) if (SIM.walk(s, p, tk, 0.5).framme) break;
      };
      p.x = kedja[0] % SIM.W + 0.5; p.y = Math.floor(kedja[0] / SIM.W) + 0.5;
      for (let k = 0; k < resor; k++) { for (const i of kedja.slice(1)) ga(i); for (const i of kedja.slice(0, -1).reverse()) ga(i); }
      const lagt = Object.values(s.vagnytta ?? {}).reduce((n: number, e) => n + (e as SIM.Nytta)[0], 0);
      const f = stockvag(s), paStraket = !!f && f.ritning.some(a => pa.has(a.y * SIM.W + a.x));
      return { f, paStraket, lagt, langd: kedja.length };
    };
    const manga = torrt(TORRA_RESOR), fa = torrt(2);
    return [
      [`ett stråk där många går i torrt väder får en väg (${TORRA_RESOR} resor fram och tillbaka längs ${manga.langd} rutor, ${manga.lagt.toFixed(0)} sekunder nytta, ${manga.f ? `${manga.f.ritning.length} rutor väg` : 'ingen väg'})`, manga.paStraket],
      [`där få går i torrt väder blir det ingen väg (2 resor, ${fa.lagt.toFixed(0)} sekunder nytta, ${fa.f ? 'väg' : 'ingen väg'})`, !fa.f],
      [`med mycket nytta föreslår planen en stockväg utan virke i förrådet (${f?.ritning.length ?? 0} rutor, värde ${f?.varde.toFixed(3)})`, !!f && f.ritning.length > 0 && f.varde > 0],
      [`med lite nytta föreslås ingen väg (${fLite ? 'förslag' : 'inget'})`, !fLite],
      [`rutorna med mest nytta kommer först (${forsta.toFixed(0)} sekunder per dygn, mest bland de andra ${Math.max(0, ...utan).toFixed(0)})`, forstMest],
      [`utan virke i förrådet är kostnaden högre (${kostUtan.toFixed(1)}) än med (${kostMed.toFixed(1)})`, kostUtan > kostMed && kostMed > 0],
    ];
  },
};

SCENARIER.forradsrum = {
  lang: true,
  text: 'Steg 16.3.26: Förrådsrummet. Ett företag (en servering, där maten den säljer ligger i byns lager och hämtas ofta) får ett förslag om ett förrådsrum i huset, bakom en mellanvägg eller som en flygel; samma hus utan förbrukning får inget, för rummet sparar mindre väg än det kostar. När väggen är byggd har rummet en lagerplats med husets id och företagets varor och en skylt med företagets symbol, och varorna bärs dit',
  kor: () => {
    const { s, f, h } = foretagBy(['servering']);
    f.hus = h.id;
    const okAt = SIM.byggbart(s).okAt, fors = () => SIM.BYGGATGARDER.forradRumA.foresla(s, forbB, okAt).filter(q => q.hus === h);
    const l = SIM.husetsSaker(s, h)!, k = l.bara.find(q => SIM.husetsHogar(s, h, l).some(a => a.k === q))!;
    s.forbruk = {};
    const utan = fors().length;
    s.forbruk = { [k]: 300 }; // maten hämtas ofta: hundra om dagen, räknat över förbrukningens tre dygn
    const med = fors(), v = med.filter(q => !q.oppnas.length).sort((a, c) => a.kostnad - c.kostnad)[0];
    if (v) byggVaggen(s, h, v);
    SIM.forradsRummen(s);
    const z = SIM.zonesOf(s).find(q => q.rum && q.hus === h.id), sk = z && SIM.lagerSkylt(s, z);
    const iRum = () => z ? SIM.pilesOf(s).filter(a => a.k === k && a.x >= z.x && a.x < z.x + z.w && a.y >= z.y && a.y < z.y + z.h).reduce((n, a) => n + a.n, 0) : 0;
    const fore = iRum();
    kor(s, 12);
    const efter = iRum();
    return [
      [`utan förbrukning inget förslag (${utan})`, utan === 0],
      [`med förbrukning ett förslag (${med.map(q => `${q.oppnas.length ? 'flygel' : 'mellanvägg'} för ${q.kostnad.toFixed(0)}`).join(', ')})`, med.length > 0 && !!v],
      [`rummet har en lagerplats med varorna (${z?.bara?.join(', ') ?? 'ingen'})`, !!z?.bara?.includes(k)],
      [`skylten har företagets symbol (${sk?.ikon ?? 'ingen'})`, sk?.ikon === SIM.VERKSAMHETER.servering.sym],
      [`varorna bärs dit (${fore} → ${efter} ${k})`, efter > fore],
    ];
  },
};

const SAKER_PLATS = (k: string) => SIM.SAKER[k]?.klad?.plats;
SCENARIER.rustningsstall = {
  text: 'Steg 16.3.64: byn vill ha ett rustningsställ för varje rustning den äger. Bristen räknar byns ting vars sak är ett skydd på kroppen (LAGERSKYDD i lagervapen.ts), inte två namn som plaggens ting aldrig har. En by med ett hirdhus som äger två läderrustningar och en ringbrynja vill ha tre rustningsställ, och när ett ställ är byggt hänger en rustning där',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); SIM.setAmount(s, 'ved', 100); setFood(s, 200);
    const h = medHus(s)!; h.fn = 'hirdhus'; SIM.touch(s); SIM.changed(s);
    const r = SIM.gridOf(s).rooms.find(q => q.hus === h.id)!, ledig = r.tiles.filter(i => !SIM.stationRutor(s).at.has(i));
    const satt = (k: string, i: number) => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1 }; (s.stationer ??= []).push(t); SIM.touch(s); return t; };
    satt('docka', ledig[0]!);
    const utanRustning = SIM.stationBrist(s, 'rustningsstall');
    // alla har en varm rock på sig, så att ingen tar en rustning för värmen, och byns rustningar ligger på marken en bit från huset
    const rock = SIM.KLADER_AV.find(q => q.plagg === 'rock')!.k;
    for (const p of living(s)) { for (const t of SIM.paSig(s, p)) if (SAKER_PLATS(t.k) === 'yttre') t.bar = undefined; SIM.newTing(s, rock, 1, p.id).bar = p.id; }
    const mitt = SIM.freeNear(s, ledig[0]! % SIM.W - 6.5, Math.floor(ledig[0]! / SIM.W) + 0.5);
    const rust = ['rustning_lader', 'rustning_lader', 'ringbrynja_jarn'].map((k, i) => { const t = SIM.newTing(s, k, 1, SIM.BYN); const q = SIM.freeNear(s, mitt.x + i, mitt.y); t.x = Math.floor(q.x); t.y = Math.floor(q.y); t.hos = undefined; t.bar = undefined; return t; });
    SIM.touch(s);
    const tre = SIM.stationBrist(s, 'rustningsstall');
    const st = satt('rustningsstall', ledig[ledig.length - 1]!);
    const tva = SIM.stationBrist(s, 'rustningsstall');
    const hanger = () => rust.filter(t => t.x === st.x && t.y === st.y && t.hos === undefined).length;
    kor(s, 8);
    const efter = hanger();
    return [
      [`utan rustningar vill byn inget rustningsställ (${utanRustning})`, utanRustning === 0],
      [`två läderrustningar och en ringbrynja: byn vill ha tre rustningsställ (${tre})`, tre === 3],
      [`med ett ställ byggt i hirdhuset vill byn ha två till (${tva})`, tva === 2],
      [`stället hänger en rustning när det är byggt (${efter} av ${rust.length} på stället)`, efter >= 1],
    ];
  },
};

SCENARIER.rustlarm = {
  text: 'Steg 16.3.147: vad som är en rustning avgörs på ett ställe, arRustning i klader.ts, ur plaggens skydd i strid: ett plagg som tar minst KLADER.rustning av varje slag ett vapen gör. Valet vid larmet, manteln, hirdens brist, rustningslagret och krönikan frågar den i stället för var sin lista med plaggnamn. Vid larm tar den som har en järnhjälm och en ringbrynja på sig båda, och hellre brynjan än byns läderrustning som ligger närmare; ledaren behåller ringbrynjan under manteln men tar manteln över en rock; ett plagg med samma skydd som en rustning blir en rustning utan någon annan ändring',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); SIM.setAmount(s, 'ved', 100); setFood(s, 200);
    // registret: läderrustningen, läderhjälmen, järnhjälmen och ringbrynjan är rustningar, inte en rock av björnskinn eller skorna
    const rustningar: string[] = SIM.KLAD_SLAG.filter(k => SIM.arRustning(k));
    const fyra = ['rustning_lader', 'hjalm_lader', 'jarnhjalm_jarn', 'ringbrynja_jarn'];
    const ratt = fyra.every(k => rustningar.includes(k)) && rustningar.length === fyra.length;
    const lager = SIM.LAGERSKYDD.slice(0, 2).flat();
    const lagret = fyra.every(k => lager.includes(k)) && lager.length === fyra.length;
    // ett plagg som får samma skydd som läderrustningen blir en rustning, utan någon annan ändring
    const rock = SIM.PLAGG.rock as { skydd?: { delar: SIM.Kroppsdel[]; tar: Record<string, number> } }, forut = rock.skydd;
    const rockFore = SIM.arRustning('rock_vargskinn');
    let rockRustning = false;
    try { rock.skydd = { delar: forut!.delar, tar: { ...(SIM.PLAGG.rustning as { skydd: { tar: Record<string, number> } }).skydd.tar } }; rockRustning = SIM.arRustning('rock_vargskinn'); } finally { rock.skydd = forut; }
    // krönikan: rövarnas skydd står i texten om hur de var rustade
    const text = SIM.rustatText([{ vapen: 'hand', klader: ['ringbrynja_jarn', 'jarnhjalm_jarn', 'rock_vargskinn'], skold: false, skoldJarn: false } as unknown as SIM.Kampe]);
    const kronika = text.includes('ringbrynja') && text.includes('järnhjälm') && !text.includes('rock');
    // vid larm: p äger en järnhjälm och en ringbrynja som ligger en bit bort, och byns läderrustning ligger närmare
    kor(s, 1); // klädseln har just gått igenom (en gång i timmen), så att det är larmet som tar fram rustningen
    const p = vuxna(s)[0]!;
    for (const t of SIM.paSig(s, p)) if (SIM.SAKER[t.k]?.klad?.plats === 'yttre' || SIM.SAKER[t.k]?.klad?.plats === 'huvud') t.bar = undefined;
    const lagg = (k: string, agare: number, dx: number) => { const t = SIM.newTing(s, k, 1, agare); const q = SIM.freeNear(s, p.x + dx, p.y); t.x = Math.floor(q.x); t.y = Math.floor(q.y); t.hos = undefined; t.bar = undefined; return t; };
    const lad = lagg('rustning_lader', SIM.BYN, 2), brynja = lagg('ringbrynja_jarn', p.id, 6), hjalm = lagg('jarnhjalm_jarn', p.id, 7);
    SIM.touch(s);
    for (const q of living(s)) { q.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; q.task = undefined; }
    const forsta = SIM.rustaVal(s, p);
    const valjerBrynja = forsta?.ref === brynja.id;
    let hamtade = false;
    korTills(s, () => brynja.bar === p.id && hjalm.bar === p.id, 600, () => { if (p.task?.act === 'rusta') hamtade = true; });
    const bada = brynja.bar === p.id && hjalm.bar === p.id, ladKvar = lad.bar !== p.id;
    const enPerPlats = SIM.paSig(s, p).filter(t => SIM.SAKER[t.k]?.klad?.plats === 'yttre').length === 1;
    const igen = SIM.rustaVal(s, p) === undefined; // med brynjan och järnhjälmen på sig finns inget bättre att hämta
    // manteln: ledaren i ringbrynja behåller den; med en rock tar hen manteln över den
    const l = vuxna(s)[1]!;
    s.styre = { historia: [{ id: l.id, namn: l.name, titel: 'Ålderman', fran: s.now }], oppna: [], ledare: l.id, sedan: s.now, titel: 'Ålderman', satt: 1 };
    for (const t of SIM.paSig(s, l)) if (SIM.SAKER[t.k]?.klad?.plats === 'yttre') t.bar = undefined;
    const lb = SIM.newTing(s, 'ringbrynja_jarn', 1, l.id); lb.bar = l.id; lb.x = lb.y = lb.vid = undefined; lb.hos = undefined;
    const mantel = SIM.newTing(s, 'mantel_kaninskinn', 1, SIM.BYN); const mq = SIM.freeNear(s, l.x + 3, l.y); mantel.x = Math.floor(mq.x); mantel.y = Math.floor(mq.y); mantel.hos = undefined; mantel.bar = undefined;
    SIM.stepKlader(s);
    const behaller = lb.bar === l.id && mantel.bar !== l.id;
    lb.bar = undefined; lb.x = mantel.x; lb.y = mantel.y;
    const lr = SIM.newTing(s, SIM.KLADER_AV.find(q => q.plagg === 'rock')!.k, 1, l.id); lr.bar = l.id; lr.x = lr.y = lr.vid = undefined; lr.hos = undefined;
    SIM.stepKlader(s);
    const overRock = mantel.bar === l.id;
    return [
      [`rustningarna är läderrustningen, läderhjälmen, järnhjälmen och ringbrynjan (${rustningar.join(', ')})`, ratt],
      [`rustningslagret och rustningsstället tar samma plagg (${lager.join(', ')})`, lagret],
      [`en rock med läderrustningens skydd blir en rustning utan någon annan ändring (förut ${rockFore}, sedan ${rockRustning})`, !rockFore && rockRustning],
      [`krönikan nämner brynjan och hjälmen men inte rocken (${text.trim()})`, kronika],
      [`vid larm väljer ${p.name} sin ringbrynja före byns läderrustning som ligger närmare`, valjerBrynja],
      [`${p.name} hämtar rustningen vid larm (${hamtade}) och har både järnhjälmen och ringbrynjan på sig (${bada})`, hamtade && bada],
      [`läderrustningen tas inte över brynjan (${ladKvar}), ett plagg på bålen (${enPerPlats}), och inget mer att hämta (${igen})`, ladKvar && enPerPlats && igen],
      [`ledaren behåller ringbrynjan under manteln (${behaller})`, behaller],
      [`ledaren med en rock tar manteln över den (${overRock})`, overRock],
    ];
  },
};

SCENARIER.husbyteval = {
  text: 'Steg 16.3.82: att byta funktion på ett hus och att riva det är åtgärder i Byggplanen (bytaFn och riva i BYGGATGARDER), vägda med värde och kostnad. En by med en sovsal där alla sover och en nybyggd sovsal som blir tom när gästerna går: den rivs inte inom två dygn (två år i spelet) fast byggplanen planerar varje timme, men efter två dygn föreslås rivningen och huset rivs med timret tillbaka till byn. En tom sovsal blir förrådshus när förrådet är byns största behov, i stället för ett nytt hus, och sovsalen där alla sover byter inte funktion',
  kor: () => {
    const s = SIM.createState(6, START); utanStartKlader(s); // ingen familj har råd med ett eget hus
    klockan(s); byggare(s);
    SIM.planBuild(s); const A = byggKlart(s)!;
    // gäster gör att det behövs en sovsal till; när den är byggd går de, och den står tom
    const gaster = Array.from({ length: 8 }, (_, i) => ({ ...structuredClone(living(s)[0]), id: 1000 + i, name: `Gäst${i}`, partner: undefined, task: undefined }));
    s.people.push(...gaster);
    const byggaUt = SIM.BYGGATGARDER.byggaUt.foresla; SIM.BYGGATGARDER.byggaUt.foresla = () => []; // här prövas ett nytt hus, inte en utbyggnad
    let B: SIM.Hus | undefined;
    try { s.byggSok = undefined; SIM.planBuild(s); B = byggKlart(s); } finally { SIM.BYGGATGARDER.byggaUt.foresla = byggaUt; }
    if (!B || B === A) return [['en andra sovsal byggs åt gästerna', false]];
    for (const g of gaster) g.left = s.now;
    s.ruttet = undefined;
    const forb: SIM.ByggBehov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 };
    const rivForslag = (q: SIM.State, h: SIM.Hus) => SIM.BYGGATGARDER.riva.foresla(q, forb, () => true).some(f => f.hus === h);
    // en kopia för förrådet: den tomma sovsalen är ung, och ett hus som byter funktion rivs inte
    const f0 = SIM.cloneState(s);
    // två dygn med byggplanen varje timme
    let rivenTidigt = -1, forslagTidigt = false;
    for (let t = 1; t < 2 * 24; t++) {
      s.now += HOUR; SIM.stepByggnader(s); SIM.stepByggplan(s); SIM.planBuild(s);
      if (rivForslag(s, B)) forslagTidigt = true;
      if (!housesOf(s).includes(B)) { rivenTidigt = t; break; }
    }
    const tomSedan = B.tom !== undefined ? Math.round((s.now - B.tom) / HOUR) : -1;
    s.now += 2 * HOUR; SIM.stepByggnader(s);
    const forslagEfter = rivForslag(s, B), virke0 = SIM.amountOf(s, 'virke'), rivet0 = s.stat?.rivet ?? 0;
    const atg = SIM.planForbattra(s);
    const rivet = !housesOf(s).includes(B) && (s.stat?.rivet ?? 0) === rivet0 + 1 && !bitsOf(s).some(b => b.hus === B!.id), virke1 = SIM.amountOf(s, 'virke');
    // förrådet fyller fler rutor än förrådshusen rymmer: förrådet är byns största behov
    const q = f0, Bq = housesOf(q).find(h => h.id === B!.id)!, Aq = housesOf(q).find(h => h.id === A.id)!;
    for (const k of ['ved', 'grenar', 'sten', 'torrgras', 'bar', 'rotter', 'kantarell', 'abborre', 'flinta', 'kanin']) SIM.put(q, k, 60);
    SIM.stepByggnader(q); SIM.stepBehov(q); q.now += (SIM.PLAN.behovTim + 1) * HOUR; SIM.stepByggnader(q); SIM.stepBehov(q);
    const storst = SIM.byggbehov(q).find(b => b.a.ag === undefined && b.a.tro === undefined);
    const u: SIM.ByggBehov = storst ?? { fn: 'forrad', a: { v: 0, plats: 0 }, sc: 0 };
    const poang = (k: keyof typeof SIM.BYGGATGARDER) => Math.max(0, ...SIM.BYGGATGARDER[k].foresla(q, u, SIM.byggbart(q).okAt).filter(f => k !== 'bytaFn' || f.hus === Bq).map(f => f.varde / Math.max(SIM.PROJEKT_TAL.minKostnad, f.kostnad)));
    const byte = poang('bytaFn'), nytt = poang('nyttHus');
    const hus0 = housesOf(q).length; q.byggSok = undefined; SIM.planBuild(q);
    const blevForrad = SIM.fnId(Bq) === 'forrad' && SIM.zonesOf(q).some(z => z.hus === Bq.id), ingetNytt = housesOf(q).length === hus0;
    return [
      [`gästerna har gått och den nya sovsalen står tom (sedan ${tomSedan} timmar), i den gamla sover ${SIM.husAnvand(s, A) / SIM.HUS.sovPer} (golvrutor i bruk ${SIM.husAnvand(s, A)})`, tomSedan >= 24 && SIM.husAnvand(s, A) > 0],
      [`den tomma sovsalen rivs inte inom två dygn (${rivenTidigt < 0 ? 'står kvar' : `revs efter ${rivenTidigt} timmar`}) och rivningen föreslås inte förrän då`, rivenTidigt < 0 && !forslagTidigt],
      [`efter två dygn föreslås rivningen, och byggplanen river huset (${atg ?? 'ingen åtgärd'}, virke ${virke0} → ${virke1})`, forslagEfter && atg === 'riva' && rivet && virke1 > virke0],
      [`förrådet är byns största behov (${storst?.fn ?? 'inget'})`, storst?.fn === 'forrad'],
      [`att byta funktion på den tomma sovsalen ger mer per kostnad än ett nytt hus (${byte.toFixed(2)} mot ${nytt.toFixed(2)})`, byte > nytt],
      [`den tomma sovsalen blir förrådshus (${Bq.namn}), och inget nytt hus planeras`, blevForrad && ingetNytt],
      [`sovsalen där alla sover byter inte funktion (${Aq.namn})`, SIM.fnId(Aq) === 'sovsal'],
    ];
  },
};

SCENARIER.utkantriv = {
  text: 'Steg 16.3.85: stationerna i utkanten räknas lika när byggplanen räknar vad ett hus river. Latrinen och slaktbänken har båda utkant i STATIONER, och ingen station är undantagen vid namn: var och en kostar lika mycket i platsens poäng när ett hus ska stå på den, och båda tas bort när ett hus byggs ut över dem',
  kor: () => {
    const kinds = ['slaktbank', 'latrin'];
    const utkant = kinds.every(k => !!SIM.stationDef(k)?.utkant);
    // kostnaden för ett hus vars rektangel tar stationens rutor
    const s = SIM.createState(5, START); klockan(s);
    const kostnad = kinds.map(k => { const t = medBank(s, k), d = SIM.stationDef(k)!; return SIM.rivKostnad(s, [{ x: t.x, y: t.y, w: t.rot ? d.h : d.w, h: t.rot ? d.w : d.h }]); });
    // ett hus som byggs ut över stationen: den tas bort innan bygget, som allt annat som står ute (steg 10.2.77)
    const utbyggd = kinds.map(k => {
      const b = SIM.createState(5, START); klockan(b); medHus(b);
      const h = housesOf(b).find(q => q.klar)!, st: SIM.Station = { id: b.nextStation = (b.nextStation ?? 0) + 1, k, x: h.x + h.w, y: h.y + 1, kvar: 0 };
      (b.stationer ??= []).push(st); SIM.touch(b);
      const f = SIM.BYGGATGARDER.byggaUt.foresla(b, { fn: SIM.fnId(h) as SIM.Fn, a: { v: 1, plats: 0, hus: h.id }, sc: 0 }, () => true).find(q => q.x === h.x && q.y === h.y && q.w > h.w && q.h === h.h);
      if (!f) return 'ingen utbyggnad österut';
      const riv = SIM.rivKostnad(b, f.rek ?? [f]);
      SIM.byggUt(b, f, living(b)[0], false); SIM.stepStationer(b); flyttaKlart(b);
      return `${SIM.stationerOf(b).some(q => q.id === st.id) ? 'står kvar' : 'borta'}, kostnad ${riv}`;
    });
    return [
      [`latrinen och slaktbänken står båda i utkanten (utkant i STATIONER: ${utkant ? 'ja' : 'nej'})`, utkant],
      [`ett hus på stationen kostar lika mycket för båda (slaktbänken ${kostnad[0]}, latrinen ${kostnad[1]}; PLAN.rivStation ${SIM.PLAN.rivStation})`, kostnad[0] === kostnad[1] && kostnad[0] === SIM.PLAN.rivStation],
      [`en utbyggnad över stationen tar bort båda och räknar dem lika (slaktbänken: ${utbyggd[0]}; latrinen: ${utbyggd[1]})`, utbyggd[0] === utbyggd[1] && utbyggd[0].startsWith('borta') && utbyggd[0].endsWith(`kostnad ${SIM.PLAN.rivStation}`)],
    ];
  },
};

SCENARIER.tillfallevikt = {
  text: 'Tillfällena vägs efter det som står på spel och hur nära tidsfönstret stänger (steg 16.3.86, Arbetsordningen (Tillfälle) i fliken Människan): samma by går till handlaren före sporten när handlaren snart går och byn behöver något, och till sporten när handlaren nyss kommit',
  kor: () => {
    // en by där handlaren står vid filten med en yxa, som a saknar och har silver till; b ropar till brottning, och a vill vara med
    const s = SIM.createState(6, START); utanStartKlader(s);
    rikBy(s); SIM.handlarFram(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!);
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { SIM.step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, [a, b] = vuxna(s);
    h.bynKlar = true; h.varor = [{ k: 'yxa', n: 1 }];
    SIM.put(s, 'silver', 40, { [a.id]: 40 });
    const behov = SIM.behovAv(s, a, 'yxa');
    const prova = (fran: number) => {
      const n: Record<string, number> = {};
      for (let i = 0; i < 50; i++) {
        h.kom = s.now - fran * HOUR; h.gar = h.kom + 10 * HOUR; h.ko = []; delete h.affar; h.handlat = [];
        s.sport = { k: 'brottning', x: b.x, y: b.y, start: s.now, slut: s.now + (SIM.SPORT.vanta + SIM.SPORT.minuter) * SIM.MIN, p: b.id, lista: [a.id] };
        a.task = undefined; a.rest = 1; a.toa = 1; a.hunger = 1; a.torst = 1;
        SIM.chooseTask(s, a);
        const act = a.task ? (a.task as SIM.Task).act : 'inget', k = act === 'koa' ? 'handla' : act;
        n[k] = (n[k] ?? 0) + 1;
      }
      return n;
    };
    const fonster = (fran: number) => { h.kom = s.now - fran * HOUR; h.gar = h.kom + 10 * HOUR; return SIM.handlaFonster(s, a); };
    const nyss = prova(0.01), snart = prova(9.9), fNyss = fonster(0.01), fSnart = fonster(9.9);
    const vikt = (f?: SIM.Fonster) => f ? (SIM.VAL.tillHandla * SIM.fonsterVikt(s.now, f)).toFixed(2) : '–';
    return [
      [`a saknar yxan som handlaren har (behovAv ${behov})`, behov >= SIM.DELA.saknar],
      [`handelns poäng stiger när handlaren snart går (${vikt(fNyss)} när hen nyss kommit, ${vikt(fSnart)} när hen snart går; sporten ${SIM.VAL.tillSport})`, !!fNyss && !!fSnart && SIM.fonsterVikt(s.now, fSnart) > SIM.fonsterVikt(s.now, fNyss)],
      [`när handlaren nyss kommit går a till sporten (${JSON.stringify(nyss)})`, (nyss.sport ?? 0) === 50],
      [`när handlaren snart går går a till handlaren före sporten (${JSON.stringify(snart)})`, (snart.handla ?? 0) === 50],
    ];
  },
};

SCENARIER.raddaforst = {
  text: 'Rädda tar det som blir dåligt först (steg 16.3.87, Arbetsordningen (Rädda) i fliken Människan): varje rad på Rädda har en poäng ur hur snart dess sak blir dålig, och raderna vägs mot varandra med samma mått. Fisk som ruttnar om en timme rensas före vilt som håller ett dygn, viltet som ruttnar om en timme slaktas före fisk som håller ett dygn, och en ny fiskart i DJUR rensas utan någon annan ändring. Festen som kokgropen måste läggas för om sex timmar går före fisk som ruttnar om tolv, men inte en fest om arton, och fåret som svälter om sex timmar matas före fisken',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); utanStartKlader(s);
    medBank(s); setFood(s, 400); SIM.setAmount(s, 'kniv', 3);
    const p = vuxna(s)[0];
    p.tek = { ...p.tek, kniv: 1, slaktbank: 1 };
    // bara det som prövas ligger i förrådet: viltet och fisken, och det andra som ruttnar tas bort
    for (const a of s.stackar ?? []) if (SIM.SAKER[a.k]?.haller !== undefined && a.k !== 'vilt' && a.k !== 'abborre') a.n = 0;
    // stackarna av k i förrådet blir dåliga om tim timmar
    const rutt = (k: string, tim: number) => { const t = SIM.timKvar(s, a => a.k === k); for (const a of s.stackar ?? []) if (a.k === k) a.c *= tim / t; return SIM.timKvar(s, a => a.k === k); };
    const valj = () => {
      const n: Record<string, number> = {};
      for (let i = 0; i < 40; i++) {
        p.task = undefined; p.rest = 1; p.toa = 1; p.hunger = 1; p.torst = 1; p.warm = 1; s.arbBehov = undefined;
        SIM.chooseTask(s, p);
        const act = p.task ? (p.task as SIM.Task).act : 'inget';
        n[act] = (n[act] ?? 0) + 1;
      }
      return n;
    };
    SIM.setAmount(s, 'vilt', 4); SIM.setAmount(s, 'abborre', 4);
    const t1 = [rutt('abborre', 1), rutt('vilt', 24)], fiskForst = valj();
    const t2 = [rutt('abborre', 24), rutt('vilt', 1)], viltForst = valj();
    // en ny fiskart: en rad i SAKER och en i DJUR, med samma arbete som abborren och ingen annan ändring
    const ny: SIM.Djurart = { ...SIM.DJUR.abborre, sak: 'testfisk', stat: 'rensatTestfisk', forsta: '{namn} rensade byns första testfisk.' };
    SIM.SAKER.testfisk = { ...SIM.SAKER.abborre!, namn: "Testfisk" };
    (SIM.DJURARTER as SIM.Djurart[]).push(ny);
    let nyVal: Record<string, number> = {}, rensat = 0;
    try {
      SIM.setAmount(s, 'vilt', 0); SIM.setAmount(s, 'abborre', 0); SIM.setAmount(s, 'testfisk', 4); rutt('testfisk', 2);
      nyVal = valj();
      p.task = undefined; SIM.chooseTask(s, p);
      const fore = SIM.amountOf(s, 'testfisk');
      for (let i = 0; i < 400 && (p.task as SIM.Task | undefined)?.act === 'rensa'; i++) { SIM.step(s, BEAT); utanVantan(s); }
      rensat = fore - SIM.amountOf(s, 'testfisk');
    } finally {
      (SIM.DJURARTER as SIM.Djurart[]).splice((SIM.DJURARTER as SIM.Djurart[]).indexOf(ny), 1);
      delete SIM.SAKER.testfisk;
    }
    // festen och det hungriga djuret har sina egna timmar: festen tills gropen måste vara lagd (gropKvar), djuret tills det
    // svälter (svaltKvar), mot fisk som ruttnar om tolv timmar
    p.tek = { ...p.tek, kruka: 1, kokgrop: 1 };
    s.stationer = [...(s.stationer ?? []), { id: 994, k: 'kokgrop', x: p.x + 2, y: p.y, kvar: 0 } as SIM.Station];
    for (const [k, n] of [['kott', 6], ['rotter', 6], ['kal', 6], ['salt', 3]] as [string, number][]) { SIM.setAmount(s, k, n); if (SIM.timKvar(s, a => a.k === k) < Infinity) rutt(k, 1000); }
    SIM.setAmount(s, 'abborre', 4); const fisk12 = rutt('abborre', 12);
    const fest = (tim: number) => { s.ritualKo = []; s.ritual = undefined; SIM.nyRitual(s, 'brollop', { om: [], namn: 'Bröllopet', fran: s.now + (tim + SIM.KATEGORIER.grop.passiv * SIM.MIN / SIM.HOUR) * SIM.HOUR }); return SIM.gropKvar(s); };
    const g6 = fest(6), festSnart = valj(), g18 = fest(18), festSent = valj();
    s.ritualKo = []; s.ritual = undefined;
    const far = SIM.nyttTamdjur(s, 'far', p.x + 1, p.y, p.id); SIM.setAmount(s, 'torrgras', 4);
    far.hunger = 1 - 6 * SIM.TAM.hungerTim * SIM.tamArt('far').ater;
    const m6 = SIM.svaltKvar(far), djurSnart = valj();
    rutt('abborre', 1); const djurSent = valj();
    const tim = (t: number[]) => `fisken ${t[0].toFixed(1)} h, viltet ${t[1].toFixed(1)} h`;
    return [
      [`festen som gropen måste läggas för om ${g6.toFixed(1)} timmar går före fisken som ruttnar om ${fisk12.toFixed(1)} (${JSON.stringify(festSnart)})`, Math.abs(g6 - 6) < 0.01 && (festSnart.gropa ?? 0) === 40],
      [`festen om ${g18.toFixed(1)} timmar väntar efter fisken (${JSON.stringify(festSent)})`, Math.abs(g18 - 18) < 0.01 && (festSent.gropa ?? 0) === 0 && (festSent.rensa ?? 0) > 0],
      [`fåret som svälter om ${m6.toFixed(1)} timmar matas före fisken som ruttnar om ${fisk12.toFixed(1)} (${JSON.stringify(djurSnart)})`, Math.abs(m6 - 6) < 0.01 && (djurSnart.mata ?? 0) === 40],
      [`fisken som ruttnar om en timme rensas före fåret (${JSON.stringify(djurSent)})`, (djurSent.mata ?? 0) === 0 && (djurSent.rensa ?? 0) > 0],
      [`fisken som ruttnar om en timme rensas före viltet som håller ett dygn (${tim(t1)}: ${JSON.stringify(fiskForst)})`, (fiskForst.rensa ?? 0) === 40],
      [`viltet som ruttnar om en timme slaktas före fisken som håller ett dygn (${tim(t2)}: ${JSON.stringify(viltForst)})`, (viltForst.slakta ?? 0) === 40],
      [`en ny fiskart i DJUR rensas utan någon annan ändring (${JSON.stringify(nyVal)}; ${rensat} rensade)`, (nyVal.rensa ?? 0) === 40 && rensat >= 1],
    ];
  },
};

SCENARIER.forbvagt = {
  text: 'Förbättra har ingen fast ordning efter projekten och Byggplanen (steg 16.3.88, Arbetsordningen: Förbättra är aldrig tom, i fliken Människan): kolmilan, örtkrukan, krukan som bärs hem, soporna, bakningen och slåttern är rader i FORBATTRA med en poäng ur det de ger och vägs som de andra. En by med både sopor att bära och ont om ved fyller veden först, och en by med nog ved bär soporna. Mellan bufferten och taket vägs soporna mot veden: lite sopor väntar när veden just räcker, och mycket ved väger mindre än soporna',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); utanStartKlader(s);
    s.delning = { andel: 1 }; // byn delar allt: byns buffert är hela bufferten och ingen familj fyller sin egen del (bufferten per jag, steg 16.3.91)
    const z = SIM.zoneOf(s); s.lagren = [{ ...z, w: 6, h: 6 }]; SIM.touch(s); // lagret har plats för veden mellan bufferten och lyxmålet (lyxtaket, steg 16.3.90)
    setFood(s, 400);
    for (const k of ['sten', 'flinta', 'mossa']) SIM.setAmount(s, k, 40);
    SIM.setAmount(s, 'torrgras', Math.ceil(SIM.materialTak(s, 'torrgras'))); // höet har nått taket, och grenarna (som också brinner) sin buffert
    SIM.setAmount(s, 'grenar', Math.ceil(SIM.materialBuffert(s, 'grenar')));
    for (const f of SIM.FROSORTER) SIM.setAmount(s, f, SIM.utsade(s, f)); // projekten har det de behöver
    const p = vuxna(s)[0], vBuf = SIM.buffert(s, 'ved');
    const sopor = (n: number) => SIM.setAmount(s, 'slaktrens', SIM.resterMal(s) + n); // resterna över det djuren äter
    // veden i dygn: det minsta antal ved som räcker längre än dygn
    const vedTill = (dygn: number) => { for (let n = 1; n < 2000; n++) { SIM.setAmount(s, 'ved', n); if (SIM.woodDays(s) > dygn) break; } return SIM.woodDays(s); };
    const valj = () => {
      const n = { ved: 0, sopor: 0, annat: 0 };
      for (let i = 0; i < 40; i++) {
        p.task = undefined; Object.assign(p, { rest: 1, toa: 1, torst: 1, hunger: 1, social: 1, warm: 1 }); s.arbBehov = undefined;
        SIM.chooseTask(s, p);
        const t = p.task as SIM.Task | undefined;
        if (t?.act === 'sopor') n.sopor++; else if (t?.why?.startsWith('Byn behöver ved') || t?.why?.startsWith('Mer ved till förrådet')) n.ved++; else n.annat++;
      }
      return n;
    };
    // hur ofta fyllaVed väger mer än soporna bland raderna på Förbättra, med personens brus
    const vagning = () => { let ved = 0; for (let i = 0; i < 40; i++) { s.arbBehov = undefined; const k = SIM.forbattraKandidater(s, p); const v = k.find(x => x.id === 'fyllaVed')?.sc ?? 0, so = k.find(x => x.id === 'sopor')?.sc ?? 0; if (v > so) ved++; } return ved; };
    const rader = ['kolmila', 'ortSatta', 'krukaHem', 'sopor', 'baka', 'slatterForb'];
    const iForb = rader.filter(id => SIM.FORBATTRA.some(f => f.id === id) && !!SIM.ARBETEN.find(a => a.id === id)?.poang);
    sopor(SIM.REST.full);
    const ont = vedTill(vBuf * 0.8), ontVal = valj();
    const nog = vedTill(SIM.lyxtak(s, 'ved') * 2), nogVal = valj(), nogVag = vagning();
    sopor(SIM.REST.min);
    const strax = vedTill(vBuf * 1.02), straxVag = vagning(), straxVal = valj();
    return [
      [`kolmilan, örtkrukan, krukan hem, soporna, bakningen och slåttern är vägda rader i FORBATTRA (${iForb.join(', ')})`, iForb.length === rader.length],
      [`med sopor att bära och ont om ved (${ont.toFixed(2)} dygn, bufferten ${vBuf.toFixed(2)}) fylls veden först (${JSON.stringify(ontVal)})`, ontVal.ved > ontVal.sopor],
      [`med nog ved (${nog.toFixed(2)} dygn) bärs soporna (${JSON.stringify(nogVal)})`, nogVal.sopor > 0 && nogVal.sopor > nogVal.ved],
      [`med lite sopor (${SIM.REST.min}) och veden strax över bufferten (${strax.toFixed(2)} dygn) väger veden oftast mer än soporna (${straxVag} av 40) och fylls före dem (${JSON.stringify(straxVal)})`, straxVag > 20 && straxVal.ved > straxVal.sopor],
      [`med mycket sopor (${SIM.REST.full}) och nog ved väger soporna mer än veden (veden ${nogVag} av 40)`, nogVag === 0],
    ];
  },
};

SCENARIER.barnniva = {
  text: 'Steg 16.3.89: nivån styr ordningen i valet (Arbetsordningen: Nivåerna i fast ordning, Villkoren, i fliken Människan). Raderna i ARBETEN står i nivåordning, raden leka står bland Fritid, och vakten nivaFel larmar om en rad står före en rad med lägre nivå. Det små barn inte gör följer av åldersgränserna på raderna: i en by med grenar som ligger ute leker ett barn på fyra år och bär inte in, och ett barn på tio år bär in',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 10); utanStartKlader(s); setFood(s, 200);
    const f = SIM.zoneOf(s); let mark: { x: number; y: number } | undefined;
    for (let r = 4; r < 12 && !mark; r++) for (let dx = -r; dx <= r && !mark; dx++) { const x = f.x + dx, y = f.y - r; if (SIM.usable(s, x, y) && !SIM.isStored(s, x, y)) mark = { x, y }; }
    SIM.dropLoad(s, { act: 'samla', phase: 'do', tx: 0, ty: 0, until: s.now, carry: 0, items: { grenar: 3 } }, mark!.x + 0.5, mark!.y + 0.5);
    const fyra = nyInvanare(s, 'k', 4), tio = nyInvanare(s, 'm', 10);
    const valj = (p: SIM.Person) => {
      const n: Record<string, number> = {};
      for (let i = 0; i < 100; i++) {
        Object.assign(p, { toa: 1, torst: 1, warm: 1, rest: 1, health: 1, hunger: 1, social: 1, task: undefined }); s.arbBehov = undefined;
        SIM.chooseTask(s, p);
        const act = (p.task as SIM.Task | undefined)?.act ?? 'inget'; n[act] = (n[act] ?? 0) + 1;
      }
      return n;
    };
    const v4 = valj(fyra), v10 = valj(tio);
    const fel = SIM.nivaFel(), leka = SIM.ARBETEN.find(r => r.id === 'leka')!;
    const flyttad = SIM.nivaFel([...SIM.ARBETEN.filter(r => r !== leka && r.niva < 5), leka, ...SIM.ARBETEN.filter(r => r !== leka && r.niva >= 5)]); // leka där den stod förut
    return [
      [`raderna i ARBETEN står i nivåordning (${fel.join('; ') || 'inga fel'})`, fel.length === 0],
      [`vakten larmar när leka (nivå 9) står före Rädda (${flyttad[0] ?? 'inget larm'})`, flyttad.length === 1 && flyttad[0].includes('efter leka')],
      [`barnet på fyra år leker och bär inte in (${JSON.stringify(v4)})`, (v4.bara ?? 0) === 0 && (v4.leka ?? 0) > 50],
      [`barnet på tio år bär in (${JSON.stringify(v10)})`, (v10.bara ?? 0) > 0],
    ];
  },
};

// en by (med fler nya vuxna), ett vedlager på ved rutor och ett matlager på mat rutor (utan mat: det vanliga matlagret); materialen
// har sin egen lagerplats. vedTill ger byn ved för så många dygn, matTill mat för så många dygn
function lagerBy(ved: number, mat?: number, fler = 0, rik = true) {
  const s = SIM.createState(6, START);
  for (let i = 0; i < fler; i++) nyInvanare(s, i % 2 ? 'k' : 'm', 30); klockan(s, 10); utanStartKlader(s); tandEld(s);
  // rik: var och en äger sin mat; annars delar byn allt, så att ingen familj fyller sin egen del av bufferten (bufferten per jag för
  // maten och veden, steg 6.2.20 och 16.3.91): byns buffert och lyxtak är hela byns
  if (rik) rikBy(s); else s.delning = { andel: 1 };
  setFood(s, 600);
  for (const k of ['sten', 'flinta', 'mossa']) SIM.setAmount(s, k, 40);
  const z = SIM.zoneOf(s), b = 2 * SIM.LAGER.bredvid + 1;
  s.lagren = [{ ...z, ...(mat ? { w: mat, h: 1 } : {}), slag: 'mat' }, { x: z.x + z.w + b, y: z.y, w: z.w, h: z.h, namn: 'Materiallagret', slag: 'material', prio: 1 }, { x: z.x, y: z.y + z.h + b, w: ved, h: 1, namn: 'Vedlagret', slag: 'bransle', prio: 1 }];
  SIM.touch(s); tandOchFlinta(s);
  const om = () => { s.arbBehov = undefined; SIM.arbetsTimme(s); };
  const vedTill = (dygn: number) => { SIM.setAmount(s, 'ved', Math.max(0, Math.ceil(dygn * SIM.vedPerDygn(s) - (SIM.fuelStock(s) - SIM.amountOf(s, 'ved')) - 1e-9))); om(); return SIM.woodDays(s); };
  const matTill = (dygn: number) => { setFood(s, Math.ceil(dygn * SIM.matPerDygn(s))); om(); return SIM.foodDaysAll(s); };
  return { s, vedTill, matTill, delar: !rik };
}
// veden som ligger utanför lagerplatserna (inte den någon bär)
const vedUte = (s: SIM.State) => SIM.stacksOf(s).reduce((n, a) => n + (!SIM.isStored(s, a.x, a.y) ? (a.k === 'ved' ? a.n : a.k === 'grenar' ? a.n * SIM.GREN : 0) : 0), 0);

// byn lever timmar timmar: veden i förrådet mot platsen (högst), veden som ligger ute (ute), och varje gång någon börjar ett arbete
// för veden (en handling med behovet ved, inte grenar till ett bygge): veden i dygn då, och platsen och lyxmålet då (borjar)
function levVed(b: ReturnType<typeof lagerBy>, timmar: number) {
  const s = b.s, sett = new Map<number, unknown>(), borjar: { wd: number; plats: number; mal: number }[] = [];
  let hogst = 0, hogstWd = 0, ute = 0, forra = 0;
  for (let h = 0; h < timmar; h++) {
    kor(s, 1, () => {
      if (b.delar) s.delning = { andel: 1 }; // byn delar allt också när delningen räknas om varje timme
      for (const p of SIM.living(s)) {
        const tk = p.task; if (!tk || sett.get(p.id) === tk) continue; sett.set(p.id, tk);
        if (SIM.ACTS[tk.act]?.behov === 'ved' && !tk.hamtar) borjar.push({ wd: SIM.woodDays(s), plats: SIM.platsDygn(s, 'ved'), mal: SIM.lyxmal(s, 'ved') });
      }
    });
    hogst = Math.max(hogst, SIM.woodDays(s) / SIM.platsDygn(s, 'ved')); hogstWd = Math.max(hogstWd, SIM.woodDays(s)); const nu = vedUte(s); ute = Math.max(ute, Math.min(nu, forra)); forra = nu; // det som ligger kvar från en timme till nästa: en börda som läggs ner och plockas upp igen är inte lagd ute
  }
  return { hogst, hogstWd, ute, borjar, wd: SIM.woodDays(s), plats: SIM.platsDygn(s, 'ved'), mal: SIM.lyxmal(s, 'ved') };
}

SCENARIER.lyxplats = {
  text: 'Steg 16.3.90: lyxtaket för mat och ved är aldrig större än det lagret rymmer (Förvaring och lager, i fliken Bygga, odla och äta, och Förråden i fliken Människan). lyxtak tar det minsta av målet och platsen i dygn, samma regel som för materialen, och lyxmålet före platsen är det som gör lagret större. En by med ett litet vedlager och gott om folk fyller veden till platsen och slutar: ingen börjar ett arbete för veden när förrådet är vid platsen, medan en by med ett stort lager fyller vidare mot lyxmålet, och ingen ved läggs ute. Det byn vill ha över platsen är byggbehovet som gör lagret större. Maten följer samma regel: över platsen i ett litet matlager väger arbetet för mat (fyllaMat, och varansKvar för det som väljs för något annat än maten) mindre än i en by med ett stort matlager och lika mycket mat',
  lang: true,
  kor: () => {
    // veden: ett vedlager som rymmer mer än bufferten men mindre än lyxmålet, och ett som rymmer tre gånger lyxmålet
    const v0 = lagerBy(1, undefined, 0, false), perRuta = SIM.rutaOf('ved') / SIM.vedPerDygn(v0.s), vBuf = SIM.buffert(v0.s, 'ved'), mal0 = SIM.lyxmal(v0.s, 'ved');
    // rutorna i vedlagret är platsen för veden när inget annat ligger på dem: tändmaterialet (tandOchFlinta) tar sina rutor där,
    // så det lilla lagret får så många rutor till
    const rutor = Math.ceil(vBuf * (1 + SIM.FORRADSMAL.ved.matt) / 2 / perRuta), prov = lagerBy(rutor, undefined, 0, false).s, vl = prov.lagren!.find(z => z.slag === 'bransle')!;
    const andra = SIM.stacksOf(prov).filter(a => a.n > 0 && a.k !== 'ved' && a.k !== 'grenar' && a.x >= vl.x && a.x < vl.x + vl.w && a.y >= vl.y && a.y < vl.y + vl.h).length;
    const sma = lagerBy(rutor + andra, undefined, 0, false), stor = lagerBy(Math.ceil(mal0 * 3 / perRuta), undefined, 0, false);
    sma.vedTill(vBuf / 2); stor.vedTill(vBuf / 2);
    const plats0 = SIM.platsDygn(sma.s, 'ved'), tak0 = SIM.lyxtak(sma.s, 'ved');
    // fyllaVed på Förbättra, med veden på dygn dygn: poängen i snitt över 40 val (personens brus)
    const vagning = (b: ReturnType<typeof lagerBy>, dygn: number) => {
      const wd = b.vedTill(dygn), p = vuxna(b.s)[0]; let sc = 0;
      for (let i = 0; i < 40; i++) { b.s.arbBehov = undefined; sc += SIM.forbattraKandidater(b.s, p).find(x => x.id === 'fyllaVed')?.sc ?? 0; }
      return { wd, sc: sc / 40 };
    };
    const over = vagning(sma, (plats0 + mal0) / 2), overStor = vagning(stor, (plats0 + mal0) / 2);
    sma.vedTill(vBuf / 2);
    const ls = levVed(sma, 24), overPlats = ls.borjar.filter(x => x.wd >= x.plats);
    // maten: ett litet och ett stort matlager, lika mycket mat, mellan platsen i det lilla och lyxmålet
    const F = 5, m0 = lagerBy(20, 1, F, false); m0.matTill(SIM.buffert(m0.s, 'mat')); const mRuta = SIM.platsDygn(m0.s, 'mat');
    const mSma = lagerBy(20, 1, F, false), mStor = lagerBy(20, Math.ceil(SIM.lyxmal(m0.s, 'mat') * 3 / mRuta), F, false); // ett matlager på en ruta rymmer mat för mellan bufferten och lyxmålet
    const mBuf = SIM.buffert(mSma.s, 'mat'); mSma.matTill(mBuf); const mPlats = SIM.platsDygn(mSma.s, 'mat'), mMal = SIM.lyxmal(mSma.s, 'mat');
    const mVikt = (b: ReturnType<typeof lagerBy>) => {
      const fd = b.matTill((mPlats + mMal) / 2), p = vuxna(b.s)[0], a = Object.keys(SIM.ACTS).find(k => SIM.ACTS[k as SIM.Act].behov === 'mat') as SIM.Act; let sc = 0;
      for (let i = 0; i < 40; i++) { b.s.arbBehov = undefined; sc += SIM.forbattraKandidater(b.s, p).find(x => x.id === 'fyllaMat')?.sc ?? 0; }
      return { fd, sc: sc / 40, kvar: SIM.varansKvar(b.s, p, a), tak: SIM.lyxtak(b.s, 'mat') };
    };
    const ms = mVikt(mSma), mst = mVikt(mStor);
    return [
      [`i det lilla vedlagret är lyxtaket platsen (${tak0.toFixed(2)} dygn), mellan bufferten (${vBuf.toFixed(2)}) och lyxmålet (${mal0.toFixed(2)})`, Math.abs(tak0 - plats0) < 1e-9 && vBuf < tak0 && tak0 < mal0],
      [`på ett dygn fyller byn med det lilla lagret veden till platsen: ${ls.borjar.length} arbeten för veden, som mest ${(ls.hogst * 100).toFixed(0)} % av platsen, till sist ${ls.wd.toFixed(2)} dygn mot platsen ${ls.plats.toFixed(2)}`, ls.borjar.length > 0 && ls.hogst >= 0.8],
      [`och slutar: inget arbete för veden börjar när förrådet är vid platsen (${overPlats.map(x => `${x.wd.toFixed(2)} mot ${x.plats.toFixed(2)}`).join(', ') || 'inget'}), och veden når aldrig lyxmålet (som mest ${ls.hogstWd.toFixed(2)} dygn mot ${ls.mal.toFixed(2)})`, overPlats.length === 0 && ls.hogstWd < ls.mal],
      [`över platsen (${over.wd.toFixed(2)} dygn) väger det mindre att fylla veden i den lilla byn (${over.sc.toFixed(3)}) än i en by med ett stort vedlager och lika mycket ved (${overStor.sc.toFixed(3)})`, over.sc < overStor.sc],
      [`ingen ved läggs ute utanför lagerplatserna (som mest ${ls.ute.toFixed(1)} ved i den lilla byn)`, ls.ute < 1],
      [`vid platsen är veden ändå under lyxmålet (${ls.wd.toFixed(2)} mot ${ls.mal.toFixed(2)} dygn)`, ls.wd < ls.mal],
      [`maten med ${ms.fd.toFixed(2)} dygn mat, över platsen i det lilla matlagret (${mPlats.toFixed(2)}): lyxtaket ${ms.tak.toFixed(2)} mot ${mst.tak.toFixed(2)} i det stora, fyllaMat väger ${ms.sc.toFixed(3)} mot ${mst.sc.toFixed(3)} och varansKvar för en matsyssla ${ms.kvar.toFixed(3)} mot ${mst.kvar.toFixed(3)}`, Math.abs(ms.fd - mst.fd) < 0.05 * mst.fd && ms.fd > mPlats && ms.sc < mst.sc && ms.kvar < mst.kvar],
    ];
  },
};

SCENARIER.buffertjag = {
  text: 'Steg 16.3.91: bufferten för ved och material räknas per jag, som maten: byn har sin för det byn äger, familjen sin för det familjen äger och personen sin för det egna. I en by där hälften av det man skaffar går till byn (andelen 0,5) och byns förråd är fullt av byns ved hämtar den vars familj inte äger någon ved egen ved, men inte när familjen äger sin del. Byns buffert ändras inte av det en familj äger: när byns egen ved är under byns del av bufferten hämtar folk ved åt byn också när familjerna äger mer ved än hela bufferten, och byns dygn är desamma. Den som är sin egen familj och äger familjens del men själv har ved för kortare tid än bufferten hämtar egen ved (personens del). Grenarna (ett material) följer samma regel',
  kor: () => {
    // lagret rymmer byns och familjernas ved, så att det de äger ligger i förrådet och räknas
    // var och en äger mat för hela bufferten, så att det är veden som prövas och inte den egna maten
    const egenMat = (s: SIM.State, folk: readonly SIM.Person[]) => { const n = Math.ceil(SIM.matPerDygn(s) * SIM.buffert(s, 'mat') * 2 / living(s).length); for (const q of folk) SIM.put(s, 'torrkott', n, { [q.id]: n }); SIM.touch(s); };
    const ny = () => { const s = SIM.createState(5, START), z = SIM.zoneOf(s); s.lagren = [{ ...z, w: 6, h: 6 }]; SIM.touch(s); klockan(s, 10); tandEld(s); setFood(s, 300); tandOchFlinta(s); s.delning = { andel: 0.5 }; egenMat(s, living(s)); return s; };
    const nollstall = (s: SIM.State) => { for (const q of living(s)) { Object.assign(q, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); q.task = undefined; } s.arbBehov = undefined; };
    // så många gånger av n som p väljer ett arbete vars skäl börjar med why
    const val = (s: SIM.State, folk: SIM.Person[], why: string, n = 20) => {
      let k = 0;
      for (let i = 0; i < n; i++) { nollstall(s); for (const q of folk) { SIM.tidyTools(s); SIM.chooseTask(s, q); if ((q.task as SIM.Task | undefined)?.why?.startsWith(why)) k++; } }
      return k;
    };
    const vedDygn = (s: SIM.State) => SIM.vedPerDygn(s);
    const egenVed = (s: SIM.State, q: SIM.Person, dygn: number) => { const fam = SIM.familjOf(s, q.id), n = Math.ceil(vedDygn(s) * dygn / living(s).length); for (const r of fam) SIM.put(s, 'ved', n, { [r.id]: n }); };
    // A: byns förråd är fullt av byns ved (mer än hela bufferten, och över byns del av lyxtaket); familjen äger ingen ved
    const a = ny(), buf = SIM.buffert(a, 'ved');
    SIM.setAmount(a, 'ved', Math.ceil(vedDygn(a) * Math.max(buf, SIM.lyxtak(a, 'ved') / 2) * 1.2)); SIM.touch(a);
    const fullBy = SIM.woodDays(a);
    const p = vuxna(a)[0]!, famA = SIM.familjOf(a, p.id);
    const tomFam = SIM.familjVedDygn(a, famA), tomVal = val(a, [p], 'Behöver egen ved');
    egenVed(a, p, buf * 2); SIM.touch(a); // familjen äger sin del av bufferten och mer
    const fullFam = SIM.familjVedDygn(a, famA), fullVal = val(a, [p], 'Behöver egen ved');
    // B: byn har bara grenarna till tändningen och ingen ved, under byns del av bufferten; familjerna äger först ingen ved, sedan
    // mer än hela bufferten
    const b = ny(), bBuf = SIM.buffert(b, 'ved');
    SIM.setAmount(b, 'ved', 0); SIM.setAmount(b, 'grenar', Math.ceil(SIM.tandBuffert(b, 'grenar') - 1e-9)); SIM.touch(b);
    const byDygn = () => SIM.woodDays(b) * SIM.bynsVedAndel(b);
    const fore = byDygn(), foreVal = val(b, vuxna(b), 'Byn behöver ved');
    for (const q of vuxna(b)) if (!SIM.ownsAmount(b, q, 'ved')) egenVed(b, q, bBuf * 4);
    SIM.touch(b);
    const efter = byDygn(), allt = SIM.woodDays(b), efterVal = val(b, vuxna(b), 'Byn behöver ved');
    // C: grenarna, ett material: byns del mot det byn äger och familjens mot det familjen äger (materialKvar)
    const c = ny(), q = vuxna(c)[0]!, gb = SIM.materialBuffert(c, 'grenar');
    SIM.setAmount(c, 'grenar', Math.ceil(SIM.materialTak(c, 'grenar') * 0.6)); SIM.touch(c); // över byns del av taket (hälften), och plats kvar under taket
    const gTom = SIM.materialKvar(c, q, 'grenar');
    const gn = Math.ceil(SIM.materialJag(c, q, 'grenar').bFam); for (const r of SIM.familjOf(c, q.id)) SIM.put(c, 'grenar', gn, { [r.id]: gn }); SIM.touch(c);
    const gFull = SIM.materialKvar(c, q, 'grenar'), gj = SIM.materialJag(c, q, 'grenar');
    // D: personen sin för det egna. En ny invånare utan familj äger familjens del av bufferten (hälften, andelen 0,5) och byn
    // har ingen ved: familjens del är full, men det hen själv får ta räcker kortare än bufferten, och den egna veden väger.
    // Grenarna på samma sätt: med familjens del men mindre än sin del av hela bufferten vill hen ha mer än byns del ger
    const d = ny(), dBuf = SIM.buffert(d, 'ved'), en = nyInvanare(d, 'm', 30); egenMat(d, [en]);
    // grenarna till tändningen ägs av en annan familj: elden har sitt tändmaterial, men byn har inget bränsle hen får ta
    const tg = Math.ceil(SIM.tandBuffert(d, 'grenar') - 1e-9), annan = vuxna(d).find(r => r !== en)!;
    SIM.setAmount(d, 'ved', 0); SIM.setAmount(d, 'grenar', 0); SIM.put(d, 'grenar', tg, { [annan.id]: tg }); SIM.touch(d);
    const enVed = Math.ceil(vedDygn(d) * dBuf * 0.5 * 1.1 / living(d).length); SIM.put(d, 'ved', enVed, { [en.id]: enVed }); SIM.touch(d);
    // vikten för den egna veden (jagVikt i val.ts, samma för maten): familjens del är full, personens inte
    const enFam = SIM.familjVedDygn(d, SIM.familjOf(d, en.id)), enJag = SIM.egnaVedDygn(d, en), jv = SIM.jagVikt(d, en, 'ved', SIM.woodDays(d), 0);
    // när hen själv äger mer än hela bufferten väger den egna veden inget
    const mer = Math.ceil(vedDygn(d) * dBuf * 1.2 / living(d).length); SIM.put(d, 'ved', mer, { [en.id]: mer }); SIM.touch(d);
    const merJag = SIM.egnaVedDygn(d, en), jvMer = SIM.jagVikt(d, en, 'ved', SIM.woodDays(d), 0);
    SIM.setAmount(d, 'ved', 0); SIM.touch(d);
    SIM.setAmount(d, 'grenar', 0); SIM.touch(d);
    const dj0 = SIM.materialJag(d, en, 'grenar'), dg = Math.ceil(dj0.bFam * 1.1 + 1e-9); SIM.put(d, 'grenar', dg, { [en.id]: dg }); SIM.touch(d);
    const dj = SIM.materialJag(d, en, 'grenar'), dKvar = SIM.materialKvar(d, en, 'grenar'), dBy = SIM.omtanke(d, en) * dj.a;
    return [
      [`byns förråd är fullt av byns ved (${fullBy.toFixed(1)} dygn mot bufferten ${buf.toFixed(1)}), och den vars familj inte äger någon ved (${tomFam.toFixed(1)} dygn) hämtar egen ved (${tomVal} av 20)`, fullBy > buf && tomFam === 0 && tomVal > 0],
      [`när familjen äger sin del (${fullFam.toFixed(1)} dygn) hämtar hen ingen egen ved (${fullVal} av 20)`, fullFam > 0 && fullVal === 0],
      [`byns egen ved räcker lika länge när familjerna äger ved (${fore.toFixed(2)} och ${efter.toFixed(2)} dygn, under byns del ${(bBuf / 2).toFixed(2)}; hela förrådet ${allt.toFixed(1)} mot bufferten ${bBuf.toFixed(1)})`, Math.abs(fore - efter) < 1e-6 && fore < bBuf / 2 && allt > bBuf],
      [`folk hämtar ved åt byn också när familjerna äger mer än hela bufferten (${efterVal} val, ${foreVal} när de inget äger)`, foreVal > 0 && efterVal > 0],
      [`grenarna: byns ${gj.by} grenar är över byns del av taket (${gj.takBy.toFixed(1)}, bufferten ${gb.toFixed(1)}), och den vars familj saknar grenar vill ändå ha (${gTom.toFixed(2)}), men inte när familjen har sin del (${gj.fam} mot ${gj.bFam.toFixed(1)}: ${gFull.toFixed(2)})`, gj.by > gj.takBy && gTom >= 0.5 - 1e-9 && gj.fam >= gj.bFam && gFull < 0.1],
      [`personen sin för det egna: den som är sin egen familj och äger familjens del (${enFam.toFixed(2)} dygn mot ${(dBuf * 0.5).toFixed(2)}, familjens vikt ${jv.wFam.toFixed(2)}) men själv har ved för ${enJag.toFixed(2)} dygn, under bufferten ${dBuf.toFixed(2)}, vill ha egen ved (${jv.wEgen.toFixed(2)}, skälet räknar ${jv.egen.toFixed(2)} dygn), men inte när hen själv har ved för ${merJag.toFixed(2)} dygn (${jvMer.wEgen.toFixed(2)})`, SIM.familjOf(d, en.id).length === 1 && enFam >= dBuf * 0.5 && jv.wFam === 0 && enJag < dBuf && jv.wEgen > 0 && Math.abs(jv.egen - enJag) < 1e-9 && merJag >= dBuf && jvMer.wEgen === 0],
      [`grenarna: med familjens del (${dj.fam} mot ${dj.bFam.toFixed(1)}) men mindre än sin del av hela bufferten (${dj.jag} mot ${dj.bJag.toFixed(1)}) vill hen ha mer (${dKvar.toFixed(2)}) än byns del ger (${dBy.toFixed(2)})`, dj.fam >= dj.bFam && dj.jag < dj.bJag && dKvar > dBy + 0.1],
    ];
  },
};

SCENARIER.byggbrist = {
  text: 'Steg 16.3.92: det ett bygge saknar räknas inte in i bufferten utan hämtas på projektets nivå. Ett rökeri påbörjas utan material (som när hämtningen börjar) och saknar lera, grenar och huggen sten. Det rökeriet väntar på står i projektens brist (projektSaknar) en gång, och den som kan bygga vidare får leran hämtad som projekt: rökeriet ärver leran, och leran grävs. Bufferten för lera ändras inte av bygget: utan projektens brist (förbrukningen, den minsta mängden och påbudet) är den densamma före och efter att rökeriet påbörjats',
  kor: () => {
    const f = { kyla: false, gras: 0 };
    const s = SIM.createState(1, START); klockan(s, 8); medHus(s); tandEld(s); setFood(s, 400); SIM.setAmount(s, 'ved', 200);
    const v = vuxna(s);
    for (const q of v) (q.tek ??= {}).rokeri = 1;
    SIM.setAmount(s, 'lera', 0); SIM.setAmount(s, 'huggen_sten', 3); SIM.touch(s);
    SIM.projektSaknarRakna(s); SIM.arbetsTimme(s);
    // bufferten utan projektens brist (förbrukningen, den minsta mängden och påbudet), före rökeriet
    const utanProjekt = (k: SIM.Materialslag) => { const L = s.projektSaknar; s.projektSaknar = undefined; const b = SIM.materialBuffert(s, k); s.projektSaknar = L; return b; };
    const lera0 = utanProjekt('lera');
    // rökeriet påbörjas där det ska stå, utan material (stationBorja, som när hämtningen till det börjar)
    const p = v[0];
    const tk = { act: 'station', tool: 'rokeri', phase: 'go', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, dark: false, why: '' } as SIM.Task;
    SIM.stationBorja(s, p, tk);
    const t = SIM.stationerOf(s).find(q => q.k === 'rokeri');
    p.task = undefined;
    SIM.projektSaknarRakna(s); SIM.arbetsTimme(s);
    const vantar = SIM.stationVantar(s, 'rokeri'), ps = s.projektSaknar?.lera, pab = !!t && !SIM.isKlar(t);
    const lera1 = utanProjekt('lera');
    // den som kan bygga vidare: rökeriet ärver leran, och leran är ett projekt som grävs
    const fattas = SIM.fattas(s, p, 'rokeri', f), a = SIM.arv(s, p, 'rokeri', f);
    // byn lever några timmar: leran grävs
    const grav0 = (s.stat?.leraGravd as number | undefined) ?? 0;
    kor(s, 6);
    const grav = ((s.stat?.leraGravd as number | undefined) ?? 0) - grav0, lera = SIM.amountOf(s, 'lera') + SIM.stacksOf(s).filter(q => q.k === 'lera').reduce((n, q) => n + q.n, 0);
    const t2 = SIM.stationerOf(s).find(q => q.k === 'rokeri');
    return [
      [`rökeriet är påbörjat (${pab ? 'ja' : 'nej'}) och väntar på ${JSON.stringify(vantar)}`, pab && (vantar.lera ?? 0) === 2],
      [`leran rökeriet väntar på står i projektens brist en gång (${JSON.stringify(ps)})`, !!ps && ps.beh === 2 && ps.n >= 2],
      [`rökeriet ärver leran (${fattas}), och leran är ett projekt (${a?.u?.act ?? a?.sak ?? 'inget'})`, fattas === 'lera' && a?.u?.act === 'lera'],
      [`leran grävs (${grav} gånger, ${lera} lera; rökeriet ${t2 ? SIM.isKlar(t2) ? 'klart' : 'påbörjat' : 'inget'})`, grav > 0 || !!t2 && SIM.isKlar(t2)],
      [`bufferten för lera utan projektens brist ändras inte av bygget (${lera0} och ${lera1})`, lera1 === lera0],
    ];
  },
};

// steg 16.3.93: vad en art ger vid slakten står på artens rad i TAMDJUR (fältet slaktas). En ny art med fältet slaktas utan någon
// annan ändring, och samma art utan fältet slaktas inte (som hästen)
SCENARIER.slaktrad = {
  text: 'Steg 16.3.93: en ny art i TAMDJUR med fältet slaktas avlivas när den är gammal och slaktas vid slaktbänken efter raden för slaktsaken i DJUR, utan någon annan ändring; samma art utan fältet slaktas inte',
  kor: () => {
    const T = SIM.TAMDJUR as unknown as Record<string, SIM.TamArt>;
    const rad = (slaktas?: string): SIM.TamArt => ({ namn: 'Uroxe', ord: ['en', 'uroxe', 'uroxar', 'uroxen'], foder: ['torrgras'], bete: 'gras', liv: 15, vuxen: 2, varde: 40, ikon: 'radjur', ater: 2, ...(slaktas ? { slaktas } : {}) });
    const prova = (slaktas?: string) => {
      T.urtest = rad(slaktas);
      try {
        const s = SIM.createState(3, START); klockan(s, 10);
        const p = vuxna(s)[0];
        (s.stationer ??= []).push({ id: 9901, k: 'slaktbank', x: Math.floor(p.x) + 2, y: Math.floor(p.y), kvar: 0 }); SIM.touch(s);
        (p.tek ??= {}).kniv = 1; SIM.setAmount(s, 'kniv', 1); SIM.setAmount(s, 'kott', 200);
        const d = SIM.nyttTamdjur(s, 'urtest' as SIM.TamArtId, p.x + 1, p.y, undefined, s.now - 13 * SIM.DAY);
        const orsak = SIM.slaktOrsak(s, d), val = SIM.avlivaVal(s, p);
        if (val) SIM.avlivaKlar(s, p, val.id);
        const kropp = slaktas ? SIM.amountOf(s, slaktas) : 0, kvar = SIM.tamdjurOf(s).includes(d);
        // kroppen slaktas vid bänken efter den rad i DJUR som har slaktsaken, som viltet: allt på raden räknas, i lagret och i högarna
        const art = Object.values(SIM.DJUR).find(x => x.sak === slaktas) as SIM.Djurart | undefined;
        const ger = (k: string) => SIM.amountOf(s, k) + SIM.stacksOf(s).filter(q => q.k === k).reduce((n, q) => n + q.n, 0);
        const fore = art ? Object.keys(art.slakt).map(ger) : [];
        if (art && SIM.canProcess(s, p, art)) bearbetaVid(s, p, art, 2);
        const fick = art ? Object.keys(art.slakt).map((k, i) => `${k} +${ger(k) - fore[i]}`) : [];
        const allt = !!art && Object.keys(art.slakt).every((k, i) => ger(k) > fore[i]);
        return { orsak, val: val === d, kropp, kvar, fick: fick.join(', '), allt };
      } finally { delete T.urtest; }
    };
    const med = prova('slaktko'), utan = prova();
    return [
      [`den gamla uroxen med fältet slaktas väljs och avlivas (${med.orsak ?? '–'})`, med.orsak === 'gammal' && med.val && !med.kvar],
      [`den avlivade uroxen blir saken på raden (${med.kropp} slaktad ko)`, med.kropp === 1],
      [`den slaktas vid bänken som kon och ger det kon ger (${med.fick})`, med.allt],
      [`samma art utan fältet slaktas inte, som hästen (${utan.orsak ?? '–'}, ${utan.val ? 'vald' : 'inte vald'})`, !utan.orsak && !utan.val && utan.kvar],
    ];
  },
};

// steg 16.3.95: ullen och vaxet har inga fasta värden i SAKER. Grundvärdet räknas ur arbetet och djuret, som för andra saker byn
// gör: skörden (klippningen, skattningen) och skötseln av fåren och kuporna under tiden saken växer fram (matningen och fodret på
// artens rad i TAMDJUR, honungen bina äter), delat på det en gång ger. Scenariot ändrar raderna i registret AV_DJUREN och fodret på
// fårets rad, och värdet ska följa: mer arbete, längre växttid eller dyrare foder ger dyrare ull och vax, och utan skötseln billigare
SCENARIER.ullvarde = {
  text: 'Steg 16.3.95: ull och bivax har inga fasta värden i SAKER; grundvärdet följer klippningen och skattningen, skötseln av fåren och kuporna (matningen, fodret, växttiden) och raden i registret när den ändras',
  kor: () => {
    const fore = (k: string) => SIM.grundvarde(k);
    // värdet med raden ändrad, och raden och fodret tillbaka efteråt
    const med = (k: string, f: (g: SIM.AvDjur) => SIM.AvDjur) => {
      const rad = SIM.AV_DJUREN[k]!;
      try { SIM.AV_DJUREN[k] = () => f(rad()!); SIM.nyaVarden(); return SIM.grundvarde(k); } finally { SIM.AV_DJUREN[k] = rad; SIM.nyaVarden(); }
    };
    const ull = fore('ull'), vax = fore('bivax'), ved = fore('ved');
    const far = (Object.keys(SIM.TAMDJUR) as SIM.TamArtId[]).find(a => (SIM.tamArt(a).ull ?? 0) > 0)!;
    const farRad = SIM.TAMDJUR[far] as SIM.TamArt, foder = farRad.foder;
    // ett dyrare foder på fårets rad: det dyraste någon art i TAMDJUR äter
    const dyr = [...new Set(Object.values(SIM.TAMDJUR as Record<string, SIM.TamArt>).flatMap(a => [...a.foder]))].sort((x, y) => fore(y) - fore(x))[0]!;
    let dyrUll = 0;
    try { farRad.foder = [dyr, ...foder]; SIM.nyaVarden(); dyrUll = SIM.grundvarde('ull'); } finally { farRad.foder = foder; SIM.nyaVarden(); }
    const utan = (g: SIM.AvDjur) => ({ ...g, skotsel: { min: 0, av: {} } });
    const mata2 = (g: SIM.AvDjur) => ({ ...g, skotsel: { ...g.skotsel, min: 2 * g.skotsel.min } });
    const ata2 = (g: SIM.AvDjur) => ({ ...g, skotsel: { ...g.skotsel, av: Object.fromEntries(Object.entries(g.skotsel.av).map(([j, n]) => [j, 2 * n])) } });
    const tim2 = (g: SIM.AvDjur) => ({ ...g, tim: 2 * g.tim });
    const skord2 = (g: SIM.AvDjur) => ({ ...g, skord: 2 * g.skord });
    const v = {
      ullUtan: med('ull', utan), ullMata: med('ull', mata2), ullTim: med('ull', tim2), ullSkord: med('ull', skord2),
      vaxUtan: med('bivax', utan), vaxAta: med('bivax', ata2), vaxTim: med('bivax', tim2), vaxSkord: med('bivax', skord2),
    };
    const s = SIM.createState(3, START);
    SIM.setAmount(s, 'ull', 0); SIM.setAmount(s, 'bivax', 0);
    const rik = SIM.rikedom(s); SIM.setAmount(s, 'ull', 10); SIM.setAmount(s, 'bivax', 10);
    const okning = SIM.rikedom(s) - rik;
    const f = (x: number) => x.toFixed(3);
    return [
      ['ullen och bivaxet har inga fasta värden i SAKER', SIM.SAKER.ull!.varde === undefined && SIM.SAKER.bivax!.varde === undefined],
      [`skötseln av fåren ingår: utan matningen och fodret är ullen billigare (${f(v.ullUtan)} mot ${f(ull)})`, v.ullUtan < ull],
      [`längre matning ger dyrare ull (${f(v.ullMata)} mot ${f(ull)})`, v.ullMata > ull],
      [`ett dyrare foder på fårets rad (${dyr}) ger dyrare ull (${f(dyrUll)} mot ${f(ull)})`, fore(dyr) > fore(foder[0]!) && dyrUll > ull],
      [`ull som växer dubbelt så länge, med skötsel hela tiden, är dyrare (${f(v.ullTim)} mot ${f(ull)})`, v.ullTim > ull],
      [`längre klippning ger dyrare ull (${f(v.ullSkord)} mot ${f(ull)})`, v.ullSkord > ull],
      [`skötseln av kuporna ingår: utan honungen bina äter är vaxet billigare (${f(v.vaxUtan)} mot ${f(vax)})`, v.vaxUtan < vax],
      [`bin som äter mer ger dyrare vax (${f(v.vaxAta)} mot ${f(vax)})`, v.vaxAta > vax],
      [`en kupa som fylls dubbelt så långsamt ger dyrare vax (${f(v.vaxTim)} mot ${f(vax)})`, v.vaxTim > vax],
      [`längre skattning ger dyrare vax (${f(v.vaxSkord)} mot ${f(vax)})`, v.vaxSkord > vax],
      [`med raderna tillbaka är värdena som förut (ull ${f(fore('ull'))}, vax ${f(fore('bivax'))}; ved ${f(ved)})`, fore('ull') === ull && fore('bivax') === vax],
      [`tio ull och tio bivax i förrådet ökar byns rikedom med sitt grundvärde (${f(okning)})`, Math.abs(okning - 10 * ull - 10 * vax) < 1e-9],
    ];
  },
};

// steg 16.3.97: stekningen följer tron. stekRecept frågar matAvstar för köttet, fisken och smaken, som kokRecept, festRecept och
// grillVara redan gör. En kock vars tro förbjuder köttet steker inte fläsket men steker fisken, och den som inte tror steker fläsket
SCENARIER.stektro = {
  text: 'Steg 16.3.97: stekningen följer tron. En kock vars tro förbjuder fläsk (köttet) steker inte fläsket men steker fisken; den som inte tror steker fläsket',
  kor: () => {
    const { s, v, tr } = medTro(6, 3);
    klockan(s, 12);
    tr.bud = [...(tr.bud ?? []), { id: 'matForbud', v: 'kott', t: s.now }];
    const p = v[1], q = v[2]; q.tro = undefined;
    const hard: SIM.Fire = { ...SIM.newFire(), id: 995, at: { x: 6, y: 6 }, hearth: 'hard', folk: [], med: ['stekhall'], lit: true, fuel: 3 };
    s.eldar = [...(s.eldar ?? []), hard];
    for (const r of [p, q]) { r.skill.matlagning = SIM.MATLAG.brannFull; r.tek = { ...(r.tek ?? {}), stekhall: 1 }; }
    const fyll = (fisk: number) => { setFood(s, 0); SIM.setAmount(s, 'bar', 60); SIM.setAmount(s, 'svinkott', 4); SIM.setAmount(s, 'abborre', fisk); SIM.setAmount(s, 'talg', 4); };
    const stekt = (hh: string) => SIM.RATT_SAKER.filter(k => SIM.rattInfo(k)?.kat === 'stek' && SIM.rattInfo(k)?.huvud === hh).reduce((n, k) => n + SIM.amountOf(s, k), 0);
    // bara fläsket: den troende har inget att steka, den som inte tror steker fläsket
    fyll(0);
    const svalt = SIM.farorNu(s).svalt, forbjudet = SIM.matAvstar(s, p, 'svinkott') && !SIM.matAvstar(s, q, 'svinkott');
    const pBara = SIM.stekRecept(s, p), qBara = SIM.stekRecept(s, q), kanP = SIM.kanSteka(s, p);
    // fläsket och fisken: den troende steker fisken och lämnar fläsket
    fyll(4);
    const r = SIM.stekRecept(s, p), kan = SIM.kanSteka(s, p);
    SIM.stekaKlar(s, p);
    const fiskStek = stekt('fisk'), kottStek = stekt('kott'), flask = SIM.amountOf(s, 'svinkott'), fisk = SIM.amountOf(s, 'abborre');
    // den som inte tror steker fläsket först (köttet går före fisken i stekRecept)
    fyll(4);
    SIM.stekaKlar(s, q);
    const qKott = stekt('kott'), qFlask = SIM.amountOf(s, 'svinkott');
    return [
      [`tron förbjuder fläsket för den troende men inte för den som inte tror, och byn svälter inte (${svalt ? 'svälter' : 'mat finns'})`, forbjudet && !svalt],
      [`med bara fläsket har den troende kocken inget att steka (${pBara?.huvud ?? 'inget'}, kan steka: ${kanP ? 'ja' : 'nej'}), den som inte tror steker fläsket (${qBara?.huvud ?? 'inget'})`, !pBara && !kanP && qBara?.huvud === 'svinkott'],
      [`med fläsk och fisk väljer den troende fisken (${r?.huvud ?? 'inget'}, kan steka: ${kan ? 'ja' : 'nej'})`, r?.hh === 'fisk' && r.huvud === 'abborre' && r.smak !== 'svinkott' && kan],
      [`den troende steker fisken (${fiskStek} fiskstek, ${fisk} abborre kvar) och lämnar fläsket (${flask} kvar, ${kottStek} köttstek)`, fiskStek > 0 && fisk < 4 && flask === 4 && kottStek === 0],
      [`den som inte tror steker fläsket (${qKott} köttstek, ${qFlask} fläsk kvar)`, qKott > 0 && qFlask < 4],
    ];
  },
};

// steg 16.3.98: smaken kommer ur gruppen smak i INGREDIENSER, och det som inte läggs i krukan är fältet ejKruka på råvarans rad.
// En ny smakråvara (pepparrot, en rad i INGREDIENSER och en sak) kommer med i krukan, på stekhällen och i gropen utan någon annan
// ändring, och rätten blir fin av den; utan raden blir rätten bara lagad. Viltet läggs inte i krukan så länge raden har fältet
SCENARIER.smakgrupp = {
  text: 'Steg 16.3.98: smaken kommer ur gruppen smak i INGREDIENSER, och det som inte läggs i krukan är ett fält på ingrediensens rad. En ny smakråvara i INGREDIENSER kommer med i maten utan någon annan ändring: grytan, steken och festmåltiden får den som smak och grytan blir fin, och utan raden blir grytan lagad. Viltet med fältet läggs inte i krukan, och utan fältet gör det det',
  kor: () => {
    const I = SIM.INGREDIENSER, S = SIM.SAKER as Record<string, SIM.SakDef | undefined>;
    const s = SIM.createState(1, START), p = vuxna(s)[0];
    klockan(s, 10);
    p.tek = { ...(p.tek ?? {}), kruka: 1, stekhall: 1, kokgrop: 1 }; s.fire.lit = true; p.skill.matlagning = SIM.MATLAG.brannFull;
    medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    // ingen av de gamla smakerna finns
    const tom = () => { setFood(s, 0); for (const k of Object.keys(I).filter(k => SIM.grupperAv(k).includes('smak'))) SIM.setAmount(s, k, 0); };
    const gryta = () => { tom(); SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'rotter', 4); return SIM.kokRecept(s, p); };
    const utan = gryta();
    let med: SIM.KokRecept | undefined, stek: ReturnType<typeof SIM.stekRecept>, fest: SIM.FestRecept | undefined, kvar = 0, fin = 0, ratt = '';
    I.pepparrot = { grupper: ['smak'] }; S.pepparrot = { ...S.rolleka!, namn: 'Pepparrot' }; SIM.nyaVarden();
    try {
      med = gryta(); SIM.setAmount(s, 'pepparrot', 3);
      med = SIM.kokRecept(s, p);
      const kr = SIM.addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
      SIM.kokaKlar(s, p); kvar = SIM.amountOf(s, 'pepparrot'); ratt = kr.kok?.r ?? '';
      SIM.stepKok(s, SIM.KATEGORIER[med?.kat ?? 'gryta'].passiv * 60 + 60);
      fin = ratt ? SIM.amountOf(s, ratt) : 0;
      // steken: fisk, talg och smaken
      tom(); SIM.setAmount(s, 'abborre', 2); SIM.setAmount(s, 'talg', 1); SIM.setAmount(s, 'pepparrot', 1);
      stek = SIM.stekRecept(s, p);
      // festmåltiden: tre gånger krukans mängder och fyra grupper, smaken bland dem
      tom(); SIM.setAmount(s, 'fisk', 6); SIM.setAmount(s, 'rotter', 6); SIM.setAmount(s, 'kal', 6); SIM.setAmount(s, 'pepparrot', 3);
      fest = SIM.festRecept(s, p);
    } finally { delete I.pepparrot; delete S.pepparrot; SIM.nyaVarden(); }
    const efter = gryta();
    // viltet: fältet ejKruka på raden avgör
    const vilt = () => { tom(); SIM.setAmount(s, 'vilt', 4); SIM.setAmount(s, 'rotter', 4); return SIM.kokRecept(s, p); };
    const viltMed = vilt();
    const falt = I.vilt.ejKruka;
    let viltUtan: SIM.KokRecept | undefined;
    try { delete I.vilt.ejKruka; viltUtan = vilt(); } finally { I.vilt.ejKruka = falt; }
    return [
      [`utan smak blir fisk och rötter en lagad gryta (${utan?.niva ?? 'inget'}, smak ${utan?.smak ?? 'ingen'})`, utan?.niva === 'lagad' && !utan.smak],
      [`med en ny rad pepparrot i gruppen smak får grytan den som smak och blir fin (${med?.niva ?? 'inget'}, smak ${med?.smak ?? 'ingen'})`, med?.smak === 'pepparrot' && med.niva === 'fin'],
      [`kocken lägger pepparroten i krukan (${kvar} av 3 kvar) och grytan blir fina portioner i förrådet (${fin} ${ratt ? S[ratt]?.namn : ''})`, kvar === 2 && fin > 0 && SIM.rattInfo(ratt)?.niva === 'fin'],
      [`steken får pepparroten som smak (${stek?.smak ?? 'ingen'})`, stek?.smak === 'pepparrot'],
      [`festmåltiden får pepparroten som smak (${fest?.av.map(([k, n]) => `${n} ${k}`).join(', ') ?? 'ingen'})`, !!fest?.av.some(([k]) => k === 'pepparrot')],
      [`utan raden blir grytan lagad igen (${efter?.niva ?? 'inget'})`, efter?.niva === 'lagad' && !efter.smak],
      [`viltet med fältet ejKruka läggs inte i krukan (${viltMed?.huvud ?? 'inget'}), utan fältet gör det (${viltUtan?.huvud ?? 'inget'})`, viltMed?.huvud !== 'vilt' && viltUtan?.huvud === 'vilt'],
    ];
  },
};

SCENARIER.krukeld = {
  text: 'Steg 16.3.99: krukan kokar bara när elden den står i brinner. Kocken ställer krukan i elden arbetet valde (ELDARBETEN.koka_mat, den närmaste som brinner). Slocknar den står kokningen still, fast en annan eld i byn brinner, och när den tänds igen kokar rätten färdigt. Tas elden isär lyfts krukan av och ställs i den närmaste elden som finns kvar',
  kor: () => {
    const s = SIM.createState(1, START), p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!;
    setMat(s, {}); medVatten(s); // grytan kokas i vatten (steg 16.3.100)
    SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'rotter', 4);
    p.tek = { ...(p.tek ?? {}), kruka: 1 }; p.skill.matlagning = SIM.MATLAG.brannFull;
    // en lägereld till en bit bort, där kocken står
    const e0 = SIM.eldXY(s, s.fire), at = { x: Math.min(SIM.W - 2, Math.floor(e0.x) + 10), y: Math.floor(e0.y) };
    const andra = { ...SIM.newFire(), id: 9001, at, hearth: 'lagereld', folk: [], lit: true, fuel: 4 } as SIM.Fire;
    s.eldar = [...(s.eldar ?? []), andra]; SIM.touch(s);
    s.fire.lit = true; s.fire.fuel = 4;
    p.x = at.x + 0.5; p.y = at.y + 1.5;
    const kr = SIM.addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    const vald = SIM.ELDARBETEN.koka_mat!.eld(s, p);
    SIM.kokaKlar(s, p);
    const ratt = kr.kok?.r ?? '', passiv = SIM.KATEGORIER[SIM.rattInfo(ratt)?.kat ?? 'gryta'].passiv * 60;
    const iVald = !!kr.kok && vald === andra && kr.kok.eld === andra.id;
    // elden krukan står i slocknar; lägerelden i byns mitt brinner vidare
    andra.lit = false; const kvar0 = kr.kok?.kvar ?? 0;
    SIM.stepKok(s, passiv + 3600);
    const still = !!kr.kok && kr.kok.kvar === kvar0 && s.fire.lit && SIM.amountOf(s, ratt) === 0;
    // den tänds igen, och rätten kokar färdigt
    andra.lit = true; SIM.stepKok(s, passiv + 60);
    const klar = !kr.kok && SIM.amountOf(s, ratt) > 0;
    // en kruka i lägerelden som brinner kokar som förut
    SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'rotter', 4); SIM.setAmount(s, ratt, 0);
    andra.lit = false; p.x = Math.floor(e0.x) + 0.5; p.y = Math.floor(e0.y) + 1.5;
    SIM.kokaKlar(s, p);
    const iForsta = !!kr.kok && kr.kok.eld === s.fire.id;
    SIM.stepKok(s, passiv + 60);
    const forstaKlar = !kr.kok && SIM.amountOf(s, ratt) > 0;
    // elden krukan står i tas isär (taIsar i brasor.ts): krukan lyfts av och ställs i den närmaste elden som finns kvar, lägerelden
    // i byns mitt, och står still där tills den brinner; sedan kokar rätten färdigt och krukan blir ledig
    SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'rotter', 4); SIM.setAmount(s, ratt, 0);
    andra.lit = true; p.x = at.x + 0.5; p.y = at.y + 1.5;
    SIM.kokaKlar(s, p);
    const iAndra = !!kr.kok && kr.kok.eld === andra.id;
    andra.lit = false; s.fire.lit = false; SIM.taIsar(s, andra);
    const borta = !SIM.eldById(s, andra.id), flyttad = !!kr.kok && SIM.eldById(s, kr.kok.eld) === s.fire, kvar1 = kr.kok?.kvar ?? 0;
    SIM.stepKok(s, passiv + 3600);
    const stillFlyttad = !!kr.kok && kr.kok.kvar === kvar1 && SIM.amountOf(s, ratt) === 0;
    s.fire.lit = true; SIM.stepKok(s, passiv + 60);
    const isarKlar = !kr.kok && SIM.amountOf(s, ratt) > 0 && SIM.ledigKruka(s) === kr;
    return [
      [`kocken ställer krukan i elden arbetet valde, den närmaste som brinner (${kr ? 'eld ' + (vald === andra ? 'nr ' + andra.id : 'lägerelden') : ''})`, iVald],
      [`när den elden slocknat kokar krukan inte, fast lägerelden i byns mitt brinner (kvar ${Math.round((kr.kok?.kvar ?? 0) / SIM.MIN)} av ${Math.round(kvar0 / SIM.MIN)} minuter)`, still],
      [`när elden tänds igen kokar rätten färdigt och läggs i förrådet (${SIM.SAKER[ratt]?.namn ?? 'ingen'})`, klar],
      ['en kruka i lägerelden som brinner kokar färdigt när den andra elden är släckt', iForsta && forstaKlar],
      [`när elden krukan står i tas isär lyfts krukan av och ställs i den närmaste elden som finns kvar, lägerelden i byns mitt (${borta ? 'elden borta' : 'elden kvar'}, ${flyttad ? 'krukan i lägerelden' : 'krukan utan eld'})`, iAndra && borta && flyttad],
      [`där står kokningen still medan lägerelden är släckt (kvar ${Math.round((kr.kok?.kvar ?? kvar1) / SIM.MIN)} av ${Math.round(kvar1 / SIM.MIN)} minuter)`, stillFlyttad],
      ['när lägerelden brinner kokar rätten färdigt, läggs i förrådet och krukan blir ledig igen', isarKlar],
    ];
  },
};

// steg 16.3.100: soppan och grytan kokas i vatten ur en behållare (KATEGORIER.vatten, KOKVATTEN i ratter.ts), soppan i mycket och
// grytan i lite. Utan vatten i byns behållare kokas ingen soppa, och vattnet hämtas till den (receptVattenKrok); med vatten tas det
// ur krukan, som blir kvar tom
SCENARIER.soppvatten = {
  text: 'Steg 16.3.100: soppa och gryta tar vatten ur en behållare, soppan mycket och grytan lite, och den tomma behållaren blir kvar. Utan vatten i byns behållare kokas ingen soppa av fisk och kål, och någon går för att fylla vattensäcken till den. Med vatten i en stor lerkruka kokas soppan, och krukan står kvar tom. Grytan av fisk och rötter tar mindre: där räcker vattnet som inte räcker till soppan, och det som blir över står kvar i krukan. I en by med bara en vattensäck och en mellanstor lerkruka hämtas vattnet i båda, och soppan kokas i krukan med vattnet som står i den',
  kor: () => {
    const s = SIM.createState(1, START), p = vuxna(s)[0];
    klockan(s, 10); setMat(s, {});
    p.tek = { ...(p.tek ?? {}), kruka: 1 }; s.fire.lit = true; s.fire.fuel = 4; p.skill.matlagning = SIM.MATLAG.brannFull;
    for (const t of SIM.tingOf(s)) if (t.inne?.v === 'vatten') t.inne = undefined; // inget vatten i byn
    const kr = SIM.addTool(s, 'lerkruka_mellan', p); kr.hos = undefined; // krukan rätten kokas i
    const sack = SIM.addTool(s, 'vattensack', p); sack.hos = undefined; // säcken vattnet hämtas i
    const soppa = () => { setMat(s, {}); SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'kal', 4); SIM.setAmount(s, 'rotter', 0); };
    const gryta = () => { setMat(s, {}); SIM.setAmount(s, 'fisk', 4); SIM.setAmount(s, 'rotter', 4); SIM.setAmount(s, 'kal', 0); };
    const vill = () => Math.max(0, ...SIM.receptVattenKrok.vill.map(f => f(s, p)));
    const ny = (n: number) => { const t = SIM.addTool(s, 'lerkruka_stor', p); t.hos = undefined; if (n > 0) t.inne = { v: 'vatten', n }; return t; };
    // utan vatten
    soppa();
    const omVatten = SIM.kokRecept(s, p, true), utan = SIM.kokRecept(s, p), kanUtan = SIM.kanKoka(s, p);
    SIM.kokaKlar(s, p);
    const ingen = !kr.kok && SIM.amountOf(s, 'fisk') === 4, behov = vill(), hamtar = SIM.vattenVal(s, p, 'odla');
    // med så mycket vatten som soppan tar, i en stor lerkruka
    const bk = ny(SIM.KOKVATTEN.soppa);
    const med = SIM.kokRecept(s, p), kanMed = SIM.kanKoka(s, p);
    SIM.kokaKlar(s, p);
    const iElden = kr.kok?.r ?? '', tom = !bk.inne && SIM.tingOf(s).includes(bk), tomText = `${bk.inne ? bk.inne.n + ' vatten kvar' : 'tom'}, ${SIM.tingOf(s).includes(bk) ? 'kvar' : 'borta'}`;
    SIM.stepKok(s, SIM.KATEGORIER.soppa.passiv * 60 + 60);
    const soppor = iElden ? SIM.amountOf(s, iElden) : 0, ledig = SIM.ledigKruka(s) === kr;
    // grytan tar mindre: vattnet som inte räcker till soppan räcker till grytan
    bk.inne = { v: 'vatten', n: SIM.KOKVATTEN.gryta };
    soppa(); const sopLite = SIM.kokRecept(s, p);
    gryta(); const gr = SIM.kokRecept(s, p);
    bk.inne = { v: 'vatten', n: SIM.KOKVATTEN.soppa };
    SIM.kokaKlar(s, p);
    const kvar = bk.inne?.n ?? 0, grIElden = kr.kok?.r ?? '';
    // hela vägen: en by med en vattensäck och en mellanstor lerkruka, inget vatten och fisk och kål. Vattnet hämtas tills det räcker
    // till soppan; krukan är också ett vattenkärl, och vattnet i den är det soppan kokas i
    const b = SIM.createState(1, START), bp = vuxna(b)[0];
    klockan(b, 8); tandEld(b, 8);
    const KARL = ['vattensack', 'lerkruka_mellan', 'lerkruka_liten', 'lerkruka_stor', 'jarngryta', 'tunna'];
    SIM.tingOf(b).splice(0, Infinity, ...SIM.tingOf(b).filter(t => !KARL.includes(t.k)));
    for (const t of SIM.tingOf(b)) if (t.inne?.v === 'vatten') t.inne = undefined;
    for (const q of vuxna(b)) { q.tek = { ...(q.tek ?? {}), kruka: 1 }; q.skill.matlagning = SIM.MATLAG.brannFull; }
    const bkr = SIM.addTool(b, 'lerkruka_mellan', bp); bkr.hos = undefined;
    const bs = SIM.addTool(b, 'vattensack', bp); bs.hos = undefined;
    setMat(b, { fisk: 60, kal: 60 });
    let raknar = -1, vantar = 0, sopIByn = '';
    korTills(b, () => { const r = bkr.kok?.r; if (r && SIM.rattInfo(r)?.kat === 'soppa') { sopIByn = r; return true; } return false; }, 3 * 24 * SIM.HOUR / 1000, () => {
      if (b.fire.fuel < 2) b.fire.fuel = 8; b.fire.lit = true; // elden hålls vid liv; här prövas vattnet
      setMat(b, { fisk: 60, kal: 60 }); for (const k of SIM.RATT_SAKER) if (k !== sopIByn) SIM.setAmount(b, k, 0); // byn har bara fisk och kål, och rätterna äts
      // krukan står med vatten i medan vattnet räcker till soppan och ingen soppa kokas i den
      if (bkr.inne?.v === 'vatten' && SIM.vattenIByn(b) >= SIM.KOKVATTEN.soppa && !bkr.kok) { if (raknar < 0) raknar = b.now; vantar = Math.max(vantar, b.now - raknar); } else raknar = -1;
    });
    const hamtat = SIM.vattenIByn(b), vantarTim = vantar / SIM.HOUR;
    return [
      [`fisk och kål blir soppa (${omVatten ? SIM.SAKER[omVatten.id]?.namn : 'inget'}), som tar mer vatten än grytan (${SIM.KOKVATTEN.soppa} mot ${SIM.KOKVATTEN.gryta})`, omVatten?.kat === 'soppa' && omVatten.vatten === SIM.KOKVATTEN.soppa && SIM.KOKVATTEN.soppa > SIM.KOKVATTEN.gryta],
      [`utan vatten i byns behållare kokas ingen soppa (${utan ? SIM.SAKER[utan.id]?.namn : 'inget recept'}, ${kanUtan ? 'kan koka' : 'kan inte koka'}, ${ingen ? 'krukan tom och fisken kvar' : 'något kokades'})`, !utan && !kanUtan && ingen],
      [`kokningen vill ha vattnet till soppan (${behov} vatten), och någon går för att fylla säcken till den (${hamtar?.why ?? 'ingen'})`, behov === SIM.KOKVATTEN.soppa && hamtar?.ref === 0 && hamtar.karl === 'vattensack'],
      [`med ${SIM.KOKVATTEN.soppa} vatten i en stor lerkruka kokas soppan (${med ? SIM.SAKER[med.id]?.namn : 'inget'}, ${kanMed ? 'kan koka' : 'kan inte koka'})`, med?.kat === 'soppa' && kanMed && SIM.rattInfo(iElden)?.kat === 'soppa'],
      [`vattnet tas ur krukan, som står kvar tom (${tomText})`, tom],
      [`soppan kokar färdigt och läggs i förrådet (${soppor} ${SIM.SAKER[iElden]?.namn ?? ''}), och kokkrukan blir ledig`, soppor > 0 && ledig],
      [`med ${SIM.KOKVATTEN.gryta} vatten kokas ingen soppa (${sopLite ? 'soppa' : 'ingen'}) men en gryta (${gr ? SIM.SAKER[gr.id]?.namn : 'ingen'})`, !sopLite && gr?.kat === 'gryta'],
      [`grytan tar ${SIM.KOKVATTEN.gryta} av ${SIM.KOKVATTEN.soppa} vatten, och resten står kvar i krukan (${kvar})`, SIM.rattInfo(grIElden)?.kat === 'gryta' && kvar === SIM.KOKVATTEN.soppa - SIM.KOKVATTEN.gryta],
      [`i en by med en vattensäck och en mellanstor lerkruka och inget vatten hämtas vattnet, och en soppa kokas i krukan (${sopIByn ? SIM.SAKER[sopIByn]?.namn : 'ingen soppa'}, ${hamtat} vatten kvar i byn)`, !!sopIByn && !bkr.inne],
      [`krukan blir inte stående med vatten i medan soppan väntar (${vantarTim.toFixed(1)} timmar med vatten nog till soppan)`, !!sopIByn && vantarTim < 1],
    ];
  },
};

SCENARIER.rattinnehall = {
  text: 'Steg 16.3.101: en rätt minns sina ingredienser, och rutan visar dem. En gryta av abborre, rötter och lök visar abborre och lök i rutan (rattAvText, som sak.ts och förrådet visar). En sats till av samma slag, lagad av fiskkött i stället för abborre, läggs på samma stack, och rätten minns båda fiskarna; stackarna blir inte fler än förut. En abborre som grillas över elden visar också sin råvara i rutan',
  kor: () => {
    const s = SIM.createState(1, START), p = vuxna(s)[0];
    klockan(s, 10); setMat(s, {}); medVatten(s);
    p.tek = { ...(p.tek ?? {}), kruka: 1 }; s.fire.lit = true; s.fire.fuel = 4; p.skill.matlagning = SIM.MATLAG.brannFull;
    const kr = SIM.addTool(s, 'lerkruka_mellan', p); kr.hos = undefined;
    const koka = (fisk: string) => {
      SIM.setAmount(s, fisk, SIM.RATT.huvud); SIM.setAmount(s, 'rotter', SIM.RATT.andra); SIM.setAmount(s, 'lok', SIM.RATT.smak);
      SIM.kokaKlar(s, p); const r = kr.kok?.r ?? '';
      SIM.stepKok(s, SIM.KATEGORIER[SIM.rattInfo(r)?.kat ?? 'gryta'].passiv * 60 + 60);
      return r;
    };
    const r1 = koka('abborre'), text1 = SIM.rattAvText(s, r1, SIM.sakNamn), n1 = SIM.amountOf(s, r1);
    const stackar = () => SIM.stacksOf(s).filter(a => a.k === r1).length, st1 = stackar();
    const r2 = koka('fisk'), text2 = SIM.rattAvText(s, r2, SIM.sakNamn), st2 = stackar();
    const namn = r1 ? SIM.sakNamn(r1) : 'ingen';
    // en abborre grillas över elden (grilla): den grillade biten visar sin råvara i rutan
    const g = SIM.createState(1, START), q = vuxna(g)[0];
    klockan(g, 10); setMat(g, {});
    g.fire.lit = true; g.fire.fuel = 4; q.skill.matlagning = SIM.MATLAG.brannFull;
    g.stationer = [...(g.stationer ?? []), { id: 999, k: 'grill', x: 1, y: 1, kvar: 0 } as SIM.Station];
    SIM.setAmount(g, 'abborre', 6); vidStack(g, q, 'abborre');
    for (let i = 0; i < 6; i++) SIM.grilla(g, q, 0.5);
    const grN = SIM.amountOf(g, 'grillfisk'), textG = SIM.rattAvText(g, 'grillfisk', SIM.sakNamn);
    return [
      [`abborre, rötter och lök blir en gryta i förrådet (${namn}, ${n1} portioner)`, SIM.rattInfo(r1)?.kat === 'gryta' && n1 > 0],
      [`rutan visar abborren och löken (${text1 || 'inget'})`, /abborre/.test(text1) && /lök/.test(text1) && /rötter/.test(text1)],
      [`en sats av fiskkött blir samma slag (${r2 ? SIM.sakNamn(r2) : 'ingen'}) och läggs på samma stack (${st1} stack före, ${st2} efter)`, r2 === r1 && st1 >= 1 && st2 === st1],
      [`rätten minns båda fiskarna (${text2 || 'inget'})`, /abborre/.test(text2) && /fiskkött/.test(text2) && /lök/.test(text2)],
      [`en grillad abborre visar sin råvara i rutan (${grN} grillfisk: ${textG || 'inget'})`, grN > 0 && /abborre/.test(textG)],
    ];
  },
};

SCENARIER.maltidsfalt = {
  text: 'Steg 16.3.102: måltidens nivå står på sakens rad i SAKER (fältet niva), inte i ett mönster på id:t. Surkålen och surfisken äts som enkel mat, och vid en högtid som kräver fisk tas surfisken med det lagade före den råa fisken. Det grillade och brödet är rätter (fältet kat) och visar nivån i namnet: Grillad gädda · Enkel, Bröd · Enkel. En ny mat får sin nivå ur raden och inte ur namnet',
  kor: () => {
    const S = SIM.SAKER as Record<string, SIM.SakDef | undefined>;
    const utanFalt = SIM.FOOD.filter(k => S[k]!.niva === undefined && SIM.maltidsNiva(k) !== 'ratt');
    const tro = { bud: [{ id: 'matKrav', v: 'fisk' }] } as unknown as SIM.Tro;
    const ordning = SIM.hogtidMat(tro), fore = (a: string, b: string) => ordning.indexOf(a) < ordning.indexOf(b);
    // en ny mat: nivån kommer ur raden, inte ur ett id som börjar som det grillade
    let utan = '', med = '', namn = '';
    S.grillprov = { ...S.fisk!, namn: 'Provfisk' }; delete S.grillprov.ra;
    try {
      utan = SIM.maltidsNiva('grillprov');
      S.grillprov.niva = 'enkel'; med = SIM.basta({ grillprov: 1 });
    } finally { delete S.grillprov; }
    namn = S.grillgadda!.namn;
    const gryta = SIM.rattId('fisk', 'gryta', 'fin');
    return [
      [`varje mat som inte är rå har sin nivå som ett fält i SAKER (${utanFalt.join(', ') || 'alla'})`, utanFalt.length === 0],
      [`surkål och surfisk har fältet och äts som enkel mat (${S.surkal!.niva}, ${S.surfisk!.niva}; en måltid av dem: ${SIM.basta({ surkal: 1, surfisk: 1 })})`, S.surkal!.niva === 'enkel' && S.surfisk!.niva === 'enkel' && SIM.basta({ surkal: 1, surfisk: 1 }) === 'enkel'],
      [`en måltid av surfisk och rå fisk är enkel, inte rå (${SIM.basta({ surfisk: 1, fisk: 1 })})`, SIM.basta({ surfisk: 1, fisk: 1 }) === 'enkel'],
      [`vid en högtid som kräver fisk tas surfisken med det lagade, före den råa fisken (surfisk ${ordning.indexOf('surfisk')}, grillad gädda ${ordning.indexOf('grillgadda')}, fisk ${ordning.indexOf('fisk')})`, fore('surfisk', 'fisk') && fore('grillgadda', 'fisk')],
      [`den grillade gäddan heter ${namn}`, namn === 'Grillad gädda · Enkel'],
      [`det grillade köttet och den grillade fisken visar nivån (${S.grillkott!.namn}, ${S.grillfisk!.namn}), det torkade inte (${S.torrfisk!.namn}, ${S.surkal!.namn})`, S.grillkott!.namn === 'Grillat kött · Enkel' && S.grillfisk!.namn === 'Grillad fisk · Enkel' && S.torrfisk!.namn === 'Torkad fisk' && S.surkal!.namn === 'Surkål'],
      [`rätterna ur krukan har nivån som fält och i namnet som förut (${S[gryta]!.namn}, ${S[gryta]!.niva})`, S[gryta]!.namn === 'Fiskgryta · Fin' && S[gryta]!.niva === 'fin' && SIM.maltidsNiva(gryta) === 'fin'],
      [`en ny mat utan fältet är rå även om id:t börjar som det grillade (${utan}), och med fältet enkel (${med})`, utan === 'ratt' && med === 'enkel'],
      [`texterna säger det som förut (${sakOrd('grillgadda').slice(1).join(', ')})`, sakOrd('grillgadda')[1] === 'grillad gädda'],
      [`brödet är en rätt av kategorin bröd och visar nivån (${S.brod!.namn}, ${S.brod!.kat})`, S.brod!.namn === 'Bröd · Enkel' && S.brod!.kat === 'brod'],
      [`texterna säger bröd som förut (${sakOrd('brod').join(', ')})`, sakOrd('brod')[0] === 'ett' && sakOrd('brod')[1] === 'bröd' && sakOrd('brod')[2] === 'bröd'],
    ];
  },
};

// steg 16.3.103: matlagningen är en följd av delar (TILLAGNING.delar, matDelar i ratter.ts, nastaMatDel i steg.ts): förberedelsen
// (hacka, skära) och tillagningen (lägga i krukan), med var sin text och var sin tid, och sedan väntan. Kocken hackar först och
// lägger sedan i krukan: krukan står inte på elden förrän den andra delen är klar
SCENARIER.kokdelar = {
  text: 'Steg 16.3.103: matlagningen är en följd av delar. Kocken hackar först (förberedelsen) och lägger sedan råvarorna i lerkrukan (tillagningen), med var sin text och var sin tid enligt Arbetstider (2–4 minuter var), och arbetet blir ungefär lika långt som den enda delen förut (3 minuter). Krukan ställs i elden först när den andra delen är klar, och står sedan på elden utan kocken. Varje sätt att laga mat som inte är ett pass vid grillen har två delar',
  kor: () => {
    const s = SIM.createState(1, START);
    klockan(s, 8); tandEld(s, 8); medVatten(s);
    for (const q of vuxna(s)) { q.tek = { ...(q.tek ?? {}), kruka: 1 }; q.skill.matlagning = SIM.MATLAG.brannFull; }
    const kr = SIM.addTool(s, 'lerkruka_mellan', vuxna(s)[0]); kr.hos = undefined;
    const [hacka, lagga] = SIM.TILLAGNING.koka.delar;
    let kock: SIM.Person | undefined, del1 = -1, del2 = -1, iElden = -1, tidigt = false, ordning: string[] = [];
    const t0 = s.now;
    while (s.now - t0 < 2 * 24 * SIM.HOUR && iElden < 0) {
      if (s.fire.fuel < 2) s.fire.fuel = 8; s.fire.lit = true; // elden hålls vid liv; här prövas kocken
      for (const k of SIM.RATT_SAKER) SIM.setAmount(s, k, 0); // rätterna äts, så att byn vill laga mat
      if (SIM.amountOf(s, 'fisk') < 8) SIM.setAmount(s, 'fisk', 8); if (SIM.amountOf(s, 'rotter') < 8) SIM.setAmount(s, 'rotter', 8);
      SIM.step(s, 5);
      kock ??= vuxna(s).find(q => q.task?.act === 'koka_mat');
      const t = kock?.task;
      if (t?.act === 'koka_mat' && t.phase === 'do') {
        const text = t.why ?? '';
        if (text.includes(hacka.text) && del1 < 0) { del1 = s.now; ordning.push('hackar'); }
        if (text.includes(lagga.text) && del2 < 0) { del2 = s.now; ordning.push('lägger i krukan'); }
      }
      if (kr.kok && !kr.kok.klar) { if (del2 < 0) tidigt = true; iElden = s.now; ordning.push('krukan i elden'); }
    }
    const min = (a: number, b: number) => (b - a) / SIM.MIN;
    const delMin = Object.entries(SIM.TILLAGNING).filter(([, t]) => 'delar' in t).map(([k, t]) => [k, (t as { delar: readonly SIM.MatDel[] }).delar.map(d => d.min)] as const);
    const iRiktlinjen = delMin.every(([, ms]) => ms.length === 2 && ms.every(m => m >= SIM.TIDSLAG.liten.min && m <= SIM.TIDSLAG.liten.max));
    return [
      [`kocken hackar först och lägger sedan i krukan (${ordning.join(', ') || 'ingen lagade mat'})`, del1 >= 0 && del2 > del1 && iElden >= del2],
      [`texten säger förberedelsen och sedan tillagningen (${kock?.name ?? 'ingen'}: "${hacka.text}" och sedan "${lagga.text}")`, del1 >= 0 && del2 > del1],
      [`krukan står inte på elden medan kocken hackar (${tidigt ? 'i elden för tidigt' : 'inte före den andra delen'})`, !tidigt && iElden > 0],
      [`den andra delen tar sin tid innan krukan ställs i elden (${del2 >= 0 && iElden >= 0 ? min(del2, iElden).toFixed(1) : '–'} av ${lagga.min} minuter)`, del2 >= 0 && iElden >= 0 && Math.abs(min(del2, iElden) - lagga.min) < 0.2],
      [`varje del är en liten sak i Arbetstider (${delMin.map(([k, ms]) => `${k} ${ms.join('+')}`).join(', ')})`, iRiktlinjen && !('delar' in SIM.TILLAGNING.grilla)],
      [`arbetet blir ungefär lika långt som den enda delen förut (${SIM.tillagMin('koka')} minuter mot 3)`, Math.abs(SIM.tillagMin('koka') - 3) <= 1],
    ];
  },
};

SCENARIER.vardfalt = {
  text: 'Steg 16.3.106: det en behandling kräver står i vårdregistret. Villkoren och redskapen är fält på raderna i VARD (redskap, stump, vatska, nagot, balte, riva), och vardKan läser bara fälten. npm run vard visar samma behandlingar som förut, och vården gör det den gjorde: amputationen kräver ett redskap och ger den stump redskapet ger, salvan kräver salva i en behållare, förbandet en remsa eller mossa, bältets remsa eller i nöd ett plagg, och den som stannar hos den skadade har inte förrådets förband. Ett fält som läggs på en rad ändrar vad vardKan svarar',
  kor: () => {
    const { VARD, VARD_LIST, HALSA } = SIM;
    const s = SIM.createState(1, START), [g, q] = vuxna(s);
    utanStartKlader(s); SIM.setStock(s, { remsa: 0, mossa: 0, rep: 0 }); for (const t of SIM.tingOf(s).filter(t => t.bar === g.id || t.bar === q.id)) t.bar = undefined;
    const vk = (k: string) => SIM.vardKan(s, g, VARD[k], q);
    // samma behandlingar som förut, i samma brådska
    const rader = ['dra_ut', 'trycka', 'forband', 'byta', 'avsnora', 'lossa', 'skolja', 'sy', 'salva', 'satta', 'spala', 'protes', 'forlossa', 'tvatta', 'te', 'amputera'];
    // vardKan läser bara fälten: ingen rad nämns i den, och listan över amputationens redskap är fält på raden
    const kod = SIM.vardKan.toString(), utanNamn = !/VARD\./.test(kod) && !/'(remsa|mossa|salva|nal|sag|kniv|yxa)'/.test(kod);
    // amputationen: utan redskap går det inte, med yxan blir stumpen ampYxa och med sågen ampSag
    const stump = (k?: string) => {
      const c = SIM.cloneState(s), cg = c.people.find(x => x.id === g.id)!, cq = c.people.find(x => x.id === q.id)!;
      if (k) SIM.addTool(c, k, cg);
      const w = { d: 'handV', k: 'skarsar', g: 0.3, b: 0, inf: 0.9 } as SIM.Skada; cq.skador = [w];
      if (!SIM.vardKan(c, cg, VARD.amputera, cq)) return undefined;
      VARD.amputera.gor(c, cg, cq, w); return cq.skador?.[cq.skador.length - 1]?.g;
    };
    const ampUtan = stump(), ampYxa = stump('yxa'), ampSag = stump('sag');
    // salvan: bara med salva i en behållare
    const salvaUtan = vk('salva'); const ask = SIM.addTool(s, 'naverask', g); ask.inne = { v: 'salva', n: 1, q: 2 }; const salvaMed = vk('salva'); ask.inne = undefined;
    // förbandet och bytet: utan remsa, mossa, bälte och plagg går det inte; med mossa går båda, men inte för den som stannar
    const fUtan = vk('forband'), bUtan = vk('byta');
    SIM.setAmount(s, 'mossa', 2); const fMossa = vk('forband'), bMossa = vk('byta');
    g.task = { act: 'varda', phase: 'do', tx: g.x, ty: g.y, until: s.now, carry: 0, why: '', ref: q.id, stanna: true } as SIM.Task;
    const fStanna = vk('forband'), bStanna = vk('byta');
    g.forbandMed = 1; const fBalte = vk('forband'), bBalte = vk('byta'); g.forbandMed = undefined;
    const plagg = SIM.newTing(s, 'tunika_lintyg', 1, q.id); plagg.bar = q.id; const fPlagg = vk('forband'), bPlagg = vk('byta'); plagg.bar = undefined;
    g.task = undefined; SIM.setAmount(s, 'mossa', 0);
    // ett fält ändrar svaret: bytet med bältets remsa när raden får fältet balte
    g.forbandMed = 1; const fore = vk('byta'); VARD.byta.balte = true; const efter = vk('byta'); delete VARD.byta.balte; g.forbandMed = undefined;
    // sömnaden: nålen är ett fält (redskap) på raden
    const w = { d: 'armV', k: 'skarsar', g: 0.8, b: 0.5 } as SIM.Skada; q.skador = [w]; SIM.setAmount(s, 'rep', 1);
    g.skill.lakekonst = HALSA.syLak; // vårdaren kan det sömnaden kräver (steg 16.3.105), så att bara nålen prövas
    const syUtan = vk('sy'); SIM.addTool(s, 'nal', g); const syMed = vk('sy');
    return [
      [`vårdregistret har samma behandlingar som förut, mest brådskande först i npm run vard (${VARD_LIST.length})`, VARD_LIST.length === rader.length && rader.every(k => !!VARD[k])],
      [`vardKan nämner ingen rad, inget material och inget redskap vid namn (${utanNamn})`, utanNamn],
      [`amputationens redskap och stumpar är fält på raden (${VARD.amputera.redskap?.join(', ')})`, VARD.amputera.redskap?.[0] === 'sag' && VARD.amputera.stump?.sag === HALSA.ampSag && VARD.amputera.stump?.yxa === HALSA.ampYxa],
      [`utan redskap amputerar ingen (${ampUtan}); med yxan blir stumpen ${ampYxa?.toFixed(2)}, med sågen ${ampSag?.toFixed(2)}`, ampUtan === undefined && Math.abs((ampYxa ?? 0) - HALSA.ampYxa) < 1e-9 && Math.abs((ampSag ?? 0) - HALSA.ampSag) < 1e-9],
      [`salvan läggs bara när salvan finns i en behållare (utan ${salvaUtan}, med ${salvaMed})`, VARD.salva.vatska === 'salva' && !salvaUtan && salvaMed],
      [`utan remsa, mossa, bälte och plagg läggs och byts inget förband (${fUtan}, ${bUtan}); med mossa går båda (${fMossa}, ${bMossa})`, !fUtan && !bUtan && fMossa && bMossa],
      [`den som stannar hos den skadade har inte förrådets mossa (${fStanna}, ${bStanna}), men bältets remsa räcker för förbandet (${fBalte}) och i nöd ett plagg (${fPlagg}), inte för bytet (${bBalte}, ${bPlagg})`, !fStanna && !bStanna && fBalte && fPlagg && !bBalte && !bPlagg],
      [`ett fält ändrar svaret: bytet med bältets remsa går inte (${fore}) förrän raden får fältet balte (${efter})`, !fore && efter],
      [`sömnaden kräver nålen, ett fält på raden (utan ${syUtan}, med ${syMed})`, VARD.sy.redskap?.[0] === 'nal' && !syUtan && syMed],
    ];
  },
};

SCENARIER.ampsnor = {
  text: 'Steg 16.3.107: amputationen görs med avsnörning före och förband efter. En del amputeras bara när den är avsnörd: utan rep att snöra av med amputeras inget, och med rep snörs delen av först, sedan amputeras den, och stumpen får ett förband innan repet lossas. Den som har kallbrand snör inte av sin egen del (amputationen görs av en annan), och avsnörningen sitter kvar medan amputationen väntar. Avsnörningen är ett led i amputationen: utan kniv, såg eller yxa, och på resan där inget amputeras, snörs inget av och repet blir kvar',
  kor: () => {
    const { VARD } = SIM;
    const s = SIM.createState(1, START), [g, q] = vuxna(s);
    utanStartKlader(s); SIM.setStock(s, { remsa: 0, mossa: 2, rep: 0 }); for (const t of SIM.tingOf(s).filter(t => t.bar === g.id || t.bar === q.id)) t.bar = undefined;
    SIM.addTool(s, 'kniv', g); q.x = g.x; q.y = g.y;
    const kallbrand = () => ({ d: 'handV', k: 'skarsar', g: 0.3, g0: 0.3, b: 0, inf: 0.9 } as SIM.Skada);
    // vården som den går: en behandling i taget ur registret (vardKlar), tills inget mer görs
    const varda = (c: SIM.State, cg: SIM.Person, cq: SIM.Person) => {
      const t = { act: 'varda', phase: 'do', tx: cg.x, ty: cg.y, until: c.now, carry: 0, why: '', ref: cq.id } as SIM.Task; cg.task = t;
      const steg: string[] = [];
      for (let i = 0; i < 8; i++) { const n = t.vg?.length ?? 0; SIM.vardKlar(c, cg, t); if ((t.vg?.length ?? 0) === n) break; steg.push(t.vg![n]!.split(':')[0]!); }
      cg.task = undefined; return steg;
    };
    const kor1 = (rep: number) => {
      const c = SIM.cloneState(s), cg = c.people.find(x => x.id === g.id)!, cq = c.people.find(x => x.id === q.id)!;
      SIM.setAmount(c, 'rep', rep); cq.skador = [kallbrand()];
      const steg = varda(c, cg, cq), st = cq.skador?.find(w => w.d === 'armV');
      return { steg, saknas: (cq.saknas ?? []).includes('handV'), stump: st, rep: SIM.amountOf(c, 'rep') };
    };
    const utan = kor1(0), med = kor1(1);
    // med rep men utan något att amputera med (ingen kniv, såg eller yxa) snörs inget av: avsnörningen är ett led i amputationen
    const utanKniv = (() => {
      const c = SIM.cloneState(s), cg = c.people.find(x => x.id === g.id)!, cq = c.people.find(x => x.id === q.id)!;
      for (const t of SIM.tingOf(c).filter(t => ['kniv', 'jarnkniv', 'sag', 'yxa', 'jarnyxa'].includes(t.k))) t.c = 0;
      SIM.setAmount(c, 'rep', 1); cq.skador = [kallbrand()];
      const nasta = SIM.vardNasta(c, cq, cg).map(x => x.k), steg = varda(c, cg, cq);
      return { nasta, steg, saknas: (cq.saknas ?? []).includes('handV'), av: cq.skador.find(w => w.d === 'handV')?.av, rep: SIM.amountOf(c, 'rep'), kniv: SIM.amountOf(c, 'kniv') };
    })();
    // på resan amputeras inget (VAGVARD), så kallbranden snörs inte heller av där, och inget rep går åt ur packningen
    const vag = (() => {
      const c = SIM.cloneState(s), cg = c.people.find(x => x.id === g.id)!, cq = c.people.find(x => x.id === q.id)!;
      cq.skador = [kallbrand()];
      const sl = { pack: { rep: 1, kniv: 1, mossa: 1 } } as unknown as SIM.Sallskap;
      SIM.vardaPaVagen(c, sl, cq, [cg, cq]);
      return { rep: sl.pack.rep ?? 0, av: cq.skador.find(w => w.d === 'handV')?.av, saknas: (cq.saknas ?? []).includes('handV') };
    })();
    // den med kallbranden snör inte av sin egen hand: amputationen görs av en annan
    q.skador = [kallbrand()]; SIM.setAmount(s, 'rep', 1);
    const sjalv = SIM.vardNasta(s, q, q).map(x => x.k), annan = SIM.vardNasta(s, q, g).map(x => x.k);
    // avsnörningen sitter kvar på den lilla kallbranden medan amputationen väntar, och försvinner från ett litet sår utan kallbrand
    const w = q.skador[0]!; VARD.avsnora.gor(s, g, q, w); SIM.halsaSteg(s, q, 600); const kvar = w.av !== undefined;
    const litet = { d: 'handH', k: 'skarsar', g: 0.3, g0: 0.3, b: 0, av: s.now } as SIM.Skada; q.skador.push(litet); SIM.halsaSteg(s, q, 600); const borta = litet.av === undefined;
    return [
      [`utan rep att snöra av med amputeras inget (${utan.steg.join(', ') || 'ingen vård'}; handen kvar: ${!utan.saknas})`, !utan.saknas && !utan.steg.includes('amputera') && !utan.steg.includes('avsnora')],
      [`med rep snörs handen av först och amputeras sedan (${med.steg.join(', ')})`, med.saknas && med.steg[0] === 'avsnora' && med.steg[1] === 'amputera' && med.rep === 0],
      [`med rep men utan kniv, såg eller yxa snörs handen inte av (${utanKniv.nasta.join(', ') || 'inget valt'}; vård: ${utanKniv.steg.join(', ') || 'ingen'}), och repet finns kvar (${utanKniv.rep})`, utanKniv.kniv === 0 && !utanKniv.nasta.includes('avsnora') && !utanKniv.nasta.includes('amputera') && !utanKniv.steg.includes('avsnora') && !utanKniv.steg.includes('amputera') && utanKniv.av === undefined && !utanKniv.saknas && utanKniv.rep === 1],
      [`på resan snörs kallbranden inte av, eftersom amputationen inte görs där (rep kvar i packningen: ${vag.rep}, avsnörd ${vag.av !== undefined})`, vag.rep === 1 && vag.av === undefined && !vag.saknas],
      [`stumpen får ett förband efter amputationen, och repet lossas när förbandet ligger (förband ${med.stump?.f}, avsnörd ${med.stump?.av !== undefined})`, med.steg.indexOf('forband') > med.steg.indexOf('amputera') && !!med.stump?.f && med.steg.indexOf('lossa') > med.steg.indexOf('forband') && med.stump?.av === undefined],
      [`den med kallbrand snör inte av sin egen hand (${sjalv.join(', ') || 'inget'}), men en annan gör det (${annan.join(', ')})`, !sjalv.includes('avsnora') && !sjalv.includes('amputera') && annan.includes('avsnora') && !annan.includes('amputera')],
      [`avsnörningen sitter kvar medan amputationen väntar (${kvar}), men inte på ett litet sår som inget väntar på (${borta})`, kvar && borta],
    ];
  },
};

SCENARIER.gammallak = {
  text: 'Steg 16.3.108: den som är över 50 läker långsammare och får oftare men, för alla skador. Samma person med ett skärsår av grad 0,8 på armen som slutat blöda (och därför inte infekteras), en gång 30 år och en gång 60 år, får såret många gånger om: 60-åringen läker långsammare (HALSA.gammalLak) och får oftare ett bestående men (HALSA.gammalMen) än 30-åringen',
  kor: () => {
    const { HALSA, DAY } = SIM;
    const s = SIM.createState(1, START), p = vuxna(s)[0]!;
    const N = 1500;
    const prova = (ar: number) => {
      p.born = s.now - ar * DAY;
      let tim = 0, men = 0;
      for (let i = 0; i < N; i++) {
        p.men = undefined; p.task = undefined;
        const w = { d: 'armV', k: 'skarsar', g: 0.8, g0: 0.8, b: 0, f: 2 } as SIM.Skada; p.skador = [w];
        let h = 0;
        while (w.g > 0 && h < 500) { SIM.halsaSteg(s, p, 3600); h++; }
        tim += h; if (((p.men ?? []) as SIM.Men[]).some(m => m.d === 'armV')) men++;
      }
      p.skador = undefined; p.men = undefined;
      return { tim: tim / N, men: men / N, ar: SIM.ageOf(p, s.now) };
    };
    const ung = prova(30), gammal = prova(60);
    const kvot = ung.tim / gammal.tim;
    return [
      [`60-åringens skärsår läker långsammare än 30-åringens (${gammal.tim.toFixed(1)} mot ${ung.tim.toFixed(1)} timmar, kvoten ${kvot.toFixed(2)}, HALSA.gammalLak ${HALSA.gammalLak})`, gammal.tim > ung.tim && Math.abs(kvot - HALSA.gammalLak) < 0.1],
      [`60-åringen får oftare ett bestående men av skärsåret (${(gammal.men * 100).toFixed(0)} % mot ${(ung.men * 100).toFixed(0)} %, väntat ${(HALSA.menChans * HALSA.gammalMen * 100).toFixed(0)} % mot ${(HALSA.menChans * 100).toFixed(0)} %)`, gammal.men > ung.men + 0.07],
    ];
  },
};

SCENARIER.gammalsjuk = {
  text: 'Steg 16.3.109: gamla blir långsammare friska. Motståndet mot en sjukdom växer långsammare för den som är över 50 (SJUK.gammalMot), som för barnen, och farligheten sänks lika mycket, så att dödligheten blir den i tabellen (SJUKDOMAR.dod) som förut. Samma mätta och varma person med lunginflammation, som sover en tredjedel av dygnet, 200 gånger som 30-åring, 55-åring och 65-åring: de gamla är sjuka längre än den vuxna, och 65-åringen dör ungefär så ofta som tabellen säger',
  kor: () => {
    const s = SIM.createState(3, START), mall = vuxna(s)[0]!, d = SIM.SJUKDOMAR.lunginflammation;
    // längden räknas bara för dem som blev friska: döden avbryter sjukdomen tidigare
    const matt = (alder: number, n: number) => {
      let dog = 0, tim = 0, friska = 0;
      for (let i = 0; i < n; i++) {
        const p: SIM.Person = { ...mall, id: 23500 + i, rngs: undefined, born: s.now - alder * SIM.DAY, sjuk: undefined, immun: undefined, naring: undefined, hunger: 1, warm: 1 };
        const t0 = s.now; SIM.insjukna(s, p, 'lunginflammation'); p.sjuk!.tecken = s.now;
        let tid = 0, dott = false;
        while (p.sjuk && tid < 60 * SIM.DAY) { s.now += 600e3; tid += 600e3; p.born = s.now - alder * SIM.DAY; if (SIM.sjukSteg(s, p, 600, (tid / 3600e3 + i * 7) % 24 < 8, false)) { dott = true; break; } }
        if (dott) dog++; else if (!p.sjuk) { friska++; tim += tid / 3600e3; }
        s.now = t0;
      }
      return { dod: dog / n, dygn: tim / Math.max(1, friska) / 24 };
    };
    const vuxen = matt(30, 200), aldre = matt(55, 200), gammal = matt(65, 200);
    const pr = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`55-åringen är sjuk längre än 30-åringen (${aldre.dygn.toFixed(1)} mot ${vuxen.dygn.toFixed(1)} dygn, SJUK.gammalMot ${SIM.SJUK.gammalMot})`, aldre.dygn > vuxen.dygn * 1.3],
      [`65-åringen är sjuk längre än 30-åringen (${gammal.dygn.toFixed(1)} mot ${vuxen.dygn.toFixed(1)} dygn)`, gammal.dygn > vuxen.dygn * 1.3],
      [`55-åringen dör ungefär som en vuxen (${pr(aldre.dod)} mot ${pr(vuxen.dod)}, tabellen ${pr(d.dod.vuxen)})`, Math.abs(aldre.dod - d.dod.vuxen) < 0.06],
      [`65-åringen dör ungefär så ofta som tabellen säger om de gamla, som förut (${pr(gammal.dod)}, tabellen ${pr(d.dod.gammal)})`, Math.abs(gammal.dod - d.dod.gammal) < 0.1],
    ];
  },
};

SCENARIER.handlarknapp = {
  text: 'Steg 16.3.113: handlaren betalar inte extra för det hen redan har. Vinsten (HANDEL.vinst) gäller bara det hen ger bort, och det hen redan bär blir billigare att sälja till hen (Knapphet). Tre bybor säljer var sin björnpäls till samma handlare, en i taget och var och en med vetskap om handlarens bys pris just då, i en by som har gott om pälsar: ju fler pälsar handlaren redan bär, desto lägre värderar hen nästa, så hen betalar mindre silver för den tredje pälsen än för den första, och tar fortfarande mer för en päls hen säljer än hen ger för en',
  kor: () => {
    const s = SIM.createState(6, START);
    rikBy(s); tandEld(s); SIM.setAmount(s, 'ved', 40); SIM.setAmount(s, 'grenar', 30); SIM.setAmount(s, 'torrgras', 30); // ingen fara går före handeln
    SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { SIM.step(s, BEAT); utanVantan(s); }
    const h = s.handlare!, k = 'bjornskinn', saljare = vuxna(s).slice(0, 3);
    h.bynKlar = true; h.varor = []; SIM.sattAntal(h.varor, 'silver', 100); h.utr = 'vagn'; h.vagnar = 1; // en vagn: packningen rymmer alla pälsarna, och var och en är en märkbar del av den (HANDEL.mycket)
    for (const p of living(s)) if (p.task?.act === 'handla') p.task = undefined;
    SIM.put(s, k, 20); // byns egna pälsar: byn har gott om dem hela tiden
    for (const p of saljare) SIM.put(s, k, 1, { [p.id]: 1 });
    const forst = SIM.handlarVarde(s, h, k), rad = SIM.klanById(s, SIM.hp(s, h).gast!.klan)!.rad!;
    // var och en säljer sin päls: silvret hen fick, och hur många pälsar handlaren bar innan
    const salt = saljare.map(p => {
      const bar = h.varor.find(w => w.k === k)?.n ?? 0, v = SIM.handlarVarde(s, h, k), silver0 = SIM.ownsAmount(s, p, 'silver'), skinn0 = SIM.ownsAmount(s, p, k);
      SIM.larPris(s, p, rad, k, 1); // säljaren vet vad handlarens by betalar nu, så att det är handlarens värdering som prövas
      helAffar(s, p);
      return { bar, v, silver: SIM.ownsAmount(s, p, 'silver') - silver0, n: skinn0 - SIM.ownsAmount(s, p, k) };
    });
    const [a, b, c] = salt, sen = SIM.handlarVarde(s, h, k);
    const ger = SIM.handlarGer(s, h, k);
    const txt = salt.map(x => `${x.n} päls för ${x.silver} silver när hen bar ${x.bar}`).join(', ');
    return [
      [`alla tre sålde sin päls, en i taget (${txt})`, salt.every(x => x.n === 1 && x.silver >= 1) && c.bar === 2],
      [`handlaren betalar mindre för den tredje pälsen än för den första (${c.silver} mot ${a.silver} silver)`, c.silver < a.silver],
      [`det hen redan bär värderar hen lägre (${sen.toFixed(2)} mot ${forst.toFixed(2)} gånger grundvärdet)`, sen < forst - 1e-9],
      [`ju fler pälsar hen bär, desto lägre värderar hen nästa (${salt.map(x => `${x.v.toFixed(3)} när hen bar ${x.bar}`).join(', ')}, ${sen.toFixed(3)} när hen bar 3)`, a.v > b.v + 1e-9 && b.v > c.v + 1e-9 && c.v > sen + 1e-9],
      [`den tredje pälsen ger inte mer silver än den andra (${c.silver} mot ${b.silver})`, c.silver <= b.silver],
      [`hen tar fortfarande mer för en päls hen säljer (${ger.toFixed(2)}) än hen ger för en (${sen.toFixed(2)})`, ger > sen],
    ];
  },
};

SCENARIER.bynskick = {
  text: 'Steg 16.3.114: byn bjuder ut redskapen i bäst skick först. Byn har tre lediga yxor, en sliten, en halvsliten och en nästan ny som skapades sist, och byn har fler yxor än målet (REDSKAPMAL). Två bybor saknar en yxa och får sina av byn först (byOver), så en yxa är över: den som handlar för byn bjuder ut den nästan nya, inte den som ligger först i listan. Är två över bjuds de två bästa',
  kor: () => {
    const prov = (over: number) => {
      const s = SIM.createState(3, START); klockan(s, 12);
      const g = SIM.gruppOf('yxa');
      s.ting = SIM.tingOf(s).filter(x => SIM.gruppOf(x.k) !== g);
      const f = SIM.forByn(s)!;
      for (const q of living(s)) { q.task = undefined; q.x = 30; q.y = 30; }
      // 3 - over bybor saknar en yxa och får en av byns först (byOver); de andra har sina egna, så byn har fler än målet (REDSKAPMAL)
      const utan = vuxna(s).filter(q => q !== f).slice(0, 3 - over);
      for (const q of living(s)) if (!q.gast && !utan.includes(q)) SIM.addTool(s, 'yxa', q);
      const mal = SIM.villGrupp(s, g), saknar = living(s).filter(q => !q.gast && SIM.saknarNu(s, q).some(k => SIM.gruppOf(k) === g) && !SIM.tingOf(s).some(t => t.agare === q.id && SIM.gruppOf(t.k) === g)).length;
      const skick = [0.3, 0.6, 0.95], yxor = skick.map(c => SIM.newTing(s, 'yxa', c, SIM.BYN)); // den bästa skapades sist
      SIM.touch(s);
      const bjuds = SIM.bynPart(s, f.x, f.y, f).over([]).filter(v => SIM.gruppOf(v.k) === g).map(v => v.t!);
      return { mal, saknar, bjuds: bjuds.map(t => t.c), bast: yxor.slice().sort((a, b) => b.c - a.c).slice(0, over).map(t => t.c) };
    };
    const en = prov(1), tva = prov(2);
    const txt = (x: typeof en) => `målet ${x.mal}, ${x.saknar} saknar en yxa, bjuds skick ${x.bjuds.map(c => c.toFixed(2)).join(' och ') || 'inget'}`;
    return [
      [`av tre yxor där byn har en för mycket bjuds den i bäst skick ut (${txt(en)})`, en.saknar === 2 && en.bjuds.length === 1 && en.bjuds[0] === 0.95],
      [`är två över bjuds de två bästa (${txt(tva)})`, tva.saknar === 1 && tva.bjuds.length === 2 && tva.bjuds.every((c, i) => c === tva.bast[i])],
    ];
  },
};

// en fri rektangel w × h minst 10 rutor utanför byns område (som växer) och utanför stråken, inte över rektanglarna i upptagna,
// med en ruta land runt om utom där vattnet når kanten: djuren dricker vid stranden (hageVidVatten), så hagen behöver ingen
// vattenho, som är en station och drar byns område ut över hagen. Den närmaste byns mitt
function friPlats(s: SIM.State, w: number, h: number, upptagna: { x: number; y: number; w: number; h: number }[]) {
  const m = SIM.bynsMitt(s), t = SIM.getMap(s.seed).tiles;
  for (let r = 6; r < 70; r++) for (let v = 0; v < 64; v++) {
    const x = Math.round(m.x + Math.cos(v / 64 * 2 * Math.PI) * r), y = Math.round(m.y + Math.sin(v / 64 * 2 * Math.PI) * r);
    let ok = !upptagna.some(q => x - 1 < q.x + q.w + 1 && x + w + 1 > q.x - 1 && y - 1 < q.y + q.h + 1 && y + h + 1 > q.y - 1), vatten = false;
    for (let dy = -1; dy <= h && ok; dy++) for (let dx = -1; dx <= w && ok; dx++) {
      const a = x + dx, b = y + dy, inne = dx >= 0 && dx < w && dy >= 0 && dy < h;
      ok = SIM.inMap(a, b) && b < SIM.H;
      if (ok && !inne && t[b * SIM.W + a] === SIM.T.Vatten) { vatten = true; continue; }
      ok &&= t[b * SIM.W + a] !== SIM.T.Vatten && !SIM.blocked(s, a + 0.5, b + 0.5) && !SIM.bitAt(s, a, b) && SIM.utanforByn(s, a + 0.5, b + 0.5) >= 10 && !SIM.paStrak(s, a, b) && !SIM.faltAt(s, a, b);
    }
    if (ok && vatten) return { x, y, w, h };
  }
  return undefined;
}

SCENARIER.hagvaxling = {
  lang: true,
  text: 'Steg 16.3.115: ängen och hagen byter plats mellan åren. En by på sommaren med tre får och en get i en hage som betats ner och en slåtteräng som slogs förra året och vuxit upp igen. Byn lever i ett dygn (ett år i spelet) och väljer själv: när djuren behöver en ny hage prövas den slagna ängen innan ny mark tas, och när ängen behövs blir den gamla hagen äng. Efter dygnet är förra årets hage äng och förra årets äng hage, djuren går i den, och ingen ny mark har tagits',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 5);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    SIM.setAmount(s, 'grenar', 400); SIM.setAmount(s, 'rep', 4); SIM.setAmount(s, 'virke', 20); setFood(s, 600);
    const v = vuxna(s); for (const q of v) (q.tek ??= {}).staket = 1;
    SIM.addTool(s, 'skara', v[0]);
    const m = SIM.bynsMitt(s);
    const djur = [0, 1, 2].map(k => SIM.nyttTamdjur(s, 'far', m.x + k, m.y, undefined, s.now - 3 * SIM.DAY)).concat(SIM.nyttTamdjur(s, 'get', m.x, m.y + 1, undefined, s.now - 3 * SIM.DAY));
    // förra årets hage, med staket och djuren i, och förra årets äng: båda vid vattnet, utanför byns område och stråken, där en
    // äng får ligga
    const pa = friPlats(s, 6, 6, []), pb = pa && friPlats(s, 5, 5, [pa]);
    if (!pa || !pb) return [['en ledig plats för hagen och ängen nära byn', false]];
    const A = SIM.nyHage(s, pa);
    for (const d of djur) { d.hage = A.id; d.x = A.x + A.w / 2; d.y = A.y + A.h / 2; d.hunger = 0.3; }
    // förra årets äng slogs förra sommaren och har vuxit upp igen till kort gräs
    const B: SIM.Ang = { id: 1, ...pb, slagen: s.now - 20 * HOUR };
    s.angar = [B]; s.byggV = (s.byggV ?? 0) + 1;
    const g = SIM.groundOf(s);
    for (const i of SIM.angRutor(B)) { g.cover[i] = 0.75; g.trees[i] = 0; if (g.buske) g.buske[i] = 0; }
    // hagen har betats ner
    for (const i of SIM.hageRutor(A)) { g.cover[i] = SIM.BAR; g.trees[i] = 0; if (g.buske) g.buske[i] = 0; }
    SIM.touch(s);
    const ned = SIM.nedbetad(s, A);
    const ruta = (q: { x: number; y: number; w: number; h: number }) => `${q.x},${q.y},${q.w},${q.h}`, ra = ruta(A), rb = ruta(B);
    kor(s, 24);
    const hagar = SIM.hagarOf(s).map(ruta), angar = SIM.angarOf(s).map(ruta);
    const nyHage = SIM.hagarOf(s).find(h => ruta(h) === rb);
    const iNya = nyHage ? djur.filter(d => SIM.tamdjurOf(s).includes(d) && d.hage === nyHage.id).length : 0;
    const vid = (l: string[]) => l.join(' ') || 'inga';
    return [
      [`förra årets hage är nedbetad i början`, ned],
      [`förra årets äng är hage efter dygnet (hagar ${vid(hagar)}, ängen var ${rb})`, !!nyHage],
      [`förra årets hage är äng efter dygnet (ängar ${vid(angar)}, hagen var ${ra})`, angar.includes(ra) && !hagar.includes(ra)],
      [`djuren betar i den nya hagen (${iNya} av ${djur.length})`, iNya === djur.length],
      [`ingen ny mark har tagits (${hagar.length} hage, ${angar.length} äng)`, hagar.length === 1 && angar.length === 1],
    ];
  },
};

SCENARIER.hagtrang = {
  text: 'Steg 16.3.119: djuren i en för liten hage betar ner den. Två likadana byar på sommaren med tolv får, i den ena i en hage på 4 × 4 rutor (de behöver 9 rutor var, HAGE.perDjur), i den andra i en på 10 × 10, båda med högt gräs och vid vattnet. Bara djurens, hagarnas och markens egna rader i TAKTER räknas, i slag på fem minuter, i fyra dygn (fyra år i spelet, fyra dagar i verkligheten): i den lilla hagen äts betet upp fortare än det växer, marken blir bar jord och djuren blir hungriga; i den stora räcker betet och djuren äter sig mätta',
  kor: () => {
    const TIM = 4 * 24, ANTAL = 12, RADER = ['growGround', 'stepTamdjur', 'stepHagar', 'betesdjuren', 'djurens törst'];
    const by = (sida: number) => {
      const s = SIM.createState(5, START); klockan(s, 10);
      s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
      const pa = friPlats(s, sida, sida, []);
      if (!pa) return undefined;
      const A = SIM.nyHage(s, pa), g = SIM.groundOf(s);
      for (const i of SIM.hageRutor(A)) { g.cover[i] = 1; g.trees[i] = 0; if (g.buske) g.buske[i] = 0; }
      const djur = Array.from({ length: ANTAL }, (_, k) => SIM.nyttTamdjur(s, 'far', A.x + 0.5 + k % sida, A.y + 0.5 + Math.floor(k / sida), undefined, s.now - 3 * SIM.DAY));
      for (const d of djur) { d.hage = A.id; d.hunger = 0; }
      SIM.touch(s);
      const rutor = SIM.hageRutor(A), bar0 = rutor.filter(i => g.cover[i] < SIM.BAR).length;
      // hungern mäts som ett medel över det sista dygnet, eftersom djuret blir hungrigt och äter sig mätt om och om igen
      let hunger = 0, matt = 0;
      for (let t = 0; t < TIM; t++) {
        for (let k = 0; k < 12; k++) SIM.taktRader(s, RADER, 300); // i slag på fem minuter, som spelet: djuren går till betet en bit i taget
        if (t < TIM - 24) continue;
        const lev = djur.filter(d => SIM.tamdjurOf(s).includes(d));
        hunger += lev.reduce((a, d) => a + d.hunger, 0) / Math.max(1, lev.length); matt++;
      }
      const levande = djur.filter(d => SIM.tamdjurOf(s).includes(d)).length;
      return { bar0, bar: rutor.filter(i => g.cover[i] < SIM.BAR).length, n: rutor.length, ned: SIM.nedbetad(s, A), hunger: hunger / matt, levande };
    };
    const liten = by(4), stor = by(10);
    if (!liten || !stor) return [['en ledig plats för hagarna nära vattnet', false]];
    const pr = (x: number) => x.toFixed(2);
    return [
      [`den lilla hagen har högt gräs i början (${liten.bar0} av ${liten.n} rutor bar jord)`, liten.bar0 === 0],
      [`djuren betar ner den lilla hagen till bar jord (${liten.bar} av ${liten.n} rutor), och den är nedbetad`, liten.bar >= liten.n / 2 && liten.ned],
      [`djuren i den lilla hagen blir hungriga (hungern ${pr(liten.hunger)} mot ${pr(stor.hunger)} i den stora)`, liten.hunger >= SIM.HAGE.bettMin * 2 && liten.hunger > stor.hunger],
      [`i den stora hagen räcker betet (${stor.bar} av ${stor.n} rutor bar jord, ${stor.ned ? 'nedbetad' : 'inte nedbetad'}), och djuren där är mätta (hungern ${pr(stor.hunger)})`, !stor.ned && stor.hunger < SIM.HAGE.bettMin * 2],
    ];
  },
};

SCENARIER.djurrymt = {
  text: 'Steg 16.3.116: ett rymt djur går ut i skogen tills någon lagar hålet och hämtar det. En by på sommaren med ett får i en hage med ett hål i staketet: fåret rymmer genom hålet och strövar under ett dygn (ett år i spelet) bort från byn in i skogen, längre än de 12 rutor från byns mitt det förut stannade inom. När hålet är lagat går någon ut till fåret där det är, sätter repet på det och leder det tillbaka; fåret går bredvid hela vägen, och arbetet är slut först när det är inne i hagen',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 10);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    SIM.setAmount(s, 'grenar', 400); SIM.setAmount(s, 'rep', 4); setFood(s, 600);
    for (const q of vuxna(s)) (q.tek ??= {}).staket = 1;
    const pa = friPlats(s, 6, 6, []);
    if (!pa) return [['en ledig plats för hagen nära byn', false]];
    const A = SIM.nyHage(s, pa), g = SIM.groundOf(s);
    for (const i of SIM.hageRutor(A)) g.cover[i] = 1;
    const far = SIM.nyttTamdjur(s, 'far', A.x + A.w / 2, A.y + A.h / 2, undefined, s.now - 3 * SIM.DAY); far.hage = A.id; far.hunger = 0;
    SIM.touch(s);
    const m = SIM.bynsMitt(s), bort = () => Math.hypot(far.x - m.x, far.y - m.y);
    // ett hål på sidan bort från byn
    const hal = SIM.hageKant(s, A).reduce((a, b) => Math.hypot(b % SIM.W - m.x, Math.floor(b / SIM.W) - m.y) > Math.hypot(a % SIM.W - m.x, Math.floor(a / SIM.W) - m.y) ? b : a);
    SIM.rivStaket(s, hal);
    const djuren = () => { SIM.stepHagar(s); SIM.betesdjurSteg(s, 3600); far.hunger = 0; far.torst = 0; };
    let t = 0;
    for (; t < 400 && far.hage !== undefined; t++) djuren();
    const rymde = far.hage === undefined, d0 = bort();
    for (let i = 0; i < 24; i++) { s.now += SIM.HOUR; djuren(); } // klockan går ett dygn, så att fåret går vidare när stunden det står är slut (steg 16.3.49)
    const d1 = bort();
    const skog = (() => { let n = 0; const cx = Math.floor(far.x), cy = Math.floor(far.y); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (SIM.inMap(cx + dx, cy + dy) && g.trees[(cy + dy) * SIM.W + cx + dx] >= SIM.FOREST) n++; return n; })(), ute = SIM.utanforByn(s, far.x, far.y);
    // hålet lagas, och byn lever tills fåret är tillbaka
    for (const i of SIM.hageKant(s, A)) if (!SIM.harStaket(s, i)) (s.staket ??= []).push(i);
    const lagat = SIM.hageHel(s, A);
    // i korta slag, så att gången dit, repet och gången tillbaka syns var för sig (ett vanligt slag i testerna är fem minuter i spelet)
    let gick = false, leddes = 0, bredvid = true, vem: SIM.Person | undefined, h = 0, ledStart = d1;
    for (; h < 12 * 3600 && far.hage !== A.id; h += 2) {
      SIM.step(s, 2);
      for (const p of living(s)) {
        const tk = p.task;
        if (tk?.act !== 'valla' || tk.ref !== far.id) continue;
        if (tk.phase === 'go') gick = true;
        if (tk.leder?.includes(far.id)) { if (!leddes) ledStart = bort(); leddes++; vem = p; bredvid &&= Math.hypot(far.x - p.x, far.y - p.y) < 0.01; }
      }
      far.hunger = Math.min(far.hunger, 0.2);
    }
    const tillbaka = far.hage === A.id && SIM.tamdjurOf(s).includes(far);
    const arbete = !!vem && vem.task?.act !== 'valla';
    return [
      [`fåret rymmer genom hålet i staketet (efter ${t} timmar)`, rymde],
      [`det strövar bort från byn: ${d0.toFixed(1)} → ${d1.toFixed(1)} rutor från byns mitt efter ett dygn, längre än de 12 det förut stannade inom`, d1 > d0 && d1 > 12],
      [`det har gått ut ur byn (${ute.toFixed(1)} rutor utanför byns område) in i skogen (${skog} rutor med skog inom 6 rutor)`, ute > 0 && skog >= 10],
      [`hålet lagas`, lagat],
      [`någon går ut till fåret där det är`, gick],
      [`hen leder det tillbaka i repet, ${ledStart.toFixed(1)} rutor från byns mitt, och fåret går bredvid hela vägen (${leddes} slag)`, leddes > 1 && bredvid],
      [`fåret är tillbaka i hagen efter ${(h / 60).toFixed(0)} minuter, och arbetet var inte slut förrän dess`, tillbaka && arbete],
    ];
  },
};

SCENARIER.losdjur = {
  text: 'Steg 16.3.47: ett löst djur går inte genom väggar, staket eller vatten. En by på sommaren med ett mätt får utan hage, bredvid väggen på ett hus utan dörr som står på sidan bort från byns mitt, dit det lösa djuret strövar. Under ett dygn (ett år i spelet) strövar fåret, men det kommer aldrig in i huset och står aldrig i en vägg',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 10);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    setFood(s, 600);
    const m = SIM.bynsMitt(s), t = SIM.getMap(s.seed).tiles;
    // huset: 5 × 5 väggar med 3 × 3 golv innanför, med väggen närmast byn intill fåret, på sidan bort från byns mitt
    let plats: { fx: number; fy: number; x0: number; y0: number } | undefined;
    for (let r = 8; r < 40 && !plats; r++) for (let v = 0; v < 32 && !plats; v++) {
      const a = v / 32 * 2 * Math.PI, fx = Math.round(m.x + Math.cos(a) * r), fy = Math.round(m.y + Math.sin(a) * r);
      const ux = Math.abs(Math.cos(a)) >= Math.abs(Math.sin(a)) ? Math.sign(Math.cos(a)) : 0, uy = ux ? 0 : Math.sign(Math.sin(a));
      const x0 = ux > 0 ? fx + 1 : ux < 0 ? fx - 5 : fx - 2, y0 = uy > 0 ? fy + 1 : uy < 0 ? fy - 5 : fy - 2;
      let ok = true;
      for (let y = Math.min(y0, fy) - 1; y <= Math.max(y0 + 4, fy) + 1 && ok; y++) for (let x = Math.min(x0, fx) - 1; x <= Math.max(x0 + 4, fx) + 1 && ok; x++)
        ok = SIM.inMap(x, y) && y < SIM.H && t[y * SIM.W + x] !== SIM.T.Vatten && !SIM.blocked(s, x + 0.5, y + 0.5) && !SIM.bitAt(s, x, y);
      if (ok) plats = { fx, fy, x0, y0 };
    }
    if (!plats) return [['en ledig plats för huset nära byn', false]];
    const { fx, fy, x0, y0 } = plats, by = SIM.bitsOf(s);
    let id = 900000;
    const inne = new Set<number>(), vagg = new Set<number>();
    for (let y = y0; y < y0 + 5; y++) for (let x = x0; x < x0 + 5; x++) {
      const kant = x === x0 || x === x0 + 4 || y === y0 || y === y0 + 4;
      by.push({ id: id++, x, y, k: kant ? 'vagg' : 'golv', m: 'timmer', b: 1, mat: 1, c: 1 } as SIM.Bit);
      (kant ? vagg : inne).add(y * SIM.W + x);
    }
    SIM.touch(s);
    const far = SIM.nyttTamdjur(s, 'far', fx + 0.5, fy + 0.5, undefined, s.now - 3 * SIM.DAY); far.hunger = 0; far.torst = 0;
    const ruta = () => Math.floor(far.y) * SIM.W + Math.floor(far.x);
    // ett dygn i korta slag, så att varje sträcka fåret går syns
    let inIHuset = 0, iVagg = 0, flyttat = 0, px = far.x, py = far.y;
    for (let i = 0; i < 24 * 60; i++) {
      s.now += 60 * SIM.SEC; SIM.stepHagar(s, 60); SIM.betesdjurSteg(s, 60); far.hunger = 0; far.torst = 0; // klockan går, så att fåret går vidare när stunden det står är slut (steg 16.3.49)
      if (inne.has(ruta())) inIHuset++;
      if (vagg.has(ruta())) iVagg++;
      flyttat += Math.hypot(far.x - px, far.y - py); px = far.x; py = far.y;
    }
    return [
      [`fåret strövar under dygnet (${flyttat.toFixed(1)} rutor)`, flyttat > 3],
      [`fåret kommer aldrig in i huset (${inIHuset} minuter innanför väggarna)`, inIHuset === 0],
      [`fåret står aldrig i en vägg (${iVagg} minuter)`, iVagg === 0],
    ];
  },
};

SCENARIER.djurvatten = {
  text: 'Steg 16.3.117: djur som går lösa går till vattnet som folk gör. En by på sommaren (ingen snö) med en lös hund som är törstig och står minst sex rutor från stranden: den dricker inte där den står, utan går till närmaste strandruta vid sjön eller ån och dricker där, och törsten är borta. Djuret går dit i sin egen takt, inte i ett hopp',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 9);
    s.kal = SIM.nyKalender(s.now, SIM.SOMMAR);
    s.vader = { ...(s.vader ?? { fukt: 0.5 }), sno: 0 } as typeof s.vader;
    setFood(s, 600);
    const sh = SIM.strandNu(s);
    // avståndet från (x, y) till närmaste strandruta
    const tillStrand = (x: number, y: number) => { let b = Infinity; for (let i = 0; i < sh.length; i++) if (sh[i]) b = Math.min(b, Math.hypot(i % SIM.W + 0.5 - x, Math.floor(i / SIM.W) + 0.5 - y)); return b; };
    const agare = vuxna(s)[0];
    // en plats nära ägaren, minst sex rutor från stranden
    let start: { x: number; y: number } | undefined;
    for (let r = 0; r < 30 && !start; r++) for (let dy = -r; dy <= r && !start; dy++) for (let dx = -r; dx <= r && !start; dx++) {
      const x = Math.floor(agare.x) + dx + 0.5, y = Math.floor(agare.y) + dy + 0.5;
      if (SIM.inMap(Math.floor(x), Math.floor(y)) && !SIM.blocked(s, x, y) && tillStrand(x, y) >= 6) start = { x, y };
    }
    if (!start) return [['en plats minst sex rutor från stranden', false]];
    const hund = SIM.nyttTamdjur(s, 'hund', start.x, start.y, agare.id, s.now - 3 * SIM.DAY);
    hund.lojal = 1; hund.hunger = 0; hund.torst = 1;
    const d0 = tillStrand(hund.x, hund.y), drack0 = s.stat?.djurDrack_stranden ?? 0;
    SIM.djurTorstSteg(s, 60);
    const intePaPlatsen = (s.stat?.djurDrack_stranden ?? 0) === drack0 && (hund.torst ?? 0) >= 1 && Math.hypot(hund.x - start.x, hund.y - start.y) < 0.01;
    // i korta slag, så att gången syns (ett vanligt slag i testerna är fem minuter i spelet)
    let h = 0, langst = 0, drack = false, vid = Infinity, px = hund.x, py = hund.y, slag = 0;
    for (; h < 8 * 3600 && !drack; h += 2) {
      SIM.step(s, 2);
      if (Math.hypot(hund.x - px, hund.y - py) > 0) slag++;
      hund.hunger = 0;
      langst = Math.max(langst, Math.hypot(hund.x - px, hund.y - py)); px = hund.x; py = hund.y;
      if ((s.stat?.djurDrack_stranden ?? 0) > drack0) { drack = true; vid = tillStrand(hund.x, hund.y); }
    }
    return [
      [`hunden står ${d0.toFixed(1)} rutor från stranden och dricker inte där den står`, d0 >= 6 && intePaPlatsen],
      [`den går till stranden och dricker där efter ${(h / 60).toFixed(0)} minuter (${vid.toFixed(1)} rutor från närmaste strandruta)`, drack && vid < 1],
      [`törsten är borta (${(hund.torst ?? 0).toFixed(2)})`, drack && (hund.torst ?? 1) < 0.1 && SIM.tamdjurOf(s).includes(hund)],
      [`den går dit i steg, inte i ett hopp (${slag} slag, längst ${langst.toFixed(2)} rutor på ett slag)`, slag > 3 && langst < 1],
    ];
  },
};

SCENARIER.faltrader = {
  text: 'Steg 16.3.27 och 16.3.177: fälten har bara hela rader. Ett nytt fält som röjs och ett färdigt fält får n delbart med bredden w, inte fler rutor än ägaren har frön och behov till; ett fält som växer får en hel rad i taget när hela raden är fri; en rad med ett hinder på en av rutorna läggs inte till (inte heller rutorna före hindret), vare sig hindret är ett annat fält, en väggbit (ett hus: rutan blir upptagen och hör till byns område) eller en sten som redan finns på kartan (där resten av raden är fri, så att det är stenen som stoppar den); kartans delade cache ändras inte; ett äldre fält med en halv sista rad fyller den först',
  kor: () => {
    const s = SIM.createState(5, START); klockan(s, 9);
    const g = SIM.grodorNu(s)[0];
    if (!g) return [['en gröda kan sås nu', false]];
    const fro = SIM.GRODOR[g].fro, per = SIM.ODLING.froPerRuta;
    // den vuxna med störst behov, så att fältet kan få flest rutor
    const p = vuxna(s).sort((a, b) => SIM.faltBehov(s, b) - SIM.faltBehov(s, a))[0], behov = SIM.faltBehov(s, p);
    for (const f of SIM.faltOf(s)) if (SIM.familjOf(s, p.id).some(q => q.id === f.agare)) f.agare = -1;
    // frön till ett antal rutor som inte är delbart med bredden som fältet först prövas med
    const w0 = SIM.bredder(s, (s.nextFalt ?? 0) + 1, behov)[0];
    let n0 = behov; while (n0 > SIM.ODLING.faltMin && n0 % w0 === 0) n0--;
    SIM.setAmount(s, fro, n0 * per);
    // det nya fältet röjs där en plats för en stor rektangel med den bredden finns
    const plats = SIM.faltSite(s, w0, w0 * SIM.ODLING.sidaMax) ?? SIM.faltSite(s, w0, n0);
    if (!plats) return [['en plats för ett nytt fält', false]];
    const antal = SIM.faltOf(s).length;
    const tk = { act: 'odla', tool: 'roja', tx: plats.x + 0.5, ty: plats.y + 0.5, until: s.now + HOUR } as SIM.Task;
    SIM.startOdla(s, p, tk);
    const ny = SIM.faltOf(s).length > antal ? SIM.faltOf(s).at(-1) : undefined;
    // ett färdigt fält (som i den väckta byn) med 23 rutor: inget av bredderna 3–12 delar 23
    const fardigt = SIM.faltFardigt(s, p, 23, () => ({ st: 'sa' }));
    // fälten som växer: gott om frön
    SIM.setAmount(s, fro, 1000 * per);
    const rad = 4; // plats för fyra rader
    const nyttVid = (w: number, n: number, st: SIM.FaltSteg = 'vaxer'): SIM.Falt | undefined => {
      s.byggV = (s.byggV ?? 0) + 1;
      const at = SIM.faltSite(s, w, w * rad);
      if (!at) return undefined;
      const f = { id: s.nextFalt = (s.nextFalt ?? 0) + 1, x: at.x, y: at.y, w, dir: SIM.faltRiktning(s, at.y), n, agare: p.id, steg: st, klara: 0, kvar: 0, rord: s.now, r: Array.from({ length: n }, () => ({ st, g, v: 0.5 })) } as SIM.Falt;
      (s.falt ??= []).push(f); SIM.sammanfatta(f); s.byggV = (s.byggV ?? 0) + 1;
      return f;
    };
    const vaxt = (f: SIM.Falt) => SIM.finishOdla(s, p, { act: 'odla', tool: 'vaxer', ref: f.id, until: s.now } as SIM.Task);
    // ett fält med två hela rader växer
    const a = nyttVid(4, 8), aFore = a?.n ?? 0;
    if (a) vaxt(a);
    // ett fält med två hela rader där den tredje raden har ett annat fält på den tredje rutan: raden läggs inte till
    const b = nyttVid(4, 8);
    let bVagen = false;
    if (b) {
      const r = { x: b.x + 2, y: b.y + b.dir * 2 };
      (s.falt ??= []).push({ id: s.nextFalt = (s.nextFalt ?? 0) + 1, x: r.x, y: r.y, w: 1, dir: 1, n: 1, agare: -1, steg: 'vaxer', klara: 0, kvar: 0, rord: s.now, r: [{ st: 'vaxer', g, v: 0.5 }] } as SIM.Falt);
      s.byggV = (s.byggV ?? 0) + 1; bVagen = true;
      vaxt(b);
    }
    // resten av den tredje raden är fri (rutaFri), så att det är hindret på rutan j som stoppar raden
    const restenFri = (f: SIM.Falt, j: number) => { const gr = SIM.byGrans(s); return [0, 1, 2, 3].filter(k => k !== j).every(k => SIM.rutaFri(s, gr, f.x + k, f.y + f.dir * 2)); };
    // ett fält med två hela rader där den tredje raden har en väggbit (ett hus) på den tredje rutan: raden läggs inte till
    const d = nyttVid(4, 8);
    let dVagen = false, dLedig = false;
    if (d) {
      const vx = d.x + 2, vy = d.y + d.dir * 2, fore = SIM.ledig(s, vx, vy);
      const bits = SIM.bitsOf(s), id = Math.max(0, ...bits.map(q => q.id)) + 1;
      bits.push({ id, x: d.x + 2, y: d.y + d.dir * 2, k: 'vagg', m: 'timmer', b: 1, mat: 5, c: 1 });
      SIM.touch(s); s.byggV = (s.byggV ?? 0) + 1;
      // väggbiten gör rutan upptagen (ledig: något står där) och räknas till byns område (OMRADE_DELAR, bygge), så raden är inte fri
      dLedig = fore && !SIM.ledig(s, vx, vy); dVagen = !SIM.rutaFri(s, SIM.byGrans(s), vx, vy);
      vaxt(d);
    }
    // ett fält med två hela rader där den tredje raden har en sten som redan finns på kartan (T.Sten): platsen söks bland kartans
    // stenar, där fältets två första rader och resten av den tredje är fria. Kartan ändras inte
    const karta = SIM.getMap(s.seed).tiles, gr0 = SIM.byGrans(s);
    let e: SIM.Falt | undefined, sten = -1, eResten = false;
    for (let i = 0; i < karta.length && !e; i++) {
      if (karta[i] !== SIM.T.Sten || gr0.nara[i]) continue;
      const sx = i % SIM.W, sy = (i - sx) / SIM.W;
      for (const dir of [1, -1]) for (let j = 0; j < 4 && !e; j++) {
        const x = sx - j, y = sy - 2 * dir;
        if (y < 0 || y >= SIM.H || SIM.faltRiktning(s, y) !== dir) continue;
        let fri = true;
        for (let k = 0; k < 8 && fri; k++) fri = SIM.rutaFri(s, gr0, x + k % 4, y + dir * Math.floor(k / 4));
        const f = { id: 0, x, y, w: 4, dir, n: 8 } as SIM.Falt;
        if (!fri || !restenFri(f, j)) continue;
        f.id = s.nextFalt = (s.nextFalt ?? 0) + 1;
        Object.assign(f, { agare: p.id, steg: 'vaxer', klara: 0, kvar: 0, rord: s.now, r: Array.from({ length: 8 }, () => ({ st: 'vaxer', g, v: 0.5 })) });
        (s.falt ??= []).push(f); SIM.sammanfatta(f); s.byggV = (s.byggV ?? 0) + 1;
        e = f; sten = i; eResten = restenFri(f, j);
      }
    }
    if (e) vaxt(e);
    // ett äldre fält med en halv sista rad (sex rutor, bredden fyra)
    const c = nyttVid(4, 6), cFore = c?.n ?? 0;
    if (c) vaxt(c);
    const hel = (f?: SIM.Falt) => !!f && f.n % f.w === 0;
    return [
      [`det nya fältet har hela rader (${ny ? `${ny.n} rutor, bredden ${ny.w}` : 'inget fält'}; frön till ${n0} rutor, behov ${behov})`, hel(ny) && !!ny && ny.n <= n0 && n0 % ny.w !== 0 && ny.n > n0 - ny.w],
      [`det färdiga fältet har hela rader (${fardigt ? `${fardigt.n} rutor, bredden ${fardigt.w}` : 'inget fält'} av 23)`, hel(fardigt) && !!fardigt && fardigt.n <= 23 && fardigt.n > 23 - fardigt.w],
      [`fältet som växer får hela rader (${aFore} → ${a?.n ?? '-'} rutor, bredden ${a?.w})`, hel(a) && !!a && a.n > aFore],
      [`en rad med ett fält i vägen läggs inte till (${b?.n ?? '-'} rutor kvar)`, bVagen && b!.n === 8],
      [`en rad med en väggbit i vägen läggs inte till (${d?.n ?? '-'} rutor kvar; rutan var ledig före väggen och inte efter: ${dLedig})`, dLedig && dVagen && d!.n === 8],
      [`en rad med en sten på kartan i vägen läggs inte till, fast resten av raden är fri (${e ? `${e.n} rutor kvar` : 'ingen plats med en sten hittades'})`, !!e && eResten && e.n === 8],
      [`kartans delade cache ändras inte (stenen är kvar)`, sten >= 0 && SIM.getMap(s.seed).tiles[sten] === SIM.T.Sten],
      [`det äldre fältet med en halv rad fyller den först (${cFore} → ${c?.n ?? '-'} rutor; de nya rutorna röjs)`, hel(c) && !!c && c.n >= 8 && c.r!.slice(cFore, c.n).every(r => r.st === 'roja') && c.r!.slice(0, cFore).every(r => r.st === 'vaxer')],
    ];
  },
};

SCENARIER.faltmark = {
  text: 'Steg 16.3.28: fälten ritas i marken. På en karta med gräs ritas ett grävt, ett röjt och ett oröjt fält och ett fält där grävd och röjd jord möts. Den grävda jorden har mörka fåror som löper obrutna längs raderna över rutornas kanter, den röjda är ljusare och utan fåror, den oröjda är gräs som utan fält, kanten mot gräset är ojämn och mjuk över högst tre punkter, hörnen är rundade, en ren av nött gräs går runt fältet, och övergången mellan grävt och röjt är ojämn. Bara palettens färger',
  kor: () => {
    utanWebblasare();
    const W = 24, H = 16, n = W * H, BP = BIT * 16, PW = W * 16;
    const tiles = new Uint8Array(n).fill(SIM.T.Gras), cover = new Float32Array(n).fill(1), trees = new Float32Array(n);
    const falt = new Uint8Array(n), satt = (x0: number, y0: number, x1: number, y1: number, v: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) falt[y * W + x] = v; };
    satt(2, 2, 7, 4, FALT_GRAVD); // grävt
    satt(12, 2, 17, 4, FALT_ROJD); // röjt
    satt(2, 9, 7, 11, FALT_ORJD); // oröjt
    satt(12, 9, 14, 11, FALT_GRAVD); satt(15, 9, 17, 11, FALT_ROJD); // grävt och röjt möts vid x = 15
    const jord = (t: number) => t === SIM.T.Gras;
    const bild = (medFalt: boolean) => {
      stallMark({ W, H, tiles, cover, trees, vatten: SIM.T.Vatten, sand: SIM.T.Sand, sten: SIM.T.Sten, lera: SIM.T.Lera, jord, ...(medFalt ? { falt } : {}) }, { ny: 2, gammal: 2, frac: 1 }, 0, 0, medFalt ? 'falt' : 'utan', undefined);
      const ut = new Int8Array(PW * H * 16), px = new Int8Array(BP * BP);
      for (let by = 0; by * BIT < H; by++) for (let bx = 0; bx * BIT < W; bx++) {
        rakna(bx * BP, by * BP, px);
        for (let y = 0; y < BP; y++) for (let x = 0; x < BP; x++) { const X = bx * BP + x, Y = by * BP + y; if (X < PW && Y < H * 16) ut[Y * PW + X] = px[y * BP + x]; }
      }
      return ut;
    };
    const med = bild(true), utan = bild(false), P = (x: number, y: number) => med[y * PW + x];
    const JORD = 4, OLIV = 16;
    const morkJord = (c: number) => c === JORD;
    // fårorna: varje rad y med y % 4 = 2 inne i det grävda fältet är mörk jord hela vägen, också över rutornas kanter
    const faror: boolean[] = [];
    for (let y = 2 * 16 + 6; y < 5 * 16 - 4; y++) if ((y & 3) === 2) { let hel = true; for (let x = 2 * 16 + 4; x < 8 * 16 - 4; x++) if (!morkJord(P(x, y))) hel = false; faror.push(hel); }
    const mellan = (() => { let m = 0, t = 0; for (let y = 2 * 16 + 6; y < 5 * 16 - 4; y++) if ((y & 3) !== 2) for (let x = 2 * 16 + 4; x < 8 * 16 - 4; x++) { t++; if (morkJord(P(x, y))) m++; } return m / t; })();
    // den röjda jorden: ingen rad helt mörk, och ljusare än den grävda (tonen 0–3 i jordens ramp)
    const ton = (x0: number, y0: number, x1: number, y1: number) => { let s = 0, k = 0, rad = 0; for (let y = y0; y < y1; y++) { let hel = true; for (let x = x0; x < x1; x++) { const c = P(x, y); if (!morkJord(c)) hel = false; if (c >= JORD && c < JORD + 4) { s += c - JORD; k++; } } if (hel) rad++; } return { t: s / Math.max(1, k), andel: k / ((x1 - x0) * (y1 - y0)), rad }; };
    const grav = ton(2 * 16 + 4, 2 * 16 + 6, 8 * 16 - 4, 5 * 16 - 4), rojd = ton(12 * 16 + 4, 2 * 16 + 6, 18 * 16 - 4, 5 * 16 - 4);
    // den oröjda rutan: gräs som utan fält (inne i fältet, utan kanten)
    let olika = 0; for (let y = 9 * 16 + 6; y < 12 * 16 - 6; y++) for (let x = 2 * 16 + 6; x < 8 * 16 - 6; x++) if (med[y * PW + x] !== utan[y * PW + x]) olika++;
    // kanten mot gräset: den första jordpunkten från vänster på varje rad längs det röjda fältets vänstra kant
    const forsta: number[] = [];
    for (let y = 2 * 16 + 8; y < 5 * 16 - 8; y++) { let x = 12 * 16 - 8; while (x < 12 * 16 + 8 && !(P(x, y) >= JORD && P(x, y) < JORD + 4)) x++; forsta.push(x); }
    const kMin = Math.min(...forsta), kMax = Math.max(...forsta);
    // hörnet: punkterna i det yttersta hörnet av rutan är gräs, medan kanten mitt på är jord
    const isJord = (x: number, y: number) => P(x, y) >= JORD && P(x, y) < JORD + 4;
    let horn = 0; for (let y = 2 * 16; y < 2 * 16 + 3; y++) for (let x = 12 * 16; x < 12 * 16 + 3; x++) if (isJord(x, y)) horn++;
    let mittKant = 0; for (let y = 3 * 16 + 4; y < 3 * 16 + 12; y++) for (let x = 12 * 16 + 2; x < 12 * 16 + 4; x++) if (isJord(x, y)) mittKant++;
    // renen: punkterna en till två punkter utanför kanten är oftare nött gräs (oliv 1) än gräset långt bort
    const andelNott = (x0: number, x1: number, y0: number, y1: number) => { let k = 0, t = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { t++; if (P(x, y) === OLIV + 1) k++; } return k / t; };
    const ren = andelNott(12 * 16 - 4, 12 * 16 - 1, 3 * 16, 4 * 16), langtBort = andelNott(20 * 16, 23 * 16, 3 * 16, 4 * 16);
    // övergången mellan grävt och röjt: var fåran slutar på varje fåra varierar
    const slut: number[] = [];
    for (let y = 9 * 16 + 6; y < 12 * 16 - 4; y++) if ((y & 3) === 2) { let x = 12 * 16 + 4; while (x < 18 * 16 && morkJord(P(x + 1, y))) x++; slut.push(x); }
    const sMin = Math.min(...slut), sMax = Math.max(...slut);
    const iPalett = [...med].every(c => c >= 0 && c < FARGER.length);
    return [
      [`fårorna löper obrutna över hela det grävda fältet (${faror.filter(f => f).length} av ${faror.length} rader)`, faror.length >= 8 && faror.every(f => f)],
      [`mellan fårorna är jorden inte fåra (${(mellan * 100).toFixed(0)} % mörkast)`, mellan < 0.1],
      [`den röjda jorden är ljusare (ton ${rojd.t.toFixed(2)} mot ${grav.t.toFixed(2)}) och utan fåror (${rojd.rad} hela mörka rader)`, rojd.andel > 0.9 && rojd.rad === 0 && rojd.t > grav.t + 0.5],
      [`den oröjda rutan är gräs som utan fält (${olika} punkter skiljer)`, olika === 0],
      [`kanten mot gräset är ojämn och mjuk (första jordpunkten ${kMin - 12 * 16}..${kMax - 12 * 16} punkter från rutans kant)`, kMax > kMin && kMin >= 12 * 16 - 3 && kMax <= 12 * 16 + 3],
      [`hörnet är rundat (${horn} av 9 punkter i hörnet är jord, ${mittKant} av 16 mitt på kanten)`, horn <= 2 && mittKant >= 12],
      [`en ren av nött gräs går runt fältet (${(ren * 100).toFixed(0)} % nött gräs mot ${(langtBort * 100).toFixed(0)} % långt bort)`, ren > 0.4 && ren > langtBort * 3],
      [`grävd och röjd jord går över ojämnt (fårorna slutar ${sMin - 15 * 16}..${sMax - 15 * 16} punkter från rutornas gräns)`, sMax > sMin && sMin >= 15 * 16 - 4 && sMax <= 15 * 16 + 4],
      ['bara palettens färger', iPalett],
    ];
  },
};

SCENARIER.golvnyckel = {
  text: 'Steg 16.3.29: ett rum behåller sin funktion medan golvet byts. Ett familjehus med kök (där en härd brinner) får stengolv lagt ruta för ruta av byggplanens förslag (battreGolv), som börjar med rutan med minst id, oftast rummets nyckelruta. Under hela bytet är rummet ett kök med samma nyckel, ingen bädd får ställas där, och köket blir inte ett sovrum. Steg 16.3.176: en flygel som föreslås medan rummets minsta golvruta läggs om får rummets nyckel (rumNyckel), så att rummet är ett kök när flygeln är klar',
  kor: () => {
    const f = parMedBarn(3, true), s = f.s;
    const h = SIM.planeraHus(s, 'familjehus', { v: 1, plats: f.n, ag: f.a.id });
    const nyckel = h?.rumNy && Object.keys(h.rumNy).find(k => h.rumNy![k] === 'kok');
    if (!h || !nyckel) return [['ett familjehus med kök planeras', false]];
    byggKlart(s, h); SIM.rumNyKlar(s, h);
    const g0 = SIM.gridOf(s), kok0 = g0.rooms.find(r => r.hus === h.id && SIM.rumNyckel(r) === nyckel);
    if (!kok0 || SIM.rumFnId(s, kok0) !== 'kok') return [[`köket är ett kök när huset är klart (${kok0 ? SIM.rumFnId(s, kok0) : 'inget rum'})`, false]];
    // en härd i köket, så att stengolvet gör mest nytta där, och byn kan lägga stengolv
    const kR = new Set(kok0.tiles), upp = SIM.stationRutor(s).at;
    const plats = kok0.tiles.find(i => [0, 1, SIM.W, SIM.W + 1].every(d => kR.has(i + d) && !upp.has(i + d)));
    if (plats === undefined) return [['plats för en härd i köket', false]];
    const hard: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'harden', x: plats % SIM.W, y: Math.floor(plats / SIM.W), kvar: 0, inne: 1 };
    s.stationer = [...SIM.stationerOf(s), hard]; SIM.nyEld(s, hard, true); SIM.touch(s);
    for (const q of vuxna(s)) q.tek = { ...q.tek, byggsten: 1 };
    if (SIM.stenFrakt(s) === Infinity) { const m = SIM.bynsMitt(s), t = SIM.newTing(s, 'kalke', 1, SIM.BYN); t.x = Math.floor(m.x); t.y = Math.floor(m.y); }
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const badd = Object.keys(SIM.STATIONER).filter(k => SIM.stationDef(k)?.sover);
    const kokNu = () => SIM.gridOf(s).rooms.find(r => r.hus === h.id && (r.golv ?? r.tiles).includes(+nyckel));
    // golvet läggs om ruta för ruta: förslaget i köket byter rutan (bytMaterial, b = 0), och under bytet prövas rummet
    let lagda = 0, forsta = -1, fel = '', nyckelLagd = false;
    for (let n = 0; n < 200; n++) {
      const kok = kokNu()!;
      const fs = SIM.BYGGATGARDER.battreGolv.foresla(s, behov, () => true).filter(q => (kok.golv ?? kok.tiles).includes(q.ritning[0].y * SIM.W + q.ritning[0].x) && q.ritning[0].m === 'stengolv');
      if (!fs.length) break;
      const a = fs[0].ritning[0], b = SIM.bitAt(s, a.x, a.y)!;
      if (forsta < 0) forsta = b.y * SIM.W + b.x;
      if (String(b.y * SIM.W + b.x) === nyckel) nyckelLagd = true;
      SIM.bytMaterial(b, a.m); SIM.touch(s);
      const r = kokNu();
      const fn = r ? SIM.rumFnId(s, r) : 'inget rum', k = r ? SIM.rumNyckel(r) : '-';
      const bPlats = r ? badd.filter(d => SIM.siteInne(s, d, r)).length : 0;
      const somSov = r ? SIM.rumFnOf(s, r).sover : false;
      if (!fel && (fn !== 'kok' || k !== nyckel || bPlats > 0 || somSov)) fel = `ruta ${lagda + 1}: ${fn}, nyckel ${k}, ${bPlats} bäddar får plats`;
      b.mat = SIM.MATERIAL[a.m].n; b.b = 1; SIM.touch(s); lagda++;
    }
    const kok = kokNu(), alla = kok ? kok.tiles.map(i => SIM.gridOf(s).at.get(i)!).every(q => q.m === 'stengolv') : false;
    const iKok = kok ? SIM.stationerOf(s).filter(t => SIM.stationDef(t.k)?.sover && kok.tiles.includes(t.y * SIM.W + t.x)).length : -1;
    const fl = flygelUnderGolv();
    return [
      [`golvet i köket läggs om ruta för ruta till stengolv (${lagda} rutor, ${alla ? 'allt stengolv' : 'inte allt'})`, lagda >= 2 && alla],
      [`nyckelrutan läggs också om (först ruta ${forsta}, nyckel ${nyckel}: ${nyckelLagd ? 'ja' : 'nej'})`, nyckelLagd],
      [`under hela bytet är rummet ett kök med samma nyckel och ingen bädd får ställas där (${fel || 'ja'})`, !fel],
      [`efter bytet är köket ett kök och ingen bädd står där (${kok ? SIM.rumFnId(s, kok) : 'inget rum'}, ${iKok} bäddar)`, !!kok && SIM.rumFnId(s, kok) === 'kok' && iKok === 0],
      [`steg 16.3.176: en flygel som föreslås medan köksgolvets minsta ruta läggs om ger köket sin funktion när flygeln är klar (${fl.text})`, fl.ok],
    ];
  },
};
// Steg 16.3.176: ett par sover vid härden i ett litet hus, och rummets minsta golvruta läggs om (bytMaterial, b = 0) när byggplanen
// föreslår en flygel (nyFlygel). Flygelns rumNy har rummets nyckel (rumNyckel), och när flygeln och golvet är klara är rummet ett kök
function flygelUnderGolv(): { ok: boolean; text: string } {
  const { s, a } = parMedBarn(0, false), h = SIM.planeraHus(s, 'familjehus', { v: 1, plats: 2, ag: a.id });
  if (!h) return { ok: false, text: 'paret får inget hus' };
  byggKlart(s, h);
  const r0 = husRum(s, h)[0], xs = r0.tiles.map(i => i % SIM.W), ys = r0.tiles.map(i => Math.floor(i / SIM.W));
  const ix = Math.min(...xs), iy = Math.min(...ys), ax = Math.max(...xs), ay = Math.max(...ys);
  // härden (2 × 2 rutor) i rummets nedre högra hörn och bädden i det övre vänstra, så att den minsta golvrutan är fri
  (s.stationer ??= []).push({ id: 9e5, k: 'harden', x: ax - 1, y: ay - 1, kvar: 0, inne: 1 });
  s.stationer.push({ id: 9e5 + 1, k: 'halmbadd', x: ix, y: iy + 1, kvar: 0, inne: 1, ag: a.id } as SIM.Station); SIM.touch(s);
  const nyckel = SIM.rumNyckel(r0), min = +nyckel, b = SIM.bitAt(s, min % SIM.W, Math.floor(min / SIM.W));
  if (!b || b.k !== 'golv') return { ok: false, text: 'ingen golvruta på nyckeln' };
  SIM.bytMaterial(b, b.m); SIM.touch(s); // golvet läggs om: rutan är inte färdig, och rummets färdiga rutor saknar den
  const r1 = husRum(s, h)[0];
  if (!r1 || r1.tiles.includes(min) || SIM.rumNyckel(r1) !== nyckel) return { ok: false, text: 'nyckelrutan läggs inte om' };
  const fl = nyttRumFor(s, h).find(f => f.oppnas.length);
  if (!fl) return { ok: false, text: 'ingen flygel föreslås' };
  const nyck = Object.keys(fl.rumNy ?? {});
  SIM.byggUt(s, fl, a, true); h.rumNy = { ...h.rumNy, ...fl.rumNy }; byggKlart(s, h); byggKlart(s, h);
  const gamla = SIM.gridOf(s).rooms.find(r => r.hus === h.id && SIM.rumNyckel(r) === nyckel), fn = gamla ? SIM.rumFnId(s, gamla) : 'inget rum';
  const klart = !h.ut && !SIM.bitsOf(s).some(q => q.hus === h.id && q.b < 1);
  return { ok: klart && nyck.includes(nyckel) && fn === 'kok' && !h.rumNy, text: `flygelns nyckel ${nyck.join(', ')}, rummets ${nyckel}; ${klart ? 'allt byggt' : 'inte klart'}, rummet ${fn}` };
}

SCENARIER.omkringgolv = {
  text: 'Steg 16.3.30: ett hus byggt runt något kan få ett bättre golv. Ett torkhus byggs runt en torkställning (omkringA) och har då färre rutor inne än husreglerna (HUS.minSida) kräver av ett nytt hus. Byn kan lerklining och har lera. Byggplanens förbättringar (planForbattra) ger torkhuset ett lergolv, för husreglerna prövas bara för det som ändrar husets form (ett nytt hus, en utbyggnad), inte för ett nytt golv i ett färdigt hus',
  kor: () => {
    const s = SIM.createState(6, START);
    s.stationer = (s.stationer ?? []).filter(q => q.k !== 'vagn'); // grundarnas vagn står inte där torkhuset prövas
    klockan(s); byggare(s);
    SIM.planBuild(s); byggKlart(s);
    const hu = housesOf(s)[0];
    (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'tork', x: hu.x + hu.w + 6, y: hu.y, kvar: 0 } as SIM.Station);
    SIM.touch(s);
    s.byggBehov = undefined; s.ruttet = 10; s.byggSok = undefined;
    SIM.planBuild(s);
    const t = housesOf(s).find(h => h.fn === 'torkhus');
    if (!t) return [['ett torkhus byggs runt torkställningen', false]];
    byggKlart(s, t);
    const iw = t.w - 2, ih = t.h - 2, smalt = Math.min(iw, ih) < SIM.HUS.minSida;
    // byn kan lerklining och har lera
    for (const q of vuxna(s)) q.tek = { ...q.tek, lerklining: 1 };
    SIM.setAmount(s, 'lera', 40);
    const golvT = () => bitsOf(s).filter(b => b.hus === t.id && b.k === 'golv');
    const forslag = SIM.BYGGATGARDER.battreGolv.foresla(s, { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov, () => true).filter(f => f.hus?.id === t.id);
    // förbättringarna görs en i taget tills torkhuset fått ett lergolv eller inget mer finns att göra
    let lergolv = false, val = 0;
    for (; val < 80 && !lergolv; val++) {
      const at = SIM.planForbattra(s);
      if (!at) break;
      lergolv = golvT().some(b => b.m === 'lergolv');
    }
    return [
      [`ett torkhus byggs runt torkställningen med ${iw}×${ih} rutor inne, färre än husreglerna kräver (minst ${SIM.HUS.minSida} på varje sida)`, smalt],
      [`byggplanen föreslår ett lergolv i torkhuset (${forslag.map(f => f.ritning[0].m).join(', ') || 'inget'})`, forslag.some(f => f.ritning[0].m === 'lergolv')],
      [`förbättringarna ger torkhuset ett lergolv (efter ${val} val: ${lergolv ? 'ja' : 'nej'})`, lergolv],
    ];
  },
};

SCENARIER.lhuskrona = {
  text: 'Steg 16.3.32: trädkronorna och stubbarna räknas över husets rektanglar. Ett L-hus byggs där bara ett L-format område går att bygga på. Ett vuxet träd under L:ets tomma hörn, långt från båda rektanglarna, vars krona bara når in i det tomma hörnet, står kvar när huset är klart (kronaOver, husKlart). Ett träd i det tomma hörnet vars krona når in över en av rektanglarna fälls först: huset blir inte klart förrän det är borta. En stubbe på en ruta i huset som inte är byggd står i vägen för huset och ärver husets brist; en stubbe i L:ets tomma hörn, inom den yttre rektangeln men utanför husets rutor, står inte i vägen för huset (stubbBrist, steg 16.3.171)',
  kor: () => {
    // under det tomma hörnet: raden under den yttre rektangeln, i en kolumn där ingen rektangel når ner, minst två rutor från båda
    // rektanglarna (utanför ramen runt dem)
    const avst = (reks: SIM.Rek[], x: number, y: number) => Math.min(...reks.map(r => Math.max(r.x - x, x - (r.x + r.w - 1), r.y - y, y - (r.y + r.h - 1), 0)));
    const yttreAv = (reks: SIM.Rek[]) => { const x = Math.min(...reks.map(q => q.x)), y = Math.min(...reks.map(q => q.y)); return { x, y, w: Math.max(...reks.map(q => q.x + q.w)) - x, h: Math.max(...reks.map(q => q.y + q.h)) - y }; };
    const langtUnder = (reks: SIM.Rek[]) => { const y = yttreAv(reks); for (let x = y.x; x < y.x + y.w; x++) if (avst(reks, x, y.y + y.h) >= 2) return { x, y: y.y + y.h }; return undefined; };
    // ett L-hus nära elden där bara L:ets rutor går att bygga på: formerna för familjer av olika storlek, också speglade, tills
    // en har ett tomt hörn nedåt som är brett nog
    let lh: SIM.Hus | undefined, ls: SIM.State | undefined;
    for (let barn = 0; barn <= 3 && !lh; barn++) {
      const o = parMedBarn(barn, true), h0 = SIM.planeraHus(o.s, 'familjehus', { v: 1, plats: o.n, ag: o.a.id });
      if (!h0) continue;
      const rum = SIM.BYGGNADER.familjehus.rum!(o.s, { v: 1, plats: o.n, ag: o.a.id }, o.n);
      const mat = (k: string) => SIM.bitsOf(o.s).find(q => q.hus === h0.id && q.k === k)?.m ?? '';
      const e0 = SIM.eldPlats(parMedBarn(barn, true).s);
      for (const L of SIM.husFormer(rum, mat('vagg'), mat('golv')).filter(f => arL(f.form))) for (const fy of [false, true]) for (const fx of [false, true]) {
        if (lh) break;
        const y0 = yttreAv(L.form), form = L.form.map(q => ({ x: fx ? y0.w - q.x - q.w : q.x, y: fy ? y0.h - q.y - q.h : q.y, w: q.w, h: q.h }));
        if (!langtUnder(form)) continue;
        for (let r = 4; r < 16 && !lh; r++) for (let dy = -r; dy <= r && !lh; dy++) for (let dx = -r; dx <= r && !lh; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const px = e0.x + dx, py = e0.y + dy, reks = form.map(q => ({ x: q.x + px, y: q.y + py, w: q.w, h: q.h }));
          const i = (x: number, y: number) => reks.some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
          const f = parMedBarn(barn, true);
          const q = SIM.planeraHus(f.s, 'familjehus', { v: 1, plats: f.n, ag: f.a.id }, t => i(t % SIM.W, Math.floor(t / SIM.W)));
          if (q && arL(q.rek) && langtUnder(q.rek)) { lh = q; ls = f.s; }
        }
      }
    }
    if (!lh || !ls) return [['ett L-hus med ett tomt hörn nedåt byggs där bara ett L går att bygga på', false]];
    const s = ls, h = lh, g = SIM.groundOf(s), y1 = h.y + h.h;
    const lu = langtUnder(h.rek)!, langt = lu.y * SIM.W + lu.x;
    let nara: number | undefined;
    // i det tomma hörnet direkt under en rektangel: kronan når in över den
    for (let y = h.y; y < y1 && nara === undefined; y++) for (let x = h.x; x < h.x + h.w && nara === undefined; x++) if (!SIM.iHusRek(h, x, y) && SIM.iHusRek(h, x, y - 1)) nara = y * SIM.W + x;
    if (nara === undefined || !SIM.inMap(lu.x, lu.y)) return [[`ett L-hus med plats för ett träd under det tomma hörnet (${JSON.stringify(h.rek)})`, false]];
    // träden runt huset är borta (som när huset byggs), och två vuxna träd ställs
    for (let y = h.y - 1; y <= y1 + 4; y++) for (let x = h.x - 1; x <= h.x + h.w; x++) if (SIM.inMap(x, y)) g.trees[y * SIM.W + x] = 0;
    const tradPa = (i: number) => { g.trees[i] = 1; if (g.alder) g.alder[i] = 0; };
    tradPa(langt); tradPa(nara);
    const krona = SIM.kronaOver(s, h);
    // huset byggs färdigt utan att träden fälls: alla bitar byggda
    const bs = bitsOf(s).filter(b => b.hus === h.id), p = living(s)[0];
    for (const b of bs) { b.mat = SIM.MATERIAL[b.m]?.n ?? 0; b.b = 1; }
    SIM.touch(s);
    SIM.husKlart(s, h, p);
    const klarMedNara = h.klar !== undefined;
    g.trees[nara] = 0; // trädet över huset fälls
    SIM.husKlart(s, h, p);
    const klar = h.klar !== undefined, star = g.trees[langt] >= 1, rojs = SIM.skaRojas(s).includes(langt);
    // en stubbe på en av husets rutor där biten inte är byggd: den står i vägen för huset (steg 16.3.171)
    const ruta = SIM.husRutor(h)[0], rb = SIM.bitAt(s, ruta % SIM.W, Math.floor(ruta / SIM.W))!;
    rb.b = 0; SIM.touch(s); SIM.gridOf(s);
    s.stubbar = [{ x: ruta % SIM.W, y: Math.floor(ruta / SIM.W), t: s.now, v: 1 }];
    const brist = SIM.stubbBrist(s);
    // en stubbe i det tomma hörnet, inom den yttre rektangeln men utanför husets rutor
    s.stubbar = [{ x: nara % SIM.W, y: Math.floor(nara / SIM.W), t: s.now, v: 1 }];
    const hornBrist = SIM.stubbBrist(s), iYttre = nara % SIM.W >= h.x && nara % SIM.W < h.x + h.w && Math.floor(nara / SIM.W) >= h.y && Math.floor(nara / SIM.W) < y1;
    const xy = (i: number) => `${i % SIM.W},${Math.floor(i / SIM.W)}`;
    return [
      [`ett L-hus (${JSON.stringify(h.rek)})`, arL(h.rek)],
      [`trädet under det tomma hörnet (${xy(langt)}) når inte över huset, trädet i hörnet under en rektangel (${xy(nara)}) gör det (${krona.map(xy).join(' ') || 'inga'})`, !krona.includes(langt) && krona.includes(nara)],
      [`huset blir inte klart medan trädet över det står (${klarMedNara ? 'klart' : 'inte klart'})`, !klarMedNara],
      [`huset blir klart när det är fällt, och trädet under det tomma hörnet står kvar och ska inte röjas (${klar ? 'klart' : 'inte klart'}, ${star ? 'står' : 'borta'}, ${rojs ? 'röjs' : 'röjs inte'})`, klar && star && !rojs],
      [`en stubbe på en obyggd ruta i huset ärver husets brist (${brist.toFixed(4)}, väntat 1)`, brist === 1],
      [`en stubbe i L:ets tomma hörn (${xy(nara)}, i den yttre rektangeln: ${iYttre ? 'ja' : 'nej'}) står inte i vägen för huset (${hornBrist.toFixed(4)})`, iYttre && hornBrist === 0],
    ];
  },
};

SCENARIER.uppdragvantat = {
  text: 'Steg 16.3.37: en färd till ett uppdrag räknar med de färder som redan är på väg dit, som gruvfärden gör. Värdet av ett uppdrag eller en ruin minskas med det färderna på väg till samma uppdrag väntas ta (vant på färden). En stor by med många lediga vuxna skickar en färd mot ett utlyst uppdrag hos grannen och mot en liten ruin, och medan den är på väg skickar byn ingen till dit; en ruin med mer än en färd bär är fortfarande värd en färd till',
  kor: () => {
    const s = utanFarder(SIM.cloneState(testBy(3))), vl = s.varld!;
    const r = vl.rader!.find(x => SIM.lever(vl, x) && x.nr !== vl.huvud && SIM.BYSORTER[x.sort].ledare && SIM.radGrannar(vl, x).filter(g => g.nr !== vl.huvud && SIM.BYSORTER[g.sort].folk).length >= 2);
    if (!r) return [['en by med två grannbyar', false]];
    const [d, m] = SIM.radGrannar(vl, r).filter(g => g.nr !== vl.huvud && SIM.BYSORTER[g.sort].folk);
    r.tal.folk = 20; r.tal.styrka = 20; // många lediga vuxna: kanSkicka hindrar inte en andra färd
    const ut = (c: SIM.ByCtx, id: (f: SIM.RadFard) => boolean) => { const n0 = vl.nastaFard ?? 0; SIM.BYHANDLINGAR.uppdrag.gor(c); return (vl.farder ?? []).filter(x => x.id > n0 && x.fran === r.nr && id(x)); };
    // ett utlyst uppdrag hos grannen m
    const u = SIM.utlys(vl, 'hjalp', SIM.byPlats(vl, m.nr)!.nr, { k: 'styre', rad: m.nr }, { silver: 300 }, s.now)!;
    const cu = SIM.byCtx(s, vl, r, m, s.now), pu1 = SIM.BYHANDLINGAR.uppdrag.poang(cu);
    const fu = ut(cu, x => x.uppdrag === u.id), pu2 = SIM.BYHANDLINGAR.uppdrag.poang(cu), fu2 = ut(cu, x => x.uppdrag === u.id);
    // en liten ruin efter grannen d: mindre än en färd bär (BYHANDLING.last)
    SIM.undergang(s, vl, d, s.now);
    const rnr = SIM.byPlats(vl, d.nr)!.nr, ruin = SIM.ruinRad(vl, rnr)!;
    const silver = (v: number) => { ruin.kvar = { silver: Math.max(1, Math.floor(v / SIM.grundvarde('silver'))) }; ruin.kvarT = s.now; };
    silver(SIM.BYHANDLING.last * 0.75);
    const cr = SIM.byCtx(s, vl, r, ruin, s.now), pr1 = SIM.BYHANDLINGAR.uppdrag.poang(cr);
    const fr = ut(cr, x => x.uppdrag === SIM.fyndId(rnr)), pr2 = SIM.BYHANDLINGAR.uppdrag.poang(cr), fr2 = ut(cr, x => x.uppdrag === SIM.fyndId(rnr));
    // en stor ruin: mer än två färder bär, så en färd till är värd resan medan den första är ute
    silver(SIM.BYHANDLING.last * 3);
    const pr3 = SIM.BYHANDLINGAR.uppdrag.poang(cr);
    return [
      [`${r.namn} skickar en färd mot uppdraget hos ${m.namn} (poängen ${pu1.toFixed(2)}, ${fu.length} färd, väntar ${fu[0]?.vant ?? 0})`, pu1 > 0 && fu.length === 1 && (fu[0].vant ?? 0) > 0],
      [`medan den är på väg skickar byn ingen till dit (poängen ${pu2.toFixed(2)}, ${fu2.length} färder till)`, pu2 <= 0 && fu2.length === 0],
      [`${r.namn} skickar en färd mot den lilla ruinen efter ${d.namn} (poängen ${pr1.toFixed(2)}, ${fr.length} färd, väntar ${fr[0]?.vant ?? 0})`, pr1 > 0 && fr.length === 1 && (fr[0].vant ?? 0) > 0],
      [`medan den är på väg skickar byn ingen till dit (poängen ${pr2.toFixed(2)}, ${fr2.length} färder till)`, pr2 <= 0 && fr2.length === 0],
      [`en ruin med mer än en färd bär är värd en färd till medan den första är ute (poängen ${pr3.toFixed(2)})`, pr3 > 0],
    ];
  },
};

SCENARIER.remsor = {
  text: 'Steg 16.3.40: remsorna får sitt förrådsmål när någon kan kniven, inte när någon kommit en bit på väg mot den. Med kniven på 0,3 hos alla och ingen som kan den är remsans mål 0; när en kan kniven vill byn ha en remsa per invånare, och förrådet räknar då med dem. Steg 16.3.163: remsorna skärs i ett recept av ett skinn eller ett lintyg, det man har mest av, och en by med lintyg men utan skinn skär remsor av lintyget',
  kor: () => {
    const s = SIM.cloneState(testBy(3)), folk = living(s);
    const st = SIM.styreAv(s); if (st.pabud) st.pabud.lager_remsa = 0; // inget påbud om lagret: målet är remsans eget
    s.projektSaknar = undefined;
    for (const p of folk) (p.tek ??= {}).kniv = 0.3;
    const pa = SIM.MATERIALMAL.remsa.min(s), bPa = SIM.materialBuffert(s, 'remsa'), nKan = folk.filter(p => SIM.knows(p, 'kniv')).length;
    folk[0].tek!.kniv = 1;
    const kan = SIM.MATERIALMAL.remsa.min(s), bKan = SIM.materialBuffert(s, 'remsa');
    // steg 16.3.163: remsorna skärs i ett recept av ett skinn eller ett lintyg, det man har mest av. En by med lintyg men utan
    // skinn, där alla kan kniven, skär remsor av lintyget när den går
    const l = SIM.cloneState(testBy(3)), lf = living(l), lst = SIM.styreAv(l); if (lst.pabud) lst.pabud.lager_remsa = 0;
    for (const p of lf) (p.tek ??= {}).kniv = 1;
    SIM.setAmount(l, 'skinn', 0); SIM.setAmount(l, 'lintyg', 6); SIM.setAmount(l, 'remsa', 0); tandOchFlinta(l); SIM.touch(l);
    const lv = vuxna(l)[0]!, proj = SIM.PROJEKT.skara_remsor!, avLin = proj.recept!(l, lv, { kyla: false, gras: 0 })?.av;
    const handlingar = Object.keys(SIM.TILLVERKA).filter(k => SIM.TILLVERKA[k]!.ger === 'remsa');
    // med både skinn och lintyg tas det man har mest av
    const b = SIM.cloneState(l); SIM.setAmount(b, 'skinn', 9); SIM.touch(b);
    const avSkinn = proj.recept!(b, vuxna(b)[0]!, { kyla: false, gras: 0 })?.av;
    let skar = 0, skinnNar = 0;
    const tid = korTills(l, () => SIM.amountOf(l, 'remsa') >= 2, 3 * SIM.DAY / 1000, () => { for (const p of living(l)) if (p.task?.act === 'skara_remsor') { skar++; skinnNar = Math.max(skinnNar, SIM.amountOf(l, 'skinn')); } });
    const remsor = SIM.amountOf(l, 'remsa'), lin = SIM.amountOf(l, 'lintyg');
    // kostnaden i valet av projekt läser eller som värdet: ett skinn och arbetet, som när receptet var av skinn
    const kostnad = proj.kostnad(l), fore = SIM.receptKostnad({ av: { skinn: 1 }, min: SIM.RECEPT.remsa.min });
    return [
      [`ingen kan kniven, alla har kommit 0,3 på väg: remsans mål ${pa} (förrådet vill ha ${bPa}; ${nKan} kan kniven)`, pa === 0 && bPa === 0 && nKan === 0],
      [`när en kan kniven vill byn ha en remsa per invånare: ${kan} av ${folk.length} (förrådet vill ha ${bKan})`, kan === folk.length && bKan >= folk.length],
      [`remsorna har ett recept och en handling (${handlingar.join(', ')}): av ett skinn eller ett lintyg (${JSON.stringify(SIM.RECEPT.remsa.eller)})`, handlingar.length === 1 && !('remsa_lin' in SIM.RECEPT)],
      [`utan skinn och med lintyg skärs remsorna av lintyget (${JSON.stringify(avLin)}); med 9 skinn och 6 lintyg av skinnet (${JSON.stringify(avSkinn)})`, avLin?.lintyg === 1 && !avLin.skinn && avSkinn?.skinn === 1 && !avSkinn.lintyg],
      [`byn utan skinn skär remsor av lintyget när den går: ${remsor} remsor efter ${(tid / 3600).toFixed(1)} timmar, lintyget ${6} -> ${lin}, skinn när de skar ${skinnNar}`, skar > 0 && remsor >= 2 && lin < 6 && skinnNar === 0],
      [`projektets kostnad är ett skinn och arbetet, som förut: ${kostnad.toFixed(3)} (ett skinn och ${SIM.RECEPT.remsa.min} minuter ${fore.toFixed(3)})`, Math.abs(kostnad - fore) < 1e-9 && fore > SIM.PROJEKT_TAL.minKostnad],
    ];
  },
};

SCENARIER.vadby = {
  text: 'Steg 16.3.45: en annan by på floden är inget gratis vadställe. Målets kostnad (malKostnad, stranden utan vadet) gäller bara där vägen slutar. En by på en flodruta ligger mellan två rutor nära den, där vägen genom byn vore billigare än vägen runt om byn inte kostade vadet. När båda är mål kostar vägen till den bortre lika mycket som vägen dit ensam, och den går inte genom byn utan vad',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!, v = SIM.varldMark(s)!, w = v.w, k = SIM.kostnader(vl, v, 'fots');
    const ok = (i: number) => !v.flod[i] && isFinite(k[i]);
    const vag = (a: number, b: number) => SIM.billigasteVag(vl, v, a, b, 'fots')?.kostnad ?? Infinity;
    let fynd: { m: number; a: number; b: number; ensam: number; via: number } | undefined;
    for (const p of vl.platser ?? []) {
      const m = p.y * w + p.x;
      if (fynd || p.k !== 'by' || !v.flod[m] || !(SIM.malKostnad(vl, v, m, 'fots') < k[m])) continue;
      const nara: number[] = [];
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = p.x + dx, y = p.y + dy; if (x >= 0 && y >= 0 && x < w && y < v.h && ok(y * w + x)) nara.push(y * w + x); }
      for (const a of nara) for (const b of nara) {
        if (fynd || a >= b) continue;
        const ensam = vag(a, b), via = vag(a, m) + vag(m, b); // via: genom byn, som om den inte kostade vadet att gå igenom
        if (via < ensam - 0.1) fynd = { m, a, b, ensam, via };
      }
    }
    if (!fynd) return [['en by på en flodruta där vägen genom den vore billigare utan vadet', false]];
    const { m, a, b, ensam, via } = fynd;
    const bada = SIM.narmasteMal(vl, v, a, new Set([m, b]), 2, 'fots').find(x => x.till === b);
    return [
      [`byn på floden kostar ${SIM.malKostnad(vl, v, m, 'fots').toFixed(2)} som mål och ${k[m].toFixed(2)} att gå igenom; genom den utan vad vore vägen ${via.toFixed(2)}, mot ${ensam.toFixed(2)}`, via < ensam],
      [`med båda som mål kostar vägen till den bortre ${bada?.kostnad.toFixed(2)}, som vägen dit ensam (${ensam.toFixed(2)})`, !!bada && Math.abs(bada.kostnad - ensam) < 1e-3],
      [`vägen går inte genom byn utan att vada (${bada?.rutor.includes(m) ? 'genom byn' : 'runt byn'})`, !!bada && (!bada.rutor.includes(m) || bada.kostnad >= ensam - 1e-3)],
    ];
  },
};

SCENARIER.forbattravantar = {
  text: 'Steg 16.3.53: ett behov som inte går att bygga nu hindrar inte förbättringarna. En by med ett torkhus som saknar plats (spärren satt i byggSok, som när valj inte hittat en plats) och ett rum där folk sover, som kan Lerklining och har lera, planerar klining inom ett dygn (ett år i spelet); utan spärren vägs torkhuset mot kliningen med samma poäng (steg 16.3.174), och det som är värt mest planeras',
  kor: () => {
    const s = SIM.createState(6, START);
    s.stationer = (s.stationer ?? []).filter(q => q.k !== 'vagn'); // grundarnas vagn står inte där torkhuset prövas
    klockan(s); byggare(s);
    SIM.planBuild(s); byggKlart(s);
    const hu = housesOf(s)[0];
    (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'tork', x: hu.x + hu.w + 6, y: hu.y, kvar: 0 } as SIM.Station);
    SIM.touch(s);
    SIM.setAmount(s, 'lera', 40);
    for (const q of vuxna(s)) q.tek = { ...q.tek, lerklining: 1 };
    s.byggBehov = undefined; s.ruttet = 10; s.byggSok = undefined;
    const sover = SIM.gridOf(s).rooms.some(r => SIM.husById(s, r.hus)?.klar && SIM.rumInfo(s, r).folk > 0);
    const tork = SIM.byggbehov(s).some(b => b.fn === 'torkhus' && b.a.ag === undefined);
    // byns behov väntar på en plats: spärren sätts som planBuild sätter den när valj inte hittar en plats (utom för torkhuset i kontrollen)
    const sparr = (b: SIM.State, utom?: string) => { const sok = SIM.byggSok(b); for (const u of SIM.byggbehov(b)) if (u.a.ag === undefined && u.a.tro === undefined && u.fn !== utom && b.now >= (sok[`${u.fn}:-1`] ?? 0)) sok[`${u.fn}:-1`] = b.now + 2 * SIM.DAY; };
    const utan = SIM.cloneState(s);
    // med spärren: byn klinar medan torkhuset väntar
    sparr(s);
    const fore = s.stat?.klinaPlan ?? 0;
    let h = 0;
    for (; h < 24 && (s.stat?.klinaPlan ?? 0) === fore; h++) kor(s, 1, b => sparr(b));
    const klinar = (s.stat?.klinaPlan ?? 0) > fore, torkMed = housesOf(s).some(q => q.fn === 'torkhus');
    // utan spärren för torkhuset: i samma planering tas torkhuset först
    sparr(utan, 'torkhus');
    const foreU = utan.stat?.klinaPlan ?? 0;
    // byns behov och förbättringarna vägs med samma poäng (steg 16.3.174): behovets vikt gånger värdet per kostnad
    const okU = SIM.byggbart(utan).okAt, tbU = SIM.byggbehov(utan).find(b => b.fn === 'torkhus' && b.a.ag === undefined), tv = tbU && SIM.valjPoang(utan, tbU, okU);
    const pTork = tbU && tv ? tbU.sc * tv.sc : 0, pForb = SIM.valjPoang(utan, { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 1 }, okU)?.sc ?? 0;
    SIM.planBuild(utan);
    const torkU = housesOf(utan).some(q => q.fn === 'torkhus'), klinU = (utan.stat?.klinaPlan ?? 0) > foreU;
    return [
      [`byn vill ha ett torkhus (${tork ? 'ja' : 'nej'}) och folk sover i ett färdigt rum (${sover ? 'ja' : 'nej'})`, tork && sover],
      [`med spärren på torkhuset planeras klining inom ett dygn (${klinar ? `efter ${h} timmar` : 'nej'}), och inget torkhus (${torkMed ? 'ja' : 'nej'})`, klinar && !torkMed],
      [`utan spärren vägs torkhuset (poäng ${pTork.toFixed(3)}) mot kliningen (${pForb.toFixed(3)}), och det som är värt mest planeras: torkhuset ${torkU ? 'ja' : 'nej'}, klining ${klinU ? 'ja' : 'nej'}`, pTork > 0 && pForb > 0 && (pTork > pForb ? torkU && !klinU : klinU && !torkU)],
    ];
  },
};

SCENARIER.naverfackla = {
  text: 'Steg 16.3.54: nävern täljs när den behövs. En by med ved, en kniv, grenar och torrt hö men ingen näver, där facklan saknas, täljer näver ur en ved (handlingen talja, projektet naver) och gör en fackla inom en natt (kl. 17 till 9, ett år i spelet är ett dygn)',
  kor: () => {
    const s = SIM.createState(2, START); klockan(s, 17); tandEld(s, 40);
    for (const q of living(s)) q.tek = { ...q.tek, fackla: 1 };
    for (const [k, n] of Object.entries({ grenar: 40, ved: 60, torrgras: 20, naver: 0 })) SIM.setAmount(s, k, n);
    s.ting = (s.ting ?? []).filter(t => t.k !== 'fackla');
    if (SIM.nTools(s, 'kniv') < 1) SIM.addTool(s, 'kniv', vuxna(s)[0]);
    const fore = s.stat?.facklorGjorda ?? 0;
    let h = 0;
    for (; h < 16 && (s.stat?.facklorGjorda ?? 0) === fore; h++) kor(s, 1);
    const gjorda = (s.stat?.facklorGjorda ?? 0) - fore;
    return [
      [`byn har en kniv (${SIM.nTools(s, 'kniv')}) och ingen näver från början`, SIM.nTools(s, 'kniv') >= 1],
      [`någon täljer näver ur en ved i arbetet talja (${s.stat?.naverTaljd ?? 0} näver täljda, ${SIM.RECEPT.naver.ger} ur en ved)`, (s.stat?.naverTaljd ?? 0) >= SIM.RECEPT.naver.ger!],
      [`en fackla görs inom en natt (${gjorda ? `efter ${h} timmar` : 'nej'})`, gjorda >= 1],
    ];
  },
};

SCENARIER.facklatek = {
  text: 'Steg 16.3.55: man kommer på facklan också när nävern inte ligger i förrådet. Nävern räknas som något byn har när det finns ved och någon har en kniv eller yxa (NARA.naver, som harSak läser). En testby med ved, grenar och en yxa men ingen kniv och ingen näver, där ingen kan facklan: den vuxne som gör hantverk kommer på facklan genom arbetet (inom 200 arbetstimmar), men inte i samma by utan yxan, och när byn går ett dygn (ett år i spelet) kommer tankarna på facklan framåt medan ingen näver ligger i förrådet',
  kor: () => {
    const { HOUR_S } = SIM;
    const s = testBy(5); klockan(s, 8);
    for (const q of living(s)) { const t = { ...q.tek }; delete t.fackla; q.tek = t; }
    for (const [k, n] of Object.entries({ grenar: 40, ved: 200, naver: 0 })) SIM.setAmount(s, k, n);
    s.ting = (s.ting ?? []).filter(t => !SIM.iSlag(t.k, 'kniv') && t.k !== 'fackla');
    if (SIM.nTools(s, 'yxa') < 1) SIM.addTool(s, 'yxa', vuxna(s)[0]);
    const t = SIM.TEK.fackla, yxor = SIM.nTools(s, 'yxa'), knivar = SIM.nTools(s, 'kniv'), naver = SIM.amountOf(s, 'naver'), harNu = SIM.harSak(s, 'naver'), matNu = SIM.hasMaterial(s, t);
    // samma by utan yxan: ingen kan tälja näver, så den räknas inte och tankarna står still
    const u = SIM.cloneState(s); u.ting = (u.ting ?? []).filter(q => !SIM.iSlag(q.k, 'yxa'));
    const pu = vuxna(u)[0], utanYxa = !SIM.harSak(u, 'naver');
    for (let i = 0; i < 10; i++) SIM.thinkWhileWorking(u, pu, 'hantverk', HOUR_S);
    const tanktUtan = pu.tek?.fackla ?? 0;
    // den vuxne som gör hantverk i byn med yxan
    const k = SIM.cloneState(s), p = vuxna(k)[0];
    let tim = 0;
    while (!SIM.knows(p, 'fackla') && tim < 200) { SIM.thinkWhileWorking(k, p, 'hantverk', HOUR_S); tim++; }
    const kom = SIM.knows(p, 'fackla');
    // byn går ett dygn: tankarna på facklan under timmar då ingen näver låg i förrådet
    const tankt = () => living(s).reduce((a, q) => a + (q.tek?.fackla ?? 0), 0);
    let utan = 0;
    for (let h = 0; h < 24; h++) { const fore = tankt(), tom = SIM.amountOf(s, 'naver') === 0; kor(s, 1); if (tom && SIM.amountOf(s, 'naver') === 0) utan += Math.max(0, tankt() - fore); }
    return [
      [`byn har en yxa (${yxor}), ingen kniv (${knivar}) och ingen näver i förrådet (${naver}) från början`, yxor >= 1 && knivar === 0 && naver === 0],
      [`nävern räknas som något byn har (${harNu ? 'ja' : 'nej'}), så materialet för facklan finns (${matNu ? 'ja' : 'nej'})`, harNu && matNu],
      [`den som gör hantverk kommer på facklan (${kom ? `efter ${tim} arbetstimmar` : 'nej'})`, kom],
      [`utan yxan räknas nävern inte (${utanYxa ? 'ja' : 'nej'}) och tankarna står still efter 10 timmars hantverk (${tanktUtan.toFixed(2)})`, utanYxa && tanktUtan === 0],
      [`när byn går ett dygn kommer tankarna på facklan framåt i timmar utan näver i förrådet (${utan.toFixed(2)})`, utan > 0],
    ];
  },
};

SCENARIER.viltslakt = {
  text: 'Steg 16.3.59: mat som blir mer när den förädlas äts inte som den är när byn kan förädla den. Poängen för en stack mat (matPoang i lager.ts) dras av med värdet av det slakten ger utöver maten (bitarPerPortion gånger grundvärdet, i samlandets portioner). En hungrig vuxen i en by med en slaktbänk, en kniv, två fällda vilt och fisk i förrådet äter fisken, och viltet slaktas inom ett halvt dygn (ett halvår i spelet). Samma by utan slaktbänk och kniv drar inget av, och den som svälter äter viltet när inget annat finns',
  kor: () => {
    const s = testBy(10); klockan(s, 10); tandEld(s, 40);
    const [p] = vuxna(s);
    slakteri(s, p);
    setMat(s, {}); setMat(s, { vilt: 2, fisk: 10 }); SIM.setAmount(s, 'ved', 200); // all mat är byns
    p.hunger = SIM.KROPP.hungrig * 0.35; // hungrig: utan förädlingen tar hen det som ruttnar först, viltet som ligger ute
    const ai = SIM.ageIndex(s), bit = SIM.bitarPerPortion(s, 'vilt', ai);
    // samma by utan slaktbänk och kniv: inget att förädla, viltet äts som det är
    const u = SIM.cloneState(s); u.stationer = (u.stationer ?? []).filter(x => x.k !== 'slaktbank'); u.ting = (u.ting ?? []).filter(x => !SIM.iSlag(x.k, 'kniv'));
    const utanBit = SIM.bitarPerPortion(u, 'vilt', ai);
    // den som svälter i en by där bara viltet finns
    const v = SIM.cloneState(s), pv = vuxna(v)[0]; setMat(v, { vilt: 2 }); pv.hunger = 0;
    const svalt = SIM.forstaMat(v, pv);
    const forst = SIM.forstaMat(s, p), mayVilt = SIM.mayTake(s, p, 'vilt');
    const at = SIM.takeFood(s, 1, p).per;
    const fore = s.stat?.slaktat ?? 0;
    let h = 0;
    for (; h < 12 && (s.stat?.slaktat ?? 0) === fore; h++) kor(s, 1);
    const slaktat = (s.stat?.slaktat ?? 0) - fore;
    return [
      [`byn kan slakta viltet, och det ger något utöver maten (${JSON.stringify(bit)})`, Object.keys(bit).length > 0],
      [`utan slaktbänk och kniv ger viltet inget utöver maten (${JSON.stringify(utanBit)})`, Object.keys(utanBit).length === 0],
      [`den hungrige får äta båda (vilt ${SIM.mayTake(s, p, 'vilt')}, fisk ${SIM.mayTake(s, p, 'fisk')} före måltiden)`, mayVilt >= 1],
      [`den hungrige väljer fisken före viltet (${forst})`, forst === 'fisk'],
      [`och äter fisken, inte viltet (${JSON.stringify(at)})`, (at.fisk ?? 0) > 0 && !(at.vilt ?? 0)],
      [`viltet slaktas inom ett halvt dygn (${slaktat ? `efter ${h} timmar, ${slaktat} vilt` : 'nej'})`, slaktat > 0],
      [`den som svälter äter viltet när inget annat finns (${svalt})`, svalt === 'vilt'],
    ];
  },
};

// Rumstyperna får sin storlek (steg 16.3.81): ett familjehus för plats sovplatser där paret sover, med stationerna k i ena änden
// (2 kolumner eller rader in från kortsidan), och byggplanens förslag Nytt rum: alla och de som kontrollen av ritningen godtar
function rumMedKok(plats: number, k: string[]) {
  const { s, a } = parMedBarn(0, true), h = familjensHus(s, a, plats), lang = h.w >= h.h;
  const ix = lang ? h.x + h.w - 3 : h.x + 1, iy = lang ? h.y + 1 : h.y + h.h - 3; // ändens översta vänstra golvruta
  let o = 0;
  for (const [n, kk] of k.entries()) {
    const { w: sw, h: sh } = SIM.storlekAv({ k: kk, x: 0, y: 0 } as never);
    (s.stationer ??= []).push({ id: 9e5 + n, k: kk, x: lang ? ix : ix + o, y: lang ? iy + o : iy, kvar: 0, inne: 1 });
    o += lang ? sh : sw;
  }
  SIM.touch(s);
  // köket i ett förslag: rummets rutor på samma sida av mellanväggen som kökets nyckelruta (rumNy)
  const kokRutor = (f: { ritning: { x: number; y: number }[]; rumNy?: Record<string, string> }) => {
    const nyckel = Object.entries(f.rumNy ?? {}).find(([, fn]) => fn === 'kok')?.[0];
    if (nyckel === undefined) return undefined;
    const r = husRum(s, h)[0], lodratt = f.ritning.every(q => q.x === f.ritning[0].x), linje = lodratt ? f.ritning[0].x : f.ritning[0].y;
    const sida = (i: number) => Math.sign((lodratt ? i % SIM.W : Math.floor(i / SIM.W)) - linje);
    return r.tiles.filter(i => sida(i) === sida(+nyckel)).length;
  };
  const vaggar = (fs: ReturnType<typeof nyttRumFor>) => fs.filter(f => !f.oppnas.length).map(kokRutor).filter((n): n is number => n !== undefined);
  return { s, h, alla: vaggar(nyttRumFor(s, h)), godkanda: vaggar(SIM.godkandaForslag(s, 'nyttRum', forbB, () => true).filter(f => f.hus === h)), folk: SIM.rumInfo(s, husRum(s, h)[0]).folk };
}
SCENARIER.rumsstorlek = {
  text: 'Steg 16.3.81: rumstyperna får sin storlek (RUMSTYPER, rum.ts), och byggplanens kontroll av ritningen prövar att varje rum har den storlek dess funktioner kräver. I ett familjehus där paret sover och en härd står i ena änden föreslår Nytt rum en mellanvägg som ger ett kök på 6 rutor, men byggplanen ritar inget eget kök mindre än 8 (HUS.kokRutor). Ett rum med kök och matsal behöver 80 % av summan, där köket räknas som 2 rutor: en mellanvägg som ger härden och bordet 8 rutor godtas. En hydda för tre med sovplats, kök och förråd ryms i 12 rutor (RUM.hyddaMax). En verkstad behöver minst den minsta arbetsbänken med golvet framför och det verkstaden har till (verkstadPlats), så byggplanen ritar ingen verkstad på 2×2 rutor, och kontrollen prövar också ett hus som står: en verkstad på färre än 8 rutor blir inte samlingshus genom Byta funktion',
  kor: () => {
    const kok = rumMedKok(5, ['harden']);
    const sal = rumMedKok(6, ['harden', 'bord']);
    const salKrav = SIM.rumKrav(['kok', 'matsal'], 0).rutor, salVantat = Math.ceil(0.8 * (2 + SIM.HUS.salMin) - 1e-9);
    // en hydda för tre: byns hus för tre som sover, och ett rum med sovplatser, kök och förråd
    const hs = SIM.createState(6, START); klockan(hs);
    const hydda = SIM.planeraHus(hs, 'sovsal', { v: 1, plats: 3 }), inne = hydda ? (hydda.w - 2) * (hydda.h - 2) : 0;
    const hyddaRum = { t: ['sovsal', 'kok', 'forrad'], folk: 3, rutor: inne, sida: hydda ? Math.min(hydda.w, hydda.h) - 2 : 0 };
    const hyddaKrav = SIM.rumKrav(hyddaRum.t, 3).rutor;
    // en verkstad (raden verkstad: den minsta arbetsbänken med golvet framför och det verkstaden har till, verkstadPlats) i en by
    // med en hydda: byggplanen ritar ingen verkstad mindre än så, och verkstaden blir inte samlingshus genom Byta funktion, för
    // en matsal behöver HUS.salMin rutor (kontrollen av ritningen prövar också ett hus som står)
    const vs = SIM.createState(6, START); klockan(vs); byggare(vs); SIM.planBuild(vs); byggKlart(vs);
    const vMin = SIM.verkstadMin(), liten = { t: SIM.fnTaggar('verkstad', 0), folk: 0, rutor: 2 * 2, sida: 2 };
    const vf = SIM.godkandaForslag(vs, 'nyttHus', { fn: 'verkstad', a: { v: 1, plats: 2 * 2 }, sc: 0 }).map(f => (f.w - 2) * (f.h - 2));
    const verk = SIM.planeraHus(vs, 'verkstad', { v: 1, plats: 2 * 2 }), vInne = verk ? (byggKlart(vs, verk), SIM.husInne(verk)) : 0;
    const salB: SIM.ByggBehov = { fn: 'samling', a: { v: 1, plats: SIM.HUS.salMin }, sc: 0 };
    const tillSal = SIM.BYGGATGARDER.bytaFn.foresla(vs, salB, SIM.byggbart(vs).okAt).some(f => f.hus === verk);
    const tillSalOk = SIM.godkandaForslag(vs, 'bytaFn', salB).some(f => f.hus === verk);
    return [
      [`paret sover i huset (${kok.folk}) och Nytt rum föreslår en mellanvägg med ett kök mindre än 8 rutor (köken ${kok.alla.join(', ') || 'inga'})`, kok.folk >= 1 && kok.alla.some(n => n < SIM.HUS.kokRutor)],
      [`byggplanen ritar inget eget kök mindre än 8 rutor (de godkända köken ${kok.godkanda.join(', ') || 'inga'})`, kok.godkanda.every(n => n >= SIM.HUS.kokRutor)],
      [`ett rum med kök och matsal behöver 80 % av summan, köket som 2 rutor (${salKrav}, väntat ${salVantat})`, salKrav === salVantat && salKrav < SIM.HUS.kokRutor + SIM.HUS.salMin],
      [`en mellanvägg som ger härden och bordet ${sal.alla.join(', ') || 'inga'} rutor godtas (${sal.godkanda.join(', ') || 'inga'})`, sal.godkanda.some(n => n >= salKrav && n < 2 + SIM.HUS.salMin) && sal.godkanda.every(n => n >= salKrav)],
      [`en verkstad behöver minst ${vMin} rutor (den minsta arbetsbänken), så en verkstad på 2×2 rutor ryms inte`, vMin > 2 * 2 && SIM.rumKrav(['verkstad'], 0).rutor === vMin && !SIM.rumRymmer(liten)],
      [`byggplanen ritar ingen verkstad mindre än ${vMin} rutor (förslagen ${vf.join(', ') || 'inga'}, verkstaden byggs med ${vInne})`, vf.length > 0 && vf.every(n => n >= vMin) && vInne >= vMin],
      [`verkstaden på ${vInne} rutor föreslås som samlingshus genom Byta funktion (${tillSal ? 'ja' : 'nej'}), men kontrollen godtar det inte (${tillSalOk ? 'godtas' : 'godtas inte'}) för en matsal behöver ${SIM.HUS.salMin}`, vInne < SIM.HUS.salMin && tillSal && !tillSalOk],
      [`en hydda för tre ritas med ${inne} rutor, och med sovplats, kök och förråd behöver den ${hyddaKrav}, inom RUM.hyddaMax ${SIM.RUM.hyddaMax}`, !!hydda && inne <= SIM.RUM.hyddaMax && SIM.rumRymmer(hyddaRum) && hyddaKrav <= SIM.RUM.hyddaMax && !SIM.rumRymmer({ ...hyddaRum, rutor: hyddaKrav - 1 })],
    ];
  },
};

SCENARIER.krukbyte = {
  text: 'Steg 16.3.418: en sak som inte är färdig eller tom byts inte bort. I en by med obrända krukor där flera vill ha pynt byter ingen obränd kruka ägare på ett dygn (ett år i spelet), en bränd kruka som någon har över byts till den som saknar en, och två som gör saft säljer inte sina fulla krukor till varandra',
  kor: () => {
    const { newTing, tingOf, getRel, askForGift, gain } = SIM, kruka = 'lerkruka_mellan';
    const by = () => { const s = SIM.createState(6, START); klockan(s, 10); tandEld(s); medHus(s); s.ting = (s.ting ?? []).filter(t => !t.k.startsWith('lerkruka_')); return s; };
    const par = (s: SIM.State) => { const [a, g] = vuxna(s).filter(q => SIM.bedTile(s, q) !== undefined); getRel(s, a, g).op = 30; getRel(s, g, a).op = 30; gain(s, a, 'silver', 30); gain(s, g, 'silver', 30); return [a, g] as const; };
    const fraga = (s: SIM.State, a: SIM.Person, g: SIM.Person) => { for (let i = 0; i < 20; i++) { a.bruk = g.bruk = undefined; askForGift(s, a, g); } };
    // ett dygn i en by där var vuxen har en obränd kruka: ägarna följs i varje steg, så länge krukan är obränd
    const s = by(), folk = vuxna(s), ra = folk.map(p => { const t = newTing(s, kruka, 1, p.id); t.ler = 0; return { t, ag: p.id }; });
    const vill = folk.filter(p => { p.bruk = undefined; return SIM.saknarNu(s, p).includes(kruka); }).length;
    let bytta = 0, raa = 0;
    kor(s, 24, () => { for (const x of ra) if (x.t.ler !== undefined && tingOf(s).includes(x.t)) { raa++; if (x.t.agare !== x.ag && SIM.living(s).some(p => p.id === x.ag)) bytta++; x.ag = x.t.agare!; } });
    // en bränd kruka till över når den som saknar en
    const s2 = by(), [a2, g2] = par(s2); newTing(s2, kruka, 1, g2.id); const extra = newTing(s2, kruka, 1, g2.id);
    fraga(s2, a2, g2);
    const fick = tingOf(s2).filter(t => t.k === kruka && t.agare === a2.id).length, kvar = tingOf(s2).filter(t => t.k === kruka && t.agare === g2.id).length;
    // två som gör saft, med var sina fulla krukor
    const s3 = by(), [a3, g3] = par(s3), fulla = [a3, a3, g3, g3].map(p => { const t = newTing(s3, kruka, 1, p.id); t.inne = { v: 'saft', n: 3 }; return { t, ag: p.id }; });
    for (const p of [a3, g3]) SIM.addHabit(p, 'krossa_saft', 30, 3);
    fraga(s3, a3, g3); fraga(s3, g3, a3);
    const salda = fulla.filter(x => x.t.agare !== x.ag).length;
    return [
      [`ingen obränd kruka byts på ett dygn (${bytta} byten av ${ra.length} krukor, ${vill} vuxna vill ha en)`, bytta === 0 && raa > 0 && vill >= 2],
      [`en bränd kruka som är över når den som saknar en (${fick} hos den som saknade, ${kvar} kvar)`, fick === 1 && kvar === 1 && !!extra],
      [`fulla krukor säljs inte (${salda} av ${fulla.length} bytte ägare)`, salda === 0],
    ];
  },
};
SCENARIER.ovrigtbruk = {
  text: 'Steg 16.3.96: det övriga har ett bruk, och en sak kan ha flera. Den vuxna som sover inne och inte har något pynt saknar en lerkruka (pyntet i BRUK) och byter till sig en, och den som har en som pynt i rummet behåller den, fast krukan också är ett redskap hen knappt använder. Föräldern saknar en leksak när byn inte har någon, den som uppträder saknar ett instrument och den som kokar salva saknar en behållare när byn inte har någon ledig',
  kor: () => {
    const { bedTile, brukAv, behovAv, saknarNu, askForGift, newTing, tingOf, getRel, gain, DELA } = SIM;
    const s = SIM.createState(6, START); klockan(s, 10); tandEld(s); medHus(s);
    s.ting = (s.ting ?? []).filter(t => !t.k.startsWith('lerkruka_'));
    const [a, g] = vuxna(s).filter(q => bedTile(s, q) !== undefined);
    getRel(s, a, g).op = 30; getRel(s, g, a).op = 30; gain(s, a, 'silver', 30);
    const kruka = 'lerkruka_liten', rum = SIM.sovrum(s, g)!;
    const ruta = rum.tiles.find(i => !SIM.stationAt(s, i % SIM.W, Math.floor(i / SIM.W)))!;
    const hem = newTing(s, kruka, 1, g.id); hem.x = ruta % SIM.W; hem.y = Math.floor(ruta / SIM.W);
    const rader = brukAv(kruka).id, pyntRad = SIM.BRUK_PYNT.ar(kruka) && SIM.BRUK_REDSKAP.ar(kruka);
    a.bruk = undefined;
    const saknar = saknarNu(s, a).includes(kruka), varde = behovAv(s, a, kruka);
    const harA = () => tingOf(s).some(t => t.k === kruka && t.agare === a.id);
    // g har bara krukan i rummet: den behåller hon
    for (let i = 0; i < 20 && !harA(); i++) { a.bruk = undefined; askForGift(s, a, g); }
    const behollEn = hem.agare === g.id && !harA();
    // en obränd kruka är inte färdig: g har den inte över, och den byts inte bort som pynt
    const ra = newTing(s, kruka, 1, g.id); ra.ler = 1;
    for (let i = 0; i < 20 && !harA(); i++) { a.bruk = undefined; askForGift(s, a, g); }
    const raKvar = ra.agare === g.id && !harA();
    s.ting = s.ting.filter(t => t !== ra);
    // med en kruka till i förrådet får a den, och g behåller pyntet i rummet
    newTing(s, kruka, 1, g.id);
    for (let i = 0; i < 20 && !harA(); i++) { a.bruk = undefined; askForGift(s, a, g); }
    const fick = harA(), kvar = hem.agare === g.id && SIM.krukaHemma(s, g) === hem;
    // a har nu pynt och saknar inget mer
    a.bruk = undefined;
    const mett = !saknarNu(s, a).includes(kruka);
    // leksaken: föräldern till ett barn saknar en när byn inte har någon
    const barn = SIM.living(s).find(q => ageOf(q, s.now) < ALDER.vuxen), far = barn && SIM.living(s).find(q => SIM.isParent(q, barn));
    SIM.setAmount(s, 'leksak', 0); if (far) far.bruk = undefined;
    const lekUtan = !!far && saknarNu(s, far).includes('leksak');
    SIM.setAmount(s, 'leksak', 1); if (far) far.bruk = undefined;
    const lekMed = !!far && saknarNu(s, far).includes('leksak');
    // instrumentet: den som uppträder i sitt arbete saknar ett när byn inte har något
    s.ting = s.ting.filter(t => !(t.k in SIM.INSTRUMENT));
    const spel = vuxna(s).find(q => q !== a && q !== g)!;
    SIM.addHabit(spel, 'upptrada', 30, 3); spel.bruk = undefined;
    const instr = saknarNu(s, spel).filter(k => k in SIM.INSTRUMENT);
    // ett slitet instrument (spelandet sliter det) är ändå ett att spela på
    const slitet = instr[0] ? newTing(s, instr[0], 0.9, spel.id) : undefined; spel.bruk = undefined;
    const medSlitet = saknarNu(s, spel).filter(k => k in SIM.INSTRUMENT);
    if (slitet) s.ting = s.ting.filter(t => t !== slitet);
    // behållaren: den som kokar salva saknar en ask eller kruka när byn inte har någon ledig
    s.ting = s.ting.filter(t => !SIM.VATSKOR.salva.i.includes(t.k));
    const kok = vuxna(s).find(q => q !== a && q !== g && q !== spel)!;
    SIM.addHabit(kok, 'koka_salva', 30, 3); kok.bruk = undefined;
    const beh = saknarNu(s, kok).filter(k => SIM.VATSKOR.salva.i.includes(k));
    return [
      [`krukan är både redskap och pynt (sättet att byta: ${rader})`, pyntRad],
      [`den som sover inne utan pynt saknar en lerkruka (${saknar ? 'ja' : 'nej'}, värd ${varde.toFixed(1)} för hen)`, saknar && varde === DELA.saknar],
      [`den som bara har sin kruka i rummet behåller den`, behollEn],
      [`en obränd kruka byts inte bort som pynt (${raKvar ? 'kvar hos ägaren' : 'bytt'})`, raKvar],
      [`med en kruka till byter den som saknar pynt till sig en (${fick ? 'ja' : 'nej'}), och pyntet i rummet blir kvar (${kvar ? 'ja' : 'nej'})`, fick && kvar],
      [`den som fått en kruka saknar ingen mer`, mett],
      [`föräldern saknar en leksak när byn inte har någon (${lekUtan ? 'ja' : 'nej'}), men inte när det finns en (${lekMed ? 'ja' : 'nej'})`, lekUtan && !lekMed],
      [`den som uppträder saknar ett instrument när byn inte har något (${instr.join(', ') || 'inget'})`, instr.length > 0],
      [`med ett slitet instrument (${slitet?.k ?? 'inget'} i skick 0,9) saknar hen inget (${medSlitet.join(', ') || 'inget'})`, !!slitet && medSlitet.length === 0],
      [`den som kokar salva saknar en behållare när ingen är ledig (${beh.join(', ') || 'ingen'})`, beh.length > 0],
    ];
  },
};

SCENARIER.syfardighet = {
  text: 'Steg 16.3.105: bara den som kan lite Läkekonst syr ett sår. VARD.sy kräver HALSA.syLak i Läkekonst (fältet fardighet, som vardKan läser), och den skickligare syr bättre genom radens risk (risk × (1 − Läkekonst / HALSA.lakeRisk)). En vårdare utan Läkekonst får inte sömnaden bland det hen kan göra för ett stort sår, en med HALSA.syLak får det, och av 400 sydda sår misslyckas den med 8 i Läkekonst mer sällan än den med HALSA.syLak',
  kor: () => {
    const { VARD, HALSA } = SIM;
    const s = SIM.createState(1, START), [g, q] = vuxna(s);
    SIM.addTool(s, 'nal', g); SIM.setAmount(s, 'rep', 5);
    const w: SIM.Skada = { d: 'armV', k: 'skarsar', g: 0.8, b: 1, g0: 0.8 }; q.skador = [w];
    const syr = (lake: number) => { g.skill.lakekonst = lake; return SIM.vardNasta(s, q, g).some(x => x.k === 'sy'); };
    const utan = syr(0), under = syr(HALSA.syLak - 0.1), med = syr(HALSA.syLak);
    const fel = (lake: number, n: number) => {
      g.skill.lakekonst = lake; let f = 0;
      for (let i = 0; i < n; i++) { const x: SIM.Skada = { d: 'armV', k: 'skarsar', g: 0.8, b: 1, g0: 0.8 }; SIM.setAmount(s, 'rep', 5); SIM.vardGor(s, g, q, x, 'sy'); if (!x.sydd) f++; }
      return f / n;
    };
    const ovan = fel(HALSA.syLak, 400), skicklig = fel(8, 400);
    const pr = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`sömnaden kräver HALSA.syLak i Läkekonst (${VARD.sy.fardighet}, en fjärdedel av ROST.lakeSkill ${SIM.ROST.lakeSkill})`, VARD.sy.fardighet === HALSA.syLak && HALSA.syLak === 1.5],
      [`en vårdare utan Läkekonst syr inte (${utan ? 'syr' : 'syr inte'}), inte heller strax under HALSA.syLak (${under ? 'syr' : 'syr inte'})`, !utan && !under],
      [`en vårdare med HALSA.syLak syr det stora såret (${med ? 'syr' : 'syr inte'})`, med],
      [`den skickligare misslyckas mer sällan (${pr(skicklig)} med 8 i Läkekonst mot ${pr(ovan)} med ${HALSA.syLak})`, skicklig < ovan],
    ];
  },
};

// steg 16.3.118: mjölkens grundvärde räknas ur alla arter som mjölkas, tillsammans (fynd 8F4). Förut tog raden mjolk i AV_DJUREN bara
// den första arten i TAMDJUR med fältet (geten), så kons mjölk räknades inte. Nu är värdet medelvärdet av arternas värde per mjölk
// (mjölkningen och skötseln under växttiden delat på det en mjölkning ger), och det är fast och detsamma i alla byar, vilka djur de
// än har. Scenariot räknar värdet med en art i taget (fältet mjolk borttaget på de andras rader) och ändrar getens och kons rad
SCENARIER.mjolkko = {
  text: 'Steg 16.3.118: mjölkens grundvärde kommer ur både getens och kons rad (medelvärdet av arterna), och det är lika stort i en by med bara kor som i en by med bara getter',
  kor: () => {
    const arter = (Object.keys(SIM.TAMDJUR) as SIM.TamArtId[]).filter(a => (SIM.tamArt(a).mjolk ?? 0) > 0);
    const rad = (a: SIM.TamArtId) => SIM.TAMDJUR[a] as SIM.TamArt;
    // värdet med raderna ändrade, och raderna tillbaka efteråt
    const med = (andra: Partial<Record<SIM.TamArtId, number | undefined>>) => {
      const fore = arter.map(a => [a, rad(a).mjolk] as const);
      try { for (const a in andra) rad(a as SIM.TamArtId).mjolk = andra[a as SIM.TamArtId]; SIM.nyaVarden(); return SIM.grundvarde('mjolk'); } finally { for (const [a, m] of fore) rad(a).mjolk = m; SIM.nyaVarden(); }
    };
    SIM.nyaVarden();
    const alla = SIM.grundvarde('mjolk');
    // varje art ensam: de andras fält mjolk borttaget
    const ensam = arter.map(a => med(Object.fromEntries(arter.filter(b => b !== a).map(b => [b, undefined]))));
    const medel = ensam.reduce((x, y) => x + y, 0) / Math.max(1, ensam.length);
    const get = arter.find(a => a === 'get'), ko = arter.find(a => a === 'ko');
    const getRik = get ? med({ get: 2 * rad(get).mjolk! }) : alla, koRik = ko ? med({ ko: 2 * rad(ko).mjolk! }) : alla;
    // en by med bara kor och en med bara getter
    const by = (art: SIM.TamArtId) => {
      const s = SIM.createState(3, START);
      s.tamdjur = [];
      const a = living(s)[0]!;
      for (let i = 0; i < 4; i++) SIM.nyttTamdjur(s, art, a.x + 0.5, a.y + 0.5);
      SIM.nyaVarden();
      return { v: SIM.grundvarde('mjolk'), n: (s.tamdjur ?? []).filter(d => d.art === art).length, andra: (s.tamdjur ?? []).filter(d => d.art !== art).length };
    };
    const koBy = by('ko'), getBy = by('get');
    const f = (x: number) => x.toFixed(4);
    return [
      [`både geten och kon mjölkas (${arter.join(', ')})`, !!get && !!ko],
      [`en mjölk från en get ensam och från en ko ensam är värd olika mycket (${ensam.map(f).join(' och ')})`, ensam.length >= 2 && Math.abs(ensam[0]! - ensam[1]!) > 1e-6],
      [`mjölkens värde är medelvärdet av arterna (${f(alla)} mot ${f(medel)})`, Math.abs(alla - medel) < 1e-9],
      [`kons mjölk räknas: mjölkens värde är inte getens ensam (${f(alla)} mot ${f(ensam[arter.indexOf('get')] ?? alla)})`, Math.abs(alla - (ensam[arter.indexOf('get')] ?? alla)) > 1e-6],
      [`en get som ger dubbelt så mycket mjölk gör mjölken billigare (${f(getRik)} mot ${f(alla)})`, getRik < alla],
      [`en ko som ger dubbelt så mycket mjölk gör mjölken billigare (${f(koRik)} mot ${f(alla)})`, koRik < alla],
      [`en by med bara kor (${koBy.n} kor, ${koBy.andra} andra djur) och en med bara getter (${getBy.n} getter, ${getBy.andra} andra djur) värderar mjölken lika (${f(koBy.v)} och ${f(getBy.v)})`, koBy.n > 0 && getBy.n > 0 && koBy.andra === 0 && getBy.andra === 0 && koBy.v === getBy.v && koBy.v === alla],
      [`med raderna tillbaka är värdet som förut (${f(SIM.grundvarde('mjolk'))})`, SIM.grundvarde('mjolk') === alla],
    ];
  },
};

SCENARIER.silverrad = {
  text: 'Steg 16.3.120: silvret har raden BRUK_SILVER (det man saknar är skatteskulden, inget behålls, allt är över) och fältet pengar i SAKER, som värdet, betalningen och utlysningen läser. En ny sak med fältet pengar och ingen annan ändring får samma rad, betalas först och är värd sitt grundvärde (1 gånger grundvärdet) för byn och handlaren',
  kor: () => {
    const s = SIM.createState(3, START);
    const p = vuxna(s)[0]!;
    const SK = SIM.SAKER as Record<string, SIM.SakDef | undefined>, LIST = SIM.SAK_LIST as string[];
    // en ny betalande sak: bara en rad i SAKER med fältet pengar och ett fast grundvärde
    SK.provmynt = { namn: 'Provmynt', ett: true, vikt: 0.005, varde: 3, pengar: true, stack: 200, mapp: 'Silver', brinnerInte: true };
    LIST.push('provmynt');
    try {
      const rad = SIM.brukAv('provmynt'), silverRad = SIM.brukAv('silver');
      // betalningen: den som betalar ger pengarna först, också när de står sist bland det hen har över
      const M: SIM.Part = { ...SIM.personPart(s, p), over: () => [{ k: 'ved', n: 30 }, { k: 'stock', n: 10 }, { k: 'provmynt', n: 4 }] };
      const G = SIM.bynPart(s, p.x, p.y);
      const varor = SIM.betalVaror(M, G, []);
      const betalt = SIM.betalaAv(varor, G, SIM.grundvarde('provmynt') * 2).betal;
      // utlysningen: belöningen läggs undan med pengarna först
      SIM.laggIn(s, 'provmynt', 4, p.id); SIM.laggIn(s, 'ved', 30, p.id);
      const undan = SIM.laggUndan(s, p, SIM.grundvarde('provmynt') * 2);
      // värdet: för byn, för den som köper av handlaren och för den som säljer (behovAv) som silvret
      const skuld = p.skatteskuld;
      const utan = SIM.behovAv(s, p, 'provmynt'), utanS = SIM.behovAv(s, p, 'silver');
      p.skatteskuld = 50;
      const med = SIM.behovAv(s, p, 'provmynt'), saknar = rad.saknar(s, p, 'provmynt');
      p.skatteskuld = skuld;
      // handlaren: det bybon bjuder ut till försäljning (saljaAv) har inga pengar i sig, varken silvret eller den nya saken
      SIM.skickaHandlare(s);
      const h = s.handlare, ager = [{ k: 'provmynt', n: 40 }, { k: 'silver', n: 40 }, { k: 'ved', n: 30 }];
      const S: SIM.Part = { ...SIM.personPart(s, p), over: utom => ager.filter(w => !utom.includes(w.k)) };
      const salt = h ? SIM.saljaAv(s, h, S, p) : [];
      return [
        [`en handlare kom, och bybon bjuder inte ut pengar till hen (${salt.map(w => `${w.n} ${w.k}`).join(', ') || 'inget'})`, !!h && !salt.some(w => SIM.arPengar(w.k))],
        [`silvret har raden pengar i BRUK (${silverRad.id}) och fältet pengar`, silverRad === SIM.BRUK_SILVER && !!SK.silver?.pengar],
        [`den nya saken får samma rad (${rad.id})`, rad === SIM.BRUK_SILVER],
        [`ingen behåller pengar, och ingen söker dem i samtalen (behåller ${rad.behall(s, p, 'provmynt')}, ${[...rad.kandidater(s, p)].length} kandidater)`, rad.behall(s, p, 'provmynt') === 0 && [...rad.kandidater(s, p)].length === 0],
        [`det man saknar är skatteskulden (${saknar} provmynt för en skuld på 50)`, saknar === Math.ceil(50 / SIM.grundvarde('provmynt'))],
        [`den nya saken betalas först (${varor.map(w => w.k).join(', ')}; betalt ${betalt.map(w => `${w.n} ${w.k}`).join(', ')})`, varor[0]?.k === 'provmynt' && betalt[0]?.k === 'provmynt' && betalt.length === 1],
        [`belöningen läggs undan med den nya saken först (${Object.entries(undan).map(([k, n]) => `${n} ${k}`).join(', ')})`, Object.keys(undan)[0] === 'provmynt'],
        [`byn värderar den till 1 (behovet ${SIM.bynBehov(s, 'provmynt')}, det som blir kvar ${SIM.bynKvar(s, 'provmynt', 1)})`, SIM.bynBehov(s, 'provmynt') === 1 && SIM.bynKvar(s, 'provmynt', 1) === 1],
        [`handlaren värderar den till 1, både det hen ger och det hen får (${SIM.handlarVarde(s, {} as SIM.Handlare, 'provmynt')}, ${SIM.handlarGer(s, {} as SIM.Handlare, 'provmynt')})`, SIM.handlarVarde(s, {} as SIM.Handlare, 'provmynt') === 1 && SIM.handlarGer(s, {} as SIM.Handlare, 'provmynt') === 1],
        [`ingen köper den i en affär (${SIM.vilMangd(s, p, 'provmynt')})`, SIM.vilMangd(s, p, 'provmynt') === 0],
        [`för bybon är den värd som silvret (${utan} och ${utanS}), och mer med skatteskuld (${med.toFixed(3)})`, utan === utanS && med > utan],
      ] as [string, boolean][];
    } finally { delete SK.provmynt; LIST.splice(LIST.indexOf('provmynt'), 1); }
  },
};

SCENARIER.bransle = {
  text: 'Steg 16.3.122: varje bränsle har sitt värde som fältet bransle på sin rad i SAKER (ved 1, grenar 0,4, torv och blöt torv 0,5), och byns bränsle, VED-behovet, tändningen, ordningen man tar bränslet i och förrådsmålets tak räknas ur fältet. En by med torv men utan ved: den som fryser får torv av den som har över, torven räknas i bytena och har förrådsmålets tak. En ny sak med fältet och ingen annan ändring räknas som bränsle, tas i sin ordning och fyller VED-behovet',
  kor: () => {
    const { KROPP } = SIM;
    // en by med torv men utan ved: g äger torven, m fryser vid elden och har inget bränsle
    const s = SIM.createState(3, START);
    klockan(s, 12);
    for (const k of SIM.bransleSlag()) SIM.setAmount(s, k, 0);
    const [g, m] = vuxna(s);
    SIM.laggIn(s, 'torv', 40, g.id);
    s.fire.lit = true; s.fire.fuel = 0.2;
    const fore = SIM.ownsAmount(s, m, 'torv');
    let fick = 0;
    for (let i = 0; i < 400 && !fick; i++) {
      m.warm = KROPP.fryser - 0.1; m.task = undefined; g.task = undefined; m.x = g.x; m.y = g.y; s.fire.fuel = 0.2;
      SIM.stepFire(s, 1, living(s)); // önskan om ved på elden räknas (den som fryser vill ha mycket)
      SIM.needLadder(s, m, 600);
      fick = SIM.ownsAmount(s, m, 'torv') - fore + ((m.task as SIM.Task | undefined)?.act === 'elda' ? 1 : 0);
    }
    const torvRad = SIM.brukAv('torv'), vedRad = SIM.brukAv('ved');
    // förrådsmålets tak: med mycket torv och ingen ved är bränslet över taket, för torven som för veden
    const t = SIM.cloneState(s);
    SIM.laggIn(t, 'torv', 4000, g.id);
    const tak = [SIM.overTaket(t, 'torv'), SIM.overTaket(t, 'ved')];
    // en ny sak med fältet bransle och ingen annan ändring
    const SK = SIM.SAKER as Record<string, SIM.SakDef | undefined>, LIST = SIM.SAK_LIST as string[];
    SK.provbransle = { namn: 'Provbränsle', vikt: 1, stack: 20, mapp: 'Bränsle', bransle: 0.8 };
    LIST.push('provbransle');
    try {
      const u = SIM.createState(3, START);
      for (const k of SIM.bransleSlag()) SIM.setAmount(u, k, 0);
      const noll = SIM.fuelStock(u);
      SIM.setAmount(u, 'provbransle', 10); SIM.setAmount(u, 'torv', 10);
      const lager = SIM.fuelStock(u) - noll, ordning = [...SIM.bransleSlag()];
      const togs = SIM.takeFuel(u, 4), kvar = SIM.amountOf(u, 'provbransle'), torvKvar = SIM.amountOf(u, 'torv');
      const nyRad = SIM.brukAv('provbransle');
      return [
        [`fältet på raderna (ved ${SIM.bransleOf('ved')}, grenar ${SIM.bransleOf('grenar')}, torv ${SIM.bransleOf('torv')}, blöt torv ${SIM.bransleOf('blottorv')}, kol ${SIM.bransleOf('kol')}): kolet är inget bränsle för elden`, SIM.bransleOf('ved') === 1 && SIM.bransleOf('grenar') > 0 && SIM.bransleOf('torv') > 0 && SIM.bransleOf('blottorv') > 0 && SIM.bransleOf('kol') === 0],
        [`den som fryser i en by utan ved får torv av den som har över (${fick > 0 ? `${SIM.ownsAmount(s, m, 'torv') - fore} torv` : 'ingen'})`, fick > 0 && SIM.ownsAmount(s, m, 'torv') > fore],
        [`torven byts som veden (raden ${torvRad.id} i BRUK, veden ${vedRad.id})`, torvRad === vedRad],
        [`torven har förrådsmålets tak: över taket med 4000 torv (${tak[0]}), som veden (${tak[1]})`, tak[0] && tak[1]],
        [`den nya saken räknas i byns bränsle (10 st ger ${lager - 5} ved utöver torven)`, Math.abs(lager - 5 - 8) < 1e-9],
        [`den tas i sin ordning, efter veden och före torven (${ordning.join(', ')})`, ordning.indexOf('provbransle') === ordning.indexOf('ved') + 1 && ordning.indexOf('provbransle') < ordning.indexOf('torv')],
        [`elden får den före torven (tog ${togs} ved: ${10 - kvar} av den nya, ${10 - torvKvar} torv)`, 10 - kvar === 5 && torvKvar === 10 && Math.abs(togs - 4) < 1e-9],
        [`den fyller VED-behovet (raden ${nyRad.id}, ${SIM.VED.per?.provbransle} ved styck)`, nyRad === vedRad && SIM.VED.slag.includes('provbransle') && SIM.VED.per?.provbransle === 0.8],
      ] as [string, boolean][];
    } finally { delete SK.provbransle; LIST.splice(LIST.indexOf('provbransle'), 1); }
  },
};

SCENARIER.grenmal = {
  text: 'Steg 16.3.123: lagret växer när det som ligger ute tar skada. Byggbehovet räknas ur vad det som ligger ute utan plats förlorar per tid i grundvärde (ruttnar, blir blött), mot vad en utbyggnad kostar, oavsett förrådsmålen. I en by med ett fullt lager växer lagret för fisk som ruttnar ute, men inte för sten som ligger ute, och inte för grenar bara för att veden är låg. Grenarna räknas som material i förrådsmålen, inte också som ved',
  kor: () => {
    // en by med alla lagerplatser fulla av sten, och tre högar av slaget k bredvid den första utan ledig ruta; ett dygn går
    // (fyll = det som fyller lagret: sten, eller ved så att veden räcker). Inget annat ligger i byn
    const fullBy = (k: string, n: number, fyll: 'sten' | 'ved') => {
      const s = SIM.createState(1, START); klockan(s, 10); tandEld(s);
      s.stackar = []; SIM.changed(s);
      const zs = SIM.zonesOf(s), upptagen = new Set<number>();
      for (const z of zs) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (!upptagen.has(y * SIM.W + x)) { s.stackar.push({ k: fyll, n: SIM.rutaOf(fyll), x, y, c: 1 }); upptagen.add(y * SIM.W + x); }
      const z0 = zs[0], bredvid: { x: number; y: number }[] = [];
      for (let x = z0.x - 1; x <= z0.x + z0.w && bredvid.length < 3; x++) for (const y of [z0.y - 1, z0.y + z0.h]) if (bredvid.length < 3 && SIM.usable(s, x, y) && !upptagen.has(y * SIM.W + x) && SIM.zoneAt(s, x, y) < 0) { bredvid.push({ x, y }); upptagen.add(y * SIM.W + x); }
      for (const q of bredvid) s.stackar!.push({ k, n, x: q.x, y: q.y, c: 1 });
      SIM.changed(s);
      const yta = () => SIM.zonesOf(s).reduce((m, z) => m + z.w * z.h, 0) + SIM.zonesOf(s).length * 1000, fore = yta();
      for (let h = 0; h <= 24; h++) { SIM.matUtanPlats(s); s.now += SIM.HOUR; }
      const utan = SIM.overflow(s).filter(a => a.k === k && SIM.lagerFullt(s, a.k)).length, forlust = SIM.utanForlustNu(s);
      SIM.planLager(s);
      return { s, utan, forlust, vaxte: yta() > fore };
    };
    const fisk = fullBy('abborre', 10, 'sten'), sten = fullBy('sten', 40, 'sten');
    const grenLag = fullBy('grenar', 30, 'sten'), grenFull = fullBy('grenar', 30, 'ved');
    // grenarna i förrådsmålen: låg ved och grenar över sitt eget tak (materialets): grenarna är över taket, veden inte
    const s = SIM.createState(1, START); klockan(s, 10); tandEld(s);
    SIM.setAmount(s, 'ved', 0);
    SIM.setAmount(s, 'grenar', Math.ceil(SIM.materialTak(s, 'grenar') * 3));
    const gOver = SIM.overTaket(s, 'grenar'), vOver = SIM.overTaket(s, 'ved');
    return [
      [`fisk som ruttnar bredvid ett fullt lager (${fisk.utan} högar, ${fisk.forlust.toFixed(3)} i grundvärde per timme): lagret växer (${fisk.vaxte})`, fisk.utan === 3 && fisk.forlust > 0 && fisk.vaxte],
      [`sten bredvid ett fullt lager (${sten.utan} högar utan plats, förlust ${sten.forlust.toFixed(3)} per timme): lagret växer inte (${sten.vaxte})`, sten.forlust === 0 && !sten.vaxte],
      [`grenar bredvid ett fullt lager: lagret växer lika med låg ved (${grenLag.vaxte}, veden ${SIM.woodDays(grenLag.s).toFixed(2)} dygn) som med mycket ved (${grenFull.vaxte}, ${SIM.woodDays(grenFull.s).toFixed(2)} dygn), och förlusten är densamma (${grenLag.forlust.toFixed(4)} mot ${grenFull.forlust.toFixed(4)})`, grenLag.vaxte === grenFull.vaxte && Math.abs(grenLag.forlust - grenFull.forlust) < 1e-9 && SIM.woodDays(grenLag.s) < SIM.lyxmal(grenLag.s, 'ved') && SIM.woodDays(grenFull.s) >= SIM.lyxmal(grenFull.s, 'ved')],
      [`grenarna räknas som material i förrådsmålen: över sitt tak med låg ved (grenarna ${gOver}, veden ${vOver})`, gOver && !vOver],
    ] as [string, boolean][];
  },
};

SCENARIER.tandrad = {
  text: 'Steg 16.3.124: tändmaterialet är raderna med fältet tand i förrådsmålen (MATERIALMAL: grenarna fyller pinnarna, höet det som tar eld), och listan tandSlag byggs ur fältet. Valet, tändningen och påfyllningen läser listan i stället för namnen. Ett nytt tändmaterial med fältet och ingen annan ändring vägs i valet när det fattas och används vid tändningen när höet saknas',
  kor: () => {
    const lista = [...SIM.tandSlag()];
    const MM = SIM.MATERIALMAL as unknown as Record<string, { min: (s: SIM.State) => number; buffert?: boolean; tand?: 'grass' | 'sticks' }>;
    const SK = SIM.SAKER as Record<string, SIM.SakDef | undefined>, LIST = SIM.SAK_LIST as string[];
    // valet: en by med mycket hö, grenar, ved och mat; hur många vuxna går ut efter tändmaterial?
    const valet = (nytt: number) => {
      const s = SIM.createState(1, START); klockan(s, 10); SIM.setAmount(s, 'ved', 100); setFood(s, 60);
      SIM.setAmount(s, 'grenar', 200); SIM.setAmount(s, 'torrgras', 200);
      if (MM.provtand) SIM.setAmount(s, 'provtand', nytt);
      let n = 0, alla = 0;
      for (const p of vuxna(s)) {
        Object.assign(p, { rest: 1, toa: 1, torst: 1, hunger: 1, social: 1, warm: 1, task: undefined });
        SIM.chooseTask(s, p); alla++; if (p.task?.tandmat) n++;
      }
      return { n, alla, kort: SIM.tinderShort(s) };
    };
    // tändningen: ingen kniv eller yxa (ingen näver), inget hö, och det nya tändmaterialet (nytt) och höet (ho) i förrådet
    const tandning = (nytt: number, ho: number) => {
      const s = SIM.createState(3, START);
      const p = vuxna(s)[0];
      s.ting = (s.ting ?? []).filter(t => t.k !== 'kniv' && t.k !== 'yxa');
      SIM.setAmount(s, 'torrgras', ho); SIM.setAmount(s, 'naver', 0); SIM.setAmount(s, 'ved', 10); SIM.setAmount(s, 'grenar', 20); SIM.setAmount(s, 'flinta', 2); SIM.setAmount(s, 'sten', 10);
      if (MM.provtand) SIM.setAmount(s, 'provtand', nytt);
      Object.assign(s.fire, { lit: false, emberUntil: undefined, fuel: 0 });
      const kan = SIM.canLight(s), ig = SIM.igniterOf(s, p);
      if (kan) SIM.tryLight(s, p);
      return { kan, nytt: MM.provtand ? SIM.amountOf(s, 'provtand') : 0, ho: SIM.amountOf(s, 'torrgras'), gras: ig?.grass ?? 0 };
    };
    const fore = { val: valet(0), tand: tandning(10, 0) };
    // ett nytt tändmaterial: en rad i förrådsmålen med fältet tand (det som tar eld) och en rad i SAKER, ingen annan ändring
    MM.provtand = { min: () => 4, buffert: true, tand: 'grass' };
    SK.provtand = { namn: 'Provtände', vikt: 0.3, stack: 20, mapp: 'Bränsle' };
    LIST.push('provtand');
    SIM.lagerPabud(); // påbudets tal för den nya raden, som när alla filer är lästa (val.ts)
    try {
      const ny = [...SIM.tandSlag()] as string[];
      const saknas = valet(0), finns = valet(50);
      const utanHo = tandning(10, 0), medHo = tandning(10, 10);
      return [
        [`listan byggs ur fältet: ${lista.join(', ')} (höet tar eld, grenarna är pinnarna)`, lista.length === 2 && SIM.tandRoll('grenar') === 'sticks' && SIM.tandRoll('torrgras') === 'grass' && SIM.arTand('grenar') && SIM.arTand('torrgras') && !SIM.arTand('ved')],
        [`före raden: med mycket hö och grenar går ingen efter tändmaterial (${fore.val.n} av ${fore.val.alla} vuxna), och utan hö går elden inte att tända (${fore.tand.kan ? 'ja' : 'nej'})`, fore.val.n === 0 && !fore.val.kort && !fore.tand.kan],
        [`den nya raden kommer med i listan, efter höet och före pinnarna, i tändningens ordning (${ny.join(', ')})`, ny.length === 3 && ny.indexOf('provtand') === ny.indexOf('torrgras') + 1 && ny.indexOf('provtand') < ny.indexOf('grenar') && SIM.arTand('provtand')],
        [`valet: när det nya tändmaterialet fattas går vuxna efter tändmaterial (${saknas.n} av ${saknas.alla}), fast höet och grenarna räcker`, saknas.kort && saknas.n > 0],
        [`valet: med 50 av det går ingen (${finns.n} av ${finns.alla})`, !finns.kort && finns.n === 0],
        [`tändningen: utan hö tänds elden med det nya (${utanHo.kan ? 'går' : 'går inte'}), och ett försök tar ${10 - utanHo.nytt} av det (tänddonet tar ${utanHo.gras})`, utanHo.kan && utanHo.gras > 0 && 10 - utanHo.nytt === utanHo.gras && utanHo.ho === 0],
        [`tändningen: med hö tas höet först, i listans ordning (${10 - medHo.ho} hö, ${10 - medHo.nytt} av det nya)`, medHo.kan && 10 - medHo.ho === medHo.gras && medHo.nytt === 10],
      ] as [string, boolean][];
    } finally {
      delete MM.provtand; delete SK.provtand; LIST.splice(LIST.indexOf('provtand'), 1);
      const pk = 'lager_provtand' as SIM.Pabud, PB = SIM.PABUD as Record<string, unknown>;
      delete PB[pk]; SIM.PABUD_LIST.splice(SIM.PABUD_LIST.indexOf(pk), 1);
      for (const f of SIM.PABUD_FRAGOR) { const i = f.tal.indexOf(pk); if (i >= 0) f.tal.splice(i, 1); }
    }
  },
};

SCENARIER.vaken = {
  text: 'Steg 16.3.125: om en person sover är fältet sover i ACTS (sova, badd och medvetslos), och vaken(p) i handlingar.ts frågas av alla som ser eller hör något. Den som ligger sjuk i bädden märker björnen, vargarna, rövarna och branden likadant som den som sover (ingen av dem), och den som vilar är vaken och märker dem alla',
  kor: () => {
    const LAGEN = ['vila', 'badd', 'sova', 'medvetslos'] as const;
    type Lage = typeof LAGEN[number];
    const ligg = (s: SIM.State, p: SIM.Person, act: Lage | 'sova', x: number, y: number) => { p.x = x; p.y = y; p.task = { act, phase: 'do', tx: x, ty: y, until: s.now + 30 * HOUR, carry: 0 } as SIM.Task; };
    // alla andra sover, så att bara p kan se eller höra något; inga hundar som skäller
    const ensam = (s: SIM.State) => { const p = vuxna(s)[0]!; for (const q of living(s)) if (q !== p) ligg(s, q, 'sova', q.x, q.y); s.tamdjur = (s.tamdjur ?? []).filter(d => d.art !== 'hund'); return p; };
    const land = (s: SIM.State, x: number, y: number) => SIM.inMap(x, y) && SIM.getMap(s.seed).tiles[Math.floor(y) * SIM.W + Math.floor(x)] !== SIM.T.Vatten && !SIM.roomAt(s, x, y);
    const nara = (s: SIM.State, x: number, y: number, d: number) => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; if (land(s, nx, ny)) return { x: nx, y: ny }; } return undefined; };
    // björnen: p står en och en halv ruta från den, ute; möter hen den?
    const bjorn = (act: Lage) => {
      const s = SIM.createState(6, START);
      let t0: number | undefined;
      for (let t = s.now; t < s.now + 60 * SIM.DAY && t0 === undefined; t += 20 * SIM.MIN) if (SIM.bjornarOf(s, t).some(d => d.art === 'bjorn')) t0 = t;
      if (t0 === undefined) return undefined;
      s.now = t0;
      const p = ensam(s), b = SIM.bjornarOf(s).find(d => d.art === 'bjorn')!, at = nara(s, b.x, b.y, 1.5);
      if (!at) return undefined;
      ligg(s, p, act, at.x, at.y);
      SIM.bjornSteg(s, 0);
      return !!s.bjornMott?.ids.includes(p.id);
    };
    // vargarna: en flock fyra rutor bort på dagen; ser p den?
    const varg = (act: Lage) => {
      const s = SIM.createState(1, START); klockan(s, 12);
      const p = ensam(s), at = nara(s, p.x, p.y, 4);
      if (!at) return undefined;
      ligg(s, p, act, p.x, p.y);
      const id = s.vargNr = (s.vargNr ?? 0) + 1;
      (s.vargar ??= []).push({ id, vargar: [10_000_000 + id * 8, 10_000_001 + id * 8], x: at.x, y: at.y, mx: at.x, my: at.y, gar: s.now + 48 * HOUR, hunger: 0.2, gor: 'stryker' });
      SIM.vargSteg(s, 1);
      return !!p.larm?.varg;
    };
    // rövarna: gänget två rutor bort på dagen, tio minuter; ser p det?
    const rovare = (act: Lage) => {
      const s = SIM.createState(6, START); klockan(s, 12);
      SIM.rovarnaKommer(s, 3);
      const p = ensam(s), r = SIM.rovarna(s, s.rovare!)[0];
      const at = r && nara(s, r.x, r.y, 2);
      if (!at) return undefined;
      for (let i = 0; i < 60 && !p.larm?.rovare; i++) { ligg(s, p, act, at.x, at.y); SIM.rovarSteg(s, 10); s.now += 10 * SIM.SEC; }
      return !!p.larm?.rovare;
    };
    // branden: en brand tänds tre rutor bort på dagen; ser p den?
    const brand = (act: Lage) => {
      const s = SIM.createState(1, START); klockan(s, 12);
      const p = ensam(s);
      for (let r = 3; r < 15; r++) for (let k = 0; k < 16; k++) {
        const a = k * Math.PI / 8, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
        if (!SIM.inMap(x, y) || !SIM.tandTest(s, x, y).ok) continue;
        const at = nara(s, x + 0.5, y + 0.5, 3);
        if (!at) return undefined;
        ligg(s, p, act, at.x, at.y);
        SIM.brandSteg(s, 1);
        return !!SIM.larmNu(s, p, 'brand');
      }
      return undefined;
    };
    const FAROR = { björnen: bjorn, vargarna: varg, rövarna: rovare, branden: brand } as const;
    const ut = Object.fromEntries(LAGEN.map(l => [l, Object.fromEntries(Object.entries(FAROR).map(([n, f]) => [n, f(l)]))])) as Record<Lage, Record<keyof typeof FAROR, boolean | undefined>>;
    const rad = (l: Lage) => Object.entries(ut[l]).map(([n, v]) => `${n} ${v === undefined ? 'gick inte att ställa upp' : v ? 'ja' : 'nej'}`).join(', ');
    const alla = (l: Lage, v: boolean) => Object.values(ut[l]).every(x => x === v);
    return [
      ['fältet sover står på sova, badd och medvetslos och inte på vila eller besök', !!SIM.ACTS.sova.sover && !!SIM.ACTS.badd.sover && !!SIM.ACTS.medvetslos.sover && !SIM.ACTS.vila.sover && !SIM.ACTS.besok.sover],
      [`den som vilar märker dem alla (${rad('vila')})`, alla('vila', true)],
      [`den som ligger sjuk i bädden märker dem likadant som den som sover: ingen (${rad('badd')})`, alla('badd', false)],
      [`den som sover märker ingen (${rad('sova')})`, alla('sova', false)],
      [`den som ligger medvetslös märker ingen (${rad('medvetslos')})`, alla('medvetslos', false)],
    ] as [string, boolean][];
  },
};

SCENARIER.spanar = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,rovare.ser=100000' }, // den som har gänget inom synhåll ser det genast: provet gäller synhållet
  text: 'Steg 16.3.126: vaktens längre syn kommer ur fältet spanar i ACTS (en siktfaktor gånger vaktens avstånd, ROVARE.vaktSer och VARG.vaktSer), inte ur handlingens namn. En ny handling med fältet och ingen annan ändring ser rövarna och vargarna på vaktens avstånd, där den som gör något annat inte ser dem; med en lägre siktfaktor ser den kortare',
  kor: () => {
    const { ROVARE, VARG } = SIM;
    const A = SIM.ACTS as Record<string, SIM.ActDef>;
    const ny = () => { const s = SIM.createState(6, START); klockan(s, 12); for (const c of SIM.klanerOf(s)) c.inst = -60; for (const p of living(s)) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * HOUR, carry: 0 }; s.tamdjur = (s.tamdjur ?? []).filter(d => d.art !== 'hund'); return s; };
    const gor = (s: SIM.State, p: SIM.Person, act: string, x: number, y: number) => { p.x = x; p.y = y; p.larm = undefined; p.task = { act, phase: 'do', tx: x, ty: y, until: s.now + 20 * HOUR, carry: 0 } as SIM.Task; };
    const x0 = 10.5, y0 = 20.5;
    // rövarna: gänget står på en punkt, p står d rutor bort och gör act. Ser hen gänget?
    const rovare = (act: string, d: number) => {
      const s = ny(), f = rovarGang(s, 3, { x: x0, y: y0 }), p = vuxna(s)[0];
      SIM.rovarSteg(s, 1);
      for (const r of SIM.rovarna(s, f)) { r.x = x0; r.y = y0; }
      gor(s, p, act, x0 + d, y0);
      SIM.rovarSteg(s, 1);
      return p.larm?.rovare !== undefined;
    };
    // vargarna: en flock står d rutor bort på dagen. Ser p den?
    const varg = (act: string, d: number) => {
      const s = ny(), p = vuxna(s)[0];
      gor(s, p, act, x0 + d, y0);
      const id = s.vargNr = (s.vargNr ?? 0) + 1;
      (s.vargar ??= []).push({ id, vargar: [10_000_000 + id * 8, 10_000_001 + id * 8], x: x0, y: y0, mx: x0, my: y0, gar: s.now + 48 * HOUR, hunger: 0.2, gor: 'stryker' });
      SIM.vargSteg(s, 1);
      return !!p.larm?.varg;
    };
    // avstånden: tre fjärdedelar av vaktens syn (längre än folkets), och för den lägre siktfaktorn 0,6 strax innanför och strax utanför
    const rd = ROVARE.vaktSer * 0.75, vd = VARG.vaktSer * 0.75;
    const vakt = { r: rovare('vakt', rd), v: varg('vakt', vd) };
    const fore = { r: rovare('provspan', rd), v: varg('provspan', vd) };
    A.provspan = { namn: 'Spanar (prov)', spanar: 1 };
    let hel, lag;
    try {
      hel = { r: rovare('provspan', rd), v: varg('provspan', vd), rs: SIM.synhallAv({ task: { act: 'provspan' } as unknown as SIM.Task }, ROVARE.folkSer, ROVARE.vaktSer) };
      A.provspan.spanar = 0.6;
      lag = { rIn: rovare('provspan', ROVARE.vaktSer * 0.55), rUt: rovare('provspan', ROVARE.vaktSer * 0.65), vIn: varg('provspan', VARG.vaktSer * 0.55), vUt: varg('provspan', VARG.vaktSer * 0.65) };
    } finally { delete A.provspan; }
    const andra = { r: rovare('samla', rd), v: varg('samla', vd) };
    const jn = (b: boolean) => b ? 'ja' : 'nej';
    return [
      [`avstånden ligger bortom folkets syn: rövarna ${rd.toFixed(0)} rutor (folk ser ${ROVARE.folkSer}), vargarna ${vd.toFixed(0)} rutor (folk ser ${VARG.folkSer})`, rd > ROVARE.folkSer && vd > VARG.folkSer && ROVARE.vaktSer * 0.55 > ROVARE.folkSer && VARG.vaktSer * 0.55 > VARG.folkSer],
      [`vakten har fältet och ser rövarna (${jn(vakt.r)}) och vargarna (${jn(vakt.v)}) på det avståndet`, (A.vakt.spanar ?? 0) > 0 && vakt.r && vakt.v],
      [`den som samlar ser varken rövarna (${jn(andra.r)}) eller vargarna (${jn(andra.v)}) där`, !andra.r && !andra.v],
      [`en ny handling utan fältet ser dem inte (rövarna ${jn(fore.r)}, vargarna ${jn(fore.v)})`, !fore.r && !fore.v],
      [`samma handling med fältet spanar 1 ser rövarna (${jn(hel.r)}) och vargarna (${jn(hel.v)}) på vaktens avstånd (synhållet ${hel.rs} rutor)`, hel.r && hel.v && hel.rs === ROVARE.vaktSer],
      [`med siktfaktorn 0,6 ser den rövarna på 55 % av vaktens avstånd (${jn(lag.rIn)}) men inte på 65 % (${jn(lag.rUt)}), och vargarna likadant (${jn(lag.vIn)}, ${jn(lag.vUt)})`, lag.rIn && !lag.rUt && lag.vIn && !lag.vUt],
    ] as [string, boolean][];
  },
};

SCENARIER.motfara = {
  text: 'Steg 16.3.127: vilka handlingar man inte avbryter för att gå mot en fara är fältet motFara i ACTS (striden, vargjakten, björnjakten, budet till rövarna och vakten), som björnen, vargarna och rövarna frågar genom samma hjälpare. Vakten står kvar på posten när byn kallar till björnjakt och vargjakt och när ett bud springer till den som inte hört om rövarna; samma folk som samlar går',
  kor: () => {
    const { HOUR: TIM, DAY, MIN } = SIM;
    const satt = (s: SIM.State, l: SIM.Person[], act: string) => { for (const p of l) p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + 20 * TIM, carry: 0 } as SIM.Task; };
    const kvar = (l: SIM.Person[]) => l.filter(p => p.task?.act === 'vakt').length;
    // vargarna (som scenariot kallar): en flock på två som någon just sett, alla vuxna har spjut
    const varg = (act: string) => {
      const s = SIM.createState(1, START); s.kal = SIM.nyKalender(s.now, 0); klockan(s, 10); tandEld(s);
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 60, bar: 60 });
      const vx = living(s).filter(q => ageOf(q, s.now) >= 18 && ageOf(q, s.now) < 55);
      for (const q of vx) { SIM.addTool(s, 'flintspjut', q).hos = q.id; q.pot.mod = 16; q.pot.karisma = 10; }
      const c = SIM.bynsMitt(s), id = s.vargNr = 1;
      const f: SIM.Vargflock = { id, vargar: [10_000_008, 10_000_009], x: c.x + 14, y: c.y, mx: c.x + 14, my: c.y, gar: s.now + 48 * TIM, hunger: 0.5, gor: 'stryker', sedd: s.now, sag: vx[0].id };
      s.vargar = [f];
      satt(s, vx, act);
      for (let i = 0; i < 40 && !f.jagare; i++) SIM.jaktBeslut(s, f, living(s));
      return { n: vx.length, jagare: f.jagare?.length ?? 0, kvar: kvar(vx) };
    };
    // björnen (som scenariot bjornjakt): sex vuxna med spjut, björnen ute i dagsljus och någon har sett den
    const s0 = SIM.createState(6, START);
    let t0: number | undefined;
    for (let t = s0.now; t < s0.now + 60 * DAY && t0 === undefined; t += 20 * MIN) { const b = SIM.bjornarOf(s0, t); if (b.length === 1 && SIM.isLight(t) && SIM.isLight(t + 4 * TIM)) t0 = t; }
    const json = JSON.stringify(s0);
    const bjorn = (act: string) => {
      if (t0 === undefined) return { n: 0, jagare: 0, kvar: 0 };
      const s = SIM.migrate(JSON.parse(json)); s.now = t0;
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40], ['k', 33]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 30, bar: 30 });
      const vx = living(s).filter(q => ageOf(q, s.now) >= 18 && ageOf(q, s.now) < 50);
      for (const q of vx) { SIM.addTool(s, 'flintspjut', q).hos = q.id; SIM.addTool(s, 'kniv', q).hos = q.id; q.pot.mod = 18; q.pot.styrka = 16; (q.tek ??= {}).kniv = 1; }
      satt(s, vx, act);
      s.bjornJakt = { ar: SIM.yearNo(s, s.now), sedd: s.now, sag: vx[0].id };
      for (let i = 0; i < 30 && !s.bjornJakt?.jagare; i++) { SIM.bjornjaktTimme(s, 3600); }
      return { n: vx.length, jagare: s.bjornJakt?.jagare?.length ?? 0, kvar: kvar(vx) };
    };
    // rövarna (som scenariot rovarbud): gänget väntar utanför byn och har setts, alla utom en som arbetar långt bort har larmet
    const rovare = (act: string) => {
      const s = SIM.createState(6, START); klockan(s);
      for (const c of SIM.klanerOf(s)) c.inst = -60;
      const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
      const vx = living(s).filter(p => ageOf(p, s.now) >= ALDER.vaktFran && ageOf(p, s.now) < ALDER.gammal && !SIM.isSick(p, s.now));
      const borta = vx[vx.length - 1];
      Object.assign(borta, SIM.freeNear(s, Math.floor(m.x) + 40, Math.floor(m.y))); borta.x += 0.5; borta.y += 0.5;
      borta.task = { act: 'samla', phase: 'do', tx: borta.x, ty: borta.y, until: s.now + 4 * TIM, carry: 0 };
      const f = rovarGang(s, 2, SIM.freeNear(s, Math.floor(m.x) - 22, Math.floor(m.y))); f.vantat = true; f.till = s.now + 20 * MIN; f.sedd = s.now; f.gissning = 2;
      const hemma = living(s).filter(p => p !== borta);
      for (const p of hemma) p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } };
      satt(s, hemma, act);
      const med = vx.filter(p => p !== borta);
      for (let i = 0; i < 5 && !f.bud; i++) SIM.rovarSteg(s, 1);
      return { n: med.length, jagare: f.bud ? 1 : 0, kvar: kvar(med) };
    };
    const vv = varg('vakt'), vs = varg('samla'), bv = bjorn('vakt'), bs = bjorn('samla'), rv = rovare('vakt'), rs = rovare('samla');
    const A = SIM.ACTS as Record<string, SIM.ActDef>;
    return [
      ['fältet motFara står på striden, vargjakten, björnjakten, budet till rövarna och vakten', ['strid', 'vargjakt', 'bjornjakt', 'larmbud', 'vakt'].every(a => A[a].motFara) && !A.samla.motFara],
      [`samma vuxna som samlar kallas till vargjakt (${vs.jagare} av ${vs.n}) och till björnjakt (${bs.jagare} av ${bs.n}), och en av dem springer som bud till den som inte hört om rövarna (${rs.jagare ? 'ja' : 'nej'})`, vs.jagare > 0 && bs.jagare > 0 && rs.jagare === 1],
      [`vargarna: vakterna kallas inte till vargjakt (${vv.jagare}) och står kvar på posten (${vv.kvar} av ${vv.n})`, vv.n > 0 && vv.jagare === 0 && vv.kvar === vv.n],
      [`björnen: vakterna kallas inte till björnjakt (${bv.jagare}) och står kvar på posten (${bv.kvar} av ${bv.n})`, bv.n > 0 && bv.jagare === 0 && bv.kvar === bv.n],
      [`rövarna: ingen vakt springer som bud (${rv.jagare ? 'en gör det' : 'ingen'}) och vakterna står kvar på posten (${rv.kvar} av ${rv.n})`, rv.n > 0 && rv.jagare === 0 && rv.kvar === rv.n],
    ] as [string, boolean][];
  },
};

SCENARIER.larmhandling = {
  text: 'Steg 16.3.128: försvaret vid larmet är en enda handling, forsvar, både mot vargarna och rövarna, och likadant hjälparen (larmhjalp) och budet (larmbud). Hotet står i uppgiftens fält hot och texten tas ur hotet: mot vargarna väntar kämparna vid elden ("Väntar på vargarna med vapen"), mot rövarna vid platsen gänget är på väg mot, förrådet ("Väntar på rövarna med vapen"). En sparad by med de gamla handlingarna får de nya med hotet på uppgiften',
  kor: () => {
    const { HOUR: TIM, MIN } = SIM;
    const vid = (p: SIM.Person, x: number, y: number) => Math.hypot(p.task!.tx - x, p.task!.ty - y);
    // vargarna (som scenariot vargskydd): en flock på två nio rutor från byn, sedd just nu
    const s = SIM.createState(1, START); s.kal = SIM.nyKalender(s.now, 0); klockan(s, 20); tandEld(s);
    for (let i = 0; i < 4; i++) SIM.newTing(s, 'fiskespjut', 1, SIM.BYN);
    kor(s, 0.2);
    const c = SIM.bynsMitt(s), id = s.vargNr = (s.vargNr ?? 0) + 1;
    (s.vargar ??= []).push({ id, vargar: [10_000_000 + id * 8, 10_000_001 + id * 8], x: c.x + 9, y: c.y, mx: c.x + 9, my: c.y, gar: s.now + 48 * TIM, hunger: 0.1, gor: 'stryker' });
    kor(s, 0.4);
    const e = SIM.eldPlats(s), vk = living(s).filter(p => p.task?.act === 'forsvar'), vh = living(s).filter(p => p.task?.act === 'larmhjalp');
    const vNamn = vk.map(p => SIM.taskName(p.task!));
    // rövarna (som scenariot rovarbud): gänget väntar utanför byn och har setts, alla har larmet; elden ligger långt från förrådet
    const t = SIM.createState(6, START); klockan(t);
    for (const k of SIM.klanerOf(t)) k.inst = -60;
    const z = SIM.zoneOf(t)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 };
    const f = rovarGang(t, 2, SIM.freeNear(t, Math.floor(m.x) - 22, Math.floor(m.y))); f.vantat = true; f.till = t.now + 40 * MIN; f.sedd = t.now; f.gissning = 2;
    for (const p of living(t)) { p.task = undefined; p.larm = { rovare: { t: t.now, vad: 'rovare', storlek: 2, led: 0, varnat: 1 } }; }
    kor(t, 0.1);
    const rk = living(t).filter(p => p.task?.act === 'forsvar'), rh = living(t).filter(p => p.task?.act === 'larmhjalp');
    const rNamn = rk.map(p => SIM.taskName(p.task!));
    // en sparad by från versionen före: de gamla handlingarna och vanorna blir de nya
    const g = SIM.createState(2, START), gl = living(g).slice(0, 4), gamla = ['forsvarRovare', 'hjalpaRovare', 'budRovare', 'forsvar'];
    gl.forEach((p, i) => { p.task = { act: gamla[i], phase: 'do', tx: p.x, ty: p.y, until: g.now + TIM, carry: 0 } as unknown as SIM.Task; p.habit = { forsvarRovare: 2, forsvar: 1 }; });
    const json = JSON.parse(JSON.stringify(g)) as SIM.State; json.v = 78;
    const ny = living(SIM.migrate(json)).slice(0, 4), nyTask = ny.map(p => `${p.task?.act}/${p.task?.hot}`);
    const ACTS = SIM.ACTS as Record<string, SIM.ActDef | undefined>;
    return [
      ['forsvarRovare, hjalpaRovare och budRovare finns inte längre i registret', !ACTS.forsvarRovare && !ACTS.hjalpaRovare && !ACTS.budRovare],
      [`vargarna: kämparna väntar med vapen (${vk.length}) med hotet vargarna på uppgiften, också hjälparna (${vh.length})`, vk.length > 0 && vk.every(p => p.task!.hot === 'varg') && vh.every(p => p.task!.hot === 'varg')],
      [`vargarna: handlingen heter "${vNamn[0]}"`, vNamn.length > 0 && vNamn.every(n => n === 'Väntar på vargarna med vapen')],
      [`vargarna: kämparna väntar vid elden (längst ${Math.max(0, ...vk.map(p => vid(p, e.x + 0.5, e.y + 0.5))).toFixed(1)} rutor)`, vk.length > 0 && vk.every(p => vid(p, e.x + 0.5, e.y + 0.5) < 4)],
      [`rövarna: samma handling (${rk.length} kämpar, ${rh.length} hjälpare) med hotet rövarna på uppgiften`, rk.length > 0 && rk.every(p => p.task!.hot === 'rovare') && rh.every(p => p.task!.hot === 'rovare')],
      [`rövarna: handlingen heter "${rNamn[0]}"`, rNamn.length > 0 && rNamn.every(n => n === 'Väntar på rövarna med vapen')],
      [`rövarna: kämparna väntar vid förrådet, dit gänget är på väg (längst ${Math.max(0, ...rk.map(p => vid(p, m.x, m.y))).toFixed(1)} rutor)`, rk.length > 0 && rk.every(p => vid(p, m.x, m.y) < 4)],
      [`en sparad by: ${gamla.join(', ')} blir ${nyTask.join(', ')}`, nyTask.join() === 'forsvar/rovare,larmhjalp/rovare,larmbud/rovare,forsvar/varg'],
      [`och vanorna läggs ihop (${JSON.stringify(ny[0]?.habit)})`, ny.every(p => p.habit?.forsvar === 3 && p.habit.forsvarRovare === undefined)],
    ] as [string, boolean][];
  },
};

SCENARIER.eldlockar = {
  text: 'Steg 16.3.132: en station som har sin egen eld och brinner gör arbetet vid den mer lockande, för alla stationseldar och inte bara smedjan: en faktor (STATIONSELD.brinner) i projektens poäng och i raderna i valet som säger sin handling (eldLockar i stationseld.ts). Den som bakar vid ugnen fortsätter hellre medan ugnen brinner, som smeden vid ässjan',
  kor: () => {
    const B = SIM.STATIONSELD.brinner;
    // en by med bakugn, mjöl, vatten och ved, där brödet fattas; ugn: ugnens eld brinner redan
    const by = (ugnBrinner: boolean) => {
      const s = SIM.createState(1, START); klockan(s, 10);
      const ugn = { id: 991, k: 'bakugn', x: 2, y: 8, kvar: 0 } as SIM.Station, ort = { id: 992, k: 'ortkok', x: 8, y: 2, kvar: 0 } as SIM.Station, smedja = { id: 993, k: 'smedja', x: 12, y: 8, kvar: 0 } as SIM.Station, rok = { id: 994, k: 'rokeri', x: 2, y: 2, kvar: 0 } as SIM.Station;
      s.stationer = [...(s.stationer ?? []), ugn, ort, smedja, rok];
      if (ugnBrinner) ugn.eld = { ved: 3, lit: 1 };
      SIM.setAmount(s, 'ved', 100); SIM.setAmount(s, 'grenar', 60); SIM.setAmount(s, 'torrgras', 60); SIM.setAmount(s, 'mjol', 20); SIM.setAmount(s, 'brod', 0); setFood(s, 60);
      for (const k of ['mossa', 'sten', 'flinta']) SIM.setAmount(s, k, 40); for (const f of SIM.FROSORTER) SIM.setAmount(s, f, SIM.utsade(s, f));
      const vx = vuxna(s);
      for (const p of vx) { p.tek = { ...(p.tek ?? {}), bakugn: 1 }; p.skill.matlagning = SIM.MATLAG.brannFull; }
      medVatska(s, vx[0], 'vattensack', 'vatten', 1);
      return { s, ugn, ort, smedja, rok, vx };
    };
    // bakningens poäng på Förbättra för samma person med samma slump, med kall och med brinnande ugn
    const k = by(false), p = k.vx[0], rngs = JSON.stringify(p.rngs ?? {});
    Object.assign(p, { rest: 1, toa: 1, torst: 1, hunger: 1, social: 1, warm: 1, task: undefined });
    const bakSc = () => { p.rngs = JSON.parse(rngs); return SIM.forbattraKandidater(k.s, p).find(x => x.id === 'baka')?.sc ?? 0; };
    const kall = bakSc(); k.ugn.eld = { ved: 3, lit: 1 }; const varm = bakSc(); k.ugn.eld = undefined;
    // alla stationseldar: ugnen, örtköket, ässjan och rökeriet, men bara för arbetet vid den station som brinner
    const lockar = (t: SIM.Station, act: string) => { const fore = SIM.eldLockar(k.s, act); t.eld = { ved: 1, lit: 1 }; const efter = SIM.eldLockar(k.s, act), annat = SIM.eldLockar(k.s, 'samla'); t.eld = undefined; return { fore, efter, annat }; };
    const la = [lockar(k.ugn, 'baka'), lockar(k.ort, 'koka_salva'), lockar(k.smedja, 'smida'), lockar(k.rok, 'roka')];
    const rokRad = SIM.ARBETEN.find(r => r.id === 'roka')?.act;
    // verkan: samma by med samma slump, med kall och med brinnande ugn; hur ofta väljer de vuxna att baka
    const valen = (ugnBrinner: boolean) => {
      const b = by(ugnBrinner); let n = 0, alla = 0;
      for (let varv = 0; varv < 40; varv++) for (const q of b.vx) {
        Object.assign(q, { rest: 1, toa: 1, torst: 1, hunger: 1, social: 1, warm: 1, task: undefined });
        SIM.chooseTask(b.s, q); alla++; if (q.task?.act === 'baka') n++;
        q.task = undefined; b.s.now += SIM.MIN;
        if (ugnBrinner) b.ugn.eld = { ved: 3, lit: 1 };
      }
      return { n, alla };
    };
    const vk = valen(false), vb = valen(true);
    return [
      [`balanstalet STATIONSELD.brinner (${B}) ersätter smedjans eget (SMIDE.brinner ${'brinner' in SIM.SMIDE ? 'finns kvar' : 'borta'}, smidaFaktor ${'smidaFaktor' in SIM ? 'finns kvar' : 'borta'})`, B > 1 && !('brinner' in SIM.SMIDE) && !('smidaFaktor' in SIM)],
      [`varje stationseld lockar till arbetet vid den när den brinner: bakugnen, örtköket, ässjan och rökeriet (${la.map(x => `${x.fore}→${x.efter}`).join(', ')}), och inte till annat arbete (${la.map(x => x.annat).join(', ')})`, la.every(x => x.fore === 1 && x.efter === B && x.annat === 1)],
      [`raden roka i ARBETEN säger sin handling (${rokRad}), så att rökeriets eld väger in i poängen`, rokRad === 'roka'],
      [`bakningens poäng är ${B} gånger större när ugnen redan brinner (${kall.toFixed(3)} → ${varm.toFixed(3)})`, kall > 0 && Math.abs(varm - kall * B) < 1e-9],
      [`den som bakar vid ugnen fortsätter hellre medan den brinner: de vuxna väljer att baka oftare (kall ugn ${vk.n} av ${vk.alla} val, brinnande ugn ${vb.n} av ${vb.alla})`, vb.n > vk.n],
    ] as [string, boolean][];
  },
};

SCENARIER.fyndrad = {
  text: 'Steg 16.3.133: det samlaren tar ur marken står på fyndens rader i FYND (fältet samlas, och utanRikedom för det som inte räknas i rikedomen, som svampen och honungen), och listorna lagren och lagrenPa byggs ur fälten. Ett nytt fynd med fältet samlas och ingen annan ändring ligger på rutorna och plockas av den som samlar, och räknas i rikedomen bara utan utanRikedom',
  kor: () => {
    const F = SIM.FYND as unknown as Record<string, unknown>, IDS = SIM.FYND_IDS as string[], UT = SIM.UTTAG_IDS as string[];
    const fore = { ur: [...SIM.lagren('samla')], pa: [...SIM.lagrenPa('samla')] };
    const medFalt = IDS.filter(k => (SIM.FYND as Record<string, { samlas?: string }>)[k].samlas === 'samla');
    // två nya fynd: rader i FYND med fältet samlas (det ena med utanRikedom), som växer överallt på land utanför byn och växer
    // inte tillbaka under provet; ingen annan ändring (raderna med uttag läggs sist, som i DEF)
    const rad = (namn: string, utan: boolean) => ({
      namn, grupp: 'vaxter', ikon: 'svamp', farg: 0x808080, topp: 1, saker: 2, samlas: 'samla', ...(utan ? { utanRikedom: true } : {}),
      bas: (s: SIM.State, i: number) => SIM.groundOf(s).tiles[i] === SIM.T.Vatten ? 0 : 1,
      uttag: { full: 1, reach: 0, regrow: [0, 0, 0, 0] },
    });
    F.provbar = rad('Provbär', false); F.provsvamp = rad('Provsvamp', true);
    IDS.push('provbar', 'provsvamp'); UT.push('provbar', 'provsvamp');
    try {
      const ur = [...SIM.lagren('samla')] as string[], pa = [...SIM.lagrenPa('samla')] as string[];
      // en vuxen samlar i tre timmar på den rikaste platsen nära byn
      const s = SIM.createState(3, START); klockan(s, 9);
      const p = vuxna(s)[0], c = SIM.bynsMitt(s);
      let mal = { x: c.x, y: c.y }, mest = 0;
      for (let y = Math.floor(c.y) - 15; y <= c.y + 15; y++) for (let x = Math.floor(c.x) - 15; x <= c.x + 15; x++) {
        if (x < 1 || y < 1 || x >= SIM.W - 1 || y >= SIM.H - 1 || SIM.blocked(s, x, y)) continue;
        const n = SIM.sakerPaMarken(s, 'samla', x, y).reduce((a, q) => a + q.n, 0); if (n > mest) { mest = n; mal = { x: x + 0.5, y: y + 0.5 }; }
      }
      const paRutan = SIM.sakerPaMarken(s, 'samla', Math.floor(mal.x), Math.floor(mal.y));
      const nya = (k: string) => paRutan.find(q => q.k === k)?.n ?? 0;
      const rikNy = SIM.richness(s, 'samla', mal.x, mal.y), rikBar = SIM.richness(s, 'provbar' as SIM.Lager, mal.x, mal.y), rikGamla = fore.ur.reduce((a, j) => a + SIM.richness(s, j as SIM.FyndId, mal.x, mal.y), 0);
      let h = 0;
      while (h < 3 * STEG_TIM) {
        if (p.task?.act !== 'samla') { SIM.avbryt(s, p); Object.assign(p, { hunger: 1, rest: 1, social: 1, toa: 1, torst: 1, warm: 1 }); p.task = { act: 'samla', phase: 'go', tx: mal.x, ty: mal.y, until: s.now + 3 * HOUR, carry: 0, dark: false, why: 'Samlar' } as SIM.Task; }
        SIM.step(s, BEAT); h++;
      }
      const tagit = (k: string) => (SIM.takenOf(s) as Record<string, Float32Array>)[k]?.reduce((a, v) => a + v, 0) ?? 0;
      const tb = tagit('provbar'), ts = tagit('provsvamp');
      return [
        [`fälten står på raderna: ${medFalt.join(', ')} har samlas, och lagren (${fore.ur.join(', ')}) och lagrenPa (${fore.pa.join(', ')}) är desamma som förut`, fore.ur.join() === 'bar,rotter' && fore.pa.join() === 'bar,rotter,kantarell,spindling,honung'],
        [`de nya raderna kommer med: i rikedomen den utan utanRikedom (${ur.join(', ')}), på rutan båda (${pa.join(', ')})`, ur.includes('provbar') && !ur.includes('provsvamp') && pa.includes('provbar') && pa.includes('provsvamp')],
        [`rikedomen för samlaren räknar det nya fyndet (${rikNy.toFixed(2)} = ${rikGamla.toFixed(2)} + ${rikBar.toFixed(2)}), inte det utanför rikedomen`, rikBar > 0 && Math.abs(rikNy - rikGamla - rikBar) < 1e-9],
        [`båda ligger som saker på rutan (provbär ${nya('provbar')}, provsvamp ${nya('provsvamp')})`, nya('provbar') > 0 && nya('provsvamp') > 0],
        [`samlaren plockar dem på tre timmar: uttaget ur provbären ${tb.toFixed(2)} och provsvampen ${ts.toFixed(2)}`, tb > 0 && ts > 0],
      ] as [string, boolean][];
    } finally {
      delete F.provbar; delete F.provsvamp;
      for (const k of ['provbar', 'provsvamp']) { IDS.splice(IDS.indexOf(k), 1); UT.splice(UT.indexOf(k), 1); }
    }
  },
};

SCENARIER.gastvapen = {
  text: 'Steg 16.3.134: gästens vapen är det ting hen bär i handen som är ett vapen (en sak i SAKER med en rad i VAPEN), i stället för det första som inte är ett baner. En gäst som bär en fackla och ett spjut i händerna slåss med spjutet, och facklan blir kvar i handen när gästen får ett annat vapen',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 12);
    const f = rovarGang(s, 1), r = SIM.rovarna(s, f)[0];
    // rövaren har facklan i handen först och spjutet efter, och inget annat
    s.gastTing = (s.gastTing ?? []).filter(t => t.agare !== r.id);
    const ge = (k: string) => s.gastTing!.push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k, c: 1, agare: r.id, hos: r.id });
    ge('fackla'); ge('flintspjut');
    const vapen = SIM.gastVapen(s, r);
    // striden mot en vuxen i byn: rövarens kämpe har spjutet
    const z = SIM.zoneOf(s)!, m = { x: z.x + z.w / 2, y: z.y + z.h / 2 }; SIM.stallUpp(s, f, m.x + 2, m.y);
    const mot = vuxna(s).slice(0, 1); for (const p of mot) { Object.assign(p, SIM.freeNear(s, m.x - 1, m.y)); p.task = undefined; }
    const strid = SIM.kartStridBorja(s, 'skada', [mot, [r]], 'rövare vid byn', { typ: 'rovare', egen: true, flock: f.id });
    const kampe = strid.st.kampar.find(k => k.sida === 1)!;
    // bara facklan i handen: inget vapen. Ett nytt vapen i handen tar spjutets plats, och facklan blir kvar
    const s2 = SIM.createState(3, START), f2 = rovarGang(s2, 1), r2 = SIM.rovarna(s2, f2)[0];
    s2.gastTing = (s2.gastTing ?? []).filter(t => t.agare !== r2.id);
    s2.gastTing.push({ id: -(s2.gastTingNr = (s2.gastTingNr ?? 0) + 1), k: 'fackla', c: 1, agare: r2.id, hos: r2.id });
    const utan = SIM.gastVapen(s2, r2);
    SIM.gastVapenSatt(s2, r2, 'flintspjut'); SIM.gastVapenSatt(s2, r2, 'kniv');
    const iHanden = (s2.gastTing ?? []).filter(t => t.hos === r2.id).map(t => t.k).sort();
    return [
      [`gästen med facklan och spjutet i händerna har spjutet som vapen (${vapen ?? 'inget'})`, vapen === 'flintspjut'],
      [`och slåss med spjutet (${kampe.vapen})`, kampe.vapen === 'flintspjut'],
      [`den som bara har facklan i handen har inget vapen (${utan ?? 'inget'})`, utan === undefined],
      [`ett nytt vapen ersätter det gamla, och facklan blir kvar i handen (${iHanden.join(', ')})`, iHanden.join(',') === 'fackla,kniv' && SIM.gastVapen(s2, r2) === 'kniv'],
    ];
  },
};

SCENARIER.egenlon = {
  text: 'Steg 16.3.135: den som får lön ur en del av budgeten vill att den delen är större, för alla delar med lön och med ett gemensamt balanstal (LON.egen), i stället för att bara den som står vakt just då vill ge mer till vakterna. En bärare som byn anställt för förrådet röstar för en större del till förrådet, och samma person utan lön röstar emot. Vaktens röst om vakternas del är densamma vare sig hen står på posten eller vilar, och den som står vakt utan lön vill inte ge vakterna mer än andra',
  kor: () => {
    const s = SIM.createState(6, START); utanStartKlader(s); klockan(s, 12);
    const DAY = 24 * HOUR;
    medLagar(s, [{ id: 'skatt', t: s.now - 3 * DAY, straff: 4, av: living(s)[0].id, om: '' }, { id: 'lon', t: s.now - DAY, straff: 0, av: living(s)[0].id, om: '' }]);
    const [p, v] = vuxna(s);
    const fr = SIM.FRAGOR.budget;
    // budgeten har delarna förrådet och vakterna med den vikt p och v vill ge dem utan lön
    p.anst = undefined; v.anst = undefined;
    const pForr = SIM.budgetVill(s, p, 'forradet'), vVakt = SIM.budgetVill(s, v, 'vakter');
    s.budget = { delar: [{ id: 'forradet', vikt: pForr }, { id: 'vakter', vikt: vVakt }] };
    const storreForr = { id: 'forradet', v: Math.min(1, pForr + 0.25) }, storreVakt = { id: 'vakter', v: Math.min(1, vVakt + 0.25) };
    const rost = (q: SIM.Person, d: Record<string, unknown>) => fr.rost(s, q, d as never).v;
    const utanLon = rost(p, storreForr);
    // bäraren anställs av byn för förrådet
    p.anst = { av: SIM.BYN, arb: 'forradet', w: 0.5 };
    const medLon = rost(p, storreForr), pForrLon = SIM.budgetVill(s, p, 'forradet');
    // samma lön för vägarna och byggena: delen hen får lön ur är den hen vill ge mer
    const pVag = SIM.budgetVill(s, p, 'vagar');
    p.anst = { av: SIM.BYN, arb: 'vagar', w: 0.5 };
    const pVagLon = SIM.budgetVill(s, p, 'vagar'), pForrVag = SIM.budgetVill(s, p, 'forradet');
    // vakten: står på posten utan lön, och sedan anställd, på posten och vilande
    const uppdrag = (act: SIM.Act) => { v.task = { act, phase: 'do', tx: v.x, ty: v.y, until: s.now + DAY, carry: 0 }; };
    uppdrag('vakt'); const postUtan = SIM.budgetVill(s, v, 'vakter'), postUtanRost = rost(v, storreVakt);
    v.anst = { av: SIM.BYN, arb: 'vakt', w: 0.5 };
    const postMed = SIM.budgetVill(s, v, 'vakter'), postMedRost = rost(v, storreVakt);
    uppdrag('vila'); const vilarMed = SIM.budgetVill(s, v, 'vakter'), vilarMedRost = rost(v, storreVakt);
    const egen = SIM.LON.egen;
    return [
      [`bäraren med lön ur förrådet vill ge förrådet mer (${pForr} utan lön, ${pForrLon} med)`, Math.abs(pForrLon - Math.min(1, pForr + egen)) < 1e-9 && pForrLon > pForr],
      [`och röstar för en större del till förrådet (${medLon}), medan samma person utan lön röstar emot (${utanLon})`, medLon > 0 && utanLon < 0],
      [`den som får lön ur vägarna vill ge vägarna mer (${pVag} mot ${pVagLon}) och förrådet som utan lön (${pForrVag})`, pVagLon > pVag && Math.abs(pForrVag - pForr) < 1e-9],
      [`den som står vakt utan lön vill inte ge vakterna mer (${postUtan} mot ${vVakt}) och röstar inte för mer (${postUtanRost})`, Math.abs(postUtan - vVakt) < 1e-9 && postUtanRost < 0],
      [`vakten med lön vill ge vakterna mer, lika mycket på posten som när hen vilar (${postMed} och ${vilarMed})`, postMed > vVakt && Math.abs(postMed - vilarMed) < 1e-9],
      [`och rösten är densamma på posten och vilande (${postMedRost} och ${vilarMedRost}), för en större del`, postMedRost > 0 && postMedRost === vilarMedRost],
    ];
  },
};

// steg 16.3.137: det som lämnas hos ett mål går genom registret LAMNA, och att en handling behåller det den bär är ett fält i ACTS
SCENARIER.lamnaborda = {
  text: 'Steg 16.3.137: den som ställer fram varor lämnar dem på varubordet när hen kommer fram (LAMNA i steg.ts), och det som bärs tillbaka från varubordet läggs i förrådet som ägarens; att elden behåller bördan och resan vagnen är fältet behaller i ACTS, som barHem läser, och en annan handling med fältet behåller sin börda på samma sätt',
  kor: () => {
    // barHem ur fältet behaller
    const uppgift = (act: SIM.Act, x: Partial<SIM.Task>) => ({ act, phase: 'do', tx: 0, ty: 0, until: 0, carry: 0, why: '', ...x }) as SIM.Task;
    const ved = { items: { ved: 2 } }, ting = { ting: [1] };
    const elda = SIM.barHem(uppgift('elda', ved)), bara = SIM.barHem(uppgift('bara', ved));
    const resaTing = SIM.barHem(uppgift('resa', ting)), resaBorda = SIM.barHem(uppgift('resa', ved)), baraTing = SIM.barHem(uppgift('bara', ting));
    const rad = SIM.ACTS.samla, fore = rad.behaller;
    rad.behaller = 'borda'; const samlaMed = SIM.barHem(uppgift('samla', ved));
    rad.behaller = fore; const samlaUtan = SIM.barHem(uppgift('samla', ved));
    // i byn: ägaren bär en vara till varubordet och kommer fram
    const { s, p, f, vux } = foretagBy(['affar']);
    for (const q of s.people) q.task = undefined;
    const v1 = SIM.stationSite(s, 'varubord')!;
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: v1.x, y: v1.y, rot: v1.rot, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    const k = 'metspo';
    s.ting = SIM.tingOf(s).filter(t => t.k !== k); for (const q of SIM.living(s)) q.bruk = undefined;
    for (const q of vux) SIM.laggIn(s, 'silver', 60, q.id);
    const a1 = SIM.addTool(s, k as never, p), a2 = SIM.addTool(s, k as never, p); a2.agare = a1.agare = p.id;
    SIM.placeTools(s); for (const q of vux) SIM.saknarNu(s, q);
    const val = a1.x !== undefined && a1.y !== undefined ? { h: { k, n: 1, x: a1.x, y: a1.y } } : undefined; // (metspöt i ägarens förråd)
    const framme = (t: SIM.Task) => { const d = SIM.backSpot(s, t); t.phase = 'back'; t.tx = d.x; t.ty = d.y; p.x = d.x; p.y = d.y; SIM.step(s, 2); return d; };
    let pa = false, slut = false, tillbakaHyllan = true, iForradet = false, tillbakaSlut = false;
    if (val) {
      const h = val.h;
      p.x = h.x + 0.5; p.y = h.y + 0.5;
      const t = p.task = { act: 'stallaFram', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id, tool: h.k } as SIM.Task;
      SIM.stallaKlar(s, p, t);
      const d = framme(t), g = SIM.hyllan(s, f).find(q => q.k === k);
      pa = !!g && g.x === Math.floor(d.x) && g.y === Math.floor(d.y); slut = p.task !== t;
      // samma vara bärs tillbaka från varubordet: den läggs i förrådet som ägarens
      if (g) {
        p.x = g.x + 0.5; p.y = g.y + 0.5;
        const u = p.task = { act: 'stallaFram', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', ref: f.id, tool: k } as SIM.Task;
        SIM.stallaKlar(s, p, u);
        const e = framme(u);
        tillbakaHyllan = SIM.hyllan(s, f).some(q => q.k === k);
        iForradet = SIM.lying(s).some(q => q.k === k && q.agare === p.id && q.x === Math.floor(e.x) && q.y === Math.floor(e.y));
        tillbakaSlut = p.task !== u;
      }
    }
    return [
      [`den som eldar behåller bördan, den som bär den bär hem den (${elda}, ${bara})`, !elda && bara],
      [`resan behåller vagnen men bär hem bördan (${resaTing}, ${resaBorda}), den som bär ett redskap bär hem det (${baraTing})`, !resaTing && resaBorda && baraTing],
      [`samlandet behåller bördan bara med fältet behaller på sin rad (${samlaMed}, ${samlaUtan})`, !samlaMed && samlaUtan],
      [`metspöt ligger i ägarens förråd (${val?.h.x}, ${val?.h.y})`, !!val],
      [`framme vid varubordet ställs varan där, och arbetet är klart`, pa && slut],
      [`varan som bärs tillbaka hamnar i förrådet som ägarens och inte på varubordet`, !tillbakaHyllan && iForradet && tillbakaSlut],
    ];
  },
};

// steg 16.3.138: tänddonens slitage går genom registret IGNITERS (fälten slits och slar), och det som går sönder skriver sin
// text ur sin rad i SAKER (fältet trasig)
SCENARIER.tanddon = {
  env: { BALANS: 'eld.flintSprack=0.2' },
  text: 'Steg 16.3.138: bågborren slits genom fältet slits i IGNITERS som eldstålet och går sönder efter sina försök, och texten i loggen kommer ur borrens rad i SAKER; flintan som slår (utan redskap) och flintan som stålet slås mot spricker genom fältet slar med samma chans och samma villkor: lika ofta mot stål som mot sten vid misslyckade försök, och aldrig när elden tar',
  kor: () => {
    const { IGNITERS, ELD, SAKER, tryLight, igniterOf, newTing, nTools, amountOf, setAmount, BYN } = SIM;
    const ny = () => {
      const s = SIM.createState(1, START); klockan(s, 10); tandEld(s, 6);
      setAmount(s, 'torrgras', 4000); setAmount(s, 'grenar', 4000); setAmount(s, 'ved', 400); setAmount(s, 'naver', 0); setAmount(s, 'flinta', 2000);
      const p = vuxna(s)[0]; s.people = [p]; // bara hen, så att ingen annan tar hö och grenar
      return { s, p };
    };
    const forsok = (s: SIM.State, p: SIM.Person) => { s.fire.lit = false; s.fire.tries = 0; return tryLight(s, p); };
    // bågborren: fältet slits på sin rad, och den går sönder efter sina försök
    const bo = IGNITERS.find(i => i.id === 'bagborr')!, st = IGNITERS.find(i => i.id === 'eldstal')!;
    const b = ny(); newTing(b.s, 'bagborr', 1, BYN); b.p.tek = { ...b.p.tek, bagborr: 1 };
    const tr = SAKER.bagborr!.trasig!, text0 = tr.text;
    tr.text = 'Provtext: {namn}s borr gick av.'; // texten läses ur raden i SAKER
    const c0 = bo.chance; bo.chance = 0;
    const med = igniterOf(b.s, b.p)?.id;
    let n = 0;
    while (nTools(b.s, 'bagborr') > 0 && n < 300) { forsok(b.s, b.p); n++; }
    bo.chance = c0; tr.text = text0;
    const iLoggen = b.s.log.some(e => e.text.startsWith('Provtext: ') && e.text.includes('borr gick av')), raknad = (b.s.stat?.[tr.stat] ?? 0) === 1;
    // flintan spricker lika ofta mot stål som mot sten (chansen höjd i env så att det syns på några hundra försök)
    const spricker = (stal: boolean, chans: number, N: number) => {
      const { s, p } = ny();
      const t = stal ? newTing(s, 'eldstal', 1, BYN) : undefined;
      if (stal) p.tek = { ...p.tek, smedja: 1 };
      const ig = igniterOf(s, p)!, c = ig.chance; ig.chance = chans;
      const fl0 = amountOf(s, 'flinta');
      for (let i = 0; i < N; i++) { if (t) t.c = 1; forsok(s, p); }
      ig.chance = c;
      return { ig: ig.id, n: fl0 - amountOf(s, 'flinta'), stat: s.stat?.[SAKER.flinta!.trasig!.stat] ?? 0, eld: s.fire.log.some(e => e.k === 'sprack'), logg: s.log.some(e => e.text === `Flintan som ${p.name} slog med sprack.`) };
    };
    const sten = spricker(false, 0, 600), stal = spricker(true, 0, 600);
    const stenTar = spricker(false, 1000, 200), stalTar = spricker(true, 1000, 200); // chansen så hög att varje försök tar
    const kvot = stal.n / Math.max(1, sten.n);
    return [
      [`bågborren har fältet slits (${bo.slits}) som eldstålet (${st.slits}), och flintan slår och slås mot (${IGNITERS.find(i => i.id === 'flinta')?.slar}, ${st.slar})`, bo.slits === 60 && st.slits === 400 && IGNITERS.find(i => i.id === 'flinta')?.slar === 'flinta' && st.slar === 'flinta'],
      [`den som kan tekniken tänder med borren (${med}), och den går sönder efter ${n} försök`, med === 'bagborr' && n >= 50 && n <= 70],
      [`när borren går sönder räknas den och syns i loggen med texten ur sin rad i SAKER`, iLoggen && raknad],
      [`flintan spricker vid misslyckade försök med båda tänddonen (${sten.ig}: ${sten.n} av 600, ${stal.ig}: ${stal.n} av 600)`, sten.ig === 'flinta' && stal.ig === 'eldstal' && sten.n > 60 && stal.n > 60 && ELD.flintSprack === 0.2],
      [`lika ofta mot stål som mot sten (kvoten ${kvot.toFixed(2)})`, kvot > 0.8 && kvot < 1.25],
      [`varje sprucken flinta räknas (${sten.stat} och ${stal.stat}) och syns i eldens logg och i byns logg med texten ur flintans rad i SAKER`, sten.stat === sten.n && stal.stat === stal.n && sten.eld && stal.eld && sten.logg && stal.logg],
      [`när elden tar spricker ingen flinta, med stål eller sten (${stenTar.n} och ${stalTar.n} av 200)`, stenTar.n === 0 && stalTar.n === 0 && stenTar.ig === 'flinta' && stalTar.ig === 'eldstal'],
    ];
  },
};

// steg 16.3.139: ett misslyckat försök att tända gör inte nästa lättare; försöket övar hantverket som andra handlingar
SCENARIER.tandovning = {
  env: { BALANS: 'eld.flintSprack=0' },
  text: 'Steg 16.3.139: ett misslyckat försök att tända gör inte nästa lättare. Med samma skicklighet lyckas det tionde försöket sedan elden brann lika ofta som det första (förut nästan dubbelt så ofta), och den väntade tiden för försöken är tiden för ett försök delad med chansen. Varje försök övar hantverket som andra handlingar: den som försöker tända många gånger blir skickligare, får större chans och kortare väntad tid, medan den som inte tänder står still',
  kor: () => {
    const { IGNITERS, ELD, tryLight, igniterOf, forsokTid, setAmount } = SIM;
    const ny = () => {
      const s = SIM.createState(1, START); klockan(s, 10); tandEld(s, 6);
      for (const k of ['torrgras', 'grenar', 'ved', 'flinta']) setAmount(s, k, 40000);
      setAmount(s, 'naver', 0);
      const v = vuxna(s), p = v[0]!, q = v[1]!; s.people = [p, q]; // bara de två, så att ingen annan tar hö och grenar
      return { s, p, q };
    };
    // andelen lyckade försök när elden har misslyckats fore gånger sedan den brann, med samma skicklighet varje gång
    const andel = (fore: number, N: number) => {
      const { s, p } = ny(), sk = p.skill.hantverk, ig = igniterOf(s, p)!, c0 = ig.chance;
      s.fire.lit = false; s.fire.tries = 0;
      const c1 = ig.minutes * 60 / forsokTid(s, p, s.fire); // chansen för ett försök (forsokTid = försökets tid / chansen)
      ig.chance = c0 * 0.3 / c1; // runt 0,3 så att skillnaden syns på några tusen försök
      let ja = 0;
      for (let i = 0; i < N; i++) { p.skill.hantverk = sk; s.fire.lit = false; s.fire.tries = fore; if (tryLight(s, p)) ja++; }
      ig.chance = c0;
      return ja / N;
    };
    const forsta = andel(0, 4000), tionde = andel(9, 4000), kvot = tionde / forsta;
    // övningen: p försöker 400 gånger utan att lyckas, q gör inget
    const { s, p, q } = ny(), ig = igniterOf(s, p)!, c0 = ig.chance;
    s.fire.lit = false; s.fire.tries = 0;
    const p0 = p.skill.hantverk, q0 = q.skill.hantverk, t0 = forsokTid(s, p, s.fire);
    ig.chance = 0;
    for (let i = 0; i < 400; i++) { s.fire.lit = false; tryLight(s, p); }
    ig.chance = c0;
    const t1 = forsokTid(s, p, s.fire), p1 = p.skill.hantverk, q1 = q.skill.hantverk;
    const gammal = 'forsokLara' in (ELD as Record<string, unknown>);
    return [
      [`balanstalet för lärandet av försöken finns inte (ELD.forsokLara) och tänddonen är kvar (${IGNITERS.length})`, !gammal && IGNITERS.length > 0],
      [`det tionde försöket lyckas lika ofta som det första för samma skicklighet (${forsta.toFixed(3)} och ${tionde.toFixed(3)}, kvoten ${kvot.toFixed(2)})`, forsta > 0.25 && forsta < 0.35 && kvot > 0.88 && kvot < 1.12],
      [`den som försöker tända 400 gånger blir skickligare i hantverket (${p0.toFixed(2)} -> ${p1.toFixed(2)})`, p1 - p0 > 0.3],
      [`den som inte tänder står still (${q0.toFixed(2)} -> ${q1.toFixed(2)})`, Math.abs(q1 - q0) < 1e-9],
      [`skickligheten gör nästa tändning lättare för hen själv: väntad tid ${(t0 / 60).toFixed(1)} -> ${(t1 / 60).toFixed(1)} min`, t1 < t0],
    ];
  },
};

// steg 16.3.140: en sak är en behållare när den står i något VATSKOR[v].i, och hur mycket den rymmer och vad den heter i texten
// står i fältet kar på dess rad i SAKER; resans packning väljer bland sakerna med klunkar
SCENARIER.karrad = {
  text: 'Steg 16.3.140: en sak är en behållare när den står i något VATSKOR[v].i, och hur mycket den rymmer och vad den heter i texten står i fältet kar på dess rad i SAKER. Resans packning väljer bland sakerna med fältet klunkar i stället för att fråga efter vattensäcken, och inga klunkar ligger på lerkrukorna. En ny behållare med fälten (lägeln) och ingen annan ändring fylls till det den rymmer, töms och blir kvar tom, och packas för resan i stället för vattensäcken när byn har den',
  kor: () => {
    const SK = SIM.SAKER as Record<string, SIM.SakDef | undefined>, LIST = SIM.SAK_LIST as string[], VI = SIM.VATSKOR.vatten.i as string[];
    const krukorUtan = ['lerkruka_liten', 'lerkruka_mellan', 'lerkruka_stor'].every(k => SK[k]?.klunkar === undefined && (SK[k]?.kar?.rymmer ?? 0) > 1);
    const fore = SIM.vattenSak();
    // en ny behållare: bara en rad i SAKER med fälten kar och klunkar, och raden i VATSKOR.vatten.i
    SK.lagel = { namn: 'Lägel', skaffa: { av: { virke: 1, rep: 1 }, min: 5, tek: 'tunna' }, vikt: 2, klunkar: 12, stack: 1, mapp: 'Redskap', slits: 0.0001, redskap: true, kar: { rymmer: 3, den: 'lägeln', en: 'lägeln' } };
    LIST.push('lagel'); VI.push('lagel');
    try {
      // fylls, töms och blir kvar: en by där lägeln är den enda behållaren
      const s = SIM.createState(3, START), p = vuxna(s)[0]!;
      s.ting = SIM.tingOf(s).filter(t => !SIM.arBehallare(t.k));
      const l = SIM.addTool(s, 'lagel', p);
      const ledig = SIM.ledigFor(s, 'vatten') === l, fylld = SIM.fyllVatska(s, 'vatten', 10) === l, i = l.inne?.n ?? 0;
      const tog = SIM.taVatska(s, 'vatten', 5), tom = !l.inne && SIM.tingOf(s).includes(l) && SIM.ledigFor(s, 'vatten') === l;
      // packningen: samma by och samma mål med vattensäckar och med lägeln
      const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!, v = SIM.varldMark(s0)!, hb = SIM.byPlats(vl0, vl0.huvud!)!;
      klockan(s0, 10);
      const [a, b] = SIM.living(s0).filter(q => SIM.ageOf(q, s0.now) >= 18 && SIM.kanGa(q) && q.pregnantSince === undefined);
      const by = (sack: number, lag: number) => {
        const t = SIM.cloneState(s0);
        t.ting = SIM.tingOf(t).filter(q => q.k !== 'vattensack' && q.k !== 'lagel');
        for (let j = 0; j < sack; j++) SIM.addTool(t, 'vattensack', a!);
        for (let j = 0; j < lag; j++) SIM.addTool(t, 'lagel', a!);
        return t;
      };
      // målet: den plats inom tre dygn med den längsta sträckan utan vatten där säckarna behövs
      // och målet med den kortaste vägen där säckarna ensamma behöver mer vatten än en lägel rymmer (minst två säckar)
      let mal: number | undefined, torr = 0, mal2: number | undefined, dygn2 = Infinity;
      for (const q of vl0.platser ?? []) {
        const vd = q.nr === hb.nr ? undefined : SIM.vagDygn(s0, hb.y * v.w + hb.x, q.y * v.w + q.x);
        if (!vd) continue;
        const t = by(4, 0), sl = SIM.nyttSallskap(t, t.people.find(x => x.id === a!.id)!, q.nr, 'handel')!; SIM.foljMed(t.varld!, sl, t.people.find(x => x.id === b!.id)!);
        const pb = SIM.packbehov(t, sl);
        if (pb && pb.ryms && pb.vatten * SIM.klunkarAv('vattensack') > 12 && pb.vatten < 2 * SIM.RESA.sackar && vd.dygn < dygn2) { mal2 = q.nr; dygn2 = vd.dygn; }
        if (vd.dygn > 3 || vd.torr <= torr) continue;
        if (pb && pb.vatten > 0 && pb.vatten < 2 * SIM.RESA.sackar) { mal = q.nr; torr = vd.torr; }
      }
      const packa = (sack: number, lag: number, m = mal) => {
        const t = by(sack, lag), sl = SIM.nyttSallskap(t, t.people.find(x => x.id === a!.id)!, m!, 'handel')!; SIM.foljMed(t.varld!, sl, t.people.find(x => x.id === b!.id)!);
        const pb = SIM.packbehov(t, sl), ok = SIM.borjaPacka(t, sl);
        return { pb, ok, att: { ...sl.att } };
      };
      const sack = packa(4, 0), lag = packa(0, 4), bada = packa(4, 4), sack2 = packa(4, 0, mal2), blandat = packa(4, 1, mal2);
      const klunkar = (x: typeof sack) => SIM.fullaKlunkar(x.pb?.vattenPack ?? {}), packat = (x: typeof sack) => SIM.fullaKlunkar(x.att);
      const bara = (x: typeof sack, k: string) => Object.keys(x.pb?.vattenPack ?? {}).every(q => q === k);
      return [
        [`inga klunkar på lerkrukorna, som rymmer det fältet kar säger, och utan den nya saken packas vattensäcken (${fore})`, krukorUtan && fore === 'vattensack'],
        [`lägeln är en behållare för vatten men inte för vin, rymmer ${SIM.karRymmer(l)} och heter "${SIM.karText('lagel', 'den')}" i texten`, SIM.arBehallare('lagel') && !(SIM.VATSKOR.vin.i as string[]).includes('lagel') && SIM.karRymmer(l) === 3 && SIM.karText('lagel', 'den') === 'lägeln'],
        [`lägeln är den lediga behållaren och fylls till det den rymmer (${i} av 10)`, ledig && fylld && i === 3],
        [`den töms (${tog} tagna av 5) och blir kvar tom och ledig`, tog === 3 && tom],
        [`ett mål med en torr sträcka (${torr.toFixed(2)} dygn) där vatten packas`, mal !== undefined],
        [`med vattensäckar packas ${sack.att.vattensack ?? 0} säckar (${klunkar(sack)} klunkar)`, sack.ok && !!sack.pb && bara(sack, 'vattensack') && (sack.att.vattensack ?? 0) === sack.pb.vatten && !sack.att.lagel],
        [`med lägeln packas ${lag.att.lagel ?? 0} läglar (${klunkar(lag)} klunkar) och ingen säck`, lag.ok && !!lag.pb && bara(lag, 'lagel') && (lag.att.lagel ?? 0) === lag.pb.vatten && lag.pb.vatten > 0 && !lag.att.vattensack],
        [`med båda väljs lägeln först, som rymmer flest klunkar för sin vikt (${bada.att.lagel ?? 0} läglar, ${bada.att.vattensack ?? 0} säckar)`, bada.ok && bara(bada, 'lagel') && (bada.att.lagel ?? 0) > 0 && !bada.att.vattensack],
        [`till ett mål där säckarna ensamma behöver ${sack2.att.vattensack ?? 0} säckar (${packat(sack2)} klunkar, ${dygn2.toFixed(2)} dygn dit) packas med en lägel och fyra säckar lägeln och säckar till (${blandat.att.lagel ?? 0} lägel, ${blandat.att.vattensack ?? 0} säckar, ${packat(blandat)} klunkar), högst ${SIM.RESA.sackar} var`, mal2 !== undefined && sack2.ok && blandat.ok && blandat.att.lagel === 1 && (blandat.att.vattensack ?? 0) >= 1 && packat(blandat) >= packat(sack2) && SIM.karlIPack(blandat.att) <= 2 * SIM.RESA.sackar],
        [`vattnet räcker lika långt: ${klunkar(lag)} klunkar i läglarna mot ${klunkar(sack)} i säckarna, i färre läglar (${lag.pb?.vatten} mot ${sack.pb?.vatten})`, klunkar(lag) >= klunkar(sack) - SIM.klunkarAv('lagel') && (lag.pb?.vatten ?? 0) <= (sack.pb?.vatten ?? 0)],
        [`full lägel i packningen ger sina klunkar (${SIM.fullaKlunkar({ lagel: 2, vattensack: 1 })}), sällskapet säljer den inte, och en by i världen packar den när den kan göra den`, SIM.fullaKlunkar({ lagel: 2, vattensack: 1 }) === 32 && !SIM.saljbar('lagel') && SIM.vattenSakFor(['vattensack']) === 'vattensack' && SIM.vattenSakFor(['vattensack', 'tunna']) === 'lagel'],
      ] as [string, boolean][];
    } finally { delete SK.lagel; LIST.splice(LIST.indexOf('lagel'), 1); VI.splice(VI.indexOf('lagel'), 1); }
  },
};

SCENARIER.lojalart = {
  text: 'Steg 16.3.141: hundens trohet, vakt och vallning är fälten lojal, vaktar och vallar på artens rad i TAMDJUR, och arvet, vakthundarna och hagen frågar fälten i stället för arten. En ny art med fälten och ingen annan ändring blir trogen den som matar den (lojaliteten växer, och den byter till den som matat den mer när ägaren svälter den), går till den som matat den mest när ägaren dör, hör vargarna och skäller så att ägaren vaknar, och vallar flocken; samma art utan fälten gör inget av det',
  kor: () => {
    const T = SIM.TAMDJUR as unknown as Record<string, SIM.TamArt | undefined>;
    const bas: SIM.TamArt = { namn: 'Spets', ord: ['en', 'spets', 'spetsar', 'spetsen'], foder: ['kott'], liv: 12, vuxen: 1, ikon: 'varg', ater: 1, pals: 0.2, dricker: 1, tal: 1, mod: 0.8, tam: 1 };
    T.spets = { ...bas, lojal: true, vild: 'räv', vaktar: true, vallar: true };
    T.spetsutan = { ...bas, namn: 'Spets utan fälten' };
    const art = (a: string) => a as SIM.TamArtId;
    try {
      // trogen den som matar den
      const s = SIM.createState(3, START); klockan(s, 10); SIM.setAmount(s, 'kott', 50);
      const [a, b] = vuxna(s);
      const h = SIM.nyttTamdjur(s, art('spets'), a.x + 20, a.y, a.id); h.lojal = 0.5; h.hunger = 0.6;
      const u = SIM.nyttTamdjur(s, art('spetsutan'), a.x + 20, a.y + 1, a.id); u.hunger = 0.6;
      SIM.mataKlar(s, a, h.id); SIM.mataKlar(s, a, u.id);
      const efterMat = h.lojal!;
      for (let i = 0; i < 3; i++) { h.hunger = 0.6; SIM.mataKlar(s, b, h.id); u.hunger = 0.6; SIM.mataKlar(s, b, u.id); }
      let bytte = false;
      for (let i = 0; i < 200 && !bytte; i++) { h.hunger = 1; h.svalt = 0; u.hunger = 0; SIM.stepTamdjur(s); bytte = h.agare === b.id; }
      const utanBytte = u.agare !== a.id || u.lojal !== undefined;
      b.died = s.now; SIM.stepTamdjur(s);
      const arv = SIM.tamdjurOf(s).find(d => d.id === h.id)?.agare === a.id;
      // vaktar: byn sover, en flock 28 rutor bort
      const vakt = (a2: string) => {
        const t = SIM.createState(2, START); klockan(t, 2);
        const folk = SIM.living(t), p = folk.filter(r => SIM.ageOf(r, t.now) >= SIM.ALDER.vuxen)[0];
        for (const q of folk) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: t.now + 8 * SIM.HOUR, carry: 0 };
        const d = SIM.nyttTamdjur(t, art(a2), p.x + 1, p.y, p.id); d.lojal = 0.9;
        const f: SIM.Vargflock = { id: t.vargNr = 1, vargar: [10_000_008, 10_000_009], x: d.x + 28, y: d.y, mx: d.x + 28, my: d.y, gar: t.now + 48 * SIM.HOUR, hunger: 0.5, gor: 'stryker' };
        (t.vargar ??= []).push(f);
        const iVakt = SIM.vakthundar(t).includes(d);
        SIM.vargSteg(t, 1);
        return { sedd: f.sedd !== undefined, vaken: p.task?.act !== 'sova', iVakt, skall: t.stat?.hundSkallde ?? 0, valla: SIM.vallaHund(t, p) === d };
      };
      const ja = vakt('spets'), nej = vakt('spetsutan');
      // arvet: den döda ägarens trogna djur ärvs inte som ett redskap (det går till den som matat det, stepHund), arten utan fältet ärvs av barnet
      const r = SIM.createState(1, START); klockan(r, 10);
      const [ra, rb] = vuxna(r);
      const rh = SIM.nyttTamdjur(r, art('spets'), ra.x, ra.y, ra.id), ru = SIM.nyttTamdjur(r, art('spetsutan'), ra.x, ra.y + 1, ra.id);
      ra.partner = undefined; rb.mother = ra.id;
      SIM.die(r, ra, 'sjukdom');
      const arvet = rh.agare === ra.id && ru.agare === rb.id;
      return [
        [`lojaliteten växer när ägaren matar den (0,5 → ${efterMat.toFixed(2)}), och arten utan fältet får ingen (${u.lojal ?? 'ingen'})`, efterMat > 0.5 && u.lojal === undefined],
        ['den svultna byter till den som matat den mer, arten utan fältet byter inte', bytte && !utanBytte],
        ['när ägaren dör går den till den som också matat den', arv],
        [`den lojala hör flocken 28 rutor bort, skäller (${ja.skall}) och ägaren vaknar (${ja.vaken ? 'ja' : 'nej'})`, ja.iVakt && ja.sedd && ja.vaken && ja.skall >= 1],
        [`arten utan fältet vaktar inte: ingen ser flocken (${nej.sedd ? 'sedd' : 'inte sedd'}) och ägaren sover`, !nej.iVakt && !nej.sedd && !nej.vaken && nej.skall === 0],
        [`den trogna ärvs inte som ett redskap (ägare ${rh.agare === ra.id ? 'den döda' : 'arvingen'}), arten utan fältet ärvs av barnet (${ru.agare === rb.id ? 'ja' : 'nej'})`, arvet],
        [`den lojala vallar ägarens flock (${ja.valla ? 'ja' : 'nej'}), arten utan fältet inte (${nej.valla ? 'ja' : 'nej'})`, ja.valla && !nej.valla],
      ] as [string, boolean][];
    } finally { delete T.spets; delete T.spetsutan; }
  },
};
// steg 16.3.142: hunden slaktas när byn svälter, men sist av djuren: fältet slaktas på hundens rad, och värdet att behålla den
// räknas med hur trogen den är (BOSKAP.trogen i behallVarde)
SCENARIER.hundslakt = {
  text: 'Steg 16.3.142: hunden kan slaktas när byn svälter, men sist av djuren. Hunden har fältet slaktas (den slaktas som vargen den är) och är värd lika mycket silver som en get, och värdet att behålla den räknas med hur trogen den är. I en svältande by med getter och en trogen hund slaktas geten först och hunden när ingen get är kvar att slakta; samma hund som inte är trogen slaktas före geten, och i en by som inte svälter slaktas hunden inte',
  kor: () => {
    // en by med en slaktbänk, en get och en bock och en vuxen hund som inte är gammal (8 av 12 dygn), med lojaliteten l
    const by = (l: number, mat: number) => {
      const s = SIM.createState(3, START); klockan(s, 10);
      const p = vuxna(s)[0];
      (s.stationer ??= []).push({ id: 9901, k: 'slaktbank', x: Math.floor(p.x) + 2, y: Math.floor(p.y), kvar: 0 }); SIM.touch(s);
      (p.tek ??= {}).kniv = 1; SIM.setAmount(s, 'kniv', 1); setFood(s, mat);
      const get = SIM.nyttTamdjur(s, 'get', p.x + 1, p.y, undefined, s.now - 3 * SIM.DAY), bock = SIM.nyttTamdjur(s, 'get', p.x + 1, p.y + 1, undefined, s.now - 3 * SIM.DAY);
      get.hona = true; bock.hona = false;
      const hund = SIM.nyttTamdjur(s, 'hund', p.x, p.y + 1, p.id, s.now - 8 * SIM.DAY); hund.hona = false; hund.lojal = l;
      return { s, p, hund };
    };
    // djuren som avlivas, i tur och ordning, tills inget mer väljs
    const slakta = (s: SIM.State, p: SIM.Person) => {
      const ordning: string[] = [];
      for (let i = 0; i < 5; i++) { const d = SIM.avlivaVal(s, p); if (!d) break; ordning.push(d.art); SIM.avlivaKlar(s, p, d.id); }
      return ordning;
    };
    const t = by(0.9, 0), svalt = SIM.farorNu(t.s).svalt, vTrogen = SIM.behallVarde(t.s, t.hund), trogen = slakta(t.s, t.p);
    const kvarGet = SIM.tamdjurOf(t.s).filter(d => d.art === 'get').length;
    // den slaktade hunden ligger vid bänken och slaktas där efter vargens rad i DJUR
    const kropp = SIM.amountOf(t.s, 'varg'), kott0 = SIM.amountOf(t.s, 'vargkott');
    if (kropp && SIM.canProcess(t.s, t.p, SIM.DJUR.varg)) bearbetaVid(t.s, t.p, SIM.DJUR.varg, 2);
    const kott = SIM.amountOf(t.s, 'vargkott') - kott0;
    const o = by(0, 0), vOtrogen = SIM.behallVarde(o.s, o.hund), otrogen = slakta(o.s, o.p);
    const m = by(0.9, 5000), mOrsak = SIM.slaktOrsak(m.s, m.hund), mSlakt = slakta(m.s, m.p);
    const vHund = SIM.tamVarde('hund'), vGet = SIM.tamVarde('get');
    return [
      [`byn svälter (${svalt ? 'ja' : 'nej'})`, svalt],
      [`den trogna hunden är mer värd att behålla än den otrogna (${vTrogen.toFixed(2)} mot ${vOtrogen.toFixed(2)})`, vTrogen > vOtrogen],
      [`med en trogen hund slaktas geten först och hunden sist (${trogen.join(', ') || 'inget'}), när bara den sista geten är kvar (${kvarGet})`, trogen.length === 2 && trogen[0] === 'get' && trogen[1] === 'hund' && kvarGet === 1],
      [`den slaktade hunden slaktas vid bänken som vargen (kropp ${kropp}, kött +${kott})`, kropp === 1 && kott > 0],
      [`samma hund som inte är trogen slaktas före geten (${otrogen.join(', ') || 'inget'})`, otrogen[0] === 'hund'],
      [`i en by som inte svälter slaktas hunden inte (${mOrsak ?? '–'}, ${mSlakt.join(', ') || 'inget'})`, !mOrsak && !mSlakt.includes('hund')],
      [`hunden är värd lika mycket silver som en get (${vHund} och ${vGet})`, vHund === vGet && vHund > 0],
    ] as [string, boolean][];
  },
};
// steg 16.3.143: betesdjuren och dragdjuren i världen som väcks, och radens dragdjur, väljs ur TAMDJUR (bete, styrka och fältet
// mark) i stället för listor med namn (vacktfalt.ts och radDjur i byhandling.ts)
SCENARIER.dragrad = {
  text: 'Steg 16.3.143: betesdjuren och dragdjuren i världen som väcks, och radens dragdjur, väljs ur TAMDJUR: bete, styrka och fältet mark (den mark dragdjuret hör till). En ny art med styrka och mark och ingen annan ändring blir dragdjuret för en by på sin mark: byn skickar en handlare med den som packdjur, och den bär efter sin styrka; samma art utan mark är ingen bys dragdjur. I den väckta byn står den nya arten i hagen där byn kan göra ett fordon, men inte där byn inte kan det; oxen på slätten och hästen i skogen är som förut',
  kor: () => {
    const T = SIM.TAMDJUR as unknown as Record<string, SIM.TamArt | undefined>;
    const bas: SIM.TamArt = { namn: 'Jak', ord: ['en', 'jak', 'jakar', 'jaken'], foder: ['torrgras', 'lovkarve'], bete: 'gras', liv: 15, vuxen: 2, varde: 1, ikon: 'radjur', ater: 2, pals: 0.8, dricker: 2, tal: 1.2, mod: 0.7, tam: 0.9, styrka: 6, snabb: 0.6 };
    T.jak = { ...bas, mark: 'berg' };
    const art = (a: string) => a as SIM.TamArtId;
    try {
      // radens dragdjur: byns ruta i världen får marken m
      const s = SIM.createState(6, Date.UTC(2026, 0, 1)), vl = s.varld!, v = SIM.varldMark(s)!;
      const r = vl.rader!.filter(q => q.sort === 'by' && SIM.lever(vl, q) && q.x !== undefined).sort((a, b) => b.tal.folk - a.tal.folk)[0];
      const paMark = (m: SIM.MarkId) => { v.mark[r.y! * v.w + r.x!] = SIM.MARK_IDS.indexOf(m); return SIM.radDjur(s, r); };
      const berg = paMark('berg'), slatt = paMark('slatt'), skog = paMark('skog'), myr = paMark('myr');
      paMark('berg');
      r.tal.rikedom = Math.round(1.2 * SIM.RAD.rikPer * Math.max(1, r.tal.folk)); r.tek = [...new Set([...r.tek, 'ryggsack'])];
      const sort = SIM.radHandlarSort(s, r);
      const over = () => 10000, l = SIM.packaRad(SIM.cloneState(s).varld!.rader!.find(x => x.nr === r.nr)!, () => 0.5, over, sort, SIM.radDjur(s, r));
      const jakBar = SIM.utrVikt('packdjur', art('jak')), oxeBar = SIM.utrVikt('packdjur', 'oxe');
      T.jak = { ...bas };
      const utanMark = SIM.radDjur(s, r);
      T.jak = { ...bas, mark: 'berg' };
      // den väckta byn: med och utan fordon
      const vacka = (fordon: boolean) => {
        const t = SIM.createState(6, Date.UTC(2026, 0, 1)), tvl = t.varld!;
        const q = tvl.rader!.filter(x => x.sort === 'by' && SIM.lever(tvl, x)).sort((a, b) => b.tal.folk - a.tal.folk)[0];
        q.tal.folk = 24; q.tal.rikedom = 6000; q.tal.mat = 1200;
        const fordonTek = new Set(SIM.SAK_LIST.filter(k => SIM.SAKER[k]!.fordon).map(k => SIM.SAKER[k]!.skaffa?.tek).filter(Boolean) as string[]);
        q.tek = Object.values(SIM.TEK).filter(x => x.niva <= 3).map(x => x.id).filter(x => fordon || !fordonTek.has(x));
        if (fordon) q.tek = [...new Set([...q.tek, ...fordonTek, 'staket'])]; else q.tek = [...new Set([...q.tek, 'staket'])];
        const b = SIM.vackBy(t, q.nr)!;
        const djur = SIM.tamdjurOf(b);
        return { jak: djur.filter(d => d.art === art('jak')).length, iHagen: djur.filter(d => d.art === art('jak')).every(d => d.hage !== undefined), bete: SIM.betesdjurOf(b).filter(d => !SIM.tamArt(d.art).styrka).length, drag: djur.filter(d => SIM.tamArt(d.art).styrka).length };
      };
      const med = vacka(true), utan = vacka(false);
      return [
        [`på berget är jaken byns dragdjur (${berg ?? 'inget'}), oxen på slätten (${slatt ?? 'inget'}), hästen i skogen (${skog ?? 'inget'}) och på myren inget (${myr ?? 'inget'})`, berg === art('jak') && slatt === 'oxe' && skog === 'hast' && myr === undefined],
        [`den rika byn på berget skickar en handlare med jaken som packdjur (${sort}, ${l.djur ?? 'inget djur'})`, sort !== 'vandrande' && l.djur === art('jak')],
        [`jaken bär efter sin styrka: ${jakBar} vikt mot oxens ${oxeBar}`, jakBar > oxeBar],
        [`samma art utan mark är ingen bys dragdjur (${utanMark ?? 'inget'})`, utanMark === undefined],
        [`i den väckta byn som kan göra ett fordon står jaken i hagen (${med.jak} jakar, ${med.drag} dragdjur, ${med.bete} andra betesdjur)`, med.jak > 0 && med.iHagen],
        [`där byn inte kan göra ett fordon finns inga dragdjur men betesdjur (${utan.drag} dragdjur, ${utan.bete} betesdjur)`, utan.drag === 0 && utan.bete > 0],
      ] as [string, boolean][];
    } finally { delete T.jak; }
  },
};

SCENARIER.motgangslut = {
  text: 'Steg 16.3.144: när en motgång tar slut läser slutet krönikans mall, barnens upplevelse och tecknet ur motgångens rad i MOTGANGAR (fälten kronika, holdBarn och slutTecken). En ny motgång med fälten och ingen annan ändring får sin krönika, sitt tecken och föräldrarnas upplevelse när den tar slut; samma motgång utan fälten får bara raden om att den tog slut',
  kor: () => {
    const M = SIM.MOTGANGAR as unknown as Record<string, SIM.MotgangDef | undefined>;
    const bas: SIM.MotgangDef = { namn: 'Skyfall', om: 'ett skyfall', tecken: '🌧️', ikon: 'm_oversvamning', tider: [0, 1, 2, 3], chans: 1, text: 'Det regnar som aldrig förr.', anar: 'Ser att molnen tornar upp sig', borjar: 'Ett skyfall har kommit. Regnet öser ner.', slutar: 'Skyfallet är över.' };
    const ch = SIM.UPPLEVELSER.holdBarn.chans, U = SIM.UPPLEVELSER as unknown as Record<string, unknown>;
    U.skyfall = { ...SIM.UPPLEVELSER.torka, text: 'Var med om ett skyfall' }; // barnens upplevelse när motgången börjar (allaBarn), som varje motgång har
    // en by där skyfallet börjar och tar slut: en mor med ett barn som formas, och hur slutet syns
    const prova = (def: SIM.MotgangDef) => {
      M.skyfall = def;
      const s = SIM.createState(3, START); s.founded -= 20 * SIM.DAY;
      let k = SIM.kalender(s, s.now);
      for (let i = 0; i < 12 && SIM.motgangNu(s, k.slut + HOUR)?.id !== ('skyfall' as SIM.MotgangId); i++) k = SIM.kalender(s, k.slut + HOUR);
      k = SIM.kalender(s, k.slut + HOUR);
      s.now = k.start + HOUR;
      const mor = nyInvanare(s, 'k', 30), barn = nyInvanare(s, 'm', 2); barn.mother = mor.id; // barnet formas ännu när motgången tagit slut, en tidsålder (sju år) senare
      SIM.stepMotgang(s);
      const borjade = s.motgang?.pagar?.k === ('skyfall' as SIM.MotgangId);
      const n0 = s.hist?.kronika.length ?? 0, tk0 = { ...s.stat };
      s.now = k.slut + HOUR; SIM.stepMotgang(s);
      const nya = (s.hist?.kronika ?? []).slice(n0), tecknen = Object.keys(s.stat ?? {}).filter(x => x.startsWith('tecken_') && (s.stat![x] ?? 0) > ((tk0 as Record<string, number>)[x] ?? 0));
      return { borjade, slut: s.motgang?.pagar?.k !== ('skyfall' as SIM.MotgangId) || s.motgang.pagar.t !== k.start, slag: nya.map(r => r[2] ?? ''), text: nya.map(r => r[1]).join(' '), tecknen, hold: mor.upp?.find(u => u.k === 'holdBarn')?.om };
    };
    try {
      SIM.UPPLEVELSER.holdBarn.chans = 1; // så att modern säkert minns det
      const med = prova({ ...bas, kronika: 'k_tornado', holdBarn: 'skyfallet', slutTecken: 'flodSlut' });
      const utan = prova({ ...bas });
      return [
        [`skyfallet kom och tog slut (${med.borjade}, ${med.slut}; utan fälten ${utan.borjade}, ${utan.slut})`, med.borjade && med.slut && utan.borjade && utan.slut],
        [`slutet står i krönikan ur motgångens mall (${med.slag.join(', ') || 'ingen rad'}: ${med.text})`, med.slag.includes('k_tornado')],
        [`de som var med får motgångens tecken (${med.tecknen.join(', ') || 'inget'})`, med.tecknen.includes('tecken_flodSlut')],
        [`modern höll sitt barn vid liv genom skyfallet (${med.hold ?? 'ingen upplevelse'})`, med.hold === 'skyfallet'],
        [`utan fälten: bara raden om att den tog slut (${utan.slag.join(', ') || 'ingen rad'}: ${utan.text}), inget tecken (${utan.tecknen.join(', ') || 'inget'}) och ingen upplevelse (${utan.hold ?? 'ingen'})`, !utan.slag.includes('k_tornado') && utan.slag.includes('motgang') && /Skyfall tog slut/.test(utan.text) && !utan.tecknen.length && utan.hold === undefined],
      ] as [string, boolean][];
    } finally { delete M.skyfall; delete U.skyfall; SIM.UPPLEVELSER.holdBarn.chans = ch; }
  },
};

SCENARIER.torkrad = {
  text: 'Steg 16.3.145: varje torkande station är en hel rad i TORK_RAD (handlingen, räknaren, tiden och om den torkar i regn), och tiden räknas med eld när stationen har en rad i ELDSTATIONER. Raden avgör, utan villkor på stationens namn: en torkställning vars rad torkar i regn torkar vidare i regnet, en torkställning med en rad i ELDSTATIONER torkar bara medan elden brinner, ett rökeri utan en rad där röker utan eld, och tiden, räknaren och handlingen kommer ur raden. Rökeriet och torkställningen som förut',
  kor: () => {
    const R = SIM.TORK_RAD, E = SIM.ELDSTATIONER as Record<string, SIM.EldStation | undefined>, { torrDel, DAY } = SIM;
    const sparR = { tork: { ...R.tork }, rokeri: { ...R.rokeri } }, sparE = E.rokeri, raderna = { ...E }; // raderna i sin ordning
    const s = SIM.createState(1, START), p = vuxna(s)[0];
    const v = SIM.vaderNu(s);
    let x = 2;
    // en färdig station av slaget k ute, med en fisk som hängs upp nu
    const station = (k: string) => { const t = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x, y: 2, kvar: 0, tork: [{ k: 'fisk', n: 1, t: s.now, ag: {} }] } as SIM.Station; x += 4; (s.stationer ??= []).push(t); SIM.touch(s); return t; };
    const del = (t: SIM.Station, k: SIM.TorkSlag) => torrDel(s, t.tork![0], k);
    // tolv timmar regn över stationerna
    const regna = () => { v.nb = 1; v.sno = false; v.lage = 'regn'; SIM.stepBlotVed(s, 12 * 3600); s.now += 12 * HOUR; v.nb = 0; v.lage = 'klart'; };
    try {
      // regnet: torkställningens rad torkar inte i regn, rökeriets gör det; med regn på torkställningens rad torkar den vidare
      const ute = station('tork'), rok = station('rokeri'), t0 = rok.tork![0].t;
      const tomt = SIM.roofed(s, ute.x, ute.y) || SIM.roofed(s, rok.x, rok.y);
      regna();
      const stod = del(ute, 'tork'), rokStod = rok.tork![0].t === t0;
      R.tork.regn = true; const ute2 = station('tork'); regna();
      const vidare = del(ute2, 'tork'), vantat = 12 / (SIM.TORK.dygn * 24);
      R.tork.regn = false;
      // elden: rökeriet med sin rad i ELDSTATIONER röks inte utan eld; utan raden räknas tiden från när fisken hängdes upp
      const rok2 = station('rokeri'); s.now += DAY;
      const utanEld = del(rok2, 'rokeri');
      delete E.rokeri;
      const utanRad = del(rok2, 'rokeri');
      // tiden ur raden: två dygn i stället för ett, så halva tiden har gått
      R.rokeri.dygn = () => 2; const halv = del(rok2, 'rokeri');
      R.rokeri.dygn = sparR.rokeri.dygn; E.rokeri = sparE;
      // en torkställning med en rad i ELDSTATIONER torkar bara medan dess eld brinner
      E.tork = { ...sparE! };
      const ute3 = station('tork'); s.now += DAY;
      const ingenEld = del(ute3, 'tork');
      SIM.setAmount(s, 'ved', 20); SIM.elda(s, p, ute3, 24); SIM.stepStationsEld(s, 6 * 3600);
      const medEld = del(ute3, 'tork'), eldVantat = 6 / (SIM.TORK.dygn * 24);
      delete E.tork; for (const t of SIM.stationerOf(s)) if (t.k === 'tork') t.eld = undefined;
      // räknaren ur raden: det rökta som tas ner räknas i radens räknare
      R.rokeri.raknare = 'provRokt';
      const rok3 = station('rokeri'); rok3.tork![0].rok = 2 * DAY; rok3.tork![0].n = 2;
      for (const t of [rok, rok2]) t.tork = [];
      SIM.torka(s, p, 1, 'rokeri');
      const raknat = (s.stat?.provRokt as number) ?? 0;
      R.rokeri.raknare = sparR.rokeri.raknare;
      // handlingen ur raden: med en handling som byn inte har någon station för kan ingen torka vid torkställningen
      p.tek = { ...(p.tek ?? {}), tork: 1 };
      for (const t of SIM.stationerOf(s)) if (t.k === 'tork') t.tork = [{ k: 'fisk', n: 1, t: s.now - 10 * DAY, ag: {} }];
      const kanTorka = SIM.kanTorka(s, p, 'tork');
      for (const t of SIM.stationerOf(s)) if (t.k === 'rokeri') t.kvar = 1; // rökerierna är inte färdiga
      SIM.touch(s);
      R.tork.act = 'roka'; const kanAnnan = SIM.kanTorka(s, p, 'tork');
      return [
        [`stationerna står ute (${tomt ? 'under tak' : 'ute'})`, !tomt],
        [`i regnet står torkningen på torkställningen still (${stod.toFixed(3)}), rökeriet arbetar i regn (${rokStod ? 'tiden flyttas inte' : 'tiden flyttas'})`, stod < 1e-9 && rokStod],
        [`med regn på torkställningens rad torkar den vidare i regnet (${vidare.toFixed(3)} av ${vantat.toFixed(3)})`, Math.abs(vidare - vantat) < 1e-6],
        [`rökeriet med en rad i ELDSTATIONER röker inte utan eld (${utanEld.toFixed(2)}), och utan raden har ett dygn gått (${utanRad.toFixed(2)})`, utanEld === 0 && utanRad === 1],
        [`tiden kommer ur raden: två dygn på rökeriets rad ger halva efter ett dygn (${halv.toFixed(2)})`, Math.abs(halv - 0.5) < 1e-9],
        [`en torkställning med en rad i ELDSTATIONER torkar inte utan eld (${ingenEld.toFixed(3)}) men medan elden brinner (${medEld.toFixed(3)} av ${eldVantat.toFixed(3)})`, ingenEld === 0 && Math.abs(medEld - eldVantat) < 1e-6],
        [`det rökta som tas ner räknas i radens räknare (${raknat})`, raknat === 2],
        [`handlingen ur raden: med torka kan byn torka (${kanTorka ? 'ja' : 'nej'}), med en handling utan station inte (${kanAnnan ? 'ja' : 'nej'})`, kanTorka && !kanAnnan],
      ] as [string, boolean][];
    } finally { Object.assign(R.tork, sparR.tork); Object.assign(R.rokeri, sparR.rokeri); for (const k in E) delete E[k]; Object.assign(E, raderna); }
  },
};

SCENARIER.saltrad = {
  text: 'Steg 16.3.146: saltningen är ett register, SALTAS (vad som saltas och vad det blir), med receptet ur RECEPT; handlingen, raden i TILLVERKA, överskottet som går till saltningen (sparRader) och förrådsmålet (saltVill) räknas ur det. Ett nytt köttslag (braxenköttet) som läggs i SALTAS innan spelet laddas, och ingen annan ändring, saltas: byn med mer än den hinner äta och salt vill salta det i hela recept, har arbetet att välja, och arbetet tar braxenköttet och saltet och ger saltad fisk. Utan raden saltas det inte',
  kor: () => {
    const { SALTAS, saltRecept, TILLVERKA, ACTS } = SIM;
    // raderna som finns: varje rad har sin handling och sin rad i TILLVERKA, med receptet ur RECEPT och råvaran i stället
    const rader = SALTAS.map(r => { const t = TILLVERKA[`salta_${r.ra}`], d = saltRecept(r); return { r, ok: !!(ACTS as Record<string, unknown>)[`salta_${r.ra}`] && !!t && t.ger === r.blir && t.n === d.ger && t.min === d.min && JSON.stringify(t.av) === JSON.stringify(d.av) }; });
    const fiskAv = JSON.stringify(TILLVERKA.salta_fisk?.av), vargAv = JSON.stringify(TILLVERKA.salta_vargkott?.av);
    // utan raden: braxenköttet som byn inte hinner äta saltas inte
    const s = SIM.createState(1, START);
    for (const q of living(s)) q.tek = { ...(q.tek ?? {}), tork: 1 };
    setMat(s, { braxkott: 60 }); SIM.setAmount(s, 'salt', 2);
    const utan = SIM.sparFordelning(s).salt.braxkott ?? 0, utanVill = SIM.saltVill(s, 'saltfisk'), utanAct = !!(ACTS as Record<string, unknown>).salta_braxkott;
    // med raden, i en egen process där raden läggs i SALTAS innan spelet laddas
    const dir = mkdtempSync(join(tmpdir(), 'saltrad-')), ut = join(dir, 'ut.json');
    execFileSync(process.execPath, ['--import', 'tsx', fileURLToPath(new URL('../saltprov.ts', import.meta.url)), ut]);
    const m = JSON.parse(readFileSync(ut, 'utf8')) as { act?: string; rad?: { ger: string; n: number; av: Record<string, number>; min: number; text: string }; fordelat: number; vill: number; saltVill: number; brist: number; uppgift?: string; fore: Record<string, number>; efter: Record<string, number> };
    rmSync(dir, { recursive: true, force: true });
    const g = SIM.RECEPT.saltfisk.ger!;
    return [
      [`varje rad i SALTAS har sin handling och sin rad i TILLVERKA med receptet ur RECEPT (${rader.filter(x => !x.ok).map(x => x.r.ra).join(', ') || 'alla'})`, rader.every(x => x.ok)],
      [`receptet som förut: fisken ${fiskAv}, vargköttet ${vargAv}`, fiskAv === JSON.stringify(SIM.RECEPT.saltfisk.av) && vargAv === JSON.stringify({ vargkott: SIM.RECEPT.saltkott.av!.kott, salt: SIM.RECEPT.saltkott.av!.salt })],
      [`utan raden saltas inget braxenkött (${utan}), byn vill inte ha saltad fisk av det (${utanVill}) och ingen handling finns (${utanAct ? 'finns' : 'nej'})`, utan === 0 && utanVill === 0 && !utanAct],
      [`med raden finns handlingen (${m.act ?? 'ingen'}) och raden i TILLVERKA, med saltfiskens recept och braxenköttet i stället för fisken (${JSON.stringify(m.rad?.av)}, ${m.rad?.text ?? 'ingen text'})`, m.act === 'Saltar in braxenkött' && m.rad?.ger === 'saltfisk' && m.rad.n === g && m.rad.av.braxkott === SIM.RECEPT.saltfisk.av!.fisk && m.rad.av.salt === SIM.RECEPT.saltfisk.av!.salt && m.rad.av.fisk === undefined],
      [`överskottet går till saltningen i hela recept: ${m.fordelat} braxenkött av två recept, och byn vill ha ${m.saltVill} saltad fisk (projektets mål ${m.vill}, brist ${m.brist})`, m.fordelat === 2 * g && m.saltVill === 2 * g && m.vill === 2 * g && m.brist > 0],
      [`arbetet går att välja (${m.uppgift ?? 'inget'}) och tar braxenkött och salt och ger saltad fisk (braxenkött ${m.fore.brax} → ${m.efter.brax}, salt ${m.fore.salt} → ${m.efter.salt}, saltad fisk ${m.fore.saltfisk} → ${m.efter.saltfisk})`, m.uppgift === 'salta_braxkott' && m.efter.brax === m.fore.brax - SIM.RECEPT.saltfisk.av!.fisk && m.efter.salt === m.fore.salt - 1 && m.efter.saltfisk === m.fore.saltfisk + g],
    ] as [string, boolean][];
  },
};

SCENARIER.permal = {
  text: 'Steg 16.3.148: hur många som kan göra en handling mot samma mål är fältet perMal på handlingens rad i ACTS (1 utan fältet), och hjälparen upptagen i folk.ts frågar det i stället för att varje handling skriver sitt eget villkor. Utan fältet bär en den döde till graven; när begrava har perMal 2 och ingen annan ändring går två till kroppen och bär den, och den begravs',
  kor: () => {
    const rad = SIM.ACTS.begrava, fore = rad.perMal;
    // en by där en dör: hur många som på en gång går till kroppen (begrava) eller bär den till graven (grava), och om den begravs
    const prov = (perMal?: number) => {
      if (perMal === undefined) delete rad.perMal; else rad.perMal = perMal;
      try {
        const s = SIM.createState(6, START), v = vuxna(s), d = v[1]!;
        klockan(s, 10); tandEld(s); setFood(s, 200);
        SIM.die(s, d, 'alderdom');
        const kr = s.kvarlevor!.find(k => k.k === 'kropp' && k.vem === d.id)!;
        kr.naraT = kr.annanT = s.now; // alla vill bära hen genast, så att fler än en hinner välja det
        // hjälparen själv: en annan går redan till kroppen
        const a = v[2]!, b = v[3]!, t0 = a.task;
        a.task = { act: 'begrava', phase: 'go', tx: kr.x, ty: kr.y, until: s.now + HOUR, carry: 0, ref: kr.id, why: '' } as SIM.Task;
        const upp = SIM.upptagen(s, b, ['begrava', 'grava'], kr.id);
        a.task = t0;
        let mest = 0, barMest = 0, h = 0; const barare = new Set<number>();
        while (s.kvarlevor?.some(k => k.id === kr.id) && h < 72 * 12) {
          kor(s, 1 / 12); h++;
          const med = living(s).filter(p => (p.task?.act === 'begrava' || p.task?.act === 'grava') && p.task.ref === kr.id);
          const bar = med.filter(p => p.task!.act === 'grava');
          for (const p of bar) barare.add(p.id);
          mest = Math.max(mest, med.length); barMest = Math.max(barMest, bar.length);
        }
        return { upp, mest, barMest, barare: barare.size, begravd: !!s.gravar?.some(g => g.vem === d.id), h: Math.round(h / 12) };
      } finally { if (fore === undefined) delete rad.perMal; else rad.perMal = fore; }
    };
    const en = prov(), tva = prov(2);
    return [
      [`utan fältet är kroppen upptagen när en annan redan går dit (${en.upp}), och med perMal 2 inte (${tva.upp})`, en.upp && !tva.upp],
      [`utan fältet tar en hand om den döde i taget (högst ${en.mest} på en gång) och hen begravs (${en.begravd ? `efter ${en.h} timmar` : 'nej'})`, en.mest === 1 && en.begravd],
      [`med perMal 2 går två till kroppen (högst ${tva.mest} på en gång, aldrig fler än två)`, tva.mest === 2],
      [`med perMal 2 bär två den döde till graven på en gång (${tva.barMest} på en gång, ${tva.barare} som bar) och hen begravs (${tva.begravd ? `efter ${tva.h} timmar` : 'nej'})`, tva.barMest === 2 && tva.begravd],
    ] as [string, boolean][];
  },
};

// steg 16.3.149: det bygget saknar väljs genom registren. Ett nytt byggmaterial (en rad i MATERIAL) av en sak som samlas
// (röllekan, skaffa.act i SAKER) hämtas till bygget utan någon annan ändring, och skälet tar sakens namn
const BYGGSAK_BRA = { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1 };
const byggsakVal = (s: SIM.State, p: SIM.Person) => { Object.assign(p, BYGGSAK_BRA, { task: undefined }); SIM.chooseTask(s, p); return p.task as SIM.Task | undefined; };
SCENARIER.byggsak = {
  text: 'Steg 16.3.149: det bygget hämtar väljs genom registret: en sak som görs vid en station i TILLVERKA görs där, annars hämtas den med arbetet som skaffar den, och texten tar sakens namn. Ett nytt golv i MATERIAL av rölleka (som samlas, och växer inom tolv rutor), och ingen annan ändring: bygget saknar röllekan, den som bygger går ut och plockar den med skälet "Bygget behöver rölleka", och när de andra sover blir golvet lagt av den röllekan hen plockade',
  kor: () => {
    const M = SIM.MATERIAL as Record<string, SIM.Material>;
    M.provgolv = { namn: 'Röllekagolv', k: 'golv', item: 'rolleka', n: 2, tim: 5 / 60, slit: 0, farg: 0x88aa66 };
    try {
      const s = SIM.createState(2, START); // (röllekan växer inom tolv rutor från byn, så att den finns att hämta)
      const h = medHus(s)!;
      s.kal = SIM.nyKalender(s.now, 1); klockan(s, 9); tandEld(s);
      SIM.setAmount(s, 'rolleka', 0); tandOchFlinta(s); SIM.setAmount(s, 'sten', 20); SIM.setAmount(s, 'ved', 150); setFood(s, 400);
      const v = vuxna(s);
      s.styre = { historia: [], oppna: [], sedan: s.now, titel: '', satt: 0, pabud: { bygg: 1 }, lagar: [], ledare: v[0]!.id } as unknown as SIM.State['styre']; // byn har påbud om bygget, så att det väljs
      const st = SIM.stationRutor(s), g = SIM.gridOf(s), rum = g.rooms.find(r => r.hus === h.id && r.tiles.length)!;
      const b = rum.tiles.filter(i => !st.at.has(i)).map(i => g.at.get(i)!).find(x => x?.k === 'golv')!;
      Object.assign(b, { m: 'provgolv', b: 0, mat: 0, c: 1 }); SIM.touch(s);
      const jobb = SIM.buildJob(s, v[0]!);
      // valet: den som bygger plockar röllekan till bygget
      const val: SIM.Task[] = [];
      for (let i = 0; i < 40; i++) { const p = v[i % v.length]!, t = byggsakVal(s, p); if (t?.why?.startsWith('Bygget behöver')) val.push(t); p.task = undefined; }
      const plock = val.filter(t => t.act === 'samla' && t.hamtar === 'rolleka');
      // byn lever, och bara byggaren är vaken: röllekan plockas till bygget och golvet läggs
      const p = v[0]!;
      for (const q of living(s)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 60 * SIM.HOUR, carry: 0, why: '' } as SIM.Task;
      SIM.setAmount(s, 'rolleka', 0);
      let ute = 0, h2 = 0;
      for (; h2 < 48 && b.b < 1; h2++) kor(s, 1, () => { if (p.task?.act === 'samla' && p.task.hamtar === 'rolleka') ute++; });
      return [
        [`bygget saknar röllekan (${jobb?.item}, ${jobb?.missing ? 'saknas' : 'finns'})`, jobb?.item === 'rolleka' && !!jobb.missing],
        [`den som bygger går ut och plockar röllekan med skälet "${plock[0]?.why ?? val[0]?.why ?? '–'}" (${plock.length} av ${val.length} val för bygget)`, plock.length > 0 && plock.length === val.length && plock.every(t => /^Bygget behöver rölleka/.test(t.why ?? ''))],
        [`byggaren plockar röllekan (${ute > 0 ? 'ja' : 'nej'}) och golvet läggs av den (${b.b >= 1 ? `klart efter ${h2} timmar` : `${Math.round(b.b * 100)} %`}, ${b.mat} rölleka i golvet)`, ute > 0 && b.b >= 1 && b.mat >= 2],
      ] as [string, boolean][];
    } finally { delete M.provgolv; }
  },
};

// steg 16.3.150: ryggsäcken ersätter korgen genom fältet ersatter i PLAGG, som ersattAv frågar. En ny väska med fältet
// (en sak med klad.ersatter, som kladSaker gör den ur PLAGG) ersätter korgen utan någon annan ändring: den som bär den tar
// ingen korg, valet räknar med det korgen ger, och samlandet ger det korgen ger
const ERSATT_BRA = { rest: 1, toa: 1, hunger: 1, social: 1, warm: 1, health: 1, torst: 1 };
SCENARIER.ersatter = {
  text: 'Steg 16.3.150: ryggsäcken ersätter korgen genom ett fält i PLAGG (ersatter) och funktionen ersattAv, som valet av redskap (withTools, redskapFor, toolGain) och samlandet (ersattRedskap) frågar. En ny väska med fältet och ingen annan ändring ersätter korgen: den som bär väskan tar ingen korg ur förrådet, valet räknar med det korgen ger fast byn saknar korgar, och den som samlar med väskan och utan korg får det korgen ger. Utan fältet gör väskan inget av det',
  kor: () => {
    const S = SIM.SAKER as Record<string, SIM.SakDef | undefined>;
    const reg = SIM.PLAGG.ryggsack.ersatter === 'korg' && SIM.SAK_LIST.filter(k => k.startsWith('ryggsack_')).every(k => S[k]!.klad?.ersatter === 'korg') && SIM.SAK_LIST.filter(k => S[k]!.klad?.ersatter).every(k => k.startsWith('ryggsack_'));
    S.provvaska = { ...S.axelrem_kaninskinn!, namn: 'Väska', grupp: 'provvaska', klad: { plats: 'hoft', varme: 0, dygn: 10, ersatter: 'korg' } };
    const vaska = S.provvaska!.klad!;
    try {
      const s = SIM.createState(2, START); tandEld(s); klockan(s, 9);
      const v = vuxna(s), p = v[0]!, fara = SIM.dangers(s);
      for (const t of SIM.tingOf(s)) if (t.bar === p.id && S[t.k]?.klad?.ersatter) t.bar = undefined;
      SIM.addTool(s, 'provvaska', p).bar = p.id;
      for (const q of living(s)) { const { korg: _k, ...ov } = q.tek ?? {}; q.tek = ov; } // ingen kan fläta en korg, så redskapet finns bara som korgarna i förrådet
      for (const t of SIM.tingOf(s).filter(t => SIM.gruppOf(t.k) === 'korg')) s.ting = SIM.tingOf(s).filter(x => x !== t);
      const korgGer = SIM.redskapGer('samla', 'korg');
      // valet utan korgar i byn: med fältet räknas det korgen ger, utan fältet inget
      const med = { ger: SIM.toolGain(s, p, 'samla', fara), for: SIM.redskapFor(s, p, 'samla', fara).tool };
      delete vaska.ersatter;
      const utan = { ger: SIM.toolGain(s, p, 'samla', fara), for: SIM.redskapFor(s, p, 'samla', fara).tool };
      vaska.ersatter = 'korg';
      // korgar i förrådet: den som samlar med väskan tar ingen, utan fältet tar hen en
      SIM.newTing(s, 'korg', 1, SIM.BYN); SIM.newTing(s, 'korg', 1, SIM.BYN);
      setMat(s, { bar: 0 });
      const valen = () => { const r: SIM.Task[] = []; for (let i = 0; i < 40; i++) { Object.assign(p, ERSATT_BRA, { task: undefined }); SIM.chooseTask(s, p); if (p.task?.act === 'samla') r.push(p.task); p.task = undefined; } return r; };
      const vMed = valen(); delete vaska.ersatter; const vUtan = valen(); vaska.ersatter = 'korg';
      // verkan: arbetet räknar med det redskap plagget ersätter (ersattRedskap, som arbetets takt i steg.ts frågar), och inte
      // när korgen redan är i handen
      const tk = { act: 'samla', phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: '' } as SIM.Task;
      const vMedT = SIM.ersattRedskap(s, p, tk), vKorg = SIM.ersattRedskap(s, p, { ...tk, tool: 'korg' });
      delete vaska.ersatter; const vUtanT = SIM.ersattRedskap(s, p, tk);
      vaska.ersatter = 'korg';
      return [
        ['ryggsäckens rad i PLAGG ersätter korgen, och bara den', reg],
        [`utan korgar i byn räknar valet med det korgen ger med väskan (${med.ger.toFixed(2)}, ${med.for ?? '–'}) men inte utan fältet (${utan.ger.toFixed(2)}, ${utan.for ?? '–'})`, Math.abs(med.ger - korgGer) < 1e-9 && med.for === 'korg' && utan.ger === 1 && utan.for === undefined],
        [`den som bär väskan tar ingen korg ur förrådet (${vMed.filter(t => t.tool === 'korg').length} av ${vMed.length} samlanden), utan fältet tar hen en (${vUtan.filter(t => t.tool === 'korg').length} av ${vUtan.length})`, vMed.length > 0 && vMed.every(t => t.tool !== 'korg') && vUtan.length > 0 && vUtan.every(t => t.tool === 'korg')],
        [`den som samlar med väskan och utan korg får det korgen ger (${vMedT?.rad.ger ?? 1} gånger, ${vMedT?.t.k ?? '–'}), men inte med korgen i handen (${vKorg ? 'ja' : 'nej'}) eller utan fältet (${vUtanT ? 'ja' : 'nej'})`, vMedT?.rad.ger === korgGer && vMedT.t.k === 'provvaska' && !vKorg && !vUtanT],
      ] as [string, boolean][];
    } finally { delete S.provvaska; }
  },
};

// steg 16.3.151: det som händer när ett arbete börjar står i registret START (paborjat.ts, fyllt i steg.ts bredvid MEDAN och
// KLAR), och tiden går genom kunnaFart för varje handling med en färdighet. Den skickliga sätter upp en fackla och ställer fram
// ett talgljus fortare än nybörjaren; att dricka har ingen färdighet och tar lika lång tid för båda
SCENARIER.startrad = {
  text: 'Steg 16.3.151: det som händer när ett arbete börjar står i ett register START bredvid MEDAN och KLAR, och tiden går genom kunnaFart för alla handlingar med en färdighet. Två vuxna står på samma ruta, den ena skicklig i hantverk (15) och den andra nybörjare (0): den skickliga sätter upp en fackla och ställer fram ett talgljus fortare än nybörjaren, men bara lite (kunnandet 0,05), och dörren tar som förut sin tid efter skickligheten. Att dricka vid vattnet har ingen färdighet och tar lika lång tid för båda',
  kor: () => {
    const s = SIM.createState(2, START); klockan(s, 9);
    const [a, b] = vuxna(s);
    a.skill.hantverk = 15; b.skill.hantverk = 0; b.x = a.x; b.y = a.y;
    // tiden från framkomsten när p börjar act (startWork, som steg.ts kör när man kommit fram)
    const tid = (p: SIM.Person, act: SIM.Act, tool?: string) => { const tk = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool } as SIM.Task; SIM.startWork(s, p, tk); return (tk.until - s.now) / SIM.MIN; };
    const fackla = [tid(a, 'uppsatt'), tid(b, 'uppsatt')], ljus = [tid(a, 'ljus'), tid(b, 'ljus')];
    const dorr = [tid(a, 'dorr', 'tradorr'), tid(b, 'dorr', 'tradorr')], dricka = [tid(a, 'dryck'), tid(b, 'dryck')];
    const reg = (['station', 'odla', 'ljus', 'uppsatt', 'dorr', 'tillbehor', 'varda', 'vatten', 'falla', ...SIM.DRICKA_ACTS] as SIM.Act[]).every(k => !!SIM.START_ARBETE[k]);
    const f = (x: number[]) => x.map(v => v.toFixed(2)).join(' mot ');
    return [
      ['varje handling som börjar med något eget har sin rad i START', reg],
      [`den skickliga sätter upp en fackla fortare än nybörjaren (${f(fackla)} minuter), men bara lite`, fackla[0] < fackla[1] && fackla[0] > fackla[1] * 0.8],
      [`den skickliga ställer fram ett talgljus fortare än nybörjaren (${f(ljus)} minuter)`, ljus[0] < ljus[1]],
      [`dörren tar sin tid efter skickligheten som förut (${f(dorr)} minuter)`, dorr[0] < dorr[1]],
      [`att dricka har ingen färdighet och tar lika lång tid för båda (${f(dricka)} minuter)`, dricka[0] > 0 && Math.abs(dricka[0] - dricka[1]) < 1e-9],
    ] as [string, boolean][];
  },
};

// steg 16.3.152: det som plockas på rundan går genom sakens rad i RUTFYND (steg.ts, fältet plock med antal och räknare),
// i stället för en egen gren per sak. En ny sak på rundan (röllekan, som får fältet samlas i FYND så att den ligger på rutan för
// den som samlar) och en rad i RUTFYND, och ingen annan ändring: samlaren plockar den och den räknas med radens räknare.
// Utan raderna ligger röllekan inte på rundan och räknas inte
SCENARIER.plockrad = {
  text: 'Steg 16.3.152: det som plockas på rundan går genom en rad i RUTFYND (fältet plock med antal och räknare), i stället för en egen gren per sak; flintan, svampen och honungen har var sin krok i raden. Varje sak som ligger på rundan har en rad. En ny sak på rundan, röllekan med fältet samlas i FYND och en rad i RUTFYND med räknaren plockat_rolleka, och ingen annan ändring: samlaren som går till röllekan plockar den (den kommer i bördan som det plockade) och plocken räknas, och röllekan räknas inte som bär. Utan raderna plockas ingen rölleka och inget räknas',
  kor: () => {
    const F = SIM.FYND as unknown as Record<string, { samlas?: string }>, R = SIM.RUTFYND;
    const paRundan = [...SIM.lagrenPa('samla'), 'sten', 'flinta'];
    const reg = paRundan.every(k => !!R[k]?.plock);
    const prov = (ny: boolean) => {
      if (ny) { F.rolleka.samlas = 'samla'; R.rolleka = { plock: { raknare: 'plockat_rolleka', gjort: 'samlat' } }; SIM.lagrenOm(); }
      try {
        const s = SIM.createState(2, START); // (röllekan växer inom tolv rutor från byn)
        s.kal = SIM.nyKalender(s.now, 1); klockan(s, 9); tandEld(s); setFood(s, 400); SIM.setAmount(s, 'ved', 150);
        const p = vuxna(s)[0]!, c = SIM.bynsMitt(s);
        // rutan med mest rölleka nära byn
        let mal = { x: c.x, y: c.y }, rik = 0;
        for (let y = Math.floor(c.y) - 15; y <= c.y + 15; y++) for (let x = Math.floor(c.x) - 15; x <= c.x + 15; x++) {
          if (!SIM.inMap(x, y) || SIM.blocked(s, x, y)) continue;
          const r = SIM.richness(s, 'rolleka', x + 0.5, y + 0.5); if (r > rik) { rik = r; mal = { x: x + 0.5, y: y + 0.5 }; }
        }
        for (const q of living(s)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 60 * HOUR, carry: 0, why: '' } as SIM.Task;
        // de första plocken på en ruta där bara röllekan ligger (sakerPaMarken): de ger rölleka och inget bär, och räknas inte som bär
        let ensam: { x: number; y: number } | undefined;
        for (let y = Math.floor(c.y) - 15; y <= c.y + 15 && !ensam; y++) for (let x = Math.floor(c.x) - 15; x <= c.x + 15 && !ensam; x++) {
          if (!SIM.inMap(x, y) || SIM.blocked(s, x, y)) continue;
          const pa = SIM.sakerPaMarken(s, 'samla', x, y);
          if (pa.some(q => q.k === 'rolleka' && q.n > 0) && pa.every(q => q.k === 'rolleka' || q.n === 0)) ensam = { x, y };
        }
        let forsta: { carry: number; rolleka: number; bar: number; raknat: number } | undefined;
        if (ensam) {
          const b = SIM.cloneState(s), q = vuxna(b)[0]!;
          for (const o of living(b)) if (o !== q) o.task = { act: 'sova', phase: 'do', tx: o.x, ty: o.y, until: b.now + 60 * HOUR, carry: 0, why: '' } as SIM.Task;
          Object.assign(q, { x: ensam.x + 0.5, y: ensam.y + 0.5, hunger: 1, rest: 1, social: 1, toa: 1, torst: 1, warm: 1 });
          const tk = q.task = { act: 'samla', phase: 'do', tx: ensam.x + 0.5, ty: ensam.y + 0.5, until: b.now + HOUR, carry: 0, dark: false, why: 'Samlar' } as SIM.Task;
          const bar1 = b.stat?.samlat_bar ?? 0, n1 = b.stat?.plockat_rolleka ?? 0;
          for (let i = 0; i < 6 && q.task === tk && (b.stat?.plockat_rolleka ?? 0) === n1; i++) SIM.step(b, 10);
          forsta = { carry: tk.carry, rolleka: tk.items?.rolleka ?? 0, bar: (b.stat?.samlat_bar ?? 0) - bar1, raknat: (b.stat?.plockat_rolleka ?? 0) - n1 };
        }
        for (const q of living(s)) if (q !== p) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now + 60 * HOUR, carry: 0, why: '' } as SIM.Task;
        let plockad = 0, iBordan = 0;
        for (let h = 0; h < 4; h++) kor(s, 1, () => {
          const tk = p.task;
          if (tk?.act !== 'samla') { SIM.avbryt(s, p); Object.assign(p, { hunger: 1, rest: 1, social: 1, toa: 1, torst: 1, warm: 1 }); p.task = { act: 'samla', phase: 'go', tx: mal.x, ty: mal.y, until: s.now + 3 * HOUR, carry: 0, dark: false, why: 'Samlar' } as SIM.Task; return; }
          if (tk.plockat?.includes('rolleka')) plockad++;
          iBordan = Math.max(iBordan, tk.items?.rolleka ?? 0);
        });
        return { rik, n: s.stat?.plockat_rolleka ?? 0, plockad, iBordan, ensam: !!ensam, forsta };
      } finally { if (ny) { delete F.rolleka.samlas; delete R.rolleka; SIM.lagrenOm(); } }
    };
    const med = prov(true), utan = prov(false);
    return [
      [`varje sak som ligger på rundan (${paRundan.join(', ')}) har en rad i RUTFYND`, reg],
      [`med raderna plockar samlaren röllekan (${med.plockad > 0 ? 'ja' : 'nej'}, högst ${med.iBordan.toFixed(0)} i bördan, rutan har ${med.rik.toFixed(2)})`, med.plockad > 0 && med.iBordan >= 1],
      [`och plocken räknas med radens räknare (${med.n} plock av rölleka)`, med.n >= 1],
      [`röllekan räknas inte som bär: de första plocken på en ruta med bara rölleka (${med.ensam ? 'finns' : 'saknas'}) ger ${med.forsta?.rolleka.toFixed(0) ?? '–'} rölleka och ${med.forsta?.carry ?? '–'} bär i bördan, räknas som ${med.forsta?.raknat ?? '–'} plock av rölleka och ${med.forsta?.bar ?? '–'} av bär`, !!med.forsta && med.forsta.raknat >= 1 && med.forsta.rolleka >= med.forsta.raknat && med.forsta.carry === 0 && med.forsta.bar === 0],
      [`utan raderna plockas ingen rölleka på rundan (${utan.plockad > 0 ? 'jo' : 'nej'}) och inget räknas (${utan.n})`, utan.plockad === 0 && utan.n === 0],
    ] as [string, boolean][];
  },
};

// steg 16.3.153: köpet jämförs med allt byn kan skaffa själv. Arbetena som skaffar mat och ved tas ur ACTS (behovet handlingen
// fyller, eller det ett arbete ger när det är mat eller bränsle), så att också torven och mjärdarna räknas. Två likadana byar
// där en granne har ved över och en annan vill köpa: i båda bär en hem grenar i en timme, och i byn med torv gräver en till
// torv i myren lika länge. Byn med torv får mer ut av en timme för veden och köper därför mindre ved
SCENARIER.kopjamfor = {
  text: 'Steg 16.3.153: köpet jämförs med allt byn kan skaffa själv: arbetena som skaffar mat och ved tas ur ACTS (det de ger och behovet de fyller) i stället för en lista, så att också torv och mjärdar räknas. Två likadana byar där grannen har ved över och en bybo med silver vill ha ved (köpet utan sitt tak KOPBUFFERT.mest, så att skillnaden syns): i båda bär en hem en full börda grenar (kilona eller stacken, bordaAv) på en timme, och i den ena gräver en till torv i myren en timme (så många turer som torvTakt ger). En timme för veden ger mer i byn med torv, och köpet av ved väger mindre där än i byn utan. Mjärden räknas till maten: det som tas ur den räknas som det en timme för maten ger',
  env: { BALANS: 'kopbuffert.mest=100' }, // utan taket för köpet: tre ved hos grannen intill ger mer än tre gånger det en timme grenar eller torv ger, och över taket väger köpet lika i båda byarna
  kor: () => {
    const s = SIM.createState(1, START); klockan(s, 10); medHus(s);
    const [b, g, , t] = vuxna(s);
    for (const q of living(s)) q.task = undefined;
    // den som vill ha ved, och grannen intill med ved över (som i kopgranne)
    for (const k of SIM.bransleSlag()) { const n = SIM.ownsAmount(s, b, k); if (n > 0) SIM.use(s, undefined, k, n, true, b.id); }
    SIM.put(s, 'silver', 200, { [b.id]: 200 }); SIM.put(s, 'ved', 20, { [g.id]: 20 }); SIM.changed(s);
    g.x = b.x + 1; g.y = b.y;
    for (const [x, y] of [[b, g], [g, b]]) SIM.getRel(s, x, y).op = Math.max(SIM.getRel(s, x, y).op, 0);
    const uppg = (act: SIM.Act, p: SIM.Person) => ({ act, phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: '' } as SIM.Task);
    const turer = Math.floor(60 * SIM.torvTakt(s) / (SIM.TORV.perTur * SIM.TORV.varde));
    const by = (torv: boolean) => {
      const c = SIM.cloneState(s), [cb, , cw, ct] = vuxna(c);
      c.samlaGer = undefined; c.hemburet = undefined;
      // grenarna: en full börda på timmen, kilona eller stacken, det som tar slut först (bordaAv, steg 16.3.295)
      const borda = Math.floor(SIM.bordaAv(c, cw, 'grenar') + 1e-9);
      { const tk = uppg('ved', cw); tk.carry = borda; cw.task = tk; SIM.storeLoad(c, tk, cw.x, cw.y, cw.id); }
      cw.task = uppg('ved', cw);
      // torven: turerna i myren, som KLAR gör dem
      if (torv && ct) { const at = SIM.torvPlats(c)!; ct.x = at.x; ct.y = at.y; for (let i = 0; i < turer; i++) { const tk = uppg('torv', ct); ct.task = tk; SIM.torvGravd(c, ct, tk); } ct.task = uppg('torv', ct); }
      SIM.samlaTimme(c, 3600);
      return { tim: SIM.samlaPerTimme(c, 'ved') ?? 0, kop: SIM.kopval(c, cb, 'ved') };
    };
    const utan = by(false), med = by(true);
    // mjärden: det som tas ur den räknas för maten
    const c = SIM.cloneState(s), cw = vuxna(c)[2]!;
    c.samlaGer = undefined; c.hemburet = undefined;
    const m = { id: 1, k: 'mjarde', x: Math.floor(cw.x), y: Math.floor(cw.y), ag: cw.id, fisk: { abborre: 3 }, n: 3 } as SIM.Mjarde; SIM.mjardarOf(c).push(m);
    cw.task = uppg('vittja', cw); SIM.vittja(c, cw, m); SIM.samlaTimme(c, 3600);
    const mjarde = SIM.samlaPerTimme(c, 'mat');
    const f = (x?: number) => (x ?? 0).toFixed(4);
    const samlar = (id: 'mat' | 'ved'): readonly string[] => (SIM as unknown as { samlar?: (id: 'mat' | 'ved') => readonly string[] }).samlar?.(id) ?? []; // (finns inte i den gamla koden)
    return [
      [`arbetena tas ur ACTS: maten ${samlar('mat').join(', ')}, veden ${samlar('ved').join(', ')}`, samlar('ved').includes('torv') && samlar('mat').includes('vittja')],
      [`grannen säljer ved i båda byarna (${utan.kop?.granne === g.id}, ${med.kop?.granne === g.id})`, utan.kop?.granne === g.id && med.kop?.granne === g.id],
      [`en timme för veden ger mer i byn med torv (${f(med.tim)} mot ${f(utan.tim)}, ${turer} turer torv)`, !!t && turer > 0 && med.tim > utan.tim],
      [`köpet av ved väger mindre i byn med torv (${f(med.kop?.faktor)} mot ${f(utan.kop?.faktor)} gånger en timme samlande)`, !!med.kop && !!utan.kop && med.kop.faktor < utan.kop.faktor],
      [`det som tas ur mjärden räknas som det en timme för maten ger (${f(mjarde)})`, (mjarde ?? 0) > 0],
    ] as [string, boolean][];
  },
};

// steg 16.3.156: vilka hus som får dörr först avgörs av fältet dorr på husets rad i BYGGNADER (en vikt), i stället för en
// sortering på namnet fängelse. En by med två färdiga hus där folk bor och inga dörrar: i det ena huset (en sovsal, vikt 0)
// och det andra (fängelset, vikt 1) hänger den som kan trädörren en dörr. Den hamnar i fängelset. Får samlingshusets rad en
// högre vikt och det första huset blir ett samlingshus, hamnar dörren där i stället, och utan vikter i den ordning öppningarna har
SCENARIER.dorrvikt = {
  text: 'Steg 16.3.156: vilka hus som får dörr först avgörs av en vikt på husets rad i BYGGNADER (fältet dorr) i stället för namnet fängelse. Två färdiga hus utan dörrar: den första trädörren hängs i fängelset (vikt 1) före sovsalen (ingen vikt); ges samlingshusets rad vikten 2 och den andra blir ett samlingshus hängs den där före fängelset; utan vikter i öppningarnas egen ordning',
  kor: () => {
    const B = SIM.BYGGNADER as Record<string, SIM.Byggnad>;
    const bas = testBy(5, b => new Set(SIM.dorrOppningar(b).map(o => o.hus)).size >= 2);
    const prov = (fn: (s: SIM.State, a: SIM.Hus, b: SIM.Hus) => void) => {
      const s = SIM.cloneState(bas);
      const opp = SIM.dorrOppningar(s), forsta = SIM.husById(s, opp[0]!.hus)!, andra = SIM.husById(s, opp.find(o => o.hus !== forsta.id)!.hus)!;
      for (const b of SIM.bitsOf(s)) if (b.k === 'oppning') b.dorr = undefined;
      for (const h of [forsta, andra]) h.fn = 'sovsal';
      fn(s, forsta, andra); SIM.touch(s);
      const p = vuxna(s)[0]!; Object.assign((p.tek ??= {}), { tradorr: 1 });
      SIM.setAmount(s, 'plankor', 20);
      SIM.finishDorr(s, p, { act: 'dorr', tool: 'tradorr' } as SIM.Task);
      const i = (h: SIM.Hus) => SIM.bitsOf(s).filter(b => b.hus === h.id && b.k === 'oppning' && b.dorr).length;
      return { forsta: i(forsta), andra: i(andra), namn: `${SIM.fnOf(forsta).namn} ${i(forsta)}, ${SIM.fnOf(andra).namn} ${i(andra)}` };
    };
    const fangelse = prov((_s, a) => { a.fn = 'fangelse'; });
    const fangelseSist = prov((_s, _a, b) => { b.fn = 'fangelse'; });
    const gammal = B.samling.dorr;
    let samling: ReturnType<typeof prov>, utan: ReturnType<typeof prov>;
    try {
      B.samling.dorr = 2;
      samling = prov((_s, a, b) => { a.fn = 'fangelse'; b.fn = 'samling'; });
      B.samling.dorr = undefined;
      const f = B.fangelse.dorr; B.fangelse.dorr = undefined;
      try { utan = prov((_s, _a, b) => { b.fn = 'fangelse'; }); } finally { B.fangelse.dorr = f; }
    } finally { B.samling.dorr = gammal; }
    return [
      [`fängelset har vikten ${B.fangelse.dorr} och sovsalen ingen`, (B.fangelse.dorr ?? 0) > (B.sovsal.dorr ?? 0)],
      [`fängelset först i öppningarnas ordning: dörren hängs där (${fangelse.namn})`, fangelse.forsta === 1 && fangelse.andra === 0],
      [`fängelset sist i öppningarnas ordning: dörren hängs ändå där (${fangelseSist.namn})`, fangelseSist.forsta === 0 && fangelseSist.andra === 1],
      [`ett samlingshus med vikten 2 får dörren före fängelset (${samling.namn})`, samling.forsta === 0 && samling.andra === 1],
      [`utan vikter hängs dörren i den första öppningen (${utan.namn})`, utan.forsta === 1 && utan.andra === 0],
    ] as [string, boolean][];
  },
};

// steg 16.3.157: varje stations brist i förrådsmålen kommer ur fältet brist på dess rad i STATIONER, satt från filen som äger
// mätningen. Varje station med en egen mätning har fältet (också vattenhon, som sätts från en fil som läses före stationer.ts), och
// det ger samma värde som mätningen. En ny möbel (skrinet, en hylla utan förvaring och utan fältet) är en station byn saknar
// (brist 1). Sätts fältet med satBrist, utan någon ändring i forradsmal.ts, får möbeln sitt värde, och två nya möbler delar en
// funktion som får sorten och läser varsitt tal på raden; byns brist (byBrist) får utanEgen
SCENARIER.bristrad = {
  text: 'Steg 16.3.157: stationens brist i förrådsmålen kommer ur fältet brist på dess rad i STATIONER, satt från filen som äger mätningen, i stället för en kedja av flaggor och namn i nyBrist. Varje station med en egen mätning har fältet och samma värde som mätningen; en ny möbel utan fältet har bristen 1 (byn saknar den); med fältet satt (satBrist, ingen ändring i forradsmal.ts) får den sitt värde, två nya möbler delar en funktion som får sorten, och byns brist får utanEgen',
  kor: () => {
    const ST = SIM.STATIONER as Record<string, SIM.StationDef & { provBrist?: number }>;
    const s = testBy(5);
    const egna = ['vattenho', 'disk', 'varubord', 'docka', 'bagmal', 'sang', 'vagga', 'utedass', 'fyrfat', 'harden', 'hogsate', 'bank', 'kubbe', 'krubba', 'brasa', 'halmbadd', 'latrin', 'tork', 'altare', 'gudabild', 'trosbank', 'bord', 'hylla', 'kista', 'vapenstall', 'bikupa', 'matta_liten_lin'];
    const utan = egna.filter(k => !ST[k]?.brist);
    const ho = ST.vattenho.brist!(s, 'vattenho'), hoNu = SIM.hoBrist(s);
    const nyBrist = (k: string) => SIM.stationBrist(s, k as SIM.StationSlag), byns = (k: string) => SIM.byBrist(s, k as SIM.StationSlag);
    const { brist: _b, forvar: _f, ...hylla } = ST.hylla;
    let tom = -1, ett = -1, tva = -1, by = -1;
    try {
      ST.skrin = { ...hylla, namn: 'Skrin', provBrist: 0.3 }; ST.skrin2 = { ...hylla, namn: 'Stort skrin', provBrist: 0.7 };
      tom = nyBrist('skrin');
      const delad: SIM.Brist = (_s, k, utanEgen) => utanEgen ? 0.1 : ST[k].provBrist ?? 0;
      SIM.satBrist({ skrin: delad, skrin2: delad } as Partial<Record<SIM.StationSlag, SIM.Brist>>);
      ett = nyBrist('skrin'); tva = nyBrist('skrin2'); by = byns('skrin');
    } finally { delete ST.skrin; delete ST.skrin2; }
    return [
      [`varje station med en egen mätning har fältet brist (${utan.length ? 'saknas: ' + utan.join(', ') : 'alla ' + egna.length}), en station utan mätning har det inte (slaktbänken: ${!ST.slaktbank.brist}; slöjdbänken följer kön som de andra, steg 16.3.159: ${!ST.flatarbank.brist}; kolmilan har bara sitt värde när den saknas, fältet saknas: ${!ST.kolmila.brist && !!ST.kolmila.saknas})`, !utan.length && !ST.slaktbank.brist && !ST.flatarbank.brist && !ST.kolmila.brist && !!ST.kolmila.saknas],
      [`vattenhons fält, satt från vattenho.ts som läses före stationer.ts, ger samma som mätningen (${ho} och ${hoNu})`, ho === hoNu],
      [`en ny möbel utan fältet är en station byn saknar: brist ${tom}`, tom === 1],
      [`med fältet satt utan ändring i forradsmal.ts får den sitt värde: ${ett}`, ett === 0.3],
      [`två möbler delar en funktion som får sorten: ${ett} och ${tva}`, tva === 0.7],
      [`byns brist (byBrist) får utanEgen: ${by}`, by === 0.1],
    ] as [string, boolean][];
  },
};

// steg 16.3.158: var en station ställs kommer ur fältet plats på dess rad i STATIONER, satt från filen som äger regeln och med den
// allmänna platsen som argument. Varje station med en egen regel har fältet (också vattenhon, som sätts från en fil som läses före
// stationer.ts, och som ger samma plats som siteHo), och en station som följer den allmänna regeln har det inte. En ny möbel
// (skrinet, en kopia av klyvplatsen) utan fältet ställs på den allmänna platsen; med fältet satt med satPlats, utan någon ändring i
// stationer.ts, påbörjas den där fältet säger: tre rutor från den allmänna platsen (regeln får den som argument), vid fötterna på den
// som bygger (regeln får byggaren), eller ingenstans när regeln inte ger någon plats
SCENARIER.platsrad = {
  text: 'Steg 16.3.158: var en station ställs kommer ur fältet plats på dess rad i STATIONER, satt från filen som äger regeln och med den allmänna platsen som argument, i stället för flaggor och namn i sokSite. Varje station med en egen regel har fältet, vattenhons ger samma plats som siteHo; en ny möbel utan fältet ställs på den allmänna platsen, och med fältet satt (satPlats, ingen ändring i stationer.ts) påbörjas den där fältet säger',
  kor: () => {
    const ST = SIM.STATIONER as Record<string, SIM.StationDef>;
    const s = testBy(5), p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const egna = ['vattenho', 'disk', 'varubord', 'halmbadd', 'sang', 'vagga', 'fyrfat', 'kubbe', 'hogsate', 'bank', 'scen', 'vapenstall', 'rustningsstall', 'bord', 'bord2', 'bord3', 'kista', 'hylla', 'vagn', 'stall', 'bokhylla', 'brasa', 'grill', 'altare', 'gudabild', 'trosbank', 'krubba', 'matta_liten_lin', 'matta_rund_ylle'];
    const allmanna = ['flatarbank', 'harden', 'slaktbank', 'klyvplats', 'kolmila'];
    const utan = egna.filter(k => !ST[k]?.plats), med = allmanna.filter(k => ST[k]?.plats);
    const j = (v: unknown) => JSON.stringify(v ?? null);
    const { plats: _p, ...klyv } = ST.klyvplats;
    // p påbörjar skrinet (stationBorja: platsen ligger fast när hämtningen av materialet börjar); var det står
    const borja = () => {
      const tk = { act: 'station', tool: 'skrin', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, dark: false, why: '' } as SIM.Task;
      SIM.stationBorja(s, p, tk);
      const t = SIM.stationerOf(s).find(q => q.k === 'skrin');
      if (t) s.stationer = SIM.stationerOf(s).filter(q => q !== t);
      return t && { x: t.x, y: t.y };
    };
    const regel = (f: SIM.PlatsRegel) => SIM.satPlats({ skrin: f } as Partial<Record<SIM.StationSlag, SIM.PlatsRegel>>); // utan ändring i stationer.ts
    let allman: { x: number; y: number } | undefined, utanFalt: { x: number; y: number } | undefined, flyttad: typeof allman, vidFot: typeof allman, ingen: typeof allman = { x: -1, y: -1 }, fot = { x: Math.floor(p.x), y: Math.floor(p.y) };
    try {
      ST.skrin = { ...klyv, namn: 'Skrin' };
      allman = SIM.stationSite(s, 'skrin', p); utanFalt = borja();
      regel((_s, _k, _q, a) => { const q = a(); return q && { x: q.x + 3, y: q.y }; });
      flyttad = borja();
      regel((_s, _k, q) => q && { x: Math.floor(q.x), y: Math.floor(q.y) });
      fot = { x: Math.floor(p.x), y: Math.floor(p.y) }; vidFot = borja();
      regel(() => undefined);
      ingen = borja();
    } finally { delete ST.skrin; }
    // en by med en hel hage utan ho som inte når vattnet (som medHage i fas15-15.ts), så att det finns en plats för hon
    let hb: SIM.State | undefined;
    for (let seed = 30; seed < 60 && !hb; seed++) {
      const b = SIM.createState(seed, START); klockan(b, 8); const q = SIM.living(b).filter(r => SIM.ageOf(r, b.now) >= SIM.ALDER.vuxen)[0];
      SIM.setAmount(b, 'levfar', 1); SIM.stepBoskap(b);
      for (const r of SIM.living(b)) (r.tek ??= {}).staket = 1;
      SIM.setAmount(b, 'grenar', 400); SIM.setAmount(b, 'rep', 4);
      const mat = SIM.hageUppgift(b, q); if (mat?.ref === -1) SIM.hageKlar(b, q, -1);
      for (let v = SIM.hageVal(b, q), n = 0; v && n < 200; v = SIM.hageVal(b, q), n++) SIM.hageKlar(b, q, v.i);
      const h = SIM.hagarOf(b)[0];
      if (h && SIM.hageHel(b, h) && !SIM.hageVidVatten(b, h) && SIM.siteHo(b)) hb = b;
    }
    const ho = hb && j(ST.vattenho.plats?.(hb, 'vattenho', undefined, () => undefined)), hoNu = hb && j(SIM.siteHo(hb)), hoSite = hb && j(SIM.stationSite(hb, 'vattenho'));
    return [
      [`varje station med en egen regel har fältet plats (${utan.length ? 'saknas: ' + utan.join(', ') : 'alla ' + egna.length}), de som följer den allmänna regeln har det inte (${med.length ? 'har: ' + med.join(', ') : allmanna.join(', ')})`, !utan.length && !med.length],
      [`vattenhons fält, satt från vattenho.ts som läses före stationer.ts, ger samma plats som siteHo (${ho}, ${hoNu}, stationSite ${hoSite})`, !!hb && ho === hoNu && hoSite === hoNu],
      [`skrinet utan fältet påbörjas på den allmänna platsen (${j(utanFalt)}, allmänt ${j(allman)})`, !!allman && j(utanFalt) === j({ x: allman.x, y: allman.y })],
      [`med fältet satt, som får den allmänna platsen, påbörjas det tre rutor därifrån (${j(flyttad)})`, !!allman && j(flyttad) === j({ x: allman.x + 3, y: allman.y })],
      [`med fältet satt, som får byggaren, påbörjas det vid hens fötter (${j(vidFot)}, ${j(fot)})`, j(vidFot) === j(fot)],
      [`ger fältet ingen plats påbörjas inget (${j(ingen)})`, ingen === undefined],
    ] as [string, boolean][];
  },
};
SCENARIER.kostation = {
  text: 'Steg 16.3.159: alla arbetsstationer vill ha en till när arbetet som väntar vid dem är mer än de hinner (STATION.hinner minuter var), som slöjdbänken: köns brist räknas för varje station med arbeten och utan egen brist, och bara högsätet är ett per by. Kön vid slaktbänken är djuren som väntar på slakt (DJUR), och vid en station vars arbete inte är ett projekt det byn saknar som görs där (KO): det råa som ska rökas vid rökeriet, kolningarna som saknas vid kolmilan, det råa som måste grillas inom timmen för att inte ruttna innan det äts vid grillen och satsen till festen vid kokgropen. En by med lång kö vid slaktbänken (tjugo slaktade kor, tio timmars arbete) bygger en slaktbänk till inom tre timmar; med en kort kö (två kor, en timme) gör den det inte',
  kor: () => {
    const { STATION, STATIONER, koKrok, stationBrist, stationerOf, isKlar } = SIM;
    // en by med en slaktbänk, en kniv, virke och mat, där alla vuxna kan bygga en slaktbänk
    const by = (kor: number) => {
      const s = SIM.createState(1, START); klockan(s, 8); tandEld(s); tandOchFlinta(s);
      setFood(s, 300); SIM.setAmount(s, 'ved', 100); SIM.setAmount(s, 'virke', 30); // (förrådet rymmer korna)
      slakteri(s, vuxna(s)[0]);
      for (const p of vuxna(s)) p.tek = { ...p.tek, slaktbank: 1 };
      SIM.setAmount(s, 'slaktko', kor);
      return s;
    };
    const banker = (s: SIM.State) => stationerOf(s).filter(t => t.k === 'slaktbank');
    const hinner = STATION.hinner, enKo = 60 / SIM.DJUR.ko.timme; // minuterna för en ko
    // kön: korna som väntar gånger minuterna för en
    const s = by(8), vid8 = koKrok.vid(s, 'slaktbank'), b8 = stationBrist(s, 'slaktbank');
    SIM.setAmount(s, 'slaktko', 2); const b2 = stationBrist(s, 'slaktbank');
    SIM.setAmount(s, 'slaktko', 3);
    const andra = { ...banker(s)[0], id: (s.nextStation = (s.nextStation ?? 0) + 1), x: banker(s)[0].x, y: banker(s)[0].y + 3 };
    s.stationer!.push(andra); SIM.touch(s);
    const tva3 = stationBrist(s, 'slaktbank'); SIM.setAmount(s, 'slaktko', 8); const tva8 = stationBrist(s, 'slaktbank');
    // en annan arbetsstation med kö genom projekten (vävstolen): samma regel och samma tal
    const v = by(0); medBank(v, 'vavstol');
    const medKo = (k: SIM.StationSlag, min: number) => { const f = koKrok.vid; koKrok.vid = () => min; try { return stationBrist(v, k); } finally { koKrok.vid = f; } };
    const vav = [medKo('vavstol', hinner * 0.8), medKo('vavstol', hinner * 1.5)];
    // en station vars arbete inte är ett projekt (KO, steg 16.3.159): rökeriet, där kön är det råa som finns över, och kolmilan,
    // där kön är kolningarna som saknas mot det byn vill ha av kolet gånger kolningens minuter
    const rokBy = (fisk: number) => {
      const r = SIM.createState(1, START); klockan(r, 8); tandEld(r);
      for (const p of vuxna(r)) p.tek = { ...p.tek, rokeri: 1 };
      medBank(r, 'rokeri'); SIM.setAmount(r, 'fisk', fisk);
      return { vid: koKrok.vid(r, 'rokeri'), brist: stationBrist(r, 'rokeri') };
    };
    const rokMycket = rokBy(200), rokLite = rokBy(10);
    const kolBy = (kol: number, milor: number) => {
      const r = SIM.createState(1, START); klockan(r, 8); tandEld(r);
      for (let i = 0; i < milor; i++) medBank(r, 'kolmila');
      for (let i = 0; i < 6; i++) medBank(r, 'blasterugn'); // sex blästerugnar vill ha 60 kol i förrådet
      SIM.setAmount(r, 'kol', kol);
      return { vill: SIM.villHaAv(r, 'kol'), vid: koKrok.vid(r, 'kolmila'), brist: stationBrist(r, 'kolmila') };
    };
    const kolMin = (d => d.ladda + d.tomma + d.tillsyn.length * SIM.BRANN.tillsynMin)(SIM.BRANNINGAR.kolmila), kolUt = SIM.BRANNINGAR.kolmila.ut.kol;
    const kolTom = kolBy(0, 1), kolNastan = kolBy(55, 1), kolTva = kolBy(0, 2), kolIngen = kolBy(0, 0);
    // grillen: kön är det råa som ruttnar innan byn hinner äta det, och av det det som måste grillas inom timmen; ett vanligt
    // förråd av fisk som håller ett dygn ger ingen grill till, ett berg av fisk gör det
    const grillBy = (fisk: number) => {
      const r = SIM.createState(1, START); klockan(r, 8); tandEld(r);
      for (const p of vuxna(r)) p.tek = { ...p.tek, grill: 1 };
      if (!stationerOf(r).some(t => t.k === 'grill')) medBank(r, 'grill');
      SIM.setAmount(r, 'fisk', fisk);
      return { vid: koKrok.vid(r, 'grill'), brist: stationBrist(r, 'grill'), grillar: stationerOf(r).filter(t => t.k === 'grill').length };
    };
    const grill50 = grillBy(50), grillBerg = grillBy(1500);
    // kokgropen: kön är satsen som väntar till ritualen med mat när ingen grop är laddad, gånger förberedelsens minuter
    const g = SIM.createState(1, START); klockan(g, 8); const grop = medBank(g, 'kokgrop');
    const vantar = SIM.festKrok.vantar; let gropFest = 0, gropBrist = 1, gropLaddad = 1, gropUtan = 1;
    try {
      SIM.festKrok.vantar = () => true; gropFest = koKrok.vid(g, 'kokgrop'); gropBrist = stationBrist(g, 'kokgrop');
      grop.grop = { r: 'x', n: 12, kvar: 0, ag: {}, h: 0, av: [] }; gropLaddad = koKrok.vid(g, 'kokgrop'); grop.grop = undefined;
      SIM.festKrok.vantar = () => false; gropUtan = koKrok.vid(g, 'kokgrop');
    } finally { SIM.festKrok.vantar = vantar; }
    // smedjan: kön är järnsakerna som saknas mot det byn vill ha av gruppen gånger receptets minuter, och omsmidet av skrotet som
    // järnet saknas till (omgångarna gånger JARNSAK.omMin)
    const sm = SIM.createState(6, START); klockan(sm, 8); tandEld(sm); medBank(sm, 'smedja');
    for (let i = 0; SIM.living(sm).length < 30; i++) nyInvanare(sm, i % 2 ? 'k' : 'm', 20 + (i * 7) % 30); // en stor by, som vill ha många järnsaker
    for (const p of vuxna(sm)) p.tek = { ...p.tek, smedja: 1 };
    const jarnSaknas = Object.keys(SIM.JARNSAKER).filter(k => SIM.bristNu(sm, k) > 0).length;
    // järnsakernas egen del av kön, ur fältet ko på deras projekt: ensam ska den vara mer än en smedja hinner, så att det är
    // järnsakerna (och inte rustningarna och pilarna) som gör att byn vill ha en smedja till
    const jarnKo = Object.keys(SIM.JARNSAKER).filter(k => SIM.bristNu(sm, k) > 0)
      .reduce((a, k) => { const ko = SIM.PROJEKT[k]?.ko; return a + (ko && ko.act === 'smida' ? ko.saknas(sm) * ko.min : 0); }, 0);
    const smVid = koKrok.vid(sm, 'smedja'), smBrist = stationBrist(sm, 'smedja'), smForut = SIM.KO.smida(sm);
    // samma kö utan järnsakernas fält ko: skillnaden ska vara just järnsakernas del, och utan den räcker en smedja
    const jarnKoFalt = Object.keys(SIM.JARNSAKER).map(k => [k, SIM.PROJEKT[k]?.ko] as const);
    let smUtan = smVid, smBristUtan = smBrist;
    try { for (const [k] of jarnKoFalt) if (SIM.PROJEKT[k]) SIM.PROJEKT[k]!.ko = undefined; smUtan = koKrok.vid(sm, 'smedja'); smBristUtan = stationBrist(sm, 'smedja'); }
    finally { for (const [k, ko] of jarnKoFalt) if (SIM.PROJEKT[k]) SIM.PROJEKT[k]!.ko = ko; }
    SIM.setAmount(sm, 'jarnskrot', 10); sm.projektSaknar = { ...sm.projektSaknar, jarn: { ...sm.projektSaknar?.jarn, beh: 3, n: 3, b: 1 } as SIM.ProjektSaknar };
    const omsmid = SIM.KO.smida(sm);
    SIM.setAmount(sm, 'jarnskrot', 2); const omsmidLite = SIM.KO.smida(sm);
    // örtköket: kön för färgningen är plaggen som byns folk som kan Färgning vill bada och har växterna till, gånger FARG.min
    const fargBy = (plagg: number, vejde: number) => {
      const r = SIM.createState(1, START); klockan(r, 8); tandEld(r); medBank(r, 'ortkok'); setMat(r, { kott: 200 });
      const p = SIM.living(r).find(q => SIM.ageOf(q, r.now) >= SIM.ALDER.vuxen)!;
      for (const q of SIM.living(r)) q.tek = { ...q.tek, fargning: 0 };
      p.tek = { ...p.tek, fargning: 1, ortkok: 1 };
      for (const k of ['naver', 'malm', 'bar', 'rolleka', 'mara', 'krapp', 'vejde']) SIM.setAmount(r, k, 0);
      SIM.setAmount(r, 'vejde', vejde);
      for (let i = 0; i < plagg; i++) { const tun = SIM.addTool(r, 'tunika_lintyg', p); tun.bar = p.id; tun.x = tun.y = undefined; }
      return { ko: SIM.KO.farga(r), brist: stationBrist(r, 'ortkok') };
    };
    const farg25 = fargBy(25, 2), fargUtan = fargBy(25, 0), farg2 = fargBy(2, 2);
    // högsätet är ett per by; allt annat kan byn ha flera av
    const enda = Object.entries(STATIONER as Record<string, SIM.StationDef>).filter(([, d]) => d.enda).map(([k]) => k);
    // i byn: lång kö bygger en slaktbänk till, kort kö gör det inte
    const lang = by(20), kort = by(2);
    const tidLang = korTills(lang, () => banker(lang).length >= 2, 3 * 3600);
    korTills(kort, () => banker(kort).length >= 2, 3 * 3600);
    if (banker(lang).length >= 2) korTills(lang, () => banker(lang).filter(t => isKlar(t)).length >= 2, 3600); // och den blir klar
    const klarLang = banker(lang).filter(t => isKlar(t)).length;
    return [
      [`kön vid slaktbänken är djuren som väntar: 8 kor är ${vid8} minuter (${enKo} var)`, Math.abs(vid8 - 8 * enKo) < 1e-9],
      [`en bänk hinner ${hinner} minuter: med 8 kor vill byn ha en till (${b8.toFixed(2)}), med 2 inte (${b2.toFixed(2)})`, b8 > 0 && b2 === 0],
      [`med två bänkar räcker det för 3 kor (${tva3.toFixed(2)}), men inte för 8 (${tva8.toFixed(2)})`, tva3 === 0 && tva8 > 0],
      [`vävstolen följer samma regel: ${vav.map(x => x.toFixed(2)).join(' och ')} när ${0.8 * hinner} och ${1.5 * hinner} minuter väntar`, vav[0] === 0 && vav[1] > 0],
      [`rökeriet, utan projekt: med mycket rått över väntar ${rokMycket.vid.toFixed(0)} minuter och byn vill ha ett till (${rokMycket.brist.toFixed(2)}), med lite ${rokLite.vid.toFixed(0)} minuter och inte (${rokLite.brist.toFixed(2)})`, rokMycket.brist > 0 && rokLite.brist === 0],
      [`kolmilan: byn vill ha ${kolTom.vill} kol och har inget, så kön är ${kolTom.vid} minuter (${Math.ceil(kolTom.vill / kolUt)} kolningar à ${kolMin}) och byn vill ha en till (${kolTom.brist.toFixed(2)})`, kolTom.vid === Math.ceil(kolTom.vill / kolUt) * kolMin && kolTom.brist > 0],
      [`med 55 kol väntar en kolning (${kolNastan.vid} minuter) och ingen till (${kolNastan.brist.toFixed(2)}); med två milor räcker det (${kolTva.brist.toFixed(2)}); utan mila är den värd kolet som saknas (${kolIngen.brist.toFixed(2)})`, kolNastan.vid === kolMin && kolNastan.brist === 0 && kolTva.brist === 0 && kolIngen.brist === 1],
      [`grillen: 50 fisk i förrådet ger ${grill50.vid.toFixed(0)} minuter i kön och ingen grill till (${grill50.brist.toFixed(2)}, ${grill50.grillar} grill); 1500 fisk som ruttnar inom ett dygn ger ${grillBerg.vid.toFixed(0)} minuter och en till (${grillBerg.brist.toFixed(2)})`, grill50.grillar === 1 && grill50.brist === 0 && grillBerg.brist > 0],
      [`kokgropen: när en fest väntar är kön förberedelsen (${gropFest} minuter, ${SIM.tillagMin('grop')}) och ingen grop till (${gropBrist.toFixed(2)}); laddad ${gropLaddad}, utan fest ${gropUtan}`, gropFest === SIM.tillagMin('grop') && gropFest > 0 && gropBrist === 0 && gropLaddad === 0 && gropUtan === 0],
      [`smedjan i en by med 30 invånare: ${jarnSaknas} sorters järnsaker saknas, ${jarnKo.toFixed(0)} minuters smide (mer än de ${hinner} en smedja hinner), så kön är ${smVid.toFixed(0)} minuter och byn vill ha en till (${smBrist.toFixed(2)})`, jarnSaknas > 0 && jarnKo > hinner && Math.abs(smVid - smUtan - jarnKo) < 1e-6 && smBrist > 0],
      [`utan järnsakerna i kön är den ${smUtan.toFixed(0)} minuter (${(smVid - smUtan).toFixed(0)} mindre) och byn vill ha ${smBristUtan.toFixed(2)} smedjor till, mindre än med dem`, smBristUtan < smBrist],
      [`omsmidet: utan skrot ${smForut} minuter, med 10 skrot och 3 järn som saknas ${omsmid} (3 omgångar à ${SIM.JARNSAK.omMin}), med 2 skrot ${omsmidLite}`, smForut === 0 && omsmid === 3 * SIM.JARNSAK.omMin && omsmidLite === SIM.JARNSAK.omMin],
      [`färgningen: 25 tunikor av lin och vejde är ${farg25.ko} minuter i kön och byn vill ha ett örtkök till (${farg25.brist.toFixed(2)}); utan växter ${fargUtan.ko}, med 2 tunikor ${farg2.ko}`, farg25.ko === 25 * SIM.FARG.min && farg25.brist > 0 && fargUtan.ko === 0 && farg2.ko === 2 * SIM.FARG.min],
      [`bara högsätet är ett per by (${enda.join(', ')})`, enda.length === 1 && enda[0] === 'hogsate'],
      [`med lång kö byggs en slaktbänk till (${banker(lang).length} bänkar efter ${(tidLang / 60).toFixed(0)} minuter, ${klarLang} klara)`, banker(lang).length >= 2 && klarLang >= 2],
      [`med kort kö byggs ingen (${banker(kort).length})`, banker(kort).length === 1],
    ] as [string, boolean][];
  },
};

SCENARIER.pavag = {
  text: 'Steg 16.3.160: det som de andra redan är på väg att skaffa räknas bort från bristen för alla projekt som ger ett material med en buffert (fältet ger, paVagDel i projekt.ts), inte bara virket, och spärren enTill för byggstenen och leran är borta. Byggplanen vill ha 3 byggstenar: med två som redan bryter är bristen en tredjedel, med tre ingen, och den som väljer får ändå alltid bryta när det behövs. Väljer byns vuxna en i taget bryter så många som bufferten kräver och inte fler, och när två redan bryter väljer bara en till att bryta. Den som gräver lera, tvinnar rep, kokar salva (alla tillverk-projekt som ger ett material med buffert) och plockar mossa räknas på samma sätt',
  // stenen får en hög vikt, som i scenariot byggsten, så att det är det som är på väg som avgör och inte de andra projekten
  env: { BALANS: 'projekt.byggsten=100' },
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 8);
    const v = vuxna(s), d = SIM.PROJEKT.byggsten!, f = { kyla: false, gras: 0 };
    for (const p of v) p.tek = { ...p.tek, byggsten: 1 };
    for (const q of living(s)) q.task = undefined;
    SIM.STENBEHOV.pavag = () => 3; // Byggplanen har planerat tre byggstenar
    try {
      SIM.touch(s);
      const buff = SIM.materialBuffert(s, 'byggsten');
      const bryter = (q: SIM.Person) => { const u = d.uppgift(s, q)!; q.task = { ...u, tx: u.spot!.x, ty: u.spot!.y, phase: 'do', carry: 0, until: s.now + SIM.BYGGSTEN.min * 60000 } as SIM.Task; };
      const [a, b, c, p] = v;
      const varde = () => SIM.personVarde(s, 'byggsten', [p!], 1, p);
      const v0 = varde(); bryter(a!); const v1 = varde(); bryter(b!); const v2 = varde();
      // utan spärren: den som väljer kan bryta varje minut, fast två redan bryter
      const t0 = s.now; let kanAlla = true;
      for (let m = 0; m < 30; m++) { s.now = t0 + m * 60000; kanAlla &&= d.kan(s, p!, f); }
      s.now = t0;
      bryter(c!); const v3 = varde();
      // de vuxna väljer en i taget, först i en by där ingen bryter, sedan där två redan bryter
      const valjer = (redan: number) => {
        for (const q of living(s)) q.task = undefined;
        for (const q of v.slice(0, redan)) bryter(q);
        let n = 0;
        for (const q of v.slice(redan)) { const bp = SIM.bastaProjekt(s, q, f); if (bp?.k === 'byggsten' && bp.u) { bryter(q); n++; } }
        return n;
      };
      const fran0 = valjer(0), fran2 = valjer(2);
      // leran och repet räknas genom samma fält: det en tur ger och det som hinner tvinnas, mot det projekten saknar
      for (const q of living(s)) q.task = undefined;
      s.projektSaknar = { lera: { beh: 4, n: 4, b: 1 }, rep: { beh: 4, n: 4, b: 1 } } as typeof s.projektSaknar;
      const lera0 = SIM.paVagDel(s, SIM.PROJEKT.lera!, p), rep0 = SIM.paVagDel(s, SIM.PROJEKT.rep!, p);
      const m0 = SIM.bynsMitt(s);
      a!.task = { act: 'lera', text: '', tx: m0.x, ty: m0.y, phase: 'do', carry: 0, until: s.now + SIM.LERA.max * 60000, arbTid: SIM.LERA.max * 60000 } as SIM.Task;
      b!.task = { act: 'tvinna', text: '', tx: m0.x, ty: m0.y, phase: 'do', carry: 0, until: s.now + 60 * 60000 } as SIM.Task;
      const lera1 = SIM.paVagDel(s, SIM.PROJEKT.lera!, p), rep1 = SIM.paVagDel(s, SIM.PROJEKT.rep!, p), leraTur = SIM.leraTur(s, a!.task!);
      // salvan (ett tillverk-projekt, TILLVERKA i tillverka.ts) räknas genom samma fält: en omgång som en annan kokar är på väg
      const salva = SIM.PROJEKT.koka_salva!, sv = () => SIM.personVarde(s, 'koka_salva', [p!], 1, p);
      const salvaDel0 = SIM.paVagDel(s, salva, p), salvaV0 = sv();
      c!.task = { act: salva.arbete!.act, text: '', tx: m0.x, ty: m0.y, phase: 'do', carry: 0, until: s.now + salva.arbete!.min * 60000 } as SIM.Task;
      const salvaDel1 = SIM.paVagDel(s, salva, p), salvaV1 = sv(), salvaBuff = SIM.materialBuffert(s, 'salva'), salvaN = SIM.TILLVERKA.koka_salva!.n;
      // remsorna: en annan som skär remsor (av skinn eller lintyg, ett recept, steg 16.3.163) räknas bort från bristen.
      // Byn kan kniven, så att remsans buffert är större än 0
      for (const q of living(s)) q.tek = { ...q.tek, kniv: 1 };
      SIM.touch(s);
      const remsor = SIM.PROJEKT.skara_remsor!, rv = () => SIM.personVarde(s, 'skara_remsor', [p!], 1, p);
      a!.task = undefined;
      const remsDel0 = SIM.paVagDel(s, remsor, p), remsV0 = rv();
      a!.task = { act: 'skara_remsor', text: '', tx: m0.x, ty: m0.y, phase: 'do', carry: 0, until: s.now + SIM.TILLVERKA.skara_remsor!.min * 60000 } as SIM.Task;
      const remsDel1 = SIM.paVagDel(s, remsor, p), remsV1 = rv(), remsBuff = SIM.materialBuffert(s, 'remsa'), linN = SIM.TILLVERKA.skara_remsor!.n;
      // mossan (mossa.ts, ett eget projekt i en by med myr) också: det turen vid platsen ger
      const ms = SIM.createState(myrBy().seed, START); klockan(ms, 8);
      for (const q of SIM.living(ms)) q.task = undefined;
      SIM.touch(ms);
      const mp = vuxna(ms), mo = SIM.PROJEKT.mossplock!, mv = () => SIM.personVarde(ms, 'mossplock', [mp[1]!], 1, mp[1]);
      const mossDel0 = SIM.paVagDel(ms, mo, mp[1]), mossV0 = mv(), at = SIM.mossaPlats(ms)!;
      mp[0]!.task = { act: 'plockaMossa', text: '', tx: at.x, ty: at.y, phase: 'do', carry: 0, until: ms.now + SIM.MOSSA.min * 60000 } as SIM.Task;
      const mossDel1 = SIM.paVagDel(ms, mo, mp[1]), mossV1 = mv(), mossTur = SIM.mossaTur(ms, mp[0]!.task!), mossBuff = SIM.materialBuffert(ms, 'mossa');
      return [
        [`byggplanen vill ha 3 byggstenar (${buff}) och byn har ${v.length} vuxna`, buff === 3 && v.length >= 4],
        [`ingen bryter: stenen är värd något (${v0.toFixed(3)})`, v0 > 0],
        [`en bryter: två tredjedelar kvar (${(v1 / v0).toFixed(3)})`, Math.abs(v1 / v0 - 2 / 3) < 1e-6],
        [`två bryter: en tredjedel kvar (${(v2 / v0).toFixed(3)})`, Math.abs(v2 / v0 - 1 / 3) < 1e-6],
        [`tre bryter: inget kvar (${v3})`, v3 === 0],
        ['spärren enTill är borta: den fjärde kan bryta varje minut fast två bryter', kanAlla],
        [`när ingen bryter väljer så många som bufferten kräver att bryta (${fran0})`, fran0 === buff],
        [`när två redan bryter väljer bara en till att bryta (${fran2})`, fran2 === buff - 2],
        [`leran: ingen gräver ${lera0}, en tur på väg är ${leraTur} av 4 (${lera1})`, lera0 === 0 && Math.abs(lera1 - leraTur / 4) < 1e-9],
        [`repet: ingen tvinnar ${rep0}, en timmes tvinnande är på väg (${rep1.toFixed(3)})`, rep0 === 0 && rep1 > 0],
        [`salvan: ingen kokar ${salvaDel0}, en omgång om ${salvaN} på väg är ${salvaDel1.toFixed(3)} av bufferten ${salvaBuff}, och salvan är värd mindre för den som väljer (${salvaV0.toFixed(3)} -> ${salvaV1.toFixed(3)})`, salvaDel0 === 0 && salvaBuff > 0 && Math.abs(salvaDel1 - salvaN / salvaBuff) < 1e-9 && salvaV0 > 0 && salvaV1 < salvaV0],
        [`remsorna: ingen skär ${remsDel0}, en annan som skär remsor har en omgång om ${linN} på väg, ${remsDel1.toFixed(3)} av bufferten ${remsBuff}, och de är värda mindre för den som väljer (${remsV0.toFixed(3)} -> ${remsV1.toFixed(3)})`, remsDel0 === 0 && remsBuff > 0 && Math.abs(remsDel1 - linN / remsBuff) < 1e-9 && remsV0 > 0 && remsV1 < remsV0],
        [`mossan: ingen plockar ${mossDel0}, en tur på väg är ${mossTur} av bufferten ${mossBuff} (${mossDel1.toFixed(3)}), och mossan är värd mindre (${mossV0.toFixed(3)} -> ${mossV1.toFixed(3)})`, mossDel0 === 0 && mossTur > 0 && mossBuff > 0 && Math.abs(mossDel1 - mossTur / mossBuff) < 1e-9 && mossV0 > 0 && mossV1 < mossV0],
      ] as [string, boolean][];
    } finally { delete SIM.STENBEHOV.pavag; }
  },
};

SCENARIER.stationsolycka = {
  text: 'Steg 16.3.164: risken för brännskador står på stationen (fältet olycka i STATIONER), inte på varje handling: smedjan och blästerugnen har olyckan, och inget arbete vid dem har en egen rad i OLYCKOR. Den som gör ett arbete vid smedjan (också ett som bara finns där för att plagget ska smidas där, som järnhjälmen) kan bränna händer eller armar vid städet; samma arbete långt från stationen ger ingen brännskada',
  kor: () => {
    const smedja = SIM.stationDef('smedja')!, ugn = SIM.stationDef('blasterugn')!, rad = smedja.olycka, risk0 = rad?.risk ?? 0;
    const utanRad = [...smedja.gor, ...ugn.gor].filter(a => !SIM.OLYCKOR[a]);
    // ett arbete vid stationen, en timme i taget, tills hen bränt sig (risken uppskruvad); var = vid stationen eller långt bort
    const prova = (k: string, act: SIM.Act, vid: boolean) => {
      const s = SIM.createState(2, START); klockan(s, 10);
      const p = vuxna(s)[0]!, t = medBank(s, k), at = SIM.vidStation(t);
      if (vid) { p.x = at.x; p.y = at.y; } else { p.x = at.x > 30 ? 2 : 60; p.y = at.y > 30 ? 2 : 60; }
      let w: SIM.Skada | undefined;
      for (let i = 0; i < 20 && !w; i++) { p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0, why: '', ref: t.id } as SIM.Task; SIM.halsaSteg(s, p, 60); w = p.skador?.find(q => q.k === 'brannskada'); }
      return w;
    };
    let hjalm: SIM.Skada | undefined, borta: SIM.Skada | undefined, blasa: SIM.Skada | undefined;
    try {
      if (rad) rad.risk = 1e6;
      hjalm = prova('smedja', 'jarnhjalm', true); borta = prova('smedja', 'jarnhjalm', false); blasa = prova('blasterugn', 'blasa', true);
    } finally { if (rad) rad.risk = risk0; }
    const handArm = (w?: SIM.Skada) => !!w && !!rad && rad.delar.includes(w.d);
    return [
      [`smedjan och blästerugnen har olyckan i STATIONER (${rad?.nar})`, !!rad && ugn.olycka === rad && rad.typer.includes('brannskada')],
      [`inget arbete vid dem har en egen rad i OLYCKOR (${utanRad.length} av ${smedja.gor.length + ugn.gor.length} utan)`, utanRad.length === smedja.gor.length + ugn.gor.length && utanRad.includes('jarnhjalm')],
      [`den som smider en järnhjälm vid städet bränner sig (${hjalm ? `${hjalm.k} i ${hjalm.d}` : 'ingen'})`, handArm(hjalm)],
      [`samma arbete långt från smedjan ger ingen brännskada (${borta ? borta.d : 'ingen'})`, !borta],
      [`den som blåser järn vid blästerugnen bränner sig (${blasa ? `${blasa.k} i ${blasa.d}` : 'ingen'})`, handArm(blasa)],
    ] as [string, boolean][];
  },
};

SCENARIER.mogen = {
  text: 'Steg 16.3.165: det som är moget att ta (örten, honungen, mjölken, ullen) vägs på ett sätt, VAL.mognaVikt gånger behovet av det raden ger: matens behov för maten och behovet i BRUK för sakerna. Örten plockas efter hur mycket byn behöver den: den som kokar örtte och har en mogen rölleka i krukan plockar den när byn saknar rölleka, men letar hellre flinta när hen redan har gott om rölleka',
  kor: () => {
    // samma by två gånger: en vuxen kokar örtte (röllekan går åt i hens arbete) och har en kruka med mogen rölleka. Byn har mat,
    // ved och tändmaterial, men saknar en flinta, så att letandet efter flinta är det andra arbetet på Försörjning.
    // full: hen har tio rölleka; saknar: byn har ingen
    const prova = (full: boolean) => {
      const s = SIM.createState(1, START); klockan(s, 10);
      const p = vuxna(s)[0]!;
      p.tek = { ...(p.tek ?? {}), odling: 1, orte: 1 }; p.habit = { koka_te: 10, samla: 10 };
      const kr = SIM.addTool(s, 'lerkruka_liten', p); kr.hos = undefined; kr.x = Math.floor(p.x); kr.y = Math.floor(p.y); kr.vaxt = { g: 'rolleka', v: 1 };
      tandEld(s, 20); setFood(s, 400); SIM.setAmount(s, 'ved', 60);
      for (const k of ['tand', 'torrgras', 'grenar', 'sten']) SIM.setAmount(s, k, 40);
      SIM.setAmount(s, 'flinta', SIM.materialBuffert(s, 'flinta') - 1);
      SIM.setAmount(s, 'rolleka', 0); if (full) SIM.put(s, 'rolleka', 10, { [p.id]: 10 });
      const c = { s, p, v: { act: 'vila', why: '', dur: 0 }, a: ageOf(p, s.now), lazy: 0, light: true } as never;
      const sc = (id: string) => SIM.ARBETEN.find(r => r.id === id)!.poang!(c);
      const ort = sc('ortPlocka'), leta = sc('leta'), behov = SIM.behovAv(s, p, 'rolleka');
      SIM.chooseTask(s, p);
      return { ort, leta, behov, act: p.task?.act, sok: p.task?.sok };
    };
    const full = prova(true), saknar = prova(false), V = SIM.VAL.mognaVikt;
    return [
      [`örten väger VAL.mognaVikt gånger behovet i BRUK: ${saknar.ort} = ${V} × ${saknar.behov} när byn saknar röllekan, ${full.ort} = ${V} × ${full.behov} när hen har gott om den`, Math.abs(saknar.ort - V * saknar.behov) < 1e-9 && Math.abs(full.ort - V * full.behov) < 1e-9 && saknar.ort > full.ort],
      [`letandet efter flinta väger mitt emellan (${full.leta.toFixed(3)})`, full.leta === saknar.leta && full.leta > full.ort && full.leta < saknar.ort],
      [`byn som saknar röllekan plockar den mogna örten (${saknar.act})`, saknar.act === 'ortPlocka'],
      [`med gott om rölleka plockas den inte, och hen letar flinta i stället (${full.act}, ${full.sok})`, full.act !== 'ortPlocka' && full.sok === 'flinta'],
    ] as [string, boolean][];
  },
};

SCENARIER.sjukrad = {
  text: 'Steg 16.3.166: sjukdomarnas tre särfall är fält på raderna i SJUKDOMAR. Resan väljer sjukdomen efter radens orsak (kyla när det är kallt, annars vatten) bland raderna med en text för resan (fältet resa), och dagboken skriver radens text; berättelsen om den svårt sjuke får kylan ur radens orsak, och förgiftningen med ett gift i kroppen står i fältet gift. En påhittad sjukdomsrad med orsaken kyla och en text för resan väljs på en kall resa och ger sin egen text i dagboken, utan att något annat i koden ändras',
  kor: () => {
    const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!, [a, b] = living(s0).filter(q => ageOf(q, s0.now) >= 20 && ageOf(q, s0.now) < 50);
    const hb = SIM.byPlats(vl0, vl0.huvud!)!, mal = hb.grannar![0]!.nr;
    const ny = () => {
      const s = SIM.cloneState(s0), p = s.people.find(q => q.id === a!.id)!, q = s.people.find(x => x.id === b!.id)!;
      const sl = SIM.nyttSallskap(s, p, mal, 'handel')!; SIM.foljMed(s.varld!, sl, q);
      for (const x of [p, q]) { SIM.gaBort(s, x); x.skador = undefined; x.sjuk = undefined; x.immun = undefined; }
      sl.skede = 'framme'; sl.framme = s.now;
      return { s, sl, p, q };
    };
    // en kall och en varm tid under tidsåldrarna som kommer (fyra veckor: istiden till sommaren)
    let kall = -1, varm = -1;
    for (let t = s0.now; t < s0.now + 28 * SIM.DAY && (kall < 0 || varm < 0); t += HOUR) {
      const g = SIM.temperature(s0, t);
      if (kall < 0 && g < SIM.RESA.koldFran - 2) kall = t;
      if (varm < 0 && g > SIM.RESA.koldFran + 2) varm = t;
    }
    // resan: sällskapet blir sjukt gång på gång (den sjuke blir frisk emellan); vilka sjukdomar och vilka rader i dagboken
    const resa = (t: number, n: number, fard = false) => {
      const r = ny(), k: string[] = [];
      for (let i = 0; i < n; i++) {
        const d0 = r.sl.dagbok.length;
        if (fard) SIM.VAGHANDELSER.sjukdom!.fard!(r.s, r.sl, t); else SIM.VAGHANDELSER.sjukdom!.gor(r.s, r.sl, t);
        const sjuk = [r.p, r.q].find(x => x.sjuk);
        k.push((fard ? '' : sjuk?.sjuk?.k ?? '-') + '|' + r.sl.dagbok.slice(d0).map(x => x[1]).join(' '));
        for (const x of [r.p, r.q]) { x.sjuk = undefined; x.immun = undefined; }
      }
      return k;
    };
    const RAD = SIM.SJUKDOMAR as Record<string, SIM.SjukDef>, TEXT = 'frossa i snålblåsten';
    const fore = { kall: resa(kall, 1), varm: resa(varm, 1) };
    let med: string[] = [], medVarm: string[] = [], medFard: string[] = [];
    try {
      RAD.frossa = { ...RAD.forkylning!, namn: 'Frossa', bf: 'frossan', orsak: ['kyla'], resa: TEXT, blir: undefined, stadier: [{ fran: 0, text: 'Frossa', fras: 'fryser och skakar' }] };
      med = resa(kall, 30); medFard = resa(kall, 30, true);
      medVarm = resa(varm, 10);
    } finally { delete RAD.frossa; }
    const frossa = med.filter(x => x.startsWith('frossa|')), forkyld = med.filter(x => x.startsWith('forkylning|'));
    // berättelsen om den svårt sjuke: kylan ur radens orsak
    const kylaI = (k: string) => SIM.SJUKDOMAR[k as SIM.SjukId].orsak.includes('kyla');
    return [
      [`det finns en kall (${SIM.temperature(s0, kall).toFixed(0)} grader) och en varm tid (${SIM.temperature(s0, varm).toFixed(0)} grader)`, kall >= 0 && varm >= 0],
      [`utan den påhittade raden blir resenären förkyld i kylan och magsjuk i värmen, med radernas text (${fore.kall[0]}; ${fore.varm[0]})`, !!fore.kall[0]?.startsWith('forkylning|') && fore.kall[0]!.includes(SIM.SJUKDOMAR.forkylning.resa!) && !!fore.varm[0]?.startsWith('magsjuka|') && fore.varm[0]!.includes(SIM.SJUKDOMAR.magsjuka.resa!)],
      [`på en kall resa väljs den påhittade raden med orsaken kyla (${frossa.length} av ${med.length} gånger, förkylningen ${forkyld.length})`, frossa.length > 0 && forkyld.length > 0 && frossa.length + forkyld.length === med.length],
      [`den påhittade raden ger sin egen text i dagboken (${frossa[0]})`, frossa.length > 0 && frossa.every(x => x.includes(TEXT))],
      [`färdfolket på en kall resa får också radens text (${medFard.filter(x => x.includes(TEXT)).length} av ${medFard.length})`, medFard.some(x => x.includes(TEXT)) && medFard.every(x => x.includes(TEXT) || x.includes(SIM.SJUKDOMAR.forkylning.resa!))],
      [`på en varm resa väljs den inte, bara magsjukan (${[...new Set(medVarm.map(x => x.split('|')[0]))].join(', ')})`, medVarm.length > 0 && medVarm.every(x => x.startsWith('magsjuka|'))],
      [`kylan i berättelsen kommer ur radens orsak (förkylningen ${kylaI('forkylning')}, lunginflammationen ${kylaI('lunginflammation')})`, kylaI('forkylning') && !kylaI('lunginflammation')],
      [`giftet i kroppen står på raden: bara svampförgiftningen har fältet gift (${SIM.SJUK_IDS.filter(k => SIM.SJUKDOMAR[k].gift).join(', ')})`, SIM.SJUK_IDS.filter(k => SIM.SJUKDOMAR[k].gift).join() === 'svampforgiftning'],
    ] as [string, boolean][];
  },
};

SCENARIER.talighet = {
  text: 'Steg 16.3.168: uthålligheten gör att man tål mer smärta. Två kämpar med samma sår och uthållighet 6 och 16: samma lätta slag fäller den med 6 men inte den med 16, som träffar, parerar och slår hårdare än den med 6. Det gäller djuren också (en varg med mer uthållighet känner mindre av samma sår), och stridsvärdet räknar med tåligheten',
  kor: () => {
    const kampe = (id: number, sida: 0 | 1, uthallighet: number) => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet, mod: 10, smidighet: 10, skicklighet: 10 }, vapen: 'hand' as SIM.Vapen, klader: [] as string[], fart: 1, x: sida ? 6 : 5, y: 4 });
    const sar = () => [{ d: 'bal', k: 'krossar', g: 1, ny: 0 }, { d: 'armV', k: 'krossar', g: 1, ny: 0 }] as never;
    const prov = (uth: number) => {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 12, h: 8, kampar: [kampe(1, 0, uth), kampe(2, 1, 10)] }, 4242);
      const a = st.kampar[0]!, b = st.kampar[1]!;
      a.skador = sar();
      const ont = SIM.smartaAv(a), traff = SIM.kroppTraff(a), varj = SIM.kroppVarj(a), kraft = SIM.kroppSkada(a);
      SIM.TRAFFDEL_PROV.del = 'bal';
      SIM.traffa(st, a, b, 0.3, 'slag'); // den sårade slår ...
      const gjort = a.gjort;
      SIM.traffa(st, b, a, 0.02, 'slag'); // ... och tar ett lätt slag
      SIM.TRAFFDEL_PROV.del = undefined;
      return { ont, traff, varj, kraft, gjort, star: SIM.starKvar(a), tal: SIM.talighet(a.st) };
    };
    const svag = prov(6), seg = prov(16);
    // djuren: samma sår på två vargar, den ena med mindre uthållighet
    const varg = SIM.djurKampe('varg', 1, 0, 0, 0), varg6 = { ...varg, st: { ...varg.st, uthallighet: 6 } };
    const ont = (k: typeof varg) => SIM.smartaAv({ ...SIM.nyStrid({ avsikt: 'skada', w: 12, h: 8, kampar: [k, kampe(2, 1, 10)] }, 1).kampar[0]!, skador: sar() });
    const ontVarg = ont(varg), ontVarg6 = ont(varg6);
    // stridsvärdet: kroppen gånger tåligheten
    const sv = (uth: number) => SIM.stridsvardeAv({ st: { ...SIM.MITTKROPP, uthallighet: uth }, vapen: 'hand', klader: [] });
    const utan = (1 + SIM.STRIDSVARDE.uthallighet * 0.6) / Math.max(SIM.STRIDSVARDE.golv, 1 - SIM.STRIDSVARDE.uthallighet * 0.4); // kvoten utan tåligheten
    const kvot = sv(16) / sv(6), medTal = utan * seg.tal / svag.tal;
    const t = SIM.kortTal;
    return [
      [`tåligheten följer uthålligheten (${t(svag.tal)} med 6, ${t(seg.tal)} med 16)`, svag.tal < 1 && seg.tal > 1],
      [`samma sår gör mindre ont för den uthållige (${t(seg.ont)} mot ${t(svag.ont)}, faller vid ${SIM.STRID.nere})`, seg.ont < svag.ont],
      [`samma lätta slag fäller den med 6 (${svag.star ? 'står kvar' : 'faller'}) men inte den med 16 (${seg.star ? 'står kvar' : 'faller'})`, !svag.star && seg.star],
      [`den med 16 träffar bättre (${t(seg.traff)} mot ${t(svag.traff)}) och parerar oftare (${t(seg.varj)} mot ${t(svag.varj)})`, seg.traff > svag.traff && seg.varj > svag.varj],
      [`och slår hårdare med samma slag (${t(seg.gjort)} mot ${t(svag.gjort)}, kroppen ${t(seg.kraft)} mot ${t(svag.kraft)})`, seg.gjort > svag.gjort && seg.kraft > svag.kraft],
      [`vargen med uthållighet ${varg.st.uthallighet} känner mindre av samma sår än en med 6 (${t(ontVarg)} mot ${t(ontVarg6)})`, ontVarg < ontVarg6],
      [`stridsvärdet räknar med tåligheten (${t(sv(16))} med 16 mot ${t(sv(6))} med 6, kvoten ${t(kvot)} = ${t(medTal)})`, Math.abs(kvot - medTal) < 1e-9 && sv(10) === SIM.stridsvardeAv({ st: SIM.MITTKROPP, vapen: 'hand', klader: [] })],
    ];
  },
};

SCENARIER.linstart = {
  text: 'Steg 16.3.169: linet går att komma på igen. Teknikens material räknas ur det som behövs för att komma igång (igang i teknik.ts): linet görs av rått lin, som bara linet ger, så tekniken lin kräver linfröna, som handlaren säljer. En by med odling och linfrön men inget rått lin och inget lin, där ingen kan linet: materialet finns, och den vuxne som odlar kommer på linet; i samma by utan linfrön står tankarna still. Byn går också två dygn (två år i spelet) och kommer på linet av sig själv. Vakten för teknikerna (teknikUtanStart i ihaligt.ts) är tyst för registren och larmar för en teknik som kräver rått lin, som linet gjorde före steget',
  kor: () => {
    const { HOUR_S } = SIM;
    const s = testBy(10); klockan(s, 8);
    for (const q of living(s)) { const t = { ...q.tek }; delete t.lin; t.odling = 1; q.tek = t; }
    for (const [k, n] of Object.entries({ ratlin: 0, lin: 0, linfron: 4 })) SIM.setAmount(s, k, n);
    if (s.stat) delete s.stat.tek_lin;
    const t = SIM.TEK.lin, mat = SIM.materialOf(t), harMat = SIM.hasMaterial(s, t);
    // samma by utan linfrön: inget att komma igång med
    const u = SIM.cloneState(s); SIM.setAmount(u, 'linfron', 0);
    const pu = vuxna(u)[0], utanMat = !SIM.hasMaterial(u, t);
    for (let i = 0; i < 10; i++) SIM.thinkWhileWorking(u, pu, 'odla', HOUR_S);
    const tanktUtan = pu.tek?.lin ?? 0;
    // den vuxne som odlar i byn med linfröna
    const k = SIM.cloneState(s), p = vuxna(k)[0];
    let tim = 0;
    while (!SIM.knows(p, 'lin') && tim < 200) { SIM.thinkWhileWorking(k, p, 'odla', HOUR_S); tim++; }
    const kom = SIM.knows(p, 'lin');
    // byn går två dygn med linfröna och utan rått lin
    const b = SIM.cloneState(s);
    let h = 0;
    for (; h < 48 && !living(b).some(q => SIM.knows(q, 'lin')); h++) kor(b, 1);
    const byKom = living(b).some(q => SIM.knows(q, 'lin'));
    const vakt = teknikUtanStart(), fore = teknikUtanStart([t], () => [['ratlin']]);
    return [
      [`linet kräver linfröna och inte rått lin (${JSON.stringify(mat)})`, mat.length === 1 && mat[0].includes('linfron') && !mat.flat().includes('ratlin')],
      [`byn har linfrön (${SIM.amountOf(s, 'linfron')}) men inget rått lin (${SIM.amountOf(s, 'ratlin')}), och materialet för linet finns (${harMat ? 'ja' : 'nej'})`, SIM.amountOf(s, 'ratlin') === 0 && harMat],
      [`den som odlar kommer på linet (${kom ? `efter ${tim} timmar` : 'nej'})`, kom],
      [`utan linfrön finns inget material (${utanMat ? 'ja' : 'nej'}) och tankarna står still efter 10 timmars odling (${tanktUtan.toFixed(2)})`, utanMat && tanktUtan === 0],
      [`byn kommer på linet av sig själv (${byKom ? `efter ${h} timmar` : 'inte på 48 timmar'})`, byKom],
      [`vakten för teknikerna är tyst för registren (${vakt.join('; ') || 'inget'})`, vakt.length === 0],
      [`vakten larmar för en teknik som kräver rått lin (${fore.join('; ')})`, fore.length === 1],
    ];
  },
};

// steg 16.3.170 och 16.3.190: varje teknik med sättet tid prövas för sig i en testby där den är öppen med materialet (provTeknik i teknik.ts)
SCENARIER.tekniktimmar = {
  lang: true, // en testby per teknik, i egna processer: ett par dygn i spelet var
  text: 'Steg 16.3.170 och 16.3.190: teknikerna som ingen arbetar mot. En teknik med sättet tid kommer man på genom timmar i arbetet som står i sättet, så arbetet måste vara ett som görs i byn. Varje sätt pekar på handlingar som finns i ACTS. Scenariot ställer själv upp läget: varje teknik med sättet tid prövas för sig i en testby som börjar på våren (en teknik vars arbete bara kan göras under istiden börjar på hösten), där de som är gamla nog kan teknikens krav och materialet finns i byn hela tiden. Dör alla som kunde komma på den, prövas den i nästa by (PROV_FRON i teknik.ts). Inom målet för nivån (TEKTAL.nivaDygn, i dygn och år i spelet) kommer någon på tekniken eller får arbetet minst radens tid i timmar',
  kor: async () => {
    const utanAct = SIM.TEKNIK.flatMap(t => { const u = SIM.tidSatt(t); return u ? (u.omr ?? t.omr).filter(a => !(a in SIM.ACTS)).map(a => `${t.id}: ${a}`) : []; });
    const ids = SIM.TEKNIK.filter(t => SIM.tidSatt(t)).map(t => t.id), prov = await provAv(ids);
    const fel = prov.filter(r => r.pa === undefined && r.tim < r.tid);
    const ARSTID = ['istiden', 'våren', 'sommaren', 'hösten'];
    const felVar = prov.filter(r => ARSTID[r.borjan] !== (r.host ? 'hösten' : 'våren'));
    const stangd = prov.filter(r => r.mat < r.timmar);
    return [
      [`varje sätt med tid pekar på handlingar som finns (${utanAct.join(', ') || 'alla finns'})`, utanAct.length === 0],
      [`${prov.length} tekniker med sättet tid prövas var för sig, ${prov.filter(r => r.host).length} av dem från hösten (${fel.length ? '' : 'alla gröna'})`, prov.length === ids.length && prov.length > 0],
      [`varje testby börjar på våren, eller på hösten för det som bara görs under istiden (${felVar.map(r => `${r.id}: ${ARSTID[r.borjan]}`).join(', ') || 'ja'})`, felVar.length === 0],
      [`tekniken är öppen med materialet hela tiden i sin testby (${stangd.map(r => `${r.id}: ${r.mat} av ${r.timmar} timmar i by ${r.fro}`).join(', ') || 'ja'})`, stangd.length === 0],
      [`varje teknik kommer någon på, eller får radens tid i timmar i arbetet, inom målet för nivån (${fel.map(r => `${r.id}: ${r.tim} av ${r.tid} tim på ${r.timmar} timmar i by ${r.fro}`).join(' | ') || 'alla'})`, fel.length === 0],
    ];
  },
};

SCENARIER.stubbhus = {
  text: 'Steg 16.3.171: stubben som stoppar ett hus. Projektet stubbe ärver bristen och värdet av det stubben står i vägen för, som projekten ärver av materialet (stubbHinder i skog.ts). Ett hus där allt är byggt utom en golvruta med en stubbe: stubben ärver husets brist (1, inte den del av huset den står på), den grävs bort och huset blir klart inom ett dygn (ett år i spelet). En stubbe i en lagerplats där inget ligger utanför och saknar plats står inte i vägen för något och har ingen brist',
  kor: () => {
    // en by som levt länge, där många projekt väger mot stubben
    const s = utanFarder(SIM.cloneState(testBy(20))); klockan(s, 8);
    let h = housesOf(s).find(q => !q.klar);
    if (!h) { byggare(s); s.byggSok = undefined; SIM.planBuild(s); h = housesOf(s).find(q => !q.klar); }
    if (!h) return [['ett hus är planerat', false]];
    const bs = bitsOf(s).filter(b => b.hus === h.id), g0 = bs.find(b => b.k === 'golv');
    if (!g0) return [['huset har en golvruta', false]];
    const g = SIM.groundOf(s);
    for (const i of SIM.kronaOver(s, h)) g.trees[i] = 0;
    for (let y = h.y - 1; y <= h.y + h.h; y++) for (let x = h.x - 1; x <= h.x + h.w; x++) if (SIM.inMap(x, y)) g.trees[y * SIM.W + x] = 0;
    for (const b of bs) { b.mat = SIM.MATERIAL[b.m]?.n ?? 0; b.b = b === g0 ? 0 : 1; }
    s.stockar = (s.stockar ?? []).filter(k => !SIM.iHusRek(h, Math.floor(k.x), Math.floor(k.y)));
    s.stubbar = [{ x: g0.x, y: g0.y, t: s.now, v: 1 }];
    SIM.touch(s); SIM.gridOf(s); // rutnätet räknas om: g.built visar husets rutor
    const brist = SIM.stubbBrist(s), andel = 1 / SIM.husRutor(h).length;
    // samma stubbe i en lagerplats där inget saknar plats
    const l = SIM.cloneState(s), z = (l.lagren ?? [])[0];
    let lagerBrist = -1;
    if (z) {
      l.stubbar = [];
      for (let y = z.y; y < z.y + z.h && !l.stubbar.length; y++) for (let x = z.x; x < z.x + z.w && !l.stubbar.length; x++) if (!(l.stackar ?? []).some(a => Math.floor(a.x) === x && Math.floor(a.y) === y) && !SIM.groundOf(l).built?.[y * SIM.W + x]) l.stubbar.push({ x, y, t: l.now, v: 1 });
      lagerBrist = SIM.overflow(l).length ? -1 : SIM.stubbBrist(l);
    }
    const t = korTills(s, () => h.klar !== undefined, 24 * 3600);
    const gravd = !SIM.stubbeOn(s, g0.x, g0.y);
    return [
      [`stubben på golvrutan ärver husets brist (${brist.toFixed(3)}), inte den del av huset den står på (${andel.toFixed(3)})`, brist === 1],
      [`stubben grävs bort (${gravd ? 'ja' : 'nej'})`, gravd],
      [`huset blir klart inom ett dygn (${h.klar !== undefined ? `efter ${(t / 3600).toFixed(1)} timmar` : 'inte klart'})`, h.klar !== undefined],
      [`en stubbe i en lagerplats där inget saknar plats har ingen brist (${lagerBrist})`, lagerBrist === 0],
    ];
  },
};

// steg 16.3.172: drömmen som tecken räknas per tid man sover, inte per timme på klockan
SCENARIER.dromtecken = {
  text: 'Steg 16.3.172: chansen att drömma något man inte kan förklara (TRO.drom) räknas per tid man sover. En testby med minst tio vuxna körs fyra dygn (fyra år i spelet): de vuxna sover, en vuxen drömmer med den tiden ett tecken ungefär en gång på 20 dygn (mellan var 10:e och var 40:e), och drömmen ger tecken i byn genom spelets steg. Bland 20 vuxna som sover så länge under 20 dygn (20 år i spelet) ger drömmen tecken, ungefär ett var, och 20 vakna lika länge ger inga',
  lang: true,
  kor: () => {
    const tecknen = (b: SIM.State) => (b.stat?.tecken_drom ?? 0) + (b.stat?.tecken_dodDrom ?? 0);
    const TRO = SIM.TRO;
    const s = testBy(20, b => vuxna(b).length >= 10);
    const vaken0 = SIM.cloneState(s);
    // fyra dygn i byn (fyra år i spelet): hur länge de vuxna sover, och tecknen som kommer genom spelets steg medan någon sover
    let sovS = 0, vd = 0, hSov = 0;
    const t00 = tecknen(s);
    kor(s, 4 * 24, b => {
      for (const p of vuxna(b)) { vd += BEAT / 86400; if (!SIM.vaken(p)) sovS += BEAT; }
      for (const p of SIM.living(b)) if (!p.gast && !SIM.vaken(p) && ageOf(p, b.now) >= SIM.UPPV.fran) hSov += BEAT;
    });
    const timPerDygn = sovS / 3600 / Math.max(vd, 1e-9), per20 = 20 * timPerDygn * TRO.drom;
    const sovandeTecken = tecknen(s) - t00, vantat = hSov / 3600 * TRO.drom;
    // 20 vuxna som sover lika länge som byns vuxna under 20 dygn, i behovens steg (30 sekunder)
    const sov = SIM.cloneState(vaken0), folk = vuxna(sov), dt = 30;
    const tjugo = Array.from({ length: 20 }, (_, i) => folk[i % folk.length]);
    const sovTid = 20 * timPerDygn * 3600, t0 = tecknen(sov);
    const somn = (p: SIM.Person) => { p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: sov.now + SIM.DAY, carry: 0, why: '' } as SIM.Task; };
    for (const p of tjugo) { somn(p); for (let t = 0; t < sovTid; t += dt) SIM.dromTecken(sov, p, dt); }
    const sovna = tecknen(sov) - t0;
    const vak = SIM.cloneState(vaken0), vfolk = vuxna(vak), v0 = tecknen(vak);
    for (let i = 0; i < 20; i++) { const p = vfolk[i % vfolk.length]; p.task = undefined; for (let t = 0; t < sovTid; t += dt) SIM.dromTecken(vak, p, dt); }
    const vakna = tecknen(vak) - v0;
    return [
      [`de vuxna sover i byn (${timPerDygn.toFixed(2)} timmar på klockan per vuxen och dygn)`, timPerDygn > 0],
      [`en vuxen drömmer ett tecken ungefär en gång på 20 dygn (${per20.toFixed(2)} tecken på 20 dygn)`, per20 >= 0.5 && per20 <= 2],
      [`drömmen ger tecken i byn genom spelets steg (${sovandeTecken} på fyra dygn, väntat ${vantat.toFixed(1)} ur ${(hSov / 3600).toFixed(1)} sovtimmar)`, sovandeTecken > 0 && sovandeTecken <= vantat * 3 + 2],
      [`bland 20 vuxna under 20 dygn ger drömmen tecken (${sovna}, ungefär ett var)`, sovna >= 10 && sovna <= 40],
      [`20 vuxna som är vakna lika länge drömmer inga tecken (${vakna})`, vakna === 0],
    ];
  },
};

SCENARIER.trofaste = {
  text: 'Steg 16.3.173: npm run balans visar de tre målen i Tron får fäste, mätta medan byn körs (tromal.ts). En by med minst 20 vuxna som fått en tro efter 30 dygn räknas, en som fick den efter 36 dygn inte, och en by med färre än 20 vuxna räknas bara bland alla byar. Andelen vuxna med en tro mäts när byn haft en tro i 20 dygn (20 år i spelet), inte när körningen slutar, också om den första tron tagit slut. Flera trosriktningar räknas bland de levande. Mätaren ändrar inte byn, och balansens rader visar målen',
  kor: () => {
    const { DAY } = SIM;
    const bas = testBy(20);
    const tro = (s: SIM.State, id: number, t: number): SIM.Tro => {
      const g = vuxna(s)[0];
      return { id, grundare: g.id, gnamn: g.name, t, ar: 1, k: 'drom', bakom: 'Rösten', vill: 'att man lyssnar', svek: 'det blir tyst', natur: 60, manga: 40, bekr: t };
    };
    // en by som grundades t0 = nu − fore dygn, med n vuxna, utan tro
    const by = (fore: number, n: number) => {
      const s = SIM.cloneState(bas); s.tron = [];
      for (const p of SIM.living(s)) { p.tro = undefined; p.troStyrka = undefined; }
      let v = vuxna(s);
      while (v.length < n) { nyInvanare(s, v.length % 2 ? 'k' : 'm', 30); v = vuxna(s); }
      const kvar = new Set(v.slice(0, n)); s.people = s.people.filter(p => kvar.has(p)); // bara n vuxna, så att ingen hinner växa upp medan klockan flyttas fram
      return { s, t0: s.now - fore * DAY };
    };
    const tick = (m: ReturnType<typeof troMatare>, s: SIM.State, d: number) => { s.now += d * DAY; m.steg(s); };
    // A: 20 vuxna, tron grundas efter 30 dygn, och hälften tror; 20 dygn senare tror hälften, sedan alla
    const a = by(30, 20), ma = troMatare(a.t0);
    a.s.tron = [tro(a.s, 1, a.s.now)];
    vuxna(a.s).forEach((p, i) => { if (i % 2) p.tro = 1; });
    ma.steg(a.s);
    tick(ma, a.s, 6); // 36 dygn
    tick(ma, a.s, 13.9); // 49,9 dygn: tron har funnits i 19,9 dygn
    const fore20 = ma.ut(SIM.cloneState(a.s)).tjugo;
    tick(ma, a.s, 0.1); // tron har funnits i 20 dygn
    for (const p of vuxna(a.s)) p.tro = 1;
    tick(ma, a.s, 10);
    const ra = ma.ut(a.s);
    // B: 20 vuxna, tron grundas först efter 36 dygn, tar slut och en ny grundas; två levande trosriktningar
    const b = by(36, 20), mb = troMatare(b.t0);
    const fore = SIM.cloneState(b.s), fore36 = troMatare(b.t0).ut(fore);
    b.s.tron = [{ ...tro(b.s, 1, b.s.now), slut: b.s.now + DAY }];
    for (const p of vuxna(b.s)) p.tro = 1;
    mb.steg(b.s);
    tick(mb, b.s, 2); b.s.tron.push(tro(b.s, 2, b.s.now), tro(b.s, 3, b.s.now)); for (const p of vuxna(b.s)) p.tro = 2;
    tick(mb, b.s, 18);
    const rb = mb.ut(b.s);
    // C: 12 vuxna, tron efter 30 dygn
    const c = by(30, 12), mc = troMatare(c.t0);
    c.s.tron = [tro(c.s, 1, c.s.now)];
    tick(mc, c.s, 6);
    const rc = mc.ut(c.s);
    // mätaren ändrar inte byn: samma by före och efter steg och ut
    const d = by(5, 20), fore2 = JSON.stringify(d.s.now), md = troMatare(d.t0), json0 = JSON.stringify(d.s.tron) + JSON.stringify(SIM.living(d.s).map(p => [p.id, p.tro]));
    md.steg(d.s); md.ut(d.s);
    const orord = JSON.stringify(d.s.tron) + JSON.stringify(SIM.living(d.s).map(p => [p.id, p.tro])) === json0 && fore2 === JSON.stringify(d.s.now);
    const rader = troMalRader([ra, rb, rc], 35), kort = troMalRader([ra, rb, rc], 20);
    console.log(rader.join('\n'));
    return [
      [`by A (20 vuxna, tro efter 30 dygn): de vuxna räknas efter 35 dygn (${ra.vuxna35}) och tron efter ${ra.forsta?.toFixed(1)} dygn`, ra.vuxna35 === 20 && Math.abs((ra.forsta ?? -1) - 30) < 1e-6],
      [`andelen mäts inte innan tron funnits i 20 dygn (${JSON.stringify(fore20)})`, fore20 === undefined],
      [`andelen mäts när tron funnits i 20 dygn, inte när körningen slutar (${ra.tjugo?.troende} av ${ra.tjugo?.vuxna}; vid slutet ${ra.troende} av ${ra.vuxna})`, ra.tjugo?.vuxna === 20 && ra.tjugo.troende === 10 && ra.troende === 20],
      [`by B: tron efter 36 dygn är inte inom 35 dygn (${rb.forsta?.toFixed(1)}), och innan någon tro grundats finns ingen (${fore36.forsta})`, Math.abs((rb.forsta ?? -1) - 36) < 1e-6 && fore36.forsta === undefined],
      [`by B: andelen mäts 20 dygn efter den första tron, också när den tagit slut (${rb.tjugo?.troende} av ${rb.tjugo?.vuxna}), och två levande trosriktningar räknas (${rb.tron})`, rb.tjugo?.vuxna === 20 && rb.tjugo.troende === 20 && rb.tron === 2],
      [`by C: 12 vuxna efter 35 dygn (${rc.vuxna35}), tro efter 30 dygn, ingen tro i 20 dygn ännu (${JSON.stringify(rc.tjugo)})`, rc.vuxna35 === 12 && rc.tjugo === undefined],
      [`balansens första mål: 1 av 2 byar med minst 20 vuxna, alla byar 2 av 3 (${rader[1]})`, rader[1].includes('1 av 2 byar med minst 20 vuxna (alla byar: 2 av 3)')],
      [`balansens andra mål: 50 och 100 %, minst 90 % i 1 av 2 byar (${rader[2]})`, rader[2].includes('50 100 %, minst 90 % i 1 av 2 byar')],
      [`balansens tredje mål: flera trosriktningar i 1 av 3 byar (${rader[3]})`, rader[3].includes('1 av 3 byar')],
      [`en körning kortare än 35 dygn mäter inte det första målet (${kort[1]})`, kort[1].includes('ej mätt')],
      ['mätaren ändrar inte byn', orord],
    ];
  },
};

SCENARIER.forbattravag = {
  text: 'Steg 16.3.174: förbättringen vägs mot behovet. En by som kan stockvägen och har virke i ett förrådshus, med en mycket trampad stig (mycket nytta i vägnyttans minne på stråket) och ett litet behov (en samlingssal när byn har en scen): byggplanen planerar vägen före behovet, för vägen är värd mer per kostnad. Samma by med ett akut behov (folk utan sovplats, en fara) planerar behovet först (en ny eller större sovsal) och ingen väg, och utan behov planerar den vägen',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s); byggare(s);
    for (const p of living(s)) Object.assign((p.tek ??= {}), { stockvag: 1 });
    SIM.planBuild(s); byggKlart(s);
    SIM.planeraHus(s, 'forrad', { v: 1, plats: 16 }); byggKlart(s); SIM.stepByggplan(s); // ett förrådshus, så att virket ligger under tak och förrådet inte är ett behov
    SIM.setAmount(s, 'virke', 16);
    const st = SIM.straken(s);
    s.vagnytta = {};
    for (let i = 0; i < SIM.W * SIM.H; i++) if (st.ruta[i] > 0 && !SIM.gridOf(s).at.has(i)) s.vagnytta[i] = [1e6, s.now];
    // ett behov har funnits länge nog (PLAN.behovTim) innan det byggs för
    const mogna = (q: SIM.State) => { SIM.stepBehov(q); q.now += (SIM.PLAN.behovTim + 1) * HOUR; SIM.stepBehov(q); q.byggSok = undefined; };
    const vagar = (q: SIM.State) => bitsOf(q).filter(b => b.forb && SIM.MATERIAL[b.m]?.vag).length;
    // A: ett litet behov, samlingssalen
    const a = SIM.cloneState(s);
    const scen = medBank(a, 'scen'); scen.kvar = 0;
    mogna(a);
    const bynA = SIM.byggbehov(a).filter(q => q.a.ag === undefined && q.a.tro === undefined), salA = bynA.find(b => b.fn === 'samling'), husA = housesOf(a).length, vagA0 = vagar(a);
    SIM.planBuild(a);
    const vagA = vagar(a) - vagA0, nyttA = housesOf(a).slice(husA).map(h => h.fn);
    // B: ett akut behov, fem utan sovplats
    const b = SIM.cloneState(s);
    for (let k = 0; k < 5; k++) nyInvanare(b, k % 2 ? 'k' : 'm', 25);
    mogna(b);
    const sovB = SIM.byggbehov(b).find(q => q.fn === 'sovsal'), husB = housesOf(b).length, vagB0 = vagar(b), utB0 = housesOf(b).filter(h => h.ut).length;
    SIM.planBuild(b);
    // en ny sovsal eller en sovsal som byggs ut
    const vagB = vagar(b) - vagB0, nyttB = [...housesOf(b).slice(husB).map(h => h.fn), ...housesOf(b).filter(h => h.ut).slice(utB0).map(h => `${h.fn} byggs ut`)];
    // samma by utan behov planerar vägen (förbättringen finns att välja)
    const c = SIM.cloneState(s); mogna(c);
    const utanBehov = SIM.byggbehov(c).filter(q => q.a.ag === undefined && q.a.tro === undefined).map(q => q.fn), vagC0 = vagar(c);
    SIM.planBuild(c);
    const vagC = vagar(c) - vagC0;
    return [
      [`byn utan behov för byn (${utanBehov.join(', ') || 'inga'}) planerar en väg (${vagC} rutor)`, !utanBehov.length && vagC > 0],
      [`by A har ett litet behov, en samlingssal (poäng ${salA?.sc.toFixed(2) ?? 'inget behov'}), och inget annat behov för byn (${bynA.map(q => q.fn).join(', ')})`, !!salA && salA.sc < 1 && bynA.length === 1],
      [`by A planerar vägen före behovet (${vagA} rutor väg, nya hus: ${nyttA.join(', ') || 'inga'})`, vagA > 0 && !nyttA.includes('samling')],
      [`by B har ett akut behov, folk utan sovplats (poäng ${sovB?.sc.toFixed(2) ?? 'inget behov'})`, !!sovB && sovB.sc >= SIM.HUS.faraBonus],
      [`by B planerar behovet först (nya hus: ${nyttB.join(', ') || 'inga'}) och ingen väg (${vagB} rutor)`, nyttB.some(f => (f ?? '').startsWith('sovsal')) && vagB === 0],
    ];
  },
};

SCENARIER.verkstadshylla = {
  text: 'Steg 16.3.175: verkstadens hyllor är riktiga hyllor. I en verkstad med en slöjdbänk heter lagerplatsen Lagerplatsen i verkstaden och inte hylla, byn vill ha en hylla där (hyllans brist) och platsen för hyllan är lagerplatsen; byn bygger hyllan inom två dygn (två år i spelet), det slöjdbänken använder ligger på hyllan och lagerplatsen heter då Hyllan i verkstaden',
  kor: () => {
    const s = SIM.createState(1, START); const hus = medHus(s); if (hus) { hus.fn = 'verkstad'; SIM.touch(s); }
    const p = s.people[0]; p.skill[SIM.kunnaSkill('station')] = SIM.KUNTAL.mitt;
    for (const [m, n] of Object.entries((SIM.STATIONER.flatarbank as SIM.StationDef).av ?? {})) SIM.setAmount(s, m, SIM.amountOf(s, m) + n);
    const tk = (): SIM.Task => ({ act: 'station', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool: 'flatarbank' });
    let bank: SIM.Station | undefined;
    for (let n = 0; n < 4; n++) { const q = tk(); SIM.startStation(s, p, q); bank = SIM.stationById(s, q.ref); if (!bank) break; SIM.workStation(s, p, q, (q.until - s.now) / 1000 + 1); SIM.finishStation(s, p, q); if (SIM.isKlar(bank)) break; }
    if (!bank || !SIM.isKlar(bank)) return [['slöjdbänken byggs', false]];
    s.actForbruk = { korg: { grenar: 4 }, tvinna: { torrgras: 3 } };
    SIM.stepByggnader(s);
    const z = SIM.zonesOf(s).find(q => q.hus === hus?.id && q.w * q.h <= 1);
    if (!z) return [['verkstaden får en lagerplats', false]];
    const namn0 = z.namn ?? '', brist0 = SIM.forvarBrist(s, 'hylla'), plats = SIM.stationSite(s, 'hylla');
    // byn kan göra hyllor och har det hyllan kräver och det slöjdbänken använder
    for (const q of s.people) q.tek = { ...q.tek, hylla: 1 };
    for (const [m, n] of Object.entries(SIM.RECEPT.hylla.av ?? {})) SIM.setAmount(s, m, SIM.amountOf(s, m) + 2 * n);
    SIM.setAmount(s, 'grenar', SIM.amountOf(s, 'grenar') + 20); SIM.setAmount(s, 'torrgras', SIM.amountOf(s, 'torrgras') + 20);
    setFood(s, 500); SIM.setAmount(s, 'ved', SIM.amountOf(s, 'ved') + 60);
    const hylla = () => SIM.stationerOf(s).find(t => t.k === 'hylla' && t.x === z.x && t.y === z.y && SIM.isKlar(t));
    let t = 0;
    while (t < 48 && !hylla()) { kor(s, 1); t++; }
    kor(s, 12);
    const anv = SIM.stationAnv(s, 'flatarbank'), pa = SIM.pilesOf(s).filter(q => q.x === z.x && q.y === z.y && q.n > 1e-9);
    const andra = SIM.stationerOf(s).filter(q => q.k === 'hylla' && !(q.x === z.x && q.y === z.y)).length;
    return [
      [`utan hylla heter lagerplatsen inte hylla (${namn0})`, namn0.startsWith('Lagerplatsen') && !/hylla/i.test(namn0)],
      [`byn vill ha en hylla i verkstaden (bristen ${brist0.toFixed(2)})`, brist0 >= 1],
      [`platsen för hyllan är verkstadens lagerplats (${plats ? `${plats.x - z.x},${plats.y - z.y}` : 'ingen'})`, !!plats && plats.x === z.x && plats.y === z.y],
      [`hyllan står i verkstaden efter ${t} timmar`, !!hylla()],
      [`ingen hylla byggs någon annanstans (${andra})`, andra === 0],
      [`det slöjdbänken använder ligger på hyllan (${pa.map(q => `${q.k} ${q.n}`).join(', ') || 'tom'})`, pa.length > 0 && pa.every(q => anv.includes(q.k))],
      [`lagerplatsen heter nu ${z.namn}`, z.namn === `Hyllan i ${husIMening(hus!.namn)}`],
    ];
  },
};

SCENARIER.silverkassa = {
  text: 'Steg 16.3.121: handlarens, marknadsgästens och företagsgästens silver ligger bland deras varor i stället för i en egen kassa, så att det som ges, lämnas och tas inte har egna grenar för silvret. En sparad by med silver i den gamla kassan (Handlare.silver och gästens silver) har samma silver bland varorna efter uppgraderingen, och handlaren betalar med det: en bybo säljer en päls och får silvret, som går ur handlarens varor. Silvret väger 0,005 kg per bit, så 100 silver väger under 1 kg',
  kor: () => {
    const s = SIM.createState(6, START);
    rikBy(s); tandEld(s); SIM.setAmount(s, 'ved', 40); SIM.setAmount(s, 'grenar', 30); SIM.setAmount(s, 'torrgras', 30); // ingen fara går före handeln
    SIM.handlarFram(s, vanligBy(s, (SIM.handlarKlan(s) ?? SIM.handlarKlan(s, true))!.klan.rad!));
    for (let i = 0; i < 40 && s.handlare?.fas !== 'handlar'; i++) { SIM.step(s, BEAT); utanVantan(s); }
    const h0 = s.handlare!, kl = SIM.klanById(s, SIM.hp(s, h0).gast!.klan)!, rad = s.varld!.rader!.find(r => r.nr === kl.rad)!;
    h0.bynKlar = true; h0.varor = [{ k: 'rep', n: 2 }]; h0.utr = 'vagn'; h0.vagnar = 1;
    // en marknadsgäst från samma grannby, med silver ur hembyn
    rad.tal.silver = 200;
    const c = SIM.bynsMitt(s), g0 = SIM.nyMarknadsgast(s, kl, { x: c.x, y: c.y, t: s.now, slut: s.now + SIM.DAY, lust: {}, byten: 0 })!;
    const gSilver = g0.gast?.varor?.silver ?? 0;
    // den sparade byn från versionen före: silvret i den gamla kassan, inget bland varorna
    const json = JSON.parse(JSON.stringify(s)) as SIM.State & { handlare: SIM.Handlare & { silver?: number } };
    json.handlare.silver = 100; json.handlare.varor = json.handlare.varor.filter(w => w.k !== 'silver');
    const gj = json.people.find(p => p.id === g0.id)!.gast! as NonNullable<SIM.Person['gast']> & { silver?: number };
    gj.silver = gSilver; delete gj.varor!.silver;
    json.v = 80;
    const t = SIM.migrate(json), h = t.handlare!, g = t.people.find(p => p.id === g0.id)!;
    const hSilver = SIM.antalI(h.varor, 'silver'), gEfter = g.gast?.varor?.silver ?? 0;
    const kvarKassa = 'silver' in h || 'silver' in g.gast!;
    // handlaren betalar med silvret bland varorna: en bybo säljer en björnpäls till hen
    for (const p of living(t)) if (p.task?.act === 'handla') p.task = undefined;
    const p = vuxna(t)[0]!, k = 'bjornskinn';
    SIM.put(t, k, 1, { [p.id]: 1 });
    SIM.larPris(t, p, kl.rad!, k, 1);
    const silver0 = SIM.ownsAmount(t, p, 'silver');
    helAffar(t, p);
    const fick = SIM.ownsAmount(t, p, 'silver') - silver0, hKvar = SIM.antalI(h.varor, 'silver'), salde = SIM.ownsAmount(t, p, k) === 0;
    const kg = SIM.kgOf([{ k: 'silver', n: 100 }]);
    return [
      [`marknadsgästen kom med silvret bland varorna (${gSilver})`, gSilver >= 1],
      [`efter uppgraderingen har handlaren samma silver bland varorna (${hSilver} av 100) och gästen sitt (${gEfter} av ${gSilver})`, hSilver === 100 && gEfter === gSilver],
      [`ingen gammal kassa finns kvar (Handlare.silver, gästens silver)`, !kvarKassa],
      [`handlaren betalar bybon med silvret bland varorna (bybon sålde ${salde ? 'pälsen' : 'inget'} och fick ${fick} silver, handlaren har ${hKvar} kvar)`, salde && fick >= 1 && hKvar === 100 - fick],
      [`100 silver väger ${kg.toFixed(2)} kg, under 1 kg`, kg < 1],
    ] as [string, boolean][];
  },
};

SCENARIER.utbrottgang = {
  text: 'Steg 16.3.186: den arge går fram innan slaget. Slaget i ett utbrott landar först när den arge har gått fram till den hen slår (inom HUMOR.naAvst), och den som inte går att nå blir inte slagen (som i 16.3.179). En arg bybo väljer att slå en annan 8 rutor bort: i valet blir ingen slagen, hen går dit och slår där. Sätts den andra i ett låst fängelse medan den arge är på väg, blir hen inte slagen alls',
  kor: () => {
    const by = () => {
      const s = SIM.createState(6, START); klockan(s, 10); medHus(s); setFood(s, 60); tandEld(s); SIM.setAmount(s, 'ved', 40);
      const h = SIM.housesOf(s)[0]!; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'lasdorr'; SIM.touch(s);
      const p = nyInvanare(s, 'm', 30), q = nyInvanare(s, 'm', 30);
      // två lediga rutor 8 rutor isär utomhus, utanför fängelset
      const c = SIM.utanforDorr(s, h)!, fri = (x: number, y: number) => SIM.ledig(s, x, y) && !SIM.roomAt(s, x, y);
      let pl: { x: number; y: number } | undefined;
      for (let r = 3; r < 30 && !pl; r++) for (let a = 0; a < 16 && !pl; a++) { const x = Math.floor(c.x + r * Math.cos(a * Math.PI / 8)), y = Math.floor(c.y + r * Math.sin(a * Math.PI / 8)); if (fri(x, y) && fri(x + 8, y)) pl = { x, y }; }
      p.x = pl!.x + 0.5; p.y = pl!.y + 0.5; q.x = p.x + 8; q.y = p.y;
      SIM.getRel(s, p, q).op = -60; // hämnden: den arge tar den hen är arg på (utbMal)
      for (const o of living(s)) if (o !== p && o !== q) { o.x = 1.5; o.y = 1.5; }
      p.hunger = p.rest = p.torst = p.warm = 0.95; p.ubr = { k: 'sla', t: s.now };
      return { s, h, p, q };
    };
    // när den arge kommer fram (raden i START): hur långt bort den andra stod, och om slaget redan landat eller landar nu
    const framme: { d: number; fore: boolean; efter: boolean }[] = [], start = VID_START.sla!;
    const slagen = (s: SIM.State, p: SIM.Person, q: SIM.Person, op0: number) => SIM.getRel(s, p, q).op <= op0 - SIM.UTBROTT.sla.vald.op / 2; // slaget sänker relationen med vald.op (relationerna glider lite under tiden)
    // den arge går fram och slår där
    const a = by(), op0 = SIM.getRel(a.s, a.p, a.q).op, d0 = Math.hypot(a.q.x - a.p.x, a.q.y - a.p.y), sar0 = a.q.skador?.length ?? 0;
    VID_START.sla = (s, p, t) => { const fore = slagen(s, p, a.q, op0), d = Math.hypot(a.q.x - p.x, a.q.y - p.y), tid = start(s, p, t); framme.push({ d, fore, efter: slagen(s, p, a.q, op0) }); return tid; };
    SIM.chooseTask(a.s, a.p);
    const tk = a.p.task, valt = tk?.act === 'sla' && tk.ref === a.q.id, fas = tk?.phase, iValet = slagen(a.s, a.p, a.q, op0) || (a.q.skador?.length ?? 0) > sar0;
    kor(a.s, 1);
    VID_START.sla = start;
    const sar = (a.q.skador?.length ?? 0) - sar0, f = framme[0];
    // den andra sätts i ett låst fängelse medan den arge är på väg: hen blir inte slagen
    const b = by(), bop0 = SIM.getRel(b.s, b.p, b.q).op;
    SIM.chooseTask(b.s, b.p);
    const bvalt = b.p.task?.act === 'sla' && b.p.task.ref === b.q.id;
    SIM.satt(b.s, b.q, b.h, 'Dömd i scenariot', b.s.now + 5 * SIM.DAY);
    const fp = SIM.fangePlats(b.s, b.q)!; b.q.x = fp.x; b.q.y = fp.y;
    let bSlagen = false;
    kor(b.s, 2, () => { if (slagen(b.s, b.p, b.q, bop0) || (b.q.skador?.length ?? 0) > 0) bSlagen = true; });
    return [
      [`den arge väljer att slå den andra ${d0.toFixed(1)} rutor bort och går dit (${tk?.act ?? 'inget'}, fas ${fas ?? '-'})`, valt && fas === 'go' && d0 > SIM.HUMOR.naAvst],
      [`i valet blir ingen slagen (${iValet ? 'slagen direkt' : 'inget slag än'})`, !iValet],
      [`hen kommer fram ${framme.length} gång och den andra står då ${f ? f.d.toFixed(1) : '-'} rutor bort (högst HUMOR.naAvst ${SIM.HUMOR.naAvst}); slaget hade ${f?.fore ? 'redan landat' : 'inte landat'} på vägen`, framme.length === 1 && !!f && f.d <= SIM.HUMOR.naAvst && !f.fore],
      [`slaget landar där, när hen är framme (${f?.efter ? 'slagen' : 'inte slagen'}), och den slagne har ${sar} nya sår`, !!f?.efter && sar >= 1],
      [`den som sätts i ett låst fängelse medan den arge är på väg blir inte slagen (valt ${bvalt ? 'hen' : 'någon annan'}, slagen ${bSlagen ? 'ja' : 'nej'}, ${b.s.stat?.utb_undan ?? 0} gång kom hen undan)`, bvalt && !bSlagen && (b.s.stat?.utb_undan ?? 0) >= 1],
    ] as [string, boolean][];
  },
};

SCENARIER.backa = {
  text: 'Steg 16.3.187: den som backar går till en plats. Den rädda som backar ur en strid väljer en plats bakom vännen och går dit, och väljer om först när hen är framme eller något nytt syns (någon kommer in i striden eller lämnar den). Flyttar sig fienden medan hen går, går hen vidare åt samma håll; utan platsen (vald om varje slag) vänder hen. I vanliga strider går hen en sträcka åt ett håll och vänder inte fram och tillbaka varje slag',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 13 : 7, y: 7, ...o });
    const fram = SIM.STRID.backaFramme;
    // en strid där den rädda (1) backar bakom vännen (2), som slåss med fienden (3); glom = platsen glöms före varje slag
    const prov = (glom: boolean) => {
      const st = SIM.nyStrid({ avsikt: 'skada', w: 24, h: 18, kampar: [m(1, 0, 'kniv', { x: 10.5, y: 11.5 }, { uthallighet: 20 }), m(2, 0, 'kniv', { x: 11, y: 9 }, { mod: 20, uthallighet: 20 }), m(3, 1, 'kniv', { x: 12.5, y: 9 }, { mod: 20, uthallighet: 20 })] }, 41);
      const k = st.kampar.find(q => q.id === 1)!, f = st.kampar.find(q => q.id === 3)!, v = st.kampar.find(q => q.id === 2)!;
      // vännen och fienden slår det första slaget, och sedan har den rädda nästan inget mod kvar (under STRID.backaMod med hotet)
      while (!st.logg.some(r => r.h === 'miss' || r.h === 'traff' || r.h === 'parera')) SIM.stridSteg(st);
      k.modNu = 0.05; k.x = 10.5; k.y = 11.5;
      for (let i = 0; i < 4 && !k.backaP; i++) SIM.stridSteg(st);
      const p0 = k.backaP && { ...k.backaP }, x0 = k.x, y0 = k.y;
      // fienden går runt till andra sidan om vännen: platsen bakom vännen sett från fienden ligger nu åt andra hållet
      f.x = v.x; f.y = v.y - 1.4;
      let vand = 0, steg = 0, sammaPlats = true, forr: [number, number] | undefined;
      for (let i = 0; i < 6; i++) {
        if (glom) k.backaP = undefined;
        const ax = k.x, ay = k.y; f.x = v.x; f.y = v.y - 1.4; SIM.stridSteg(st);
        const dx = k.x - ax, dy = k.y - ay;
        if (Math.hypot(dx, dy) > 0.005) { steg++; if (p0 && (dx * (p0.x - ax) + dy * (p0.y - ay)) < 0) vand++; if (forr && dx * forr[0] + dy * forr[1] < 0) vand++; forr = [dx, dy]; }
        if (!glom && (!k.backaP || !p0 || k.backaP.x !== p0.x || k.backaP.y !== p0.y)) sammaPlats = false;
      }
      return { st, k, f, v, p0, d0: p0 ? Math.hypot(p0.x - x0, p0.y - y0) : 0, vand, steg, sammaPlats };
    };
    const med = prov(false), utan = prov(true);
    // framme: hen går vidare tills hen är framme, och väljer då en ny plats bakom vännen, sett från fienden där den står nu
    let framme = false, nyPlats = false;
    { const { st, k, f, v, p0 } = med;
      for (let i = 0; i < 200 && !st.slut && k.backar && !framme; i++) { f.x = v.x; f.y = v.y - 1.4; const p = k.backaP; SIM.stridSteg(st); if (p && p0 && p.x === p0.x && p.y === p0.y && k.backaP !== p) { framme = Math.hypot(k.x - p0.x, k.y - p0.y) <= fram + 0.3; nyPlats = !!k.backaP && k.backaP.y > v.y; } } }
    // något nytt syns: en ny fiende kommer in i striden, och platsen väljs om på en gång
    const ny = prov(false);
    const fore = ny.k.backaP; SIM.laggTill(ny.st, m(4, 1, 'kniv', { x: 4, y: 4 }, { mod: 20 })); SIM.stridSteg(ny.st);
    const nyttSyns = !!fore && !!ny.k.backaP && ny.k.backaP !== fore;
    // i vanliga strider: hur ofta den som backar vänder, och hur långt hen går mellan vändningarna
    const vanliga = (kampar: () => K[]) => {
      let steg = 0, vand = 0; const strackor: number[] = [];
      for (let i = 0; i < 150; i++) {
        const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: kampar() }, i * 7919 + 9), k = st.kampar.find(q => q.id === 1)!;
        let forr: [number, number] | undefined, sedan = 0;
        while (!st.slut) {
          const ax = k.x, ay = k.y, b0 = !!k.backar, n0 = st.logg.length;
          SIM.stridSteg(st);
          const rord = st.logg.slice(n0).some(r => (r as { b?: number }).b === 1 || (r.h === 'trycks' && r.a === 1)); // träffad eller knuffad bakåt räknas inte
          if (!(b0 && k.backar && k.lage === 'strid') || rord) { if (sedan > 0) strackor.push(sedan); forr = undefined; sedan = 0; continue; }
          const dx = k.x - ax, dy = k.y - ay, l = Math.hypot(dx, dy);
          if (l < 0.005) continue;
          steg++;
          if (forr && dx * forr[0] + dy * forr[1] < -0.5 * l * Math.hypot(forr[0], forr[1])) { vand++; strackor.push(sedan); sedan = 0; }
          sedan += l; forr = [dx, dy];
        }
        if (sedan > 0) strackor.push(sedan);
      }
      strackor.sort((a, b) => a - b);
      return { steg, vand, median: strackor[strackor.length >> 1] ?? 0 };
    };
    const tva = vanliga(() => [m(1, 0, 'kniv', {}, { mod: 1, uthallighet: 20 }), m(2, 0, 'kniv', { y: 9 }, { mod: 20 }), m(3, 1, 'kniv', {}, { mod: 20 }), m(4, 1, 'kniv', { y: 4 }, { mod: 20 })]);
    const sex = vanliga(() => [m(1, 0, 'kniv', {}, { mod: 1, uthallighet: 20 }), m(2, 0, 'kniv', { y: 10 }, { mod: 20 }), m(5, 0, 'yxa', { y: 4 }, { mod: 20 }), m(3, 1, 'kniv', {}, { mod: 20 }), m(4, 1, 'kniv', { y: 4 }, { mod: 20 }), m(6, 1, 'kniv', { y: 10 }, { mod: 20 })]);
    const t = (x: number) => x.toFixed(1);
    return [
      [`den rädda backar och väljer en plats bakom vännen (${med.p0 ? `${t(med.d0)} rutor bort` : 'ingen plats'})`, !!med.p0 && med.d0 > fram],
      [`fienden går runt vännen medan hen går: hen behåller platsen och går vidare åt samma håll (${med.vand} vändningar på ${med.steg} steg, platsen ${med.sammaPlats ? 'densamma' : 'bytt'})`, med.steg >= 4 && med.vand === 0 && med.sammaPlats],
      [`utan platsen, vald om varje slag, vänder hen (${utan.vand} vändningar på ${utan.steg} steg)`, utan.vand > 0],
      [`hen väljer en ny plats när hen är framme (${framme ? 'framme' : 'inte framme'}), bakom vännen sett från fienden där den står nu (${nyPlats ? 'ja' : 'nej'})`, framme && nyPlats],
      [`något nytt syns (en ny fiende kommer in i striden): platsen väljs om på en gång (${nyttSyns ? 'ja' : 'nej'})`, nyttSyns],
      [`två mot två: den som backar vänder ${tva.vand} gånger på ${tva.steg} steg och går i mitten ${t(tva.median)} rutor åt ett håll`, tva.steg > 500 && tva.vand <= tva.steg * 0.03 && tva.median >= 1],
      [`tre mot tre: ${sex.vand} vändningar på ${sex.steg} steg, i mitten ${t(sex.median)} rutor åt ett håll`, sex.steg > 500 && sex.vand <= sex.steg * 0.03 && sex.median >= 1],
    ] as [string, boolean][];
  },
};

// steg 16.3.188: stubben ger ved på marken, ingen liggande stock
SCENARIER.stubbved = {
  text: 'Steg 16.3.188: stubben ger ved. En uppbruten stubbe blir 1–2 ved efter trädets storlek (1 efter ett litet träd, 2 efter ett stort) som vanliga saker på marken där den stod, inga grenar och ingen liggande stock (stubbeGravd i skog.ts). I en by där en stubbe står på en golvruta i ett hus som byggs gräver byn bort den genom projektet, och när den är borta ligger veden på marken vid rutan och ingen ny stock har lagts där',
  kor: () => {
    // ved som ligger som saker på marken (en hög, också på en lagerplats) inom en ruta från (x, y), stammarna och grenarna där
    const vedVid = (b: SIM.State, x: number, y: number) => SIM.stacksOf(b).filter(q => q.k === 'ved' && Math.abs(q.x - x) <= 1 && Math.abs(q.y - y) <= 1).reduce((a, q) => a + q.n, 0);
    const grenVid = (b: SIM.State, x: number, y: number) => SIM.stacksOf(b).filter(q => q.k === 'grenar' && Math.abs(q.x - x) <= 1 && Math.abs(q.y - y) <= 1).reduce((a, q) => a + q.n, 0);
    const stockVid = (b: SIM.State, x: number, y: number) => SIM.stocks(b).filter(k => Math.abs(Math.floor(k.x) - x) <= 1 && Math.abs(Math.floor(k.y) - y) <= 1).length;
    // en stubbe efter ett litet och en efter ett stort träd grävs bort på en fri ruta utanför lagret
    const bas = utanFarder(SIM.cloneState(testBy(20))); klockan(bas, 8);
    const e = SIM.eldPlats(bas), g0 = SIM.groundOf(bas);
    let fri: { x: number; y: number } | undefined;
    for (let r = 4; r < 20 && !fri; r++) for (let y = e.y - r; y <= e.y + r && !fri; y++) for (let x = e.x - r; x <= e.x + r && !fri; x++) {
      if (!SIM.inMap(x, y) || !SIM.usable(bas, x, y) || SIM.isStored(bas, x, y) || g0.trees[y * SIM.W + x] > 0 || g0.built?.[y * SIM.W + x]) continue;
      if (vedVid(bas, x, y) || grenVid(bas, x, y) || stockVid(bas, x, y) || SIM.stacksOf(bas).some(q => Math.abs(q.x - x) <= 1 && Math.abs(q.y - y) <= 1)) continue;
      fri = { x, y };
    }
    if (!fri) return [['en fri ruta nära byn', false]];
    const grav = (v: number) => {
      const b = SIM.cloneState(bas), stammar = SIM.stocks(b).length;
      b.stubbar = [{ x: fri!.x, y: fri!.y, t: b.now, v }];
      SIM.stubbeGravd(b, vuxna(b)[0], { act: 'stubbe', ref: fri!.y * SIM.W + fri!.x } as SIM.Task);
      return { ved: vedVid(b, fri!.x, fri!.y), grenar: grenVid(b, fri!.x, fri!.y), nyaStammar: SIM.stocks(b).length - stammar, borta: !SIM.stubbeOn(b, fri!.x, fri!.y) };
    };
    const liten = grav(1), stor = grav(2);
    // stubbens storlek efter trädet: ett fullvuxet träd ger en stubbe som blir 2 ved, ett litet 1
    const sb = SIM.cloneState(bas); sb.stubbar = [];
    SIM.nyStubbe(sb, fri.x, fri.y, SIM.SKOG.stamVed); SIM.nyStubbe(sb, fri.x, fri.y, 1);
    const vStor = sb.stubbar![0].v, vLiten = sb.stubbar![1].v;
    // i en by: en stubbe på en golvruta i ett hus som byggs grävs bort genom projektet
    const s = utanFarder(SIM.cloneState(testBy(20))); klockan(s, 8);
    let h = housesOf(s).find(q => !q.klar);
    if (!h) { byggare(s); s.byggSok = undefined; SIM.planBuild(s); h = housesOf(s).find(q => !q.klar); }
    if (!h) return [['ett hus är planerat', false]];
    const bs = bitsOf(s).filter(b => b.hus === h!.id), gb = bs.find(b => b.k === 'golv');
    if (!gb) return [['huset har en golvruta', false]];
    const g = SIM.groundOf(s);
    for (const i of SIM.kronaOver(s, h)) g.trees[i] = 0;
    for (let y = h.y - 1; y <= h.y + h.h; y++) for (let x = h.x - 1; x <= h.x + h.w; x++) if (SIM.inMap(x, y)) g.trees[y * SIM.W + x] = 0;
    for (const b of bs) { b.mat = SIM.MATERIAL[b.m]?.n ?? 0; b.b = b === gb ? 0 : 1; }
    s.stockar = (s.stockar ?? []).filter(k => !SIM.iHusRek(h!, Math.floor(k.x), Math.floor(k.y)));
    s.stackar = (s.stackar ?? []).filter(q => !(Math.abs(q.x - gb.x) <= 1 && Math.abs(q.y - gb.y) <= 1));
    s.stubbar = [{ x: gb.x, y: gb.y, t: s.now, v: 2 }];
    SIM.touch(s); SIM.gridOf(s);
    const stammar0 = stockVid(s, gb.x, gb.y), gravda0 = s.stat?.stubbarGravda ?? 0;
    let efter: { ved: number; stammar: number } | undefined;
    korTills(s, () => !!efter, 24 * 3600, () => { if (!efter && (s.stat?.stubbarGravda ?? 0) > gravda0) { efter = { ved: vedVid(s, gb.x, gb.y), stammar: stockVid(s, gb.x, gb.y) }; } });
    return [
      [`stubben efter ett fullvuxet träd blir ${vStor} ved och den efter ett litet ${vLiten}`, vStor === 2 && vLiten === 1],
      [`den lilla stubben ger ${liten.ved} ved på marken, ${liten.grenar} grenar och ${liten.nyaStammar} nya stammar`, liten.borta && liten.ved === 1 && liten.grenar === 0 && liten.nyaStammar === 0],
      [`den stora stubben ger ${stor.ved} ved på marken, ${stor.grenar} grenar och ${stor.nyaStammar} nya stammar`, stor.borta && stor.ved === 2 && stor.grenar === 0 && stor.nyaStammar === 0],
      [`byn gräver bort stubben i huset inom ett dygn (${efter ? 'ja' : 'nej'})`, !!efter],
      [`när den är borta ligger ${efter?.ved ?? 0} ved på marken vid rutan och ${(efter?.stammar ?? 0) - stammar0} nya stammar`, !!efter && efter.ved === 2 && efter.stammar === stammar0],
    ] as [string, boolean][];
  },
};

SCENARIER.fiskdjup = {
  text: 'Steg 16.3.292: fisken nappar efter avståndet från land. Varje art har en kolumn i FISKAR för hur gärna den nappar långt ut, och valjFisk väger arterna med avståndet från land till platsen där man fiskar: sik och braxen nappar dubbelt så gärna 2 rutor eller längre ut som vid stranden, gädda och mört dubbelt så gärna nära stranden, och abborren lika överallt. Samma by fiskar med nät 200 gånger från stranden och 200 gånger 3 rutor ut på våren',
  kor: () => {
    const { FISKAR, valjFisk, franLand, iVattnetNu, strandNu, inMap } = SIM;
    const s = SIM.createState(1, START); klockan(s, 10); // byn vid den stora sjön
    const { W, H } = SIM; // kartans storlek först när byn finns
    s.now = SIM.ageStart(s, 1) + 3 * SIM.HOUR; // våren: alla arter nappar, och nätet tar braxen och sik
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    // hur många rutor det är till land (ring för ring, som franLand men utan taket)
    const tillLand = (x: number, y: number) => { for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const nx = x + dx, ny = y + dy; if (inMap(nx, ny) && !iVattnetNu(s, ny * W + nx)) return r; } return 99; };
    const sh = strandNu(s);
    let strand: { x: number; y: number } | undefined, ute: { x: number; y: number } | undefined, bs = Infinity, bu = Infinity;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (sh[y * W + x] && d < bs) { bs = d; strand = { x, y }; }
      if (iVattnetNu(s, y * W + x) && d < bu && tillLand(x, y) === 3) { bu = d; ute = { x, y }; }
    }
    if (!strand || !ute) return [['byn har en strand och vatten 3 rutor ut', false]];
    // samma by på båda platserna (en kopia var, så att slumpen drar samma tal): skillnaden kommer då bara av platsen
    const fiska = (at: { x: number; y: number }) => { const b = SIM.cloneState(s), q = SIM.living(b).find(r => r.id === p.id)!, n: Record<string, number> = {}; for (let i = 0; i < 200; i++) { const k = valjFisk(b, q, at.x, at.y, false, true); n[k] = (n[k] ?? 0) + 1; } return n; };
    const vs = fiska(strand), vu = fiska(ute);
    const per = (n: Record<string, number>, ks: string[]) => ks.reduce((a, k) => a + (n[k] ?? 0), 0) / Math.max(1, n.abborre ?? 0);
    const sbS = per(vs, ['sik', 'braxen']), sbU = per(vu, ['sik', 'braxen']), gmS = per(vs, ['gadda', 'mort']), gmU = per(vu, ['gadda', 'mort']);
    const visa = (n: Record<string, number>) => Object.keys(FISKAR).map(k => `${n[k] ?? 0} ${FISKAR[k].namn.toLowerCase()}`).join(', ');
    return [
      [`FISKAR har en kolumn för hur gärna arten nappar långt ut: sik ${FISKAR.sik.ute}, braxen ${FISKAR.braxen.ute}, gädda ${FISKAR.gadda.ute}, mört ${FISKAR.mort.ute}, abborre ${FISKAR.abborre.ute}`, FISKAR.sik.ute === 2 && FISKAR.braxen.ute === 2 && FISKAR.gadda.ute === 0.5 && FISKAR.mort.ute === 0.5 && FISKAR.abborre.ute === 1],
      [`stranden ligger ${franLand(s, strand.x, strand.y)} rutor från land och platsen ute ${franLand(s, ute.x, ute.y)} (taket ${SIM.MJARDE.uteRutor})`, franLand(s, strand.x, strand.y) === 0 && franLand(s, ute.x, ute.y) === SIM.MJARDE.uteRutor],
      [`vid stranden: ${visa(vs)}`, true],
      [`3 rutor ut: ${visa(vu)}`, true],
      [`ute kommer ${(sbU / Math.max(1e-9, sbS)).toFixed(2)} gånger så många sik och braxen per abborre som vid stranden (${sbU.toFixed(2)} mot ${sbS.toFixed(2)}, minst 1,8)`, sbU >= 1.8 * sbS && sbS > 0],
      [`vid stranden kommer ${(gmS / Math.max(1e-9, gmU)).toFixed(2)} gånger så många gäddor och mörtar per abborre som ute (${gmS.toFixed(2)} mot ${gmU.toFixed(2)}, minst 1,8)`, gmS >= 1.8 * gmU && gmU > 0],
    ];
  },
};

SCENARIER.stockval = {
  text: 'Steg 16.3.293: stock och träd väger lika. Valet mellan att ta hand om en stock som redan ligger och att fälla ett träd räknas för båda som ved (eller virke) per timme, med gången dit och hem, fällningen och huggandet eller klyvningen, och den som ger mest per timme vinner. En vuxen med yxa vid byns mitt, ett vuxet träd och en stock av samma storlek: en stock 3 rutor bort väljs före ett träd 10 rutor bort, och ett träd 2 rutor bort väljs före en stock 25 rutor bort, när veden huggs (axeTask). Virket (projektet virke) väljs med samma poäng: stocken 3 rutor bort före trädet 10 rutor bort, och annars det som ger mest virke per timme',
  kor: () => {
    const fall = (stock: number, trad: number, del = 1) => { // del = så mycket av stocken som är kvar
      const s = SIM.createState(1, START); klockan(s, 10);
      const g = SIM.groundOf(s), W = SIM.W, hem = SIM.bynsMitt(s);
      const p = vuxna(s)[0];
      p.x = hem.x + 0.5; p.y = hem.y + 0.5;
      if (SIM.freeTools(s, p, 'yxa') < 1) SIM.addTool(s, 'yxa', p);
      g.trees.fill(0); s.halvfallt = {}; s.stockar = []; // inga andra träd eller stockar
      const ti = hem.y * W + hem.x + trad; g.trees[ti] = 1; if (g.alder) g.alder[ti] = 0; // ett vuxet träd
      const { ved, grenar } = SIM.stamAv(g, ti);
      s.stockar = [{ id: 1, x: hem.x - stock + 0.5, y: hem.y + 0.5, ved: Math.max(1, Math.round(ved * del)), grenar: Math.round(grenar * del) }]; // en stock av samma storlek åt andra hållet, eller det som är kvar av den
      SIM.touch(s);
      const ax = SIM.axeTask(s, p), vt = SIM.PROJEKT.virke.uppgift(s, p);
      const k = s.stockar[0], tx = hem.x + trad + 0.5, ty = hem.y + 0.5;
      const takt = (act: 'hugga' | 'klyva') => ({ stock: SIM.stamTakt(s, p, act, k.ved, k.grenar, k.x, k.y), trad: SIM.stamTakt(s, p, act, ved, grenar, tx, ty, SIM.fallTid(s, ti)) });
      const tal = (t: { stock: number; trad: number }) => `stocken ${t.stock.toFixed(1)}, trädet ${t.trad.toFixed(1)} per timme`;
      const h = takt('hugga'), v = takt('klyva');
      return { ax: ax?.act, vt: vt?.act, ved, hugg: tal(h), klyv: tal(v), virkeMest: v.stock >= v.trad ? 'klyva' : 'falla' };
    };
    const a = fall(3, 10), b = fall(25, 2, 1 / 6); // sedan bördan räknas i kilo (steg 16.3.295) kostar gången lite, och en hel stock vinner på alla avstånd på kartan
    return [
      [`stocken 3 rutor bort, trädet 10 rutor bort (${a.ved} trä): veden huggs ur stocken (${a.ax}; ${a.hugg})`, a.ax === 'hugga'],
      [`... och virket klyvs ur stocken (${a.vt}; ${a.klyv})`, a.vt === 'klyva'],
      [`trädet 2 rutor bort, 25 rutor bort bara en rest av en stock (trädet ${b.ved} trä): trädet fälls till ved (${b.ax}; ${b.hugg})`, b.ax === 'falla'],
      [`... och virket tas där det blir mest per timme (${b.vt}; ${b.klyv}; virket tar längre tid att klyva än veden att hugga, så gången väger mindre)`, b.vt === b.virkeMest],
    ] as [string, boolean][];
  },
};

SCENARIER.krukbranning = {
  text: 'Steg 16.3.294: krukan bränns vid elden. En torr lerkruka bärs till en eld som brinner och bränns där, i stället för där den står (stepKrukor, krukaBranna i kruka.ts). Bränningen tar KRUKA.brannTim timmar medan elden brinner; slocknar elden under den spricker krukan KRUKA.slocknad gånger oftare, och en sprucken kruka är borta. Krukor som bränns vid en eld som hålls vid liv spricker som KRUKA.spricka säger, krukor vid en eld som slocknar minst dubbelt så ofta, en torr kruka långt från elden bränns inte, och ägaren väljer att bära den till elden',
  kor: () => {
    const { KRUKA } = SIM;
    // n krukor av kvaliteten q bredvid den första elden; slocknar = elden slocknar en timme mitt i bränningen och tänds igen
    const branna = (n: number, q: number, slocknar: boolean) => {
      const s = SIM.createState(1, START), p = vuxna(s)[0], e = SIM.eldXY(s, s.fire);
      s.fire.lit = true; s.fire.fuel = 1000;
      const krukor = Array.from({ length: n }, () => { const t = SIM.addTool(s, 'lerkruka_mellan', p); Object.assign(t, { ler: 1, q, hos: undefined, x: e.x + 1, y: e.y }); return t; });
      let h = 0;
      for (; h < KRUKA.brannTim * 4 && krukor.some(t => SIM.tingOf(s).includes(t) && t.ler !== undefined); h++) {
        s.fire.lit = !(slocknar && h === 1);
        SIM.stepKrukor(s, 3600); s.now += HOUR;
      }
      const kvar = krukor.filter(t => SIM.tingOf(s).includes(t));
      return { sprack: (n - kvar.length) / n, klara: kvar.every(t => t.ler === undefined), h };
    };
    const n = 600, q = 1, vantat = KRUKA.spricka[q];
    const hall = branna(n, q, false), slock = branna(n, q, true);
    // en torr kruka i förrådet långt från elden: den bränns inte, och ägaren bär den till elden när hen väljer vad hen ska göra
    const s = SIM.createState(1, START); klockan(s, 10);
    const p = vuxna(s)[0], e = SIM.eldXY(s, s.fire);
    s.fire.lit = true; s.fire.fuel = 1000;
    const k = SIM.addTool(s, 'lerkruka_mellan', p); k.ler = 1; k.q = 3; k.hos = undefined; k.x = k.y = undefined; SIM.placeTools(s);
    const langt = k.x !== undefined && Math.hypot(k.x - e.x, k.y! - e.y) > KRUKA.nara;
    for (let i = 0; i < 6; i++) { SIM.stepKrukor(s, 3600); s.now += HOUR; }
    const obrand = k.ler === 1;
    const rad = SIM.forbattraKandidater(s, p).find(c => c.id === 'krukaBranna');
    const val = SIM.krukaBrannaVal(s, p);
    // ägaren väljer den: alla andra vuxna är upptagna, och hen har allt annat hen behöver
    for (const q2 of vuxna(s)) if (q2 !== p) q2.task = { act: 'vila', phase: 'do', tx: q2.x, ty: q2.y, until: s.now + 24 * HOUR, carry: 0, why: '' } as SIM.Task;
    // (bärandet är kort och ryms ofta i ett steg: loggen säger också att det var hen som bar)
    let bar = false, vidElden = false, h = 0;
    for (; h < 24 && k.ler !== undefined && SIM.tingOf(s).includes(k); h++) {
      kor(s, 1, s2 => { s2.fire.lit = true; s2.fire.fuel = Math.max(s2.fire.fuel, 50); if (p.task?.act === 'krukaBranna' || s2.log.some(l => l.ids?.includes(p.id) && l.text.includes('lerkruka till elden'))) bar = true; if (k.x !== undefined && Math.hypot(k.x - e.x, k.y! - e.y) <= KRUKA.nara) vidElden = true; });
    }
    const brand = !SIM.tingOf(s).includes(k) || k.ler === undefined;
    const pct = (x: number) => `${Math.round(x * 100)} %`;
    return [
      [`${n} krukor av kvaliteten ${q} vid en eld som hålls vid liv: ${pct(hall.sprack)} spricker (KRUKA.spricka säger ${pct(vantat)}), de andra är färdiga efter ${hall.h} timmar`, Math.abs(hall.sprack - vantat) < 0.06 && hall.klara],
      [`... vid en eld som slocknar under bränningen spricker ${pct(slock.sprack)}, minst dubbelt så många`, slock.sprack >= 2 * hall.sprack && slock.klara],
      [`... och bränningen står still medan elden är släckt (${slock.h} timmar mot ${hall.h})`, slock.h > hall.h],
      [`en torr kruka i förrådet långt från elden (${langt ? 'långt' : 'nära'}) bränns inte på 6 timmar (${obrand ? "fortfarande torr och obränd" : "bränd"})`, langt && obrand],
      [`ägaren kan bära den till elden (raden krukaBranna i Förbättra ${rad ? 'finns' : 'saknas'}, ${val ? `rutan ${val.at.x},${val.at.y} vid elden` : 'ingen ruta'})`, !!rad && !!val],
      [`ägaren väljer att bära den (${bar ? 'bar den' : 'bar den inte'}), den står vid elden (${vidElden}) och är bränd efter ${h} timmar (${brand ? 'bränd' : 'obränd'})`, bar && vidElden && brand],
    ] as [string, boolean][];
  },
};

SCENARIER.barkilo = {
  text: 'Steg 16.3.295: vikten i kilo. Varje rad i SAKER har sin vikt i kilo (ved 1, virke 16, harskinn 0,3, fällt vilt 4, flinta 1, rep och ben 0,5; flintyxan 1 och kniven 0,2), och en hand orkar 5 + Styrka / 2 kilo. En vuxen med Styrka 10 och kniven i ena handen bär 10 kg ved i den andra men inte 11, och en stark bär fler ved än en svag, också ur samma hög. En börda är kilona händerna orkar eller stacken, det som tar slut först: en stark som orkar långt fler harskinn än en stack tar ändå bara en stack ur en stor hög',
  kor: () => {
    const { SAKER, viktOf, stackOf } = SIM;
    // registret: varje rad har en vikt, och dokumentets kilon
    const utan = SIM.SAK_LIST.filter(k => typeof SAKER[k]?.vikt !== 'number' || viktOf(k) !== SAKER[k]!.vikt);
    const dok: Record<string, number> = { ved: 1, virke: 16, skinn: 0.3, vilt: 4, flinta: 1, rep: 0.5, ben: 0.5, yxa: 1, kniv: 0.2 };
    const fel = Object.keys(dok).filter(k => viktOf(k) !== dok[k]);
    const bjorn = viktOf('bjorn');
    // en vuxen i sina bästa år med Styrka st, frisk
    const person = (s: SIM.State, st: number) => {
      const p = vuxna(s).find(q => ageOf(q, s.now) >= 20 && ageOf(q, s.now) <= 35)!;
      p.pot.styrka = st; p.sjuk = undefined;
      return p;
    };
    const s = SIM.createState(1, START), p = person(s, 10);
    const styrka = SIM.stat(p, 'styrka', s.now), hand = SIM.handOrkar(s, p);
    // kniven i ena handen: den andra är den enda som bär
    SIM.addTool(s, 'kniv', p); SIM.take(s, p, 'kniv');
    const fria = SIM.handPlatser(s, p).filter(x => x.hand !== 'rygg'), r = SIM.ryms(s, p);
    const tio = r({ ved: 10 * viktOf('ved') }), elva = r({ ved: 11 * viktOf('ved') });
    // en stark och en svag plockar ved ur samma hög (var sin kopia av byn)
    const plocka = (st: number, k = 'ved', n = 20) => {
      const b = SIM.createState(1, START), q = person(b, st);
      SIM.put(b, k, n);
      const hogar = (b.stackar ?? []).filter(x => x.k === k), g = hogar[0]!;
      for (const h of hogar) { h.x = g.x; h.y = g.y; } // hela högen på en ruta
      const hog = hogar.reduce((a, h) => a + h.n, 0);
      const t: SIM.Task = { act: 'bara', phase: 'go', tx: g.x + 0.5, ty: g.y + 0.5, until: b.now + HOUR, carry: 0, why: 'test', dark: false };
      const rq = SIM.ryms(b, q);
      let max = 0; while (max < 400 && rq({ [k]: (max + 1) * viktOf(k) })) max++; // så många båda händerna bär
      SIM.pickUp(b, q, t, rq);
      return { n: t.items?.[k] ?? 0, kg: SIM.capacity(b, q), max, hog };
    };
    const stark = plocka(18), svag = plocka(4);
    // ett lätt skrymmande slag: kilona räcker till långt fler harskinn än en stack, men bördan är en stack
    const skinn = plocka(18, 'skinn', 3 * stackOf('skinn')), skinnKg = Math.floor(skinn.kg / viktOf('skinn') + 1e-9);
    const vedMax = (kg: number) => Math.min(Math.floor(kg / viktOf('ved') + 1e-9), stackOf('ved'));
    return [
      [`varje rad i SAKER har sin vikt i kilo${utan.length ? ` (saknas: ${utan.slice(0, 5).join(', ')})` : ''}`, utan.length === 0],
      [`dokumentets kilon: ${Object.keys(dok).map(k => `${k} ${viktOf(k)}`).join(', ')}${fel.length ? ` (fel: ${fel.join(', ')})` : ''}, och björnen väger hundratals kilo (${bjorn})`, fel.length === 0 && bjorn >= 100],
      [`en vuxen med Styrka ${styrka} orkar ${hand} kg i en hand (5 + Styrka / 2)`, styrka === 10 && Math.abs(hand - 10) < 1e-9],
      [`med kniven i ena handen är en hand fri (${fria.length}, ${fria.map(x => x.kap).join(', ')} kg): den bär 10 kg ved (${tio ? 'ja' : 'nej'}) men inte 11 (${elva ? 'ja' : 'nej'})`, fria.length === 1 && tio && !elva],
      [`den starka (Styrka 18) orkar ${stark.kg} kg och bär ${stark.max} ved, den svaga (Styrka 4) ${svag.kg} kg och ${svag.max} ved (kilona eller stacken ${stackOf('ved')}, det som tar slut först)`, stark.max === vedMax(stark.kg) && svag.max === vedMax(svag.kg) && stark.max > svag.max],
      [`ur en hög med ${svag.hog} ved tar den starka ${stark.n} och den svaga ${svag.n}`, stark.n === Math.min(stark.max, stark.hog) && svag.n === Math.min(svag.max, svag.hog) && stark.n > svag.n],
      [`den starka orkar ${skinn.kg} kg, ${skinnKg} harskinn, men en börda är en stack (${stackOf('skinn')}): hen bär ${skinn.max} och tar ${skinn.n} ur en hög med ${skinn.hog}`, skinnKg > stackOf('skinn') && skinn.max === stackOf('skinn') && skinn.hog > stackOf('skinn') && skinn.n === stackOf('skinn')],
    ] as [string, boolean][];
  },
};

SCENARIER.brasakyla = {
  text: 'Steg 16.3.296: kylan blir en faktor i lägerelden. Lusten att samlas vid en egen brasa (s.brasa i stepBrasor, brasor.ts) växer med kylan i stället för att kylan är en gräns: vill är min(1, grupp / BRASA.gruppFull) gånger min(1, coldOf(temperaturen) / BRASA.kylaFull). Samma by, med hus och gott om ved och den första elden tänd, vill samlas vid brasan mer en kall kväll än en ljum, och inte alls en kväll när det inte är kallt',
  env: { BALANS: 'brasa.langt=0' }, // alla sovplatser räknas som långt från elden, så att gruppen finns: provet gäller kylan
  kor: () => {
    const { BRASA } = SIM;
    const b = SIM.createState(1, START); klockan(b, 0); tandEld(b);
    SIM.setAmount(b, 'ved', 400);
    medHus(b);
    // varje timme i två dygn (två år i spelet, över alla årstider och dygnets kalla och varma timmar), med kylan ute då
    const kvallar: { t: number; kyla: number }[] = [];
    for (let h = 0; h < 48; h++) { const t = b.now + h * HOUR; kvallar.push({ t, kyla: SIM.coldOf(SIM.temperature(b, t)) }); }
    const kall = kvallar.reduce((a, k) => k.kyla > a.kyla ? k : a);
    const ljum = kvallar.filter(k => k.kyla > 0 && k.kyla < Math.min(kall.kyla, BRASA.kylaFull) / 2).sort((x, y) => y.kyla - x.kyla)[0];
    const varm = kvallar.find(k => k.kyla === 0);
    // samma by vid den tiden: lusten att samlas vid en brasa
    const lust = (k: { t: number; kyla: number } | undefined) => {
      if (!k) return undefined;
      const s = SIM.cloneState(b); s.now = k.t; s.fire.lit = true; s.fire.fuel = Math.max(s.fire.fuel, 3); s.brasa = undefined;
      SIM.stepBrasor(s);
      return (s.brasa as SIM.State['brasa'])?.vill ?? 0;
    };
    const vk = lust(kall), vl = lust(ljum), vv = lust(varm);
    const f = (v: number | undefined) => v === undefined ? 'ingen sådan kväll' : v.toFixed(2);
    return [
      [`det finns en kall, en ljum och en varm kväll (kylan ${kall.kyla.toFixed(2)}, ${ljum?.kyla.toFixed(2) ?? '-'} och ${varm?.kyla.toFixed(2) ?? '-'})`, !!ljum && !!varm],
      [`en kall kväll vill byn samlas vid en brasa (${f(vk)})`, vk !== undefined && vk > 0],
      [`en ljum kväll vill den det mindre (${f(vl)} mot ${f(vk)})`, vl !== undefined && vk !== undefined && vl > 0 && vl < vk],
      [`en kväll när det inte är kallt vill den inte alls (${f(vv)})`, vv === 0],
    ] as [string, boolean][];
  },
};

// steg 16.3.297: drömmen om den döda, i tio dygn och också för den som har en partner
SCENARIER.dromdod = {
  text: 'Steg 16.3.297: drömmen om den döda. En person med partner som sover och drömmer något hen inte kan förklara drömmer om en nära vän (relationen över ANDE.dromOp) som dog för 8 dygn sedan (8 år i spelet), inom ANDE.dromDygn (10 dygn). En död som stod hen fjärran (relationen under dromOp) ger ingen dröm om den döda, bara en vanlig dröm, och inte heller en nära vän som dog för mer än 10 dygn sedan',
  kor: () => {
    const { ANDE, DAY } = SIM;
    const b = SIM.createState(6, START); klockan(b);
    const [a, partner, van] = vuxna(b);
    for (const q of SIM.living(b)) if (q !== a && q !== partner && (q.partner === a.id || q.partner === partner.id)) q.partner = undefined;
    a.partner = partner.id; partner.partner = a.id;
    // den döda van, som dog dagar dygn sedan, med relationen op till a; vad a drömmer när en dröm kommer
    const drom = (dagar: number, op: number) => {
      const s = SIM.cloneState(b), p = s.people.find(q => q.id === a.id)!, d = s.people.find(q => q.id === van.id)!;
      d.died = s.now - dagar * DAY; d.cause = 'av ålder';
      const r = (s.rels[SIM.relKey(p.id, d.id)] ??= { chem: 0, op: 0, rom: 0, talks: 0, flags: 0 }); r.op = op;
      p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + DAY, carry: 0, why: '' } as SIM.Task;
      const n = () => (s.stat?.tecken_drom ?? 0) + (s.stat?.tecken_dodDrom ?? 0), n0 = n(), dod0 = s.stat?.tecken_dodDrom ?? 0;
      for (let t = 0; t < 1000 * HOUR && n() === n0; t += 30) SIM.dromTecken(s, p, 30);
      return { drom: n() > n0, omDod: (s.stat?.tecken_dodDrom ?? 0) > dod0, partner: p.partner !== undefined && SIM.alive(s.people.find(q => q.id === p.partner)!) };
    };
    const nara = drom(8, ANDE.dromOp + 30), fjarran = drom(8, ANDE.dromOp - 30), gammal = drom(ANDE.dromDygn + 2, ANDE.dromOp + 30);
    const ja = (v: boolean) => v ? 'ja' : 'nej';
    return [
      [`tiden man kan drömma om en död är 10 dygn (${ANDE.dromDygn})`, ANDE.dromDygn === 10],
      [`drömmaren har en partner som lever (${ja(nara.partner)})`, nara.partner],
      [`hen drömmer om en nära vän som dog för 8 dygn sedan (dröm ${ja(nara.drom)}, om den döda ${ja(nara.omDod)})`, nara.drom && nara.omDod],
      [`en som stod hen fjärran ger ingen dröm om den döda (dröm ${ja(fjarran.drom)}, om den döda ${ja(fjarran.omDod)})`, fjarran.drom && !fjarran.omDod],
      [`en nära vän som dog för ${ANDE.dromDygn + 2} dygn sedan ger ingen dröm om den döda (dröm ${ja(gammal.drom)}, om den döda ${ja(gammal.omDod)})`, gammal.drom && !gammal.omDod],
    ] as [string, boolean][];
  },
};

// steg 16.3.298: Blothuset, ett troshus där tron är Krigisk och har ett bud om offer
SCENARIER.troshusnamn = {
  text: 'Steg 16.3.298: Blothuset. TROSHUSNAMN har raden Blothus före Helgedom: en krigisk tro (skalan Fridsam – Krigisk åt Krigisk) med ett bud om offer (en rad i BUD med sorten offer) får ett Blothus, och samma tro utan offerbud får det namn den fick förut. En fridsam tro med samma offerbud får inget Blothus',
  kor: () => {
    const { s, tr } = medTro(6, 3);
    // många gudar (ingen Kyrka) och naturens andar: utan offerbud blir huset en Helgedom
    tr.manga = 80; tr.natur = 20; tr.sk = { ...tr.sk, krig: 80 }; tr.bud = [];
    const forut = SIM.troshusNamn(s, tr);
    const offerBud = (Object.keys(SIM.BUD) as SIM.BudId[]).filter(k => SIM.BUD[k].sort === 'offer');
    const med = (id: SIM.BudId) => { tr.bud = [{ id, t: s.now }]; const n = SIM.troshusNamn(s, tr); tr.bud = []; return n; };
    const alla = offerBud.map(id => ({ id, n: med(id) }));
    tr.bud = [{ id: 'tacka', t: s.now }]; const ickeOffer = SIM.troshusNamn(s, tr);
    tr.bud = []; const utan = SIM.troshusNamn(s, tr);
    tr.sk = { ...tr.sk, krig: 20 }; const fridsam = med('djuroffer');
    tr.sk = { ...tr.sk, krig: 80 }; tr.bud = [{ id: 'djuroffer', t: s.now }]; const bestamd = SIM.troshusBestamd(s, tr);
    return [
      [`utan offerbud blir huset ${forut}`, forut === 'Helgedom'],
      [`en krigisk tro med ett bud om offer får ett Blothus, vilket offerbud det än är (${alla.map(a => `${a.id}: ${a.n}`).join(', ')})`, alla.length > 1 && alla.every(a => a.n === 'Blothus')],
      [`ett bud som inte är ett offer ändrar inte namnet (${ickeOffer})`, ickeOffer === forut],
      [`samma tro utan offerbud får det namn den fick förut (${utan})`, utan === forut],
      [`en fridsam tro med samma offerbud får inget Blothus (${fridsam})`, fridsam === forut],
      [`i bestämd form heter det ${bestamd}`, bestamd === 'Blothuset'],
    ] as [string, boolean][];
  },
};
SCENARIER.trosfarg = {
  text: 'Steg 16.3.299: trons färg följer guden. Färgen står i fältet farg på varje rad i GUDAR (GUDFARG finns inte längre), och trosFarg tar färgen från den gud tron senast bekräftade, annars grundarens gud. En tro som bekräftar en ny gud byter färg till den gudens, och de troendes tycke följer med',
  kor: () => {
    const { s, tr, v } = medTro(6, 1);
    const fargerOk = (Object.keys(SIM.GUDAR) as SIM.GudOmr[]).every(o => SIM.GUD_OMR[o].farg in SIM.FARGER);
    // grundarens gud är åskguden; jaktguden finns men har inte bekräftats sedan tron föddes
    tr.gudar = [
      { omr: ['aska'], namn: 'Dunvald', form: 'gud', t: s.now, ar: 1, bekr: s.now, ber: '' },
      { omr: ['jakt'], namn: 'Vargmund', form: 'gud', t: s.now - SIM.DAY, ar: 1, bekr: s.now - SIM.DAY, ber: '' },
    ];
    const forst = SIM.trosFarg(s, tr.id);
    const pr = v[0]; for (const p of v) { p.smak = {}; p.troStyrka = 100; } tr.prast = pr.id;
    // något i jaktens område händer: tron bekräftar jaktguden (gudHandelse, samma väg som i spelet)
    s.now += SIM.HOUR; SIM.gudHandelse(s, 'jakt', 'en stor jakt');
    const jakt = SIM.trosFarg(s, tr.id);
    for (let i = 0; i < 48; i++) SIM.stepFargsmak(s, 1);
    const gront = SIM.smakAv(pr, 'f:gront'), bla = SIM.smakAv(pr, 'f:blatt');
    // åskan slår ner: åskguden bekräftas igen och färgen går tillbaka
    s.now += SIM.HOUR; SIM.gudHandelse(s, 'aska', 'blixten');
    const aska = SIM.trosFarg(s, tr.id);
    // när ingen gud lever kvar är färgen grundarens guds
    for (const g of tr.gudar) g.slut = s.now;
    const ingen = SIM.trosFarg(s, tr.id);
    return [
      [`varje rad i GUDAR har en färg ur FARGER, och GUDFARG finns inte längre`, fargerOk && !('GUDFARG' in SIM)],
      [`innan jaktguden bekräftats har tron grundarens guds färg (${forst})`, forst === 'blatt'],
      [`när tron bekräftar jaktguden byter den färg till dennes (${jakt})`, jakt === 'gront'],
      [`prästen får tycke för den nya färgen (grönt ${gront.toFixed(2)}, blått ${bla.toFixed(2)})`, gront > 0 && gront > bla],
      [`när åskguden bekräftas igen går färgen tillbaka (${aska})`, aska === 'blatt'],
      [`utan levande gudar är färgen grundarens guds (${ingen})`, ingen === 'blatt'],
    ] as [string, boolean][];
  },
};

// steg 16.3.300: kyrkan ger åt de fattiga efter två drag, Öppen och Sprider sig
SCENARIER.kyrkfattig = {
  text: 'Steg 16.3.300: raden fattig i KYRKUTGIFTER vägs av både Öppen och Sprider sig (medlet av (50 − skalan)/50 för var och en, där det är över noll), så att en sluten tro som vill sprida sig också ger åt de fattiga. En tro som varken är öppen eller sprider sig ger inte',
  kor: () => {
    const prova = (oppen: number, sprid: number) => {
      const { s, tr, v } = medTro(6, 3), k = SIM.kyrkaId(tr.id);
      tr.sk = { ...tr.sk, oppen, sprid, prast: 50 };
      setFood(s, 30); SIM.put(s, 'bar', 5, { [k]: 5 });
      tr.framPris = 'bar'; // kyrkan har redan lagt undan till ett framträdande, så att den raden inte tävlar
      const hungrig = v[1]!; for (const p of SIM.living(s)) p.hunger = 1; hungrig.hunger = 0.2;
      const vikt = SIM.KYRKUTGIFTER.fattig!.vikt(s, tr), vad = SIM.utgiftNu(s, tr), fore = SIM.kyrkansAv(s, tr, 'bar');
      if (vad === 'fattig') SIM.KYRKUTGIFTER.fattig!.gor(s, tr);
      return { vikt, vad, gav: fore - SIM.kyrkansAv(s, tr, 'bar'), matt: hungrig.hunger > 0.2 };
    };
    const slutenSprid = prova(85, 15), ingen = prova(85, 85), oppenArvs = prova(15, 85), bada = prova(15, 15);
    return [
      [`en sluten tro som sprider sig väger gåvorna till de fattiga (${slutenSprid.vikt.toFixed(2)}) och kyrkan väljer dem (${slutenSprid.vad ?? 'inget'})`, Math.abs(slutenSprid.vikt - 0.35) < 1e-9 && slutenSprid.vad === 'fattig'],
      [`kyrkan ger den hungriga en portion ur sin mat (${slutenSprid.gav} bär, matt ${slutenSprid.matt ? 'ja' : 'nej'})`, slutenSprid.gav === 1 && slutenSprid.matt],
      [`en tro som varken är öppen eller sprider sig ger inte (vikt ${ingen.vikt.toFixed(2)}, ${ingen.vad ?? 'inget'}, ${ingen.gav} bär)`, ingen.vikt === 0 && ingen.vad !== 'fattig' && ingen.gav === 0],
      [`en öppen tro som ärvs ger också (vikt ${oppenArvs.vikt.toFixed(2)})`, Math.abs(oppenArvs.vikt - 0.35) < 1e-9 && oppenArvs.gav === 1],
      [`en tro som är både öppen och sprider sig väger gåvorna tyngst (${bada.vikt.toFixed(2)})`, Math.abs(bada.vikt - 0.7) < 1e-9 && bada.vikt > slutenSprid.vikt],
    ] as [string, boolean][];
  },
};

// steg 16.3.302: lusten att skriva halveras bara för stenar, inte för blad och delar av böcker
SCENARIER.skrivlust = {
  text: 'Steg 16.3.302: halveringen för varje sak man redan gjort gäller bara runstenar. Den som skrivit tre blad vill skriva ett fjärde lika gärna, och den som rest tre stenar vill resa en fjärde hälften så gärna',
  kor: () => {
    const s = SIM.createState(6, START), v = vuxna(s);
    const p = v[0]!, d = nyInvanare(s, 'm', 50); d.died = s.now;
    for (const q of v) { q.sorg = []; q.bedrift = undefined; q.intryck = []; q.lardomar = []; }
    p.sorg = [{ namn: d.name, vem: d.id, ord: 'vän', v: -1, dygn: 5, t0: s.now }];
    s.ting = SIM.tingOf(s).filter(t => !t.skrift && !t.delar); s.runstenar = [];
    SIM.setAmount(s, 'pergament', 2); SIM.setAmount(s, 'black', 2); p.skill.berattande = 10; (p.tek ??= {}).stenhuggarplats = 1;
    const av = { id: p.id, namn: p.name };
    // tre blad som p redan skrivit, om andra (de döda hen sörjer står inte på dem)
    const blad0 = SIM.skrivLust(s, p);
    for (let i = 0; i < 3; i++) { const t = SIM.newTing(s, 'blad', 1, p.id); t.skrift = { slag: 'poesi', av, t: s.now, titel: `Dikt ${i}`, text: '', om: { id: 900 + i, namn: `Någon ${i}` } }; t.av = p.id; }
    const blad3 = SIM.skrivLust(s, p);
    // stenar som p redan rest, om andra
    const sten = (n: number) => { for (let i = SIM.runstenarOf(s).length; i < n; i++) SIM.runstenarOf(s).push({ id: 500 + i, x: i, y: 0, t: s.now, slag: 'minne', av, om: { id: 800 + i, namn: `Någon ${i}` }, text: '', runor: '' }); return SIM.runstenLust(s, p); };
    const sten0 = sten(0), sten2 = sten(2), sten3 = sten(3);
    const w = (l?: { w: number }) => l?.w ?? 0;
    return [
      [`den som sörjer vill skriva ett blad om den döda (${blad0?.slag ?? 'inget'}, ${w(blad0).toFixed(3)})`, blad0?.slag === 'minne' && w(blad0) > 0],
      [`efter tre egna blad vill hen skriva det fjärde lika gärna (${w(blad3).toFixed(3)} mot ${w(blad0).toFixed(3)})`, blad3?.slag === 'minne' && Math.abs(w(blad3) - w(blad0)) < 1e-9],
      [`den som sörjer vill resa en sten efter den döda (${sten0?.slag ?? 'inget'}, ${w(sten0).toFixed(3)})`, sten0?.slag === 'minne' && w(sten0) > 0],
      [`efter tre egna stenar vill hen resa den fjärde hälften så gärna som efter två (${w(sten3).toFixed(4)} mot ${w(sten2).toFixed(4)})`, sten3?.slag === 'minne' && Math.abs(w(sten3) - w(sten2) / 2) < 1e-9 && Math.abs(w(sten3) - w(sten0) / 8) < 1e-9],
    ] as [string, boolean][];
  },
};

SCENARIER.verkbort = {
  text: 'Steg 16.3.303: ägaren prövar varje verksamhet för sig, som stängningen prövar hela företaget. Ett företag med en servering som går bra och en affär som ingen köper av tar bort affären efter provtiden och står kvar med serveringen i samma hus',
  kor: () => {
    const { s, f, h } = foretagBy(['servering']);
    SIM.utoka(s, f, ['affar']);
    const fn0 = h.fn;
    // serveringen säljer och går med vinst; ingen köper i affären
    const dygn = (n: number) => { for (let i = 0; i < n; i++) { s.now += SIM.DAY; f.vinst = (f.vinst ?? 0) + 60; (f.salt ??= {}).servering = (f.salt.servering ?? 0) + 10; const alla = [...s.foretag ?? []]; SIM.foretagDygn(s); s.foretag = s.foretag!.filter(q => alla.includes(q)); } };
    dygn(SIM.STANG.prova - 1); const provar = f.verk.includes('affar');
    dygn(SIM.STANG.prova + SIM.STANG.vanta + 2);
    const resS = f.verkRes?.servering ?? 0, kvar = SIM.foretagOf(s).includes(f);
    // en verksamhet som sålt något tas bort: dygnet efter ska företagets kunder mot boken inte bli negativa
    const b2 = foretagBy(['servering']), f2 = b2.f, s2 = b2.s;
    SIM.utoka(s2, f2, ['affar']);
    const dygn2 = (n: number, salj: boolean) => { for (let i = 0; i < n; i++) { s2.now += SIM.DAY; if (salj) { f2.vinst = (f2.vinst ?? 0) + 60; (f2.salt ??= {}).servering = (f2.salt.servering ?? 0) + 10; f2.salt.affar = (f2.salt.affar ?? 0) + 6; } const alla = [...s2.foretag ?? []]; SIM.foretagDygn(s2); s2.foretag = s2.foretag!.filter(q => alla.includes(q)); } };
    dygn2(3, true);
    const bokAffar = f2.verkBok?.affar ?? 0;
    SIM.taBortVerk(s2, f2, 'affar');
    const diff = SIM.saltAv(f2) - (f2.bok?.kunder ?? 0);
    dygn2(1, false);
    return [
      [`ägaren prövar affären först (${provar})`, provar],
      [`affären som ingen köper av tas bort (${f.verk.join(', ')}; borttagna ${s.stat?.foretagVerkBort ?? 0})`, !f.verk.includes('affar') && (s.stat?.foretagVerkBort ?? 0) === 1],
      [`serveringen som går bra står kvar (resultat ${resS.toFixed(1)} per dygn), och företaget med den (${kvar}, ${f.namn})`, kvar && f.verk.includes('servering') && resS > 0 && f.salu === undefined],
      [`rummet blir kvar: huset är fortfarande ett näringshus (${fn0} → ${h.fn})`, h.fn === 'naringshus' && f.hus === h.id],
      [`en verksamhet som sålt (${bokAffar.toFixed(1)} kvar i boken) tas bort, och dygnet efter är kunderna mot boken inte negativa (${diff.toFixed(2)})`, bokAffar > 0 && diff >= -1e-9 && !f2.verk.includes('affar') && f2.verk.includes('servering')],
    ] as [string, boolean][];
  },
};

// steg 16.3.304: säljarna på marknaden räknas i köpvalet, med deras pris och gången dit, som affären och grannen
SCENARIER.marknadkop = {
  text: 'Steg 16.3.304: kopval räknar också med säljarna på marknaden när den är öppen, med deras pris och gången dit. Med affären dyr och marknaden stängd köper personen i affären; när marknaden öppnar och en säljare där har mat billigare än affären köper hen maten på marknaden, och väl framme byter hen till sig maten. Är affären billigast köper hen i affären också när marknaden är öppen',
  kor: () => {
    const { s, p, f, r, vux } = foretagBy(['affar'], 0), W = SIM.W;
    const rik = vux[0]!, sal = vux.find(q => q !== rik && !SIM.familjOf(s, rik.id).includes(q))!;
    // ingen har mat utom ägaren; köparen har silver, säljaren mat över
    for (const q of SIM.living(s)) { q.task = undefined; for (const k of SIM.FOOD) { const n = SIM.ownsAmount(s, q, k); if (n > 0 && q !== p) SIM.use(s, undefined, k, n, true, q.id); } }
    for (const q of SIM.living(s)) if (q !== p) { const n = SIM.ownsAmount(s, q, 'silver'); if (n > 0) SIM.use(s, undefined, 'silver', n, true, q.id); }
    SIM.laggIn(s, 'silver', 200, rik.id);
    const mat = 'notter' in SIM.SAKER ? 'notter' : SIM.FOOD[0];
    SIM.laggIn(s, mat, 60, p.id); SIM.laggIn(s, mat, 60, sal.id);
    for (const [a, b] of [[rik, sal], [sal, rik], [rik, p], [p, rik]]) SIM.getRel(s, a, b).op = Math.max(SIM.getRel(s, a, b).op, 0);
    // affären med mat på varubordet
    const d0 = r.tiles.find(t => !s.stationer!.some(q => Math.abs(q.x - t % W) < 3 && Math.abs(q.y - Math.floor(t / W)) < 2) && r.tiles.includes(t + 1))!;
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'varubord', x: d0 % W, y: Math.floor(d0 / W), kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    s.stackar!.push({ x: d0 % W, y: Math.floor(d0 / W), k: mat, n: 20, ag: { [p.id]: 20 } } as never);
    SIM.changed(s); p.task = undefined; SIM.foretagTimme(s);
    const d = r.tiles[0]; rik.x = d % W + 0.5; rik.y = Math.floor(d / W) + 0.5;
    p.x = rik.x; p.y = rik.y; p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '' } as never; // ägaren är ingen granne att byta med
    for (const q of SIM.living(s)) if (q !== p && q !== rik && q !== sal) q.task = { act: 'sova', phase: 'do', tx: q.x, ty: q.y, until: s.now, carry: 0, why: '' } as never; // ingen annan granne
    // säljaren står långt bort, längre än man går till en granne (KOPBUFFERT.langd), där marknaden ska stå
    const ut = SIM.KOPBUFFERT.langd + 5, vinkel = [...Array(16).keys()].map(i => i * Math.PI / 8).find(a => { const x = rik.x + Math.cos(a) * ut, y = rik.y + Math.sin(a) * ut; return x >= 1 && y >= 1 && x < SIM.W - 1 && y < SIM.H - 1; }) ?? 0;
    const mx = Math.floor(rik.x + Math.cos(vinkel) * ut), my = Math.floor(rik.y + Math.sin(vinkel) * ut);
    sal.x = mx + 0.5; sal.y = my + 0.5; sal.task = undefined;
    s.samlaGer = { mat: { v: 2000, h: 10 } }; // samlandet ger mycket: köpens värde per timme under taket (KOPBUFFERT.mest), så att de går att jämföra
    const langt = Math.hypot(sal.x - rik.x, sal.y - rik.y);
    f.pris = { affar: 1.5 }; // affären är dyr
    const stangd = SIM.kopval(s, rik, 'mat');
    // marknaden öppnar där säljaren står, och säljaren handlar där
    s.marknad = { x: mx, y: my, t: s.now - SIM.HOUR, slut: s.now + 4 * SIM.HOUR, lust: {}, byten: 0 };
    sal.task = { act: 'marknad', phase: 'do', tx: sal.x, ty: sal.y, until: s.now + SIM.HOUR, carry: 0, why: '' } as never;
    const pa = SIM.paMarknaden(s, s.marknad).includes(sal);
    const oppen = SIM.kopval(s, rik, 'mat');
    f.pris = { affar: 0.3 }; // affären billigast
    const billig = SIM.kopval(s, rik, 'mat');
    f.pris = { affar: 1.5 };
    // framme på marknaden: bytet
    const m0 = SIM.FOOD.reduce((a, k) => a + SIM.ownsAmount(s, rik, k), 0), st0 = s.stat?.kopMarknad ?? 0;
    rik.x = sal.x + 1; rik.y = sal.y;
    if (oppen?.k) SIM.iHelaForradet(() => SIM.bytHosKlar(s, rik, { act: 'bytHos', phase: 'do', tx: rik.x, ty: rik.y, until: s.now, carry: 0, why: '', ref: oppen.granne, tool: oppen.k } as never));
    const m1 = SIM.FOOD.reduce((a, k) => a + SIM.ownsAmount(s, rik, k), 0);
    return [
      [`säljaren står längre bort än man går till en granne (${langt.toFixed(0)} rutor mot ${SIM.KOPBUFFERT.langd}) och på marknaden när den är öppen (${pa})`, langt > SIM.KOPBUFFERT.langd && pa],
      [`marknaden stängd och affären dyr: köpet i affären (${stangd?.kund ? 'affären' : stangd?.granne !== undefined ? 'granne' : 'inget'}, ${stangd?.faktor.toFixed(2)})`, !!stangd?.kund],
      [`marknaden öppen med mat billigare än affären: köpet på marknaden hos säljaren (${oppen?.marknad ? 'marknaden' : oppen?.kund ? 'affären' : 'inget'}, ${oppen?.faktor.toFixed(2)} mot affärens ${stangd?.faktor.toFixed(2)})`, !!oppen?.marknad && oppen.granne === sal.id && !oppen.kund && oppen.faktor > (stangd?.faktor ?? 0)],
      [`affären billigast: köpet i affären också när marknaden är öppen (${billig?.kund ? 'affären' : billig?.marknad ? 'marknaden' : 'inget'})`, !!billig?.kund],
      [`framme på marknaden byter hen till sig maten (${m0} → ${m1}, köp på marknaden ${(s.stat?.kopMarknad ?? 0) - st0})`, m1 > m0 && (s.stat?.kopMarknad ?? 0) > st0],
    ] as [string, boolean][];
  },
};

// steg 16.3.305: nattlogiets bäddar och serveringens bordsplatser har inget tak; de följer gästerna och kunderna, och rummet sätter gränsen
SCENARIER.baddtak = {
  text: 'Steg 16.3.305: bäddar och bord utan tak. Ett nattlogi med många gäster ställer in en bädd till varje gång alla bäddar är upptagna av sovande gäster, och vill ingen när en bädd är ledig, tills rummet är fullt: fler än 4 bäddar när rummet räcker. En servering med många kunder vill ha fler än 6 bordsplatser, och borden ställs där så länge rummet räcker',
  kor: () => {
    // nattlogiet: rummet utan bord, så att bäddarna får plats
    const { s, f } = foretagBy(['nattlogi']), rutor = (q: SIM.State, x: SIM.Foretag) => new Set(SIM.foretagRum(q, x).flatMap(z => z.tiles)), W = SIM.W; // (rummen räknas om när en station ställs dit; W efter att byn laddats)
    for (const q of SIM.living(s)) (q.tek ??= {}).halmbadd = 1;
    const r0 = rutor(s, f); s.stationer = s.stationer!.filter(t => !(SIM.stationDef(t.k)?.platser && r0.has(t.y * W + t.x))); SIM.touch(s); SIM.changed(s);
    const k = SIM.klanerOf(s).find(q => q.rad !== undefined)!;
    const iLogi = () => SIM.stationerOf(s).filter(t => !!SIM.stationDef(t.k)?.sover && rutor(s, f).has(t.y * W + t.x));
    let ledigUtanBrist = true, utanforRummet = 0;
    for (let i = 0; i < 30; i++) {
      const rum = SIM.foretagBord.baddRum(s);
      if (!rum) break;
      const at = SIM.iRummet(s, 'halmbadd', rum);
      if (!at) break;
      if (!rutor(s, f).has(Math.floor(at.y) * W + Math.floor(at.x))) utanforRummet++;
      const t = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'halmbadd', kvar: 0, ...at } as unknown as SIM.Station;
      s.stationer!.push(t); SIM.touch(s); SIM.changed(s);
      // bädden är ledig: då vill logiet ingen till
      if (SIM.foretagBord.baddRum(s) || SIM.foretagBord.baddBrist(s) > 0) ledigUtanBrist = false;
      // en gäst lägger sig i den
      const g = SIM.nyForetagsgast(s, f, k, 'rik')!;
      g.gast!.gor = 'sover'; g.gast!.vx = t.x + 0.5; g.gast!.vy = t.y + 0.5;
    }
    const baddar = iLogi().length, full = !SIM.iRummet(s, 'halmbadd', SIM.foretagRum(s, f)[0]), brist = SIM.foretagBord.baddBrist(s);
    // serveringen: många kunder
    const b2 = foretagBy(['servering']), s2 = b2.s, f2 = b2.f;
    (f2.salt ??= {}).servering = 100;
    const folk = SIM.foretagBord.rum(s2).find(q => q.r.hus === f2.hus)?.folk ?? 0;
    const platserI = () => SIM.bordenOf(s2).filter(t => rutor(s2, f2).has(t.y * W + t.x)).reduce((a, t) => a + SIM.platserAv(t.k), 0);
    const platser0 = platserI();
    // borden ställs där de gör mest nytta (bordVal), i byns hus och i serveringen, tills inget bord fyller fler platser
    for (let i = 0; i < 80; i++) {
      const v = SIM.bordVal(s2, 'bord');
      if (!v) break;
      const at = v.r ? SIM.siteInne(s2, 'bord', v.r) : SIM.stationSite(s2, 'bord');
      if (!at) break;
      s2.stationer!.push({ id: s2.nextStation = (s2.nextStation ?? 0) + 1, k: 'bord', kvar: 0, ...at } as unknown as SIM.Station); SIM.touch(s2); SIM.changed(s2);
    }
    const platser = platserI(), rumFullt = !SIM.siteInne(s2, 'bord', SIM.foretagRum(s2, f2)[0]);
    return [
      [`nattlogiet ställer in fler än 4 bäddar när gästerna fyller dem (${baddar} bäddar i rummet, ${utanforRummet} utanför)`, baddar > 4 && utanforRummet === 0],
      [`en ledig bädd ger ingen brist på fler (${ledigUtanBrist})`, ledigUtanBrist],
      [`när rummet är fullt vill logiet ingen bädd till (fullt: ${full}, bristen ${brist.toFixed(3)})`, full && brist === 0 && !SIM.foretagBord.baddRum(s)],
      [`serveringen med många kunder vill ha fler än 6 platser (${folk})`, folk > 6],
      [`borden ställs i serveringens rum tills det räcker eller är fullt (${platser0} → ${platser} platser, fullt: ${rumFullt})`, platser > 6 && (platser >= folk || rumFullt)],
    ] as [string, boolean][];
  },
};

SCENARIER.varldbesked = {
  text: 'Steg 16.3.306: världsbyns kyrka väljer besked. I en by i världen med en tro väger staten (ledarens egenskaper) och kyrkan (mittersta egenskaper och trons vikter) var för sig vad byn skickar, med samma funktion som huvudbyns stat och kyrka (beskedTon), och det högsta blir byns besked (BUDGIVARE och beskedVal i byhandling.ts). En världsby med en krigisk tro skickar oftare ovänliga besked än en fridfull, och kyrkan sänder ovänliga besked också när ledaren är fridsam. Kyrkans poäng väger tron tyngre: med samma krigiska tro i byn skickar kyrkan fler ovänliga besked till en granne med annan tro och fler vänliga till en granne med samma tro',
  kor: () => {
    const rels = [-95, -80, -65, -50, -35, -20, -5, 10];
    type Utfall = { ovan: number; van: number; kyrkan: number; staten: number };
    const lagg = (u: Utfall, b: { av: SIM.Budgivare; ton: SIM.BeskedTon }) => { if (b.ton === 'ovanligt') u.ovan++; else u.van++; if (b.av === 'kyrkan') u.kyrkan++; else u.staten++; };
    const byar = (s: SIM.State) => s.varld!.rader!.filter(x => SIM.lever(s.varld!, x) && x.nr !== s.varld!.huvud && SIM.BYSORTER[x.sort].ledare);
    const satTro = (x: SIM.VarldRad, krig: number | undefined) => { if (krig === undefined) delete x.tro; else x.tro = { namn: 'Provtron', andel: 80, krig }; };
    // byarnas eget val (byVal, alla handlingar mot alla grannar) vid olika relationer till grannarna
    const val = (krig: number | undefined) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!, u: Utfall = { ovan: 0, van: 0, kyrkan: 0, staten: 0 };
      for (const x of byar(s)) {
        satTro(x, krig);
        for (const [i, rel] of rels.entries()) {
          for (const g of SIM.radGrannar(vl, x)) { (vl.rel ??= {})[`${x.nr}>${g.nr}`] = rel; delete vl.ovanligt?.[`${x.nr}>${g.nr}`]; }
          const v = SIM.byVal(s, vl, x, 5 + i);
          if (v?.id === 'besked') lagg(u, SIM.beskedVal(v.c));
        }
      }
      return u;
    };
    // beskedet för sig, med en fridsam ledare (låg aggression, hög karisma): kyrkan räknar med mittersta egenskaper
    const fridsam = (krig: number | undefined) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!, u: Utfall = { ovan: 0, van: 0, kyrkan: 0, staten: 0 };
      const led = Object.fromEntries(SIM.STATS.map(k => [k, k === 'aggression' ? 1 : k === 'karisma' ? 20 : 10.5])) as Record<SIM.Stat, number>;
      for (const x of byar(s)) {
        satTro(x, krig);
        for (const g of SIM.radGrannar(vl, x)) for (const rel of rels) {
          delete vl.ovanligt?.[`${x.nr}>${g.nr}`];
          const c = { ...SIM.byCtx(s, vl, x, g), rel, led };
          if (SIM.BYHANDLINGAR.besked.poang(c) > 0) lagg(u, SIM.beskedVal(c));
        }
      }
      return u;
    };
    // kyrkans besked mot en granne med samma tro och mot en med annan tro, med samma krigiska tro i byn och samma relationer
    const motTro = (annan: boolean) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!, u: Utfall = { ovan: 0, van: 0, kyrkan: 0, staten: 0 };
      for (const x of byar(s)) {
        satTro(x, 90);
        for (const g of SIM.radGrannar(vl, x)) {
          const forr = g.tro;
          g.tro = { namn: annan ? 'Andra tron' : 'Provtron', andel: 80, krig: 50 };
          for (const rel of rels) {
            delete vl.ovanligt?.[`${x.nr}>${g.nr}`];
            const c = { ...SIM.byCtx(s, vl, x, g), rel };
            if (SIM.BYHANDLINGAR.besked.poang(c) <= 0) continue;
            const b = SIM.beskedVal(c);
            if (b.av === 'kyrkan') lagg(u, b);
          }
          if (forr) g.tro = forr; else delete g.tro;
        }
      }
      return u;
    };
    const krigisk = val(90), fridfull = val(10), utan = val(undefined);
    const kyrkSamma = motTro(false), kyrkAnnan = motTro(true);
    const fridsamKrigisk = fridsam(90), fridsamUtan = fridsam(undefined);
    const andel = (u: Utfall) => u.ovan / Math.max(1, u.ovan + u.van);
    const t = (u: Utfall) => `${u.ovan} ovänliga och ${u.van} vänliga, ${u.kyrkan} av kyrkan och ${u.staten} av staten`;
    return [
      [`en världsby med en krigisk tro skickar oftare ovänliga besked än en fridfull (krigisk: ${t(krigisk)}; fridfull: ${t(fridfull)})`, krigisk.ovan > fridfull.ovan && andel(krigisk) > andel(fridfull)],
      [`kyrkan väljer en del av världsbyarnas besked när byn har en tro (krigisk tro: ${krigisk.kyrkan}, fridfull tro: ${fridfull.kyrkan})`, krigisk.kyrkan + fridfull.kyrkan > 0],
      [`en by utan tro har ingen kyrka som sänder besked (${t(utan)})`, utan.kyrkan === 0],
      [`med en fridsam ledare sänder kyrkan i en by med krigisk tro ovänliga besked (${t(fridsamKrigisk)}), och byn utan tro färre (${t(fridsamUtan)})`, fridsamKrigisk.ovan > fridsamUtan.ovan && fridsamKrigisk.kyrkan > 0],
      [`kyrkan i en by med krigisk tro skickar fler ovänliga besked till en granne med annan tro (${t(kyrkAnnan)}) än till en med samma tro (${t(kyrkSamma)}), och fler vänliga till den med samma tro`, kyrkAnnan.ovan > kyrkSamma.ovan && kyrkSamma.van > kyrkAnnan.van],
      ['huvudbyns stat och kyrka står i samma register (BUDGIVARE) med sina personer, och beskedet räknas med samma funktion (huvudBudVal)', typeof SIM.BUDGIVARE.kyrkan.huvud === 'function' && typeof SIM.BUDGIVARE.staten.huvud === 'function'],
    ];
  },
};

SCENARIER.tidvakt = {
  text: 'Steg 16.3.309: vakten för arbetstiderna (forLangtArbete i tider.ts) mäter en vanlig vuxens tid, receptets tid med redskap och station men utan personens takt (personTakt), mot slaget utan marginal. Den som är långsammare än en vanlig vuxen tar längre tid utan att vakten larmar, och ett recept som är för långt för sitt slag larmar',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s);
    setItems(s, { flinta: 6, grenar: 6 });
    const [p, q] = vuxna(s), sk = SIM.kunnaSkill('yxa');
    for (const r of [p!, q!]) r.tek = { ...r.tek, yxa: 1 };
    p!.skill[sk] = SIM.KUNTAL.mitt; // en vanlig vuxen
    q!.skill[sk] = 0; q!.rest = 0.1; // ovan och trött: långsammare än en vanlig vuxen
    const borja = (r: SIM.Person) => { const t = (r.task = { act: 'yxa', phase: 'do', tx: r.x, ty: r.y, until: s.now, carry: 0 } as SIM.Task); SIM.startWork(s, r, t); const min = (t.until - s.now) / SIM.MIN; return { t, min, larm: SIM.forLangtArbete(t, s.now, 0, SIM.personTakt(s, r, t)) }; };
    const max = SIM.TIDSLAG[SIM.tidSlagAv('yxa') as SIM.TidSlag].max;
    const vanlig = borja(p!); p!.task = undefined;
    const langsam = borja(q!); q!.task = undefined;
    const utanTakt = SIM.forLangtArbete(langsam.t, s.now);
    // ett recept som är för långt för sitt slag: yxan tar en stund längre än en stor sak får ta
    const fore = SIM.RECEPT.yxa.min!; let lang: ReturnType<typeof borja>;
    for (const t of SIM.tingOf(s).filter(x => x.halv)) s.ting = SIM.tingOf(s).filter(x => x !== t); // börja om, så att det nya receptet gäller
    try { SIM.RECEPT.yxa.min = max + 2; lang = borja(p!); p!.task = undefined; } finally { SIM.RECEPT.yxa.min = fore; }
    return [
      [`en vanlig vuxen gör en yxa på ${vanlig.min.toFixed(2)} minuter, receptets tid, och vakten larmar inte (slaget högst ${max})`, Math.abs(vanlig.min - fore) < 1e-6 && !vanlig.larm],
      [`den ovane och trötte tar längre tid än slaget (${langsam.min.toFixed(2)} minuter, takten ${SIM.personTakt(s, q!, langsam.t).toFixed(2)})`, langsam.min > max + 0.1],
      [`och vakten larmar inte för hen (${langsam.larm ?? 'inget larm'}), men hade larmat utan att räkna bort takten (${utanTakt ?? 'inget larm'})`, !langsam.larm && !!utanTakt],
      [`ett recept på ${max + 2} minuter för en stor sak larmar för en vanlig vuxen (${lang!.larm ?? 'inget larm'})`, Math.abs(lang!.min - (max + 2)) < 1e-6 && !!lang!.larm],
      ['ingen marginal: vakten jämför med slagets längsta tid', SIM.forLangtArbete({ act: 'yxa', until: s.now + (max + 0.01) * SIM.MIN }, s.now) !== undefined && SIM.forLangtArbete({ act: 'yxa', until: s.now + max * SIM.MIN }, s.now) === undefined],
    ];
  },
};

SCENARIER.fardfart = {
  text: 'Steg 16.3.310: färdens fart är sällskapets. En färd från en by i världen räknar farten med samma funktioner som huvudbyns sällskap (resFart i resa.ts, fardFart i fardresa.ts): den långsammaste av dem som går, packdjuret och vagnen, gånger lastens, snöns och orkens fart. I en flyttfärd går barn och gamla, så den kommer fram senare än en handelsfärd med lika många samma väg; en färd med vagn på väg bär lasten på vagnen och går fortare än en som bär samma last till fots',
  kor: () => {
    const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!;
    // en by i världen med barn (BYSORTER) och den närmaste grannbyn i världen minst ett dygn bort dit en vagn kommer fram
    const v0 = SIM.varldMark(s0)!, rutaAv = (r: SIM.VarldRad) => { const p = SIM.byPlats(vl0, r.nr)!; return p.y * v0.w + p.x; };
    // vagnens väg är lika lång som gångens, så att det bara är farten som skiljer
    const vagnKan = (r: SIM.VarldRad, g: SIM.VarldRad) => { const d = (fs: 'fots' | 'vagn') => SIM.vagDygn(s0, rutaAv(r), rutaAv(g), fs)?.dygn; return d('vagn') !== undefined && Math.abs(d('vagn')! - d('fots')!) < 0.01; };
    const rader = vl0.rader!.filter(q => q.nr !== vl0.huvud && SIM.lever(vl0, q) && SIM.BYSORTER[q.sort].barn);
    const par = rader.flatMap(r => SIM.radGrannar(vl0, r).filter(g => g.nr !== vl0.huvud && SIM.lever(vl0, g)).map(g => ({ r, g, d: SIM.byPlats(vl0, r.nr)?.grannar?.find(x => x.nr === SIM.byPlats(vl0, g.nr)?.nr)?.dygn ?? Infinity }))).filter(x => x.d >= 1 && isFinite(x.d) && vagnKan(x.r, x.g)).sort((a, b) => a.d - b.d)[0]!;
    // färderna ger sig av samtidigt i dagsljuset och går utan vägens händelser tills alla är framme
    const ga = (gor: (s: SIM.State, vl: SIM.Varlden) => SIM.RadFard[]) => {
      const s = SIM.cloneState(s0), vl = s.varld!;
      s.now = Math.floor(s0.now / SIM.DAY) * SIM.DAY + SIM.DAY + 7 * SIM.HOUR; SIM.varldTill(s, s.now);
      const fs = gor(s, vl), t0 = s.now, fram = new Map<SIM.RadFard, number>(), fart = fs.map(f => SIM.fardFart(s, vl, f));
      utanHandelser(() => {
        for (let m = 0; m < 30 * 24 * 6 && fram.size < fs.length; m++) {
          s.now += 10 * SIM.MIN; SIM.varldTill(s, s.now);
          for (const f of fs) if (!fram.has(f) && f.gar !== 'ut') fram.set(f, s.now);
        }
      });
      return fs.map((f, i) => ({ fart: fart[i]!, dygn: fram.has(f) ? (fram.get(f)! - t0) / SIM.DAY : Infinity }));
    };
    let utan = 0; // färder som inte fick någon väg
    const ny = (s: SIM.State, vl: SIM.Varlden, f: SIM.RadFard) => { (vl.farder ??= []).push(f); SIM.packaFard(s, vl, f); if (!SIM.gaUt(s, vl, f, f.fran, f.till, 'ut')) utan++; return f; };
    // en flyttfärd med tre ur byn (barn och gamla) och en handelsfärd med tre, samma väg
    const [flytt, handel] = ga((s, vl) => {
      SIM.skickaFlytt(s, vl, par.r.nr, par.g.nr, 3, s.now, par.d, undefined, SIM.flyttGang(par.r));
      const f = vl.farder![vl.farder!.length - 1]!;
      return [f, ny(s, vl, { id: 99801, fran: par.r.nr, till: par.g.nr, g: 'mat', n: 0, t0: s.now, t1: s.now + par.d * SIM.DAY, folk: ['A', 'B', 'C'] })];
    });
    // två färder med två som går och samma tunga last (fyra virke): den ena bär den själv, den andra har den på en vagn med en häst;
    // hela världen är väg, så att vagnen går i full fart på sitt underlag
    const last = (vagn: boolean): SIM.HandlarLast => ({ varor: [{ k: 'virke', n: 4 }], silver: 0, sort: 'vandrande', ...vagn ? { djur: 'hast' as const, vagnar: 1 } : {} });
    const [fots, vagn] = ga((s, vl) => {
      const v = SIM.varldMark(s)!;
      vl.leder = {}; for (let i = 0; i < v.w * v.h; i++) vl.leder[i] = [1e9, s.now, SIM.LED_IDS.indexOf('vag')];
      vl.ledVer = (vl.ledVer ?? 0) + 1;
      return [false, true].map((x, i) => ny(s, vl, { id: 99811 + i, fran: par.r.nr, till: par.g.nr, g: 'mat', n: 0, t0: s.now, t1: s.now + par.d * SIM.DAY, folk: ['A', 'B'], last: last(x) }));
    });
    // två handelsfärder med tre som går samma väg: den ena bär lite sten (en enhet), den andra mycket (tvåhundra), i varugruppen
    // (f.g, f.n) och utan packdjur; lasten väger som gruppens saker (gruppKg)
    const [lite, mycket] = ga((s, vl) => [1, 200].map((n, i) => ny(s, vl, { id: 99821 + i, fran: par.r.nr, till: par.g.nr, g: 'sten', n, t0: s.now, t1: s.now + par.d * SIM.DAY, folk: ['A', 'B', 'C'] })));
    // prognosen (fardRisk) för en färd ur byn med barn och gamla mot en med vuxna, till samma mål: farten den väntas gå i och
    // timmarna på vägen (vattenLangsVagen), och andelen som väntas dö
    const prognos = (gang: number) => {
      const s = SIM.cloneState(s0), vl = s.varld!, mal = SIM.byPlats(vl, par.g.nr)!, r = SIM.radNr(vl, par.r.nr)!;
      let o: Parameters<NonNullable<typeof SIM.FARDMATT.risk>>[1] | undefined;
      SIM.FARDMATT.risk = (_s, x) => { o = x; };
      try { const { dod } = SIM.fardRisk(s, vl, r, mal, 1, { hem: false, mat: false, gang }); return { dod, fart: o?.fart ?? 0, dygn: o ? SIM.vattenLangsVagen(s, { ...o, forlust: 0, matForlust: 0 }).tim / 24 : 0 }; } finally { SIM.FARDMATT.risk = undefined; }
    };
    const pBarn = prognos(SIM.flyttGang(par.r)), pVuxen = prognos(1);
    const d = (x: { fart: number; dygn: number }) => `fart ${x.fart.toFixed(2)}, framme efter ${x.dygn.toFixed(2)} dygn`;
    const pd = (x: { fart: number; dygn: number; dod: number }) => `fart ${x.fart.toFixed(2)}, ${x.dygn.toFixed(2)} dygn, väntas dö ${(x.dod * 100).toFixed(1)} %`;
    return [
      [`handelsfärden med mycket sten bromsas av lasten (${d(mycket!)}), den med lite inte (${d(lite!)})`, mycket!.fart < lite!.fart - 0.05],
      ['handelsfärden med mycket last kommer fram senare än den med lite samma väg', mycket!.dygn > lite!.dygn + 1 / 24 && isFinite(mycket!.dygn)],
      [`prognosen för en flyttfärd ur byn med barn och gamla (${pd(pBarn)}) räknar fler dygn på vägen än för vuxna samma väg (${pd(pVuxen)})`, pBarn.fart < pVuxen.fart - 0.05 && pBarn.dygn > pVuxen.dygn + 1 / 24 && pBarn.dod >= pVuxen.dod],
      [`flyttfärden går i barnens och de gamlas fart (${d(flytt!)}), handelsfärden i en frisk vuxens (${d(handel!)})`, Math.abs(flytt!.fart - Math.min(SIM.RESA.fartBarn, SIM.RESA.fartGammal) * handel!.fart) < 0.05],
      ['flyttfärden kommer fram senare än handelsfärden samma väg', flytt!.dygn > handel!.dygn + 1 / 24 && isFinite(flytt!.dygn)],
      [`färden till fots bromsas av lasten (${d(fots!)}), färden med vagn på väg inte (${d(vagn!)})`, fots!.fart < 1 - 1e-6 && vagn!.fart > fots!.fart + 0.05],
      ['färden med vagn på väg kommer fram före den till fots', vagn!.dygn < fots!.dygn - 1 / 24 && isFinite(fots!.dygn)],
      [`alla färder gick längs en väg (${utan} utan)`, utan === 0],
    ];
  },
};

SCENARIER.fardmat = {
  text: 'Steg 16.3.311: färden letar mat. En färd från en by i världen letar mat en vald del av dagen som huvudbyns sällskap (fardLetaVal i fardresa.ts väger med samma poäng som letaVal, letaValAv i resa.ts), och den del av dagen den letar går den i halv fart. Färder med en som går och en portion mat ger sig av samtidigt en varm höstdag längs en väg genom skog, och jämförs med samma färd där marken inte ger någon mat att leta efter (VARLDMARK.leta 0). På en väg som båda klarar kommer den som letar fram senare; på en väg så lång att den som inte letar svälter ihjäl kommer den som letar fram med sitt folk vid liv',
  lang: true,
  kor: () => {
    const s0 = SIM.cloneState(testBy(3)), vl0 = s0.varld!;
    s0.now = Math.floor(s0.now / SIM.DAY) * SIM.DAY + SIM.DAY + 7 * SIM.HOUR; s0.kal = SIM.nyKalender(s0.now - SIM.HOUR, 3); // hösten, då marken ger mest
    // det varmaste dygnet den veckan (under RESA.fyndVarm grader hittar de nästan inget)
    const kall = (d: number) => Math.min(...[0, 2, 4, 6, 8, 10].map(h => SIM.temperature(s0, s0.now + d * SIM.DAY + h * SIM.HOUR)));
    s0.now += [0, 1, 2, 3, 4, 5].sort((a, b) => kall(b) - kall(a))[0]! * SIM.DAY; SIM.varldTill(s0, s0.now);
    // par av byar i världen, dygnen i gång dit (vagDygn) och takten den som letar hittar i längs vägen (letaTaktVid), i snitt över rutorna
    const v0 = SIM.varldMark(s0)!, rutaAv = (r: SIM.VarldRad) => { const p = SIM.byPlats(vl0, r.nr)!; return p.y * v0.w + p.x; };
    const byar = vl0.rader!.filter(q => q.nr !== vl0.huvud && SIM.lever(vl0, q) && SIM.BYSORTER[q.sort].folk && SIM.byPlats(vl0, q.nr));
    const takt = (rutor: readonly number[]) => rutor.reduce((a, i) => a + SIM.letaDagAv(s0.now, u => SIM.letaTaktVid(s0, i, 1, 10, u)), 0) / Math.max(1, rutor.length);
    // vägar genom skog (nära full takt), kortast först
    const par = byar.flatMap(r => byar.filter(g => g !== r).map(g => { const vd = SIM.vagDygn(s0, rutaAv(r), rutaAv(g), 'fots', s0.now); return { r, g, d: vd?.dygn ?? Infinity, takt: vd ? takt(vd.rutor) : 0 }; }))
      .filter(x => isFinite(x.d) && x.d >= 1 && x.takt >= 0.9 * SIM.RESA.letaPerTim * SIM.RESA.letaTid[3]!).sort((a, b) => a.d - b.d);
    // en färd med en som går och en portion torkat kött ur by r till g; letar: marken ger mat (annars VARLDMARK.leta 0 överallt)
    const ga = (p: typeof par[number], letar: boolean) => {
      const s = SIM.cloneState(s0), vl = s.varld!, marker = Object.values(SIM.VARLDMARK) as { leta: number }[], fore = marker.map(m => m.leta);
      const f: SIM.RadFard = { id: 99831, fran: p.r.nr, till: p.g.nr, g: 'prydnad', n: 100, t0: s.now, t1: s.now + p.d * SIM.DAY, folk: ['A'] }; // lasten är värd att gå vidare för
      vl.farder = [f]; SIM.packaFard(s, vl, f); // bara den här färden går, så att räkningen är dess egen
      if (!f.pack) return undefined;
      for (const k of SIM.FOOD) delete f.pack[k];
      f.pack.torrkott = 1;
      const stat0 = { ...s.stat }, vag = SIM.gaUt(s, vl, f, f.fran, f.till, 'ut'), t0 = s.now;
      let fram: number | undefined, dog: number | undefined, leta = 0;
      if (!letar) for (const m of marker) m.leta = 0;
      try {
        utanHandelser(() => {
          for (let m = 0; m < 10 * 24 * 6 && fram === undefined && dog === undefined; m++) {
            s.now += 10 * SIM.MIN; SIM.varldTill(s, s.now);
            leta = Math.max(leta, f.leta ?? 0);
            if (!vl.farder!.includes(f) || SIM.fardAntal(f, SIM.BYHANDLING.barare) <= 0) dog = s.now;
            else if (f.gar !== 'ut') fram = s.now;
          }
        });
      } finally { marker.forEach((m, i) => { m.leta = fore[i]!; }); }
      const nu = (k: string) => (s.stat?.[k] ?? 0) - (stat0[k] ?? 0);
      return { vag, framme: fram !== undefined && f.vg?.ruta === rutaAv(p.g), dygn: ((fram ?? dog ?? s.now) - t0) / SIM.DAY, levande: fram !== undefined ? SIM.fardAntal(f, SIM.BYHANDLING.barare) : 0, leta, hittat: nu('fard letade fram') };
    };
    // den kortaste vägen som färden utan letande klarar, och den kortaste den svälter ihjäl på
    let kort: { p: typeof par[number]; utan: NonNullable<ReturnType<typeof ga>> } | undefined, lang: typeof kort;
    for (const p of par) {
      if (kort && lang) break;
      if (kort && p.d < kort.p.d + 0.3) continue; // längre vägar först när den korta är funnen
      const utan = ga(p, false);
      if (!utan?.vag) continue;
      if (!kort && utan.framme && utan.levande > 0) kort = { p, utan };
      else if (kort && !lang && utan.levande === 0) lang = { p, utan };
    }
    const med = (x: typeof kort) => x && ga(x.p, true);
    const mk = med(kort), ml = med(lang);
    const d = (x: ReturnType<typeof ga>) => x ? `${x.framme ? 'framme' : x.levande ? 'vände' : 'dog'} efter ${x.dygn.toFixed(2)} dygn, ${x.levande} vid liv, letade ${x.leta} av dagen och fann ${x.hittat} portioner` : 'ingen';
    return [
      [`en väg som färden utan letande klarar (${kort ? kort.p.d.toFixed(2) : '–'} dygn i gång) och en där den svälter ihjäl (${lang ? lang.p.d.toFixed(2) : '–'})`, !!kort && !!lang],
      [`på den korta vägen letar färden en del av dagen och finner mat (${d(mk)})`, !!mk && mk.leta > 0 && mk.hittat > 0],
      [`och kommer fram senare än den som inte letar (${d(kort?.utan)})`, !!mk && !!kort && mk.framme && mk.dygn > kort.utan.dygn + 1 / 24],
      [`på den långa vägen svälter den som inte letar ihjäl (${d(lang?.utan)}), medan den som letar kommer fram med fler vid liv (${d(ml)})`, !!ml && !!lang && ml.framme && ml.levande > lang.utan.levande],
      [`den som letar kommer fram senare än den andra dog (${ml?.dygn.toFixed(2)} mot ${lang?.utan.dygn.toFixed(2)} dygn)`, !!ml && !!lang && ml.dygn > lang.utan.dygn],
    ];
  },
};

SCENARIER.strakgang = {
  text: 'Steg 16.3.312: stråken där folk går. Sökningen för gångstråken (strak.ts) är den billigaste vägen, och en ruta kostar som i vägsökningen (VAG.stigBas + VAG.stigTacke * marktäcket): trampad mark är billigare än orörd, och i mellanrummen mellan husen (intill ett hus) kostar marken som bar jord. I en by där allt runt husen är högt gräs går ett stråk rakt över fältet; trampar folk en stig bredvid ligger stråket på stigen i stället. Det blir inte fler stråk, och en större del av dem ligger intill husen',
  kor: () => {
    const s0 = SIM.cloneState(testBy(3, b => SIM.straken(b).vagar.some(v => v.rutor.length >= 10))), W = SIM.W; // kartans bredd när byn är laddad
    // en kopia av byn där all mark i stråkens sökruta är högt gräs, och sedan ändrar(g) på marken
    const med = (andra?: (cover: Float32Array) => void) => {
      const c = SIM.cloneState(s0), g = SIM.groundOf(c), st0 = SIM.straken(s0);
      for (let y = st0.y0; y <= st0.y1; y++) for (let x = st0.x0; x <= st0.x1; x++) g.cover[y * W + x] = 1;
      andra?.(g.cover);
      return SIM.straken(c);
    };
    const fore = med(), sok = fore.sok!;
    // en väg över fältet, och en stig bredvid den: den kortaste vägen (fyra grannar, på rutor stråken kan gå) från samma dörr till
    // samma mål som inte går genom vägens rutor emellan. Upptrampad kostar stigen klart mindre än vägen i högt gräs
    const runt = (v: SIM.Straken['vagar'][number]) => {
      const mal = v.rutor[v.rutor.length - 1]!, inne = new Set(v.rutor.slice(1, -1)), fran = new Map<number, number>([[v.dorr, -1]]), ko = [v.dorr];
      for (let k = 0; k < ko.length && !fran.has(mal); k++) {
        const i = ko[k]!, x = i % W, y = Math.floor(i / W);
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
          const nx = x + dx, ny = y + dy, j = ny * W + nx;
          if (nx < sok.x0 || ny < sok.y0 || nx > sok.x1 || ny > sok.y1 || fran.has(j) || inne.has(j) || !sok.gang[j] && j !== mal) continue;
          fran.set(j, i); ko.push(j);
        }
      }
      if (!fran.has(mal)) return undefined;
      const rutor: number[] = [];
      for (let i = mal; i >= 0; i = fran.get(i)!) rutor.push(i);
      return rutor.reverse();
    };
    // vad vägen kostar i högt gräs (sökningens kost per ruta, intill husen som bar jord), och stigen när den är bar jord
    const kost = (r: number[]) => r.slice(1).reduce((a, i) => a + sok.kost[i]!, 0);
    const kandidat = fore.vagar.filter(v => v.rutor.length >= 8).map(v => ({ v, stig: runt(v) }))
      .find(x => x.stig && (x.stig.length - 1) * SIM.VAG.stigBas < 0.7 * kost(x.v.rutor));
    const v = kandidat?.v, stig = kandidat?.stig ?? [], paStig = new Set(stig);
    // folk har trampat stigen till bar jord
    const efter = med(cover => { for (const i of stig) cover[i] = 0; });
    const ny = v && efter.vagar.find(q => q.dorr === v.dorr && q.mal === v.mal);
    // rutorna på den gamla vägen som ligger i högt gräs, över fältet
    const falt = new Set(v ? v.rutor.slice(1, -1).filter(i => sok.kost[i]! > SIM.VAG.stigBas + 1e-6) : []), overFalt = (r: number[]) => r.filter(i => falt.has(i)).length;
    const andelPa = (r: number[]) => r.length > 2 ? r.slice(1, -1).filter(i => paStig.has(i)).length / (r.length - 2) : 0;
    // mellanrummen: samma by i högt gräs, jämförd med samma by där all mark är bar jord och kostar lika
    const intill = (st: SIM.Straken) => { const g = SIM.gridOf(s0); return [...new Set(st.vagar.flatMap(q => q.rutor))].filter(i => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => { const b = g.at.get(i + dy * W + dx); return !!b && b.hus !== undefined && !SIM.MATERIAL[b.m].vag; }))).length; };
    // där all mark är bar jord kostar varje ruta lika mycket, också intill husen, och stråken blir de kortaste vägarna
    const st0 = SIM.straken(s0), lika = med(cover => { for (let y = st0.y0; y <= st0.y1; y++) for (let x = st0.x0; x <= st0.x1; x++) cover[y * W + x] = 0; });
    const rutor = (st: SIM.Straken) => st.ruta.reduce((a, x) => a + (x ? 1 : 0), 0);
    return [
      [`ett stråk över fältet (${v ? `${v.mal}, ${v.rutor.length} rutor` : 'inget'}) och en stig runt det (${stig.length} rutor)`, !!v && stig.length > 0],
      [`i högt gräs går stråket rakt över fältet, inte på stigen (${v ? (andelPa(v.rutor) * 100).toFixed(0) : '–'} % på stigen)`, !!v && andelPa(v.rutor) === 0],
      [`när stigen är upptrampad ligger stråket på den (${ny ? (andelPa(ny.rutor) * 100).toFixed(0) : '–'} % på stigen, ${ny?.rutor.length ?? '–'} rutor)`, !!ny && andelPa(ny.rutor) >= 0.75],
      [`och inte över fältet (${ny ? overFalt(ny.rutor) : '–'} av den gamla vägens ${falt.size} rutor i högt gräs)`, !!ny && falt.size > 0 && overFalt(ny.rutor) === 0],
      [`det blir inte fler stråk (${fore.vagar.length} vägar före, ${efter.vagar.length} med stigen, ${lika.vagar.length} på bar jord)`, efter.vagar.length === fore.vagar.length && lika.vagar.length === fore.vagar.length],
      [`en större del av stråken ligger intill husen, i mellanrummen (${intill(fore)} rutor av ${rutor(fore)}), än när all mark är bar jord och kostar lika (${intill(lika)} av ${rutor(lika)})`, intill(fore) / rutor(fore) > intill(lika) / rutor(lika) + 0.05],
    ];
  },
};

SCENARIER.staketrecept = {
  text: 'Steg 16.3.313: staketet och fågelskrämman har sina recept i RECEPT (staket: 2 grenar och 3 minuter, fågelskrämman: 2 grenar och 2 hö och 10 minuter), och STAKET och skrammaHar i odling.ts läser receptet. Teknikerna kräver då sitt material: en by utan grenar har inte staketet öppet, en by med grenar har det, och en by utan hö har inte fågelskrämman öppen',
  kor: () => {
    const R = SIM.RECEPT, m = (id: string) => JSON.stringify(SIM.materialOf(SIM.TEK[id]!));
    // en by med så mycket i förrådet, där det inte heller växer något av det nära byn: ingen skog (grenarna) och inget högt gräs
    // (höet) på kartan, eftersom det som växer nära byn räknas som material byn har (harSak, NARA i fynd.ts)
    const by = (satt: Record<string, number>) => {
      const s = SIM.createState(7, START), g = SIM.groundOf(s);
      g.trees.fill(0); g.cover.fill(0);
      for (const [k, n] of Object.entries(satt)) SIM.setAmount(s, k, n);
      return s;
    };
    const utanGrenar = by({ grenar: 0 }), medGrenar = by({ grenar: 10 }), utanHo = by({ grenar: 10, torrgras: 0 }), medHo = by({ grenar: 10, torrgras: 10 });
    return [
      [`staketets recept är 2 grenar och 3 minuter (${JSON.stringify(R.staket.av)}, ${R.staket.min}), och STAKET läser det (${SIM.STAKET.grenar} grenar, ${SIM.STAKET.min} minuter)`, R.staket.av.grenar === 2 && R.staket.min === 3 && SIM.STAKET.grenar === R.staket.av.grenar && SIM.STAKET.min === R.staket.min],
      [`fågelskrämmans recept är 2 grenar och 2 hö och 10 minuter (${JSON.stringify(R.fagelskramma.av)}, ${R.fagelskramma.min}), och skrammaHar läser det (${JSON.stringify(SIM.skrammaHar)})`, R.fagelskramma.av.grenar === 2 && R.fagelskramma.av.torrgras === 2 && R.fagelskramma.min === 10 && SIM.skrammaHar === R.fagelskramma.av],
      [`tekniken Staket kräver grenar (${m('staket')})`, SIM.materialOf(SIM.TEK.staket!).some(g => g.includes('grenar'))],
      [`tekniken Fågelskrämma kräver grenar och hö (${m('fagelskramma')})`, ['grenar', 'torrgras'].every(k => SIM.materialOf(SIM.TEK.fagelskramma!).some(g => g.includes(k)))],
      [`en by utan grenar har inte staketet öppet (${SIM.hasMaterial(utanGrenar, SIM.TEK.staket!)}), en by med grenar har det (${SIM.hasMaterial(medGrenar, SIM.TEK.staket!)})`, !SIM.hasMaterial(utanGrenar, SIM.TEK.staket!) && SIM.hasMaterial(medGrenar, SIM.TEK.staket!)],
      [`en by med grenar men utan hö har inte fågelskrämman öppen (${SIM.hasMaterial(utanHo, SIM.TEK.fagelskramma!)}), en by med båda har det (${SIM.hasMaterial(medHo, SIM.TEK.fagelskramma!)})`, !SIM.hasMaterial(utanHo, SIM.TEK.fagelskramma!) && SIM.hasMaterial(medHo, SIM.TEK.fagelskramma!)],
    ];
  },
};

SCENARIER.stridval = {
  text: 'Steg 16.3.184: att väga striden. Före första slaget väger den som avgör om hen ska slåss: sin styrka mot motståndarens, hur många som är med på varje sida, sitt mod och det som står på spel. En svag person mot en stark drar sig undan och ropar på vänner, samma person med två vänner bredvid står kvar, och en lite svagare står kvar och slåss. Samma svaga person står kvar när hens barn står på spel, och stridens slag sätter det som står på spel (barnen, hemmet och förrådet). Samma svaga offer står kvar i rånet när det är hens förråd som tas, men drar sig undan i ett gräl där inget står på spel. I byn tar den som ropat rollen och handlingen hjälpare som vid ett larm och står bakom vännerna, vännerna som hör ropet går in i striden, och en vän som sover eller en som inte är vän kommer inte',
  kor: () => {
    type K = SIM.Uppstallning['kampar'][number];
    const m = (id: number, sida: 0 | 1, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen: 'kniv', klader: [], fart: 1, x: sida ? 12 : 9, y: 7, ...o });
    const slag = (st: SIM.Strid, id: number) => st.logg.some(r => r.a === id && (r.h === 'traff' || r.h === 'miss' || r.h === 'tog' || r.h === 'knuff'));
    const drog = (st: SIM.Strid, id: number) => st.logg.some(r => r.h === 'avstar' && r.a === id);
    // i 50 strider var: ensam mot en stark, med två vänner bredvid, och lite svagare
    let ensam = 0, hjalpare = 0, medVanner = 0, lite = 0, liteSlog = 0, barnDrog = 0, barnSlog = 0;
    for (let i = 0; i < 50; i++) {
      const a = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 24, h: 14, kampar: [m(1, 0, {}, { styrka: 4 }), m(2, 1, {}, { styrka: 16 })] }, i * 7919 + 3));
      if (drog(a, 1)) ensam++;
      if (a.kampar[0].hjalp && !slag(a, 1)) hjalpare++;
      // samma svaga person när hens barn står på spel (STRIDSPEL.barn)
      const d = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 24, h: 14, kampar: [m(1, 0, { spel: 'barn' }, { styrka: 4 }), m(2, 1, {}, { styrka: 16 })] }, i * 7919 + 3));
      if (drog(d, 1)) barnDrog++;
      if (slag(d, 1)) barnSlog++;
      const b = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 24, h: 14, kampar: [m(1, 0, {}, { styrka: 4 }), m(3, 0, { y: 5.5 }), m(4, 0, { y: 8.5 }), m(2, 1, {}, { styrka: 16 })] }, i * 7919 + 3));
      if (drog(b, 1)) medVanner++;
      const c = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 24, h: 14, kampar: [m(1, 0, {}, { styrka: 9 }), m(2, 1, {}, { styrka: 11 })] }, i * 7919 + 3));
      if (drog(c, 1)) lite++;
      if (slag(c, 1)) liteSlog++;
    }
    // i byn: en svag mot en stark efter ett gräl, två vänner nära, en vän som sover och en som inte är vän
    const s = SIM.createState(1, START); klockan(s, 10);
    const [p, q, v1, v2, sov, frammande] = Array.from({ length: 6 }, () => nyInvanare(s, 'm', 30));
    const e = SIM.eldPlats(s), stall = (x: SIM.Person, dx: number, dy: number) => Object.assign(x, SIM.freeNear(s, e.x + dx, e.y + dy));
    stall(p, 4, 0); stall(q, 5, 0); stall(v1, 1, -1); stall(v2, 1, 1); stall(sov, 0, 3); stall(frammande, 2, 2);
    Object.assign(p.pot, { styrka: 3, mod: 10 }); Object.assign(q.pot, { styrka: 18, mod: 10 });
    for (const v of [v1, v2]) Object.assign(v.pot, { styrka: 12, mod: 12 });
    for (const v of [v1, v2, sov]) SIM.getRel(s, p, v).op = 50;
    SIM.getRel(s, p, frammande).op = 0;
    for (const x of SIM.living(s)) x.task = undefined;
    sov.task = { act: 'sova', phase: 'do', tx: sov.x, ty: sov.y, until: s.now + 8 * HOUR, carry: 0 };
    const g = SIM.kartStridBorja(s, 'slagsmal', [[p], [q]], 'efter ett gräl');
    const kOf = (x: SIM.Person) => g.st.kampar.find(k => k.pid === x.id);
    let bakom = 0, varv = 0, hjalpAct = 0, hjalpSteg = 0;
    for (let i = 0; i < 4000 && !g.st.slut; i++) {
      s.now += SIM.STRID.tick * SIM.SEC; SIM.kartStridSteg(s, SIM.STRID.tick);
      const kp = kOf(p), kq = kOf(q), van = [v1, v2].map(kOf).filter((k): k is SIM.Kampe => !!k && k.lage === 'strid');
      if (kp?.hjalp && kp.lage === 'strid') { hjalpSteg++; if (p.task?.act === SIM.ROLLACT.hjalpare) hjalpAct++; }
      if (kp && kq && kq.lage === 'strid' && van.length && i > 20) { varv++; if (Math.hypot(kp.x - kq.x, kp.y - kq.y) > Math.min(...van.map(k => Math.hypot(k.x - kq.x, k.y - kq.y)))) bakom++; }
    }
    const kp = kOf(p), kv = [v1, v2].map(kOf);
    // det som står på spel i stridens slag (kolumnen kampe i STRIDSLAG): ett eget barn nära, och inget barn nära
    const s2 = SIM.createState(2, START); klockan(s2, 10);
    const [far, barn] = [nyInvanare(s2, 'm', 30), nyInvanare(s2, 'k', 6)];
    barn.father = far.id;
    const e2 = SIM.eldPlats(s2); Object.assign(far, SIM.freeNear(s2, e2.x + 2, e2.y)); Object.assign(barn, SIM.freeNear(s2, e2.x + 4, e2.y));
    const spel = (typ: string, e: Record<string, string>) => SIM.STRIDSLAG[typ].kampe?.(s2, far, { typ, ...e })?.spel ?? 'inget';
    const naraVarg = spel('varg', { avsikt: 'skada' }), naraRovare = spel('rovare', {});
    Object.assign(barn, { x: far.x + SIM.SPELTAL.barnR + 5 });
    const langtVarg = spel('varg', { avsikt: 'skada' }), langtRovare = spel('rovare', {});
    // rånet (steg 3.7.17): samma svaga offer mot samma starka, när det är offrets förråd som tas (efter.typ 'ran') och i ett gräl
    // där inget står på spel. Ingen annan är nära, så ingen hör ropet
    const ranMot = (ran: boolean) => {
      const s3 = SIM.createState(3, START); klockan(s3, 10);
      const [r, o] = [nyInvanare(s3, 'm', 30), nyInvanare(s3, 'm', 30)];
      for (const x of SIM.living(s3)) if (x !== r && x !== o) x.died = s3.now;
      const e3 = SIM.eldPlats(s3); Object.assign(r, SIM.freeNear(s3, e3.x + 4, e3.y)); Object.assign(o, SIM.freeNear(s3, e3.x + 5, e3.y));
      Object.assign(r.pot, { styrka: 16, mod: 10 }); Object.assign(o.pot, { styrka: 7, mod: 10 });
      r.task = o.task = undefined;
      const g3 = SIM.kartStridBorja(s3, 'slagsmal', [[r], [o]], ran ? `${r.name} ville ta mat av ${o.name}` : 'efter ett gräl', ran ? { typ: 'ran', p: r.id, offer: o.id, behov: 'mat' } : undefined);
      const ko = g3.st.kampar.find(k => k.pid === o.id)!, kr = g3.st.kampar.find(k => k.pid === r.id)!;
      for (let i = 0; i < 400 && !g3.st.slut; i++) { s3.now += SIM.STRID.tick * SIM.SEC; SIM.kartStridSteg(s3, SIM.STRID.tick); }
      return { spel: ko.spel ?? 'inget', ranare: kr.spel ?? 'inget', drog: drog(g3.st, ko.id), slog: slag(g3.st, ko.id) };
    };
    const iRan = ranMot(true), iGral = ranMot(false);
    return [
      [`i rånet står det offret har på spel (${iRan.spel}) och inget för den som rånar (${iRan.ranare}); i grälet inget (${iGral.spel})`, iRan.spel === 'forrad' && iRan.ranare === 'inget' && iGral.spel === 'inget'],
      [`samma svaga offer står kvar och slåss när det är hens förråd som tas (${iRan.drog ? 'drog sig undan' : 'stod kvar'}, ${iRan.slog ? 'slog' : 'slog inte'}), men drar sig undan i ett gräl där inget står på spel (${iGral.drog ? 'drog sig undan' : 'stod kvar'})`, !iRan.drog && iRan.slog && iGral.drog],
      [`samma svaga person står kvar när hens barn står på spel (drog sig undan ${barnDrog} av 50, slog i ${barnSlog})`, barnDrog === 0 && barnSlog >= 45],
      [`stridens slag sätter det som står på spel: anfallen av vargar med sitt barn nära (${naraVarg}), mot rövarna med barnet nära (${naraRovare}), vargar utan barnet nära (${langtVarg}), rövare utan barnet nära (${langtRovare})`,
        naraVarg === 'barn' && naraRovare === 'barn' && langtVarg === 'inget' && langtRovare === 'hem'],
      [`den som ropat har rollen hjälpare som vid ett larm (${kp && SIM.larmRollNu(s, p)?.roll || 'ingen roll'}) och handlingen ${SIM.ROLLACT.hjalpare} (${p.task?.act ?? 'ingen'} när striden var slut, ${hjalpAct} av ${hjalpSteg} stridssteg)`, SIM.larmRollNu(s, p)?.roll === 'hjalpare' && hjalpSteg > 0 && hjalpAct === hjalpSteg],
      [`en svag mot en stark drar sig undan före första slaget och ropar (${ensam} av 50)`, ensam === 50],
      [`och blir hjälpare som inte slår (${hjalpare} av 50)`, hjalpare === 50],
      [`samma person med två vänner bredvid står kvar (drog sig undan ${medVanner} av 50)`, medVanner === 0],
      [`en lite svagare står kvar (drog sig undan ${lite} av 50) och slåss (slog i ${liteSlog})`, lite === 0 && liteSlog >= 45],
      [`i byn drar den svaga sig undan och ropar, och står som hjälpare (${kp?.hjalp ? 'hjälpare' : 'inte hjälpare'}, ${drog(g.st, kp?.id ?? -1) ? 'ropade' : 'ropade inte'})`, !!kp?.hjalp && drog(g.st, kp.id)],
      [`vännerna som hör går in i striden på hens sida (${kv.filter(k => k && k.sida === kp?.sida && !k.hjalp).length} av 2)`, kv.every(k => k && k.sida === kp?.sida && !k.hjalp)],
      [`och slåss, medan den som ropat inte slår (vännerna slog ${kv.filter(k => k && slag(g.st, k.id)).length}, den som ropat ${kp && slag(g.st, kp.id) ? 'slog' : 'slog inte'})`, kv.some(k => k && slag(g.st, k.id)) && !!kp && !slag(g.st, kp.id)],
      [`den som ropat står bakom vännerna (längre från motståndaren än den närmaste vännen ${bakom} av ${varv} stridssteg)`, varv > 0 && bakom >= varv * 0.8],
      [`vännen som sover och den som inte är vän kommer inte (${kOf(sov) ? 'den som sov kom' : 'den som sov kom inte'}, ${kOf(frammande) ? 'den andra kom' : 'den andra kom inte'})`, !kOf(sov) && !kOf(frammande)],
    ] as [string, boolean][];
  },
};

SCENARIER.festbud = {
  text: 'Steg 16.3.301: festen efter skörden och den svåra tiden. Högtidens bud lyfts i talarens poäng när festen behövs: efter en god skörd bland de troende och efter en svår tid (svält, kyla eller en motgång) som just tagit slut, och tyngden avtar ju längre sedan det var. Efter en god skörd föreslår talaren festen före de andra buden; en tro utan skörd och utan svår tid lyfter inte festen; efter en svält som tagit slut lyfts den; ett dygn efter skörden väger den mindre än direkt efter',
  kor: () => {
    // kyrkans dygnsräkning går kl. KYRKA_TIMME (räknat som kyrkaDygn räknar timmen)
    const dygnet = (s: SIM.State) => { s.now = Math.floor(s.now / SIM.DAY) * SIM.DAY + SIM.KYRKA_TIMME * HOUR; };
    // talarens förslag till nya bud, högst först, och högtidens poäng bland dem
    const forslag = (s: SIM.State, tr: SIM.Tro) => { const tal = SIM.trosTalare(s, tr)!; return SIM.TROS_UPP.filter(r => r.id === 'nyttBud').flatMap(r => r.lista(s, tr, tal)).filter(f => f.prio > 0).sort((a, b) => b.prio - a.prio); };
    const fest = (s: SIM.State, tr: SIM.Tro) => forslag(s, tr).find(f => f.fr.d.id === 'hogtid')?.prio ?? 0;
    // en tro utan skörd och utan svår tid: talarens egen röst, inget lyft
    // tron har redan antagit det talaren vill mer än festen (den heliga platsen), så att festen har sin egen röst att stå på
    const a = medTro(6, 2); dygnet(a.s);
    for (let i = 0; i < 5; i++) { const t0 = SIM.trosTalare(a.s, a.tr)!, x = forslag(a.s, a.tr)[0]; if (!x || x.fr.d.id === 'hogtid' || x.prio < fest(a.s, a.tr) + SIM.KYRKA.nu - 1e-9) break; SIM.FRAGOR.nyttBud.gor(a.s, x.fr.d, t0); }
    const tal = SIM.trosTalare(a.s, a.tr)!, hog = forslag(a.s, a.tr).find(f => f.fr.d.id === 'hogtid');
    const egen = hog ? SIM.FRAGOR.nyttBud.rost(a.s, tal, hog.fr.d).v : NaN, fore = fest(a.s, a.tr);
    const foreLista = forslag(a.s, a.tr);
    // en god skörd: en troende odlare skördar en mogen ruta (rutaKlar), och tron minns skörden
    const odlare = a.v.find(p => p !== tal) ?? a.v[0];
    odlare.skill.odling = 100;
    const f = { id: 1, x: 2, y: 2, w: 1, dir: 0, n: 1, agare: odlare.id, steg: 'mogen', klara: 0, kvar: 0, rord: a.s.now, r: [{ st: 'mogen', g: 'rovor', v: 1, m: a.s.now }] } as unknown as SIM.Falt;
    SIM.rutaKlar(a.s, odlare, f, 0);
    const minns = a.tr.skord === a.s.now, lista = forslag(a.s, a.tr), direkt = fest(a.s, a.tr);
    a.s.now += SIM.DAY;
    const dygnEfter = fest(a.s, a.tr);
    // en svält som tar slut: kyrkans dygn med svält, sedan med mat
    const b = medTro(6, 2); dygnet(b.s);
    const utanMotgang = !SIM.motgangNu(b.s) && !SIM.motgangNu(b.s, b.s.now + SIM.DAY);
    setFood(b.s, 0); const svalt = SIM.farorNu(b.s).svalt; SIM.kyrkaDygn(b.s);
    const underSvalt = b.tr.svar === undefined, festUnder = fest(b.s, b.tr);
    b.s.now += SIM.DAY; setFood(b.s, 500); const mat = !SIM.farorNu(b.s).svalt && !SIM.farorNu(b.s).kyla; SIM.kyrkaDygn(b.s);
    const efterSvalt = fest(b.s, b.tr);
    return [
      [`utan skörd och utan svår tid väger festen bara talarens egen röst (${fore.toFixed(2)}, rösten ${egen.toFixed(2)})`, fore > 0 && Math.abs(fore - egen) < 1e-9],
      [`före skörden går ett annat bud före festen (${foreLista.slice(0, 3).map(x => `${x.fr.d.id} ${x.prio.toFixed(2)}`).join(', ')})`, foreLista[0]?.fr.d.id !== 'hogtid'],
      [`den goda skörden minns av tron (${odlare.name} fick tanken: ${SIM.harTanke(odlare, ['godSkord'], a.s.now - SIM.DAY)})`, minns],
      [`efter en god skörd föreslår talaren festen före de andra buden (${lista.slice(0, 3).map(x => `${x.fr.d.id} ${x.prio.toFixed(2)}`).join(', ')})`, lista[0]?.fr.d.id === 'hogtid' && Math.abs(direkt - fore - SIM.KYRKA.nu) < 1e-9],
      [`ett dygn efter skörden väger festen mindre än direkt efter (${direkt.toFixed(2)} → ${dygnEfter.toFixed(2)}), men mer än utan skörd`, dygnEfter < direkt && dygnEfter > fore],
      [`under svälten lyfts festen inte (${svalt ? 'svält' : 'ingen svält'}, ${festUnder.toFixed(2)})`, svalt && underSvalt && Math.abs(festUnder - fore) < 1e-9 && utanMotgang],
      [`när svälten tagit slut lyfts festen (${efterSvalt.toFixed(2)}, tron minns tiden: ${b.tr.svar === b.s.now})`, mat && b.tr.svar === b.s.now && efterSvalt > fore + SIM.KYRKA.nu / 2],
    ];
  },
};

SCENARIER.forlossningkropp = {
  lang: true,
  text: 'Steg 16.3.307: förlossningen märks på kroppen. Förloppet tar sin andel av moderns hälsa och ork och av barnets hälsa (kolumnerna morHalsa, morOrk och barnHalsa i FORLOPP). Samma mödrar i samma by föder en gång lätt (vanlig) och en gång svårt (barnet låg fel): efter den svåra har de lägre hälsa och ork och vilar mer de närmaste tolv timmarna (ett halvt dygn i spelet), utan någon fast tid i sängen, och efter ett halvt dygn är de nära som vanligt igen. Ett för tidigt fött barn har lägre hälsa än ett som föds efter en vanlig förlossning',
  kor: () => {
    const frisk = (p: SIM.Person) => p.sex === 'k' && !p.sjuk && !p.skador?.length; // varken sjuk (också utan tecken) eller skadad: det är förlossningen som mäts
    const bas = testBy(10, b => vuxna(b).filter(frisk).length >= 2);
    klockan(bas, 8); setFood(bas, 5000);
    const modrar = vuxna(bas).filter(frisk).slice(0, 3); // flera mödrar, så att det är förloppet och inte en enda dags val som mäts
    // samma utgångsläge: utvilad och frisk. Ingen dör i provet, så att det är kroppen och inte sorgen som mäts
    const spar = SIM.FORLOPP_LIST.map(k => [SIM.FORLOPP[k].mor, SIM.FORLOPP[k].barn] as const);
    for (const k of SIM.FORLOPP_LIST) { SIM.FORLOPP[k].mor = 0; SIM.FORLOPP[k].barn = 0; }
    const fod = (f: string, m0: SIM.Person, tim: number) => {
      const s = SIM.cloneState(bas), m = s.people.find(p => p.id === m0.id)!;
      m.health = 1; m.rest = 1; m.pregnantSince = s.now - 400 * SIM.DAY; m.pregnantBy = m.partner;
      SIM.borjaForlossning(s, m); m.foder!.f = f; s.now += 2 * HOUR; m.foder!.till = m.task!.until = s.now; // barnet kommer vid samma tid på dagen i alla
      const fore = new Set(s.people.map(p => p.id));
      SIM.birth(s, m);
      const barn = s.people.filter(p => !fore.has(p.id)), efter = { halsa: m.health, ork: m.rest, barn: barn[0]?.health ?? NaN };
      let vila = 0;
      for (const t1 = s.now + tim * HOUR; s.now < t1 && SIM.alive(m);) { const t0 = s.now; SIM.step(s, Math.min(SIM.nastaSteg(s), (t1 - s.now) / 1000)); if (m.task && SIM.ACTS[m.task.act]?.vila) vila += s.now - t0; }
      return { ...efter, vila: vila / HOUR, halsa12: m.health, levde: SIM.alive(m) };
    };
    let latt: ReturnType<typeof fod>[], svar: ReturnType<typeof fod>[], tidigt: ReturnType<typeof fod>;
    try { latt = modrar.map(m => fod('vanlig', m, 12)); svar = modrar.map(m => fod('fel', m, 12)); tidigt = fod('tidigt', modrar[0], 0); }
    finally { SIM.FORLOPP_LIST.forEach((k, i) => { SIM.FORLOPP[k].mor = spar[i][0]; SIM.FORLOPP[k].barn = spar[i][1]; }); }
    const f = (x: number) => x.toFixed(2), snitt = (a: ReturnType<typeof fod>[], k: 'halsa' | 'ork' | 'vila' | 'halsa12') => a.reduce((x, r) => x + r[k], 0) / a.length;
    return [
      [`efter den svåra förlossningen har modern lägre hälsa (${f(snitt(svar, 'halsa'))} mot ${f(snitt(latt, 'halsa'))}) och ork (${f(snitt(svar, 'ork'))} mot ${f(snitt(latt, 'ork'))}) än efter den lätta`, svar.every((r, i) => r.halsa < latt[i].halsa && r.ork < latt[i].ork)],
      [`efter den svåra vilar mödrarna mer de närmaste tolv timmarna (${svar.map(r => f(r.vila)).join(', ')} timmar mot ${latt.map(r => f(r.vila)).join(', ')})`, [...svar, ...latt].every(r => r.levde) && snitt(svar, 'vila') > snitt(latt, 'vila')],
      [`efter ett halvt dygn är de nära som vanligt igen (hälsan ${svar.map(r => f(r.halsa12)).join(', ')})`, snitt(svar, 'halsa12') >= 0.85],
      [`ett för tidigt fött barn har lägre hälsa än ett efter en vanlig förlossning (${f(tidigt.barn)} mot ${f(latt[0].barn)})`, tidigt.barn < latt[0].barn],
    ];
  },
};

SCENARIER.redskapsvarde = {
  lang: true,
  text: 'Steg 16.3.314: ett redskap är värt den tid det sparar. Byn mäter glidande hur många timmar om dygnet den lägger på varje handling med redskap (s.arbTim, räknat i thinkWhileWorking), och ett redskaps vikt i projekten är de timmarna gånger den andel av tiden det sparar mot det bästa redskap byn redan har, gånger PROJEKT_TAL.tidVarde (redskapVikt i projekt.ts). En ny by utan ved fäller och hugger, och mätningen följer tiden den lägger på det. I en by med smedja, kol, järn och stenyxor åt alla som vill ha en väger järnyxan (vikten gånger bristen, som i hur akut byn behöver arbete) minst hälften av byns mest behövda projekt när byn fäller tio timmar om dygnet, och nära noll (under en tiondel) när ingen fäller. En by med vävstol, nål och tråd men utan kläder väver: lintyget ärver vikten av plaggen som saknas och görs av det (projektSaknar), så att vävningen är mer värd än i samma by där alla har en tunika och en skjorta av lin',
  kor: () => {
    const TRA = ['falla', 'hugga', 'klyva'] as const;
    const bas = SIM.createState(1, START); klockan(bas, 6); setFood(bas, 400);
    for (const q of vuxna(bas)) q.tek = { ...q.tek, smedja: 1, yxa: 1, kniv: 1 };
    medBank(bas, 'smedja');
    // mätningen: en by utan ved fäller och hugger, och timmarna i s.arbTim följer tiden den lägger på det (BEAT sekunder per slag,
    // som bleknar med en del per dygn)
    const m = SIM.cloneState(bas); let sedd = 0;
    kor(m, 24, x => { if (SIM.amountOf(x, 'ved') > 10) SIM.setAmount(x, 'ved', 0); if (SIM.amountOf(x, 'virke') > 0) SIM.setAmount(x, 'virke', 0); if (SIM.foodOf(x) < 200) setFood(x, 400); sedd *= 1 - BEAT / 86400; for (const q of SIM.living(x)) if (!q.gast && q.task && (TRA as readonly string[]).includes(q.task.act)) sedd += BEAT / 3600; });
    const matt = TRA.reduce((a, k) => a + (m.arbTim?.[k] ?? 0) + (m.arbTimNy?.[k] ?? 0), 0);
    // vikten: stenyxor åt alla som vill ha en, järn och kol vid smedjan, och tio timmar om dygnet i fällningen, huggningen och klyvningen eller inga
    const vikt = (tim: Record<string, number>) => {
      const s = SIM.cloneState(bas);
      for (let i = SIM.nTools(s, 'yxa'); i < Math.max(1, SIM.villAv(s, 'yxa')); i++) SIM.addTool(s, 'yxa', vuxna(s)[0]);
      SIM.setStock(s, { jarn: 6, kol: 6, grenar: 6 });
      s.arbTim = { ...tim };
      const b = SIM.bristAlla(s);
      return { v: SIM.redskapVikt(s, 'jarnyxa'), sten: SIM.redskapVikt(s, 'yxa'), brist: b.jarnyxa ?? 0, j: SIM.projektAkut(s, { jarnyxa: b.jarnyxa ?? 0 }), topp: SIM.projektAkut(s, b) };
    };
    const mycket = vikt({ falla: 4, hugga: 4, klyva: 2 }), inget = vikt({});
    // vävningen: vävstol, slöjdbänk med nål, tråd och inget tyg i förrådet; den ena byn saknar kläder, den andra har sina
    const vav = (utan: boolean) => {
      const s = SIM.cloneState(bas);
      medBank(s, 'vavstol'); medBank(s, 'flatarbank');
      for (const q of vuxna(s)) q.tek = { ...q.tek, slanda: 1, vavstol: 1, flatarbank: 1, skinnklader: 1 };
      const nal = SIM.addTool(s, 'nal', vuxna(s)[0]); nal.bar = undefined; nal.hos = undefined; SIM.nyttVid(s, nal);
      // utan kläder: inga plagg alls; med: alla har också en tunika och en skjorta av lin
      if (utan) s.ting = (s.ting ?? []).filter(t => !(SIM.PLAGG_LIST as string[]).includes(SIM.gruppOf(t.k)));
      else for (const q of SIM.living(s)) for (const k of ['tunika_lintyg', 'skjorta_lintyg']) { const t = SIM.addTool(s, k, q); t.bar = q.id; t.x = t.y = undefined; }
      SIM.setStock(s, { lintyg: 0, ylle: 0, trad: 40, ulltrad: 40 });
      SIM.projektSaknarRakna(s);
      const varde = SIM.projektVarde(s, 'vava'), arv = s.projektSaknar?.lintyg?.v ?? 0;
      let n = 0;
      kor(s, 12, x => { if (SIM.amountOf(x, 'trad') < 20) SIM.setAmount(x, 'trad', 40); if (SIM.amountOf(x, 'ulltrad') < 20) SIM.setAmount(x, 'ulltrad', 40); if (SIM.foodOf(x) < 200) setFood(x, 400); for (const q of SIM.living(x)) if (q.task?.act === 'vava' || q.task?.act === 'vava_ull') n++; });
      return { n, varde, arv };
    };
    const vavUtan = vav(true), vavMed = vav(false);
    return [
      [`byn utan ved fäller och hugger, och mätningen följer tiden (${matt.toFixed(2)} timmar mätta mot ${sedd.toFixed(2)} sedda)`, sedd > 0.1 && Math.abs(matt - sedd) <= 0.2 * sedd],
      [`järnyxan väger efter timmarna den sparar: ${mycket.v.toFixed(2)} när byn fäller tio timmar om dygnet, ${inget.v.toFixed(2)} när ingen fäller; stenyxan sparar inget när alla har en (${mycket.sten.toFixed(2)})`, mycket.v > 2 && inget.v < 0.05 && mycket.sten < 1e-9],
      [`byn saknar en järnyxa (${mycket.brist}) och när den fäller mycket väger den minst hälften av det mest behövda projektet (${mycket.j.toFixed(2)} mot ${mycket.topp.toFixed(2)})`, mycket.brist > 0 && mycket.topp > 0 && mycket.j >= 0.5 * mycket.topp],
      [`när ingen fäller väger den nära noll (${inget.j.toFixed(3)} mot ${inget.topp.toFixed(2)})`, inget.topp > 0 && inget.j < 0.1 * inget.topp],
      [`lintyget ärver vikten av plaggen som saknas (${vavUtan.arv.toFixed(2)} mot ${vavMed.arv.toFixed(2)} där alla har sina kläder), och vävningen är mer värd (${vavUtan.varde.toFixed(3)} mot ${vavMed.varde.toFixed(3)})`, vavUtan.arv > SIM.PROJEKT_TAL.tillverka && vavUtan.varde > vavMed.varde],
      [`byn som saknar kläder väver (${vavUtan.n} slag vid vävstolen på tolv timmar, ${vavMed.n} där alla har sina kläder)`, vavUtan.n > 0],
    ];
  },
};

SCENARIER.vaktjobb = {
  lang: true,
  text: 'Steg 16.3.317: nattvakten är ett vanligt jobb. Var och en väger vakten mot sömnen i valet av arbete: raden vakt i ARBETEN har poängen byns behov av vakter (vaktHot) minus de som redan vaktar, gånger modet, orken och värmen (vaktPoang), och ingen delar ut passen. En by utan hot har ungefär en vakt per tio invånare, och efter ett rövaranfall vaktar fler. En mor som nyss fött barn efter en lång förlossning tar inte vakten när en utvilad och modig vuxen finns. Den som fryser och går in ersätts av någon annan på posten',
  kor: () => {
    // en by med folk friska vuxna en kväll, elden brinner och maten räcker; inget hot utöver det som ges
    const by = (folk: number, seed: number, hot?: (h: SIM.State) => void) => {
      const h = SIM.createState(seed, START); klockan(h, 19); tandEld(h, 20); setFood(h, 3000);
      while (living(h).length < folk) nyInvanare(h, living(h).length % 2 ? 'm' : 'k', 30);
      while (living(h).length > folk) h.people.splice(h.people.indexOf(living(h).at(-1)!), 1);
      h.vargar = undefined; h.rovarVila = undefined;
      for (const x of living(h)) { Object.assign(x, { health: 1, sjuk: undefined, skador: [], hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, varsel: undefined }); x.task = undefined; }
      hot?.(h);
      return h;
    };
    // vakterna mellan kl. 22 och 5: snittet och det största antalet
    const natt = (h: SIM.State) => {
      let n = 0, sum = 0, max = 0;
      kor(h, 10, q => { const t = SIM.hourOf(q.now); if (t >= 22 || t < 5) { const v = living(q).filter(p => p.task?.act === 'vakt').length; n++; sum += v; max = Math.max(max, v); } });
      return { snitt: sum / Math.max(1, n), max };
    };
    const tio = natt(by(10, 4)), tretti = natt(by(30, 4)), rovare = natt(by(30, 4, h => { h.rovarVila = h.now; }));
    // modern och den utvilade modiga, lika modiga: samma kväll i tio byar. Modern har just fött efter en lång förlossning
    // (FORLOPP.lang). Det som räknas är om hon tar vakten medan hon är trött (orken under hälften); när hon sovit är hon som andra
    let mor = 0, modig = 0;
    const morOrk: number[] = [];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const h = by(8, seed), [m, b] = [living(h).find(p => p.sex === 'k')!, living(h).find(p => p.sex === 'm')!];
      for (const x of living(h)) x.pot.mod = 8;
      m.pot.mod = b.pot.mod = 16; m.rest = 1; b.rest = 1;
      m.pregnantSince = h.now - 400 * SIM.DAY; m.pregnantBy = b.id;
      SIM.borjaForlossning(h, m); m.foder!.f = 'lang'; m.foder!.till = m.task!.until = h.now;
      SIM.birth(h, m); morOrk.push(m.rest); m.task = undefined;
      let mv = false, bv = false;
      kor(h, 8, () => { if (m.task?.act === 'vakt' && m.rest < 0.5) mv = true; if (b.task?.act === 'vakt') bv = true; });
      if (mv) mor++; if (bv) modig++;
    }
    // den enda vakten fryser och går in en kall natt: någon annan tar posten
    const k = by(8, 5); k.kal = SIM.nyKalender(k.now, SIM.HOST); klockan(k, 23);
    Object.assign(k.fire, { lit: false, fuel: 0, emberUntil: undefined, ring: true }); tandOchFlinta(k); SIM.setAmount(k, 'ved', 40);
    const e = SIM.eldPlats(k), p = living(k)[0]!;
    Object.assign(p, { x: e.x + 1.5, y: e.y + 0.5, warm: SIM.KROPP.kallt - 0.03 });
    p.task = { act: 'vakt', phase: 'do', tx: p.x, ty: p.y, until: k.now + 6 * HOUR, carry: 0, dark: true, why: 'Håller vakt i natt' };
    for (const q of living(k)) if (q !== p) q.task = { act: 'vila', phase: 'do', tx: q.x, ty: q.y, until: k.now + (10 + 5 * q.id % 40) * SIM.MIN, carry: 0, dark: true, paus: true, why: 'Mörkt, vilar' } as SIM.Task;
    let gick: number | undefined, ny: SIM.Person | undefined;
    kor(k, 4, () => {
      if (gick === undefined && p.task?.act !== 'vakt') gick = k.now;
      if (gick !== undefined && !ny) ny = living(k).find(q => q !== p && q.task?.act === 'vakt');
    });
    const f = (x: number) => x.toFixed(1);
    return [
      [`en by med tio har ungefär en vakt (snitt ${f(tio.snitt)}, högst ${tio.max}) och en by med trettio ungefär tre (snitt ${f(tretti.snitt)}, högst ${tretti.max})`, Math.abs(tio.snitt - 1) <= 0.5 && tio.max <= 1 && Math.abs(tretti.snitt - 3) <= 0.6 && tretti.max <= 3],
      [`efter ett rövaranfall vaktar fler (snitt ${f(rovare.snitt)} mot ${f(tretti.snitt)})`, rovare.snitt > tretti.snitt + 1],
      [`modern som nyss fött (orken ${morOrk.map(f).join(', ')}) tar vakten medan hon är trött ${mor} av tio nätter, den utvilade modiga vaktar ${modig}`, mor <= 1 && modig >= 7],
      [`den som fryser går in (${gick !== undefined ? 'ja' : 'nej'}) och någon annan tar posten (${ny?.name ?? 'ingen'})`, gick !== undefined && !!ny],
    ];
  },
};

SCENARIER.varldtid = {
  text: 'Steg 16.3.415: förhistorien räknar inte om det den redan vet. En värld med 50 års förhistoria skapas två gånger ur samma frö: som i spelet, där vägarna, resans timmar, temperaturen och färder som inte kan bli valda räknas högst en gång, och med dem räknade på nytt varje gång (VAGPROV.utan). Krönikan, byarna, vägarna och lederna ska bli exakt lika, och i spelet söks ingen väg två gånger medan platserna, lederna och isen är oförändrade. Sökningen prövas också mot en enkel sökning utan hög och uppskattning, och kalendern, teknikerna och vägarnas rutor mot en ny uträkning',
  lang: true,
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,forhist.ar=50' },
  kor: () => {
    const skapa = (utan: boolean) => {
      const sokta = new Set<string>();
      let n = 0, om = 0;
      SIM.VAGPROV.utan = utan;
      SIM.VAGPROV.sok = (vl, fs, a, b) => { const k = [fs, a, b, !!vl.frusen, vl.ledVer ?? 0, vl.nastaPlats ?? 0, vl.platser?.length ?? 0].join(); n++; if (sokta.has(k)) om++; sokta.add(k); };
      const t0 = performance.now();
      try { const vl = SIM.createState(3, Date.UTC(2026, 0, 1)).varld!; return { vl, n, om, sek: (performance.now() - t0) / 1000 }; } finally { SIM.VAGPROV.utan = SIM.VAGPROV.sok = undefined; }
    };
    const med = skapa(false), utan = skapa(true), krLika = JSON.stringify(med.vl.kronika) === JSON.stringify(utan.vl.kronika), allt = JSON.stringify(med.vl) === JSON.stringify(utan.vl), nv = med.vl.vagar?.length ?? 0;
    const fore = med.vl.kronika ?? [];
    // kostnaderna som bara räknat om rutorna med platser och leder är de samma som när varje ruta räknas
    const vl = med.vl, v = SIM.varldMark({ varld: vl } as SIM.State)!, fel = (['fots', 'packdjur', 'vagn'] as const).reduce((x, fs) => x + [...SIM.kostnader(vl, v, fs)].filter((c, i) => c !== Math.fround(SIM.rutKostnad(vl, v, i, fs) / SIM.ledFart(vl, i))).length, 0);
    // sökningen mot en enkel sökning utan hög och uppskattning (minsta öppna läget i taget): vägen ska vara lika billig med vattnets vikt
    const vatten = SIM.vattenVid(v), sist = Math.max(1, Math.ceil(SIM.VATTENKROK.dygn!() * SIM.VARLD.gangPerDygn)), S = sist + 1, vikt = 1 + SIM.VAGVAL.vatten;
    const in_ = (torr: number, j: number, c: number): [number, number] => { const nb = vatten[j] ? 0 : Math.min(sist, torr + Math.max(1, Math.round(c))); return [nb, nb === sist ? c * vikt : c]; };
    const enkel = (k: Float32Array, a: number, mal: number, mk: number) => {
      const d = new Map<number, number>([[a * S, 0]]), klara = new Set<number>();
      let bast = Infinity;
      for (;;) {
        let li = -1, dl = Infinity;
        for (const [l, x] of d) if (x < dl) { li = l; dl = x; }
        if (li < 0 || dl >= bast) return bast;
        d.delete(li); klara.add(li);
        const i = Math.floor(li / S), x = i % v.w, y = Math.floor(i / v.w);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy, j = ny * v.w + nx, f = dx && dy ? Math.SQRT2 : 1;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= v.w || ny >= v.h || (dx && dy && (k[y * v.w + nx] === Infinity || k[ny * v.w + x] === Infinity))) continue;
          if (j === mal) bast = Math.min(bast, dl + in_(li % S, j, mk * f)[1]);
          if (k[j] === Infinity) continue;
          const [nb, c] = in_(li % S, j, k[j]! * f), lj = j * S + nb;
          if (!klara.has(lj) && dl + c < (d.get(lj) ?? Infinity)) d.set(lj, dl + c);
        }
      }
    };
    const orter = (vl.platser ?? []).filter(p => p.k === 'by').map(p => p.y * v.w + p.x);
    let par = 0, fel2 = 0;
    for (const fs of ['fots', 'packdjur', 'vagn'] as const) for (let n = 0; n < 6; n++) {
      const a = orter[n % orter.length]!, b = orter[(n * 5 + 3) % orter.length]!, k = SIM.kostnader(vl, v, fs), mk = SIM.malKostnad(vl, v, b, fs);
      if (a === b) continue;
      const r = SIM.billigasteVag(vl, v, a, b, fs), ratt = enkel(k, a, b, mk);
      let torr = 0, sum = r ? 0 : Infinity;
      r?.rutor.forEach((j, m) => { if (!m) return; const i = r.rutor[m - 1]!, f = i % v.w !== j % v.w && Math.floor(i / v.w) !== Math.floor(j / v.w) ? Math.SQRT2 : 1, [nb, c] = in_(torr, j, (m === r.rutor.length - 1 ? mk : k[j]!) * f); torr = nb; sum += c; });
      par++; if (sum !== ratt && !(Math.abs(sum - ratt) < 1e-6)) fel2++;
    }
    // de andra minnena mot en ny uträkning: kalendern (flera dagar huller om buller), teknikerna per array och vägarnas rutor
    const s1 = SIM.createState(3, Date.UTC(2026, 0, 1)), teks = (vl.rader ?? []).map(r => r.tek), saker = Object.keys(SIM.SAKER);
    let fel3 = 0;
    for (let n = 0; n < 2000; n++) { const t = s1.founded + (n * 37 % 211) * SIM.DAY + n * 1e6; if (JSON.stringify(SIM.kalender(s1, t)) !== JSON.stringify(SIM.kalender({ ...s1 }, t))) fel3++; }
    teks.push([], Object.keys(SIM.TEK)); // och byar som kan mycket olika
    for (let varv = 0; varv < 2; varv++) for (const t of teks) if (SIM.vattenSakFor(t) !== SIM.vattenSak(k => { const q = SIM.SAKER[k]?.skaffa?.tek; return !q || t.includes(q); }) || saker.some(q => SIM.byKanGora(t, q) !== SIM.kanGoraAv(t, q))) fel3++; // mot uträkningen utan minnet
    for (const g of vl.vagar ?? []) if (SIM.vagRutor(g, v.w).join() !== SIM.vagRutor({ ...g }, v.w).join()) fel3++;
    // en by som havet skurit av: att ingen väg finns dit söks en gång
    const byar = (vl.platser ?? []).filter(p => p.k === 'by' && p.x > 2 && p.y > 2 && p.x < v.w - 3 && p.y < v.h - 3), b = byar[0]!, a = [...byar].sort((p, q) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(p.x - b.x, p.y - b.y))[0]!, hav = SIM.MARK_IDS.indexOf('hav');
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) v.mark[(b.y + dy) * v.w + b.x + dx] = hav;
    delete vl.frusen; SIM.markAndrad(v); vl.ledVer = (vl.ledVer ?? 0) + 1;
    let dit = 0, fann = 0;
    SIM.VAGPROV.sok = () => { dit++; };
    try { for (let n = 0; n < 5; n++) if (SIM.vagMellan(vl, v, a.y * v.w + a.x, b.y * v.w + b.x, 'packdjur', n)) fann++; } finally { SIM.VAGPROV.sok = undefined; }
    return [
      [`krönikan är exakt lika (${fore.length} händelser)`, fore.length > 20 && krLika],
      [`byarna, vägarna och lederna är exakt lika (${med.vl.rader?.length} byar, ${nv} vägar)`, nv > 20 && allt],
      [`ingen väg söks två gånger när inget ändrats (${med.n} sökningar, ${med.om} upprepade; till en by som havet skurit av ${dit} sökning på fem frågor, ${fann} vägar)`, med.n > 100 && med.om === 0 && dit === 1 && fann === 0],
      [`kostnaderna för varje ruta är de rätta (${fel} fel)`, fel === 0],
      [`sökningen hittar lika billiga vägar som en enkel sökning (${par} par, ${fel2} fel)`, par > 10 && fel2 === 0],
      [`kalendern, teknikerna och vägarnas rutor är de samma som när de räknas på nytt (${fel3} fel)`, fel3 === 0],
      [`världen skapas fortare än när allt räknas på nytt (${med.sek.toFixed(1)} s mot ${utan.sek.toFixed(1)} s datortid)`, med.sek < utan.sek],
    ];
  },
};

SCENARIER.kvallklocka = {
  env: { ...STOCKHOLM, BALANS: 'kyrka.fram=1' }, // trons krets möts varje kväll (chansen prövas i troskrets)
  text: 'Steg 16.3.380: det som hör till ett klockslag går efter byns klocka. I svensk tid, på vintern, på sommaren och dygnen kring att klockan ställs om till sommartid och till vintertid, avgörs en väntande fråga klockan 20, domen faller samma timme, trons krets möts, kyrkans dygn räknas klockan 12, och varje rad i TAKTER med kl räknas exakt en gång per dygn, när timmen börjar',
  kor: () => {
    const rader = SIM.TAKTER.filter(t => t.kl !== undefined), namn = rader.map(t => t.namn), kl = (t: number) => { const d = new Date(t); return d.getHours() + d.getMinutes() / 60; };
    // tre dygn: dygnet före, dygnet dag (då klockan ställs om) och dygnet efter; den sista kvällen räknas hela byn, slag för slag
    const prov = (ar: number, man: number, dag: number) => {
      const midnatt = (n: number) => new Date(ar, man, dag + n).getTime();
      const { s, v, l, tr } = medTro(6, 2, midnatt(-1) + 5 * SIM.MIN), gick: { namn: string; t: number; fran: number }[] = [], fn = rader.map(t => t.fn);
      const till = (t: number) => { while (s.now < t) SIM.taktRader(s, namn, Math.min(BEAT, (t - s.now) / SIM.SEC)); };
      SIM.taktRader(s, namn, 1); // den nya byns första räkning går direkt
      rader.forEach((t, i) => { t.fn = (b, dt, c) => { gick.push({ namn: t.namn, t: b.now, fran: c.t0 }); fn[i]!(b, dt, c); }; });
      try {
        till(midnatt(1)); tr.prast = l.id; // prästen utses i kultTimme, som inte är med här; hen diktar sitt första kväde vid kyrkans nästa dygn
        till(midnatt(1) + 19.8 * HOUR); // dygnet efter omställningen är 24 timmar, så klockan är tolv minuter i åtta
        const q = v.find(p => p !== l)!, st = s.styre!, fore = s.now;
        Object.assign(st, { roster: [], ratt: [], domt: [], fragor: [] }); tr.roster = [];
        SIM.laggFram(s, 'hanforbud', { led: l.id }, l);
        l.intryck = [{ om: q.id, namn: q.name, k: SIM.HANDELSER.stold.i, v: 1, c: 1, t: s.now, bev: [{ h: 'stold', t: s.now, mot: l.id, motNamn: l.name, sak: 'en yxa', sett: true }] }];
        while (s.now < midnatt(1) + 20.5 * HOUR) SIM.step(s, BEAT);
        const fraga = st.roster?.find(r => r.f === 'hanforbud')?.t, dom = st.ratt?.[0]?.t, krets = tr.roster?.[0]?.t, kvade = tr.kvade?.t;
        till(midnatt(2) - 1);
        const fel = [-1, 0, 1].flatMap(n => rader.filter(t => { const d = gick.filter(g => g.namn === t.namn && g.t >= midnatt(n) && g.t < midnatt(n + 1)); return d.length !== 1 || Math.floor(kl(d[0]!.t)) !== t.kl || Math.floor(kl(d[0]!.fran)) === t.kl; }).map(t => `${t.namn} dygn ${n}`));
        return { fore, fraga, dom, krets, kvade, fel, timmar: (midnatt(1) - midnatt(0)) / HOUR };
      } finally { rader.forEach((t, i) => { t.fn = fn[i]!; }); }
    };
    const visa = (t?: number) => t === undefined ? 'aldrig' : new Date(t).toTimeString().slice(0, 8), i = (t: number | undefined, h: number) => t !== undefined && Math.floor(kl(t)) === h;
    const fall = [['på vintern', prov(2026, 0, 14), 24], ['på sommaren', prov(2026, 6, 15), 24], ['när sommartiden börjat', prov(2026, 2, 29), 23], ['när vintertiden börjat', prov(2026, 9, 25), 25]] as const;
    return [
      ['raderna för kvällen, skatten, budgeten, företagen, marknaden och kyrkan har kl', ['kvällen före styret', 'styrets kväll', 'hirden', 'rädslan', 'skatten', 'budgeten', 'företagens dygn', 'marknaden', 'kyrkans dygn'].every(n => namn.includes(n))],
      ...fall.flatMap(([nar, r, tim]): [string, boolean][] => [
        [`${nar} (ett dygn på ${r.timmar} timmar): den väntande frågan avgörs klockan ${SIM.STR.timme} (${visa(r.fraga)})`, r.timmar === tim && i(r.fraga, SIM.STR.timme)],
        [`${nar}: domen faller samma timme (${visa(r.dom)})`, i(r.dom, SIM.STR.timme)],
        [`${nar}: trons krets möts samma timme (${visa(r.krets)}), och kyrkans dygn räknas klockan ${SIM.KYRKA_TIMME} (kvädet ${visa(r.kvade)})`, i(r.krets, SIM.STR.timme) && i(r.kvade, SIM.KYRKA_TIMME)],
        [`${nar}: varje rad med kl räknas exakt en gång per dygn, i slaget då timmen börjar${r.fel.length ? ` (fel: ${r.fel.join(', ')})` : ''}`, !r.fel.length],
      ]),
    ];
  },
};

SCENARIER.malmomrade = {
  text: 'Steg 16.3.382: malmen, mossan och viltet räknar avståndet från byns område. Av två lika rika platser med malm och mossa väljs den som ligger närmast området, också när den andra ligger närmare elden, men en rikare plats går före; och vilt 15 rutor utanför husen i områdets bortre ände räknas som nära byn, vilt 25 rutor utanför gör det inte',
  kor: () => {
    const fran = (p: { x: number; y: number }, i: number) => Math.hypot(i % SIM.W - p.x, Math.floor(i / SIM.W) - p.y), ut = (s: SIM.State, i: number) => SIM.utanforByn(s, i % SIM.W, Math.floor(i / SIM.W));
    // ett färdigt hus på en ledig plats minst och högst så här långt från elden, på den första platsen där ok ger något
    const medHusLangtUt = <T>(s: SIM.State, minst: number, hogst: number, ok: () => T | undefined): T | undefined => {
      const e = SIM.eldPlats(s), hus = [...SIM.housesOf(s)], bitar = [...SIM.bitsOf(s)];
      for (let d = minst; d <= hogst; d += 2) for (let a = 0; a < 24; a++) {
        const x = Math.round(e.x + Math.cos(a * Math.PI / 12) * d), y = Math.round(e.y + Math.sin(a * Math.PI / 12) * d);
        let fri = true;
        for (let yy = y - 1; yy <= y + 4 && fri; yy++) for (let xx = x - 1; xx <= x + 4; xx++) if (!SIM.ledig(s, xx, yy)) { fri = false; break; }
        if (!fri) continue;
        husPa(s, x, y, 4, 4, true);
        const r = ok();
        if (r !== undefined) return r;
        s.hus = [...hus]; s.byggen = [...bitar]; SIM.touch(s);
      }
      return undefined;
    };
    // två myrrutor med lika mycket malm och mossa: A närmare området, B närmare elden. Alla andra rutor på myren är tömda
    const s = myrBy(), e = SIM.eldPlats(s), myr = myrRutorI(s), lager = ['malm', 'mossa'] as const;
    const rika = myr.filter(i => lager.every(k => SIM.fyndAt(s, k, i) === SIM.FYND[k].topp));
    const par = medHusLangtUt(s, 10, 40, () => {
      for (const a of rika) for (const b of rika) if (ut(s, b) - ut(s, a) >= 2 && fran(e, a) - fran(e, b) >= 2) return { a, b };
      return undefined;
    });
    if (!par) return [['kartan har två lika rika myrrutor där den ena ligger närmare byns område och den andra närmare elden', false]];
    const { a, b } = par, tom = (i: number, k: 'malm' | 'mossa', n: number) => SIM.takeFrom(s, k, i % SIM.W + 0.5, Math.floor(i / SIM.W) + 0.5, n);
    for (const i of myr) if (i !== a && i !== b) for (const k of lager) tom(i, k, SIM.fyndAt(s, k, i));
    const kvar = lager.map(k => myr.filter(i => SIM.fyndAt(s, k, i) > 0)), rikt = lager.map(k => [a, b].map(i => SIM.fyndAt(s, k, i)));
    const p = vuxna(s)[0]!; SIM.addTool(s, 'benspade', p);
    const val = () => { const m = SIM.PROJEKT.malm!.uppgift(s, p)?.spot, o = SIM.PROJEKT.mossplock!.uppgift(s, p)?.spot; return [m, o].map(q => q ? SIM.tileOf(q.x, q.y) : -1); };
    const lika = val();
    for (const k of lager) tom(a, k, 2);
    const rikare = val();
    // viltet: husen sträcker sig långt från elden. Alla grupper har flytt långt bort, och sedan står en av dem utanför husen i den bortre änden
    const g = SIM.createState(9, START), eld = SIM.eldPlats(g), grupper = () => [...SIM.grupperOf(g), ...SIM.radjurGrupper(g)], hem = grupper();
    const stall = (id: number, x: number, y: number) => { const q = hem.find(h => h.id === id)!; g.djurFlykt = [...(g.djurFlykt ?? []).filter(f => f.g !== id), { g: id, t: g.now, dx: x - q.x, dy: y - q.y }]; };
    // rutan mitt för husets bortre sida, n rutor utanför området i riktningen från elden
    const utanfor = (n: number) => { const h = SIM.housesOf(g).at(-1)!, v = Math.atan2(h.y + 2 - eld.y, h.x + 2 - eld.x); for (let d = 0; d < 90; d += 0.25) { const x = h.x + 2 + Math.cos(v) * d, y = h.y + 2 + Math.sin(v) * d; if (x < 1 || y < 1 || x > SIM.W - 1 || y > SIM.H - 1) return undefined; if (SIM.utanforByn(g, x, y) >= n) return { x, y }; } return undefined; };
    const bort = [[1.5, 1.5], [SIM.W - 1.5, 1.5], [1.5, SIM.H - 1.5], [SIM.W - 1.5, SIM.H - 1.5]] as const;
    const plats = medHusLangtUt(g, 36, 50, () => {
      const nara = utanfor(15), langt = utanfor(25), horn = [...bort].sort((c, d) => SIM.utanforByn(g, d[0], d[1]) - SIM.utanforByn(g, c[0], c[1]))[0]!;
      return nara && langt && SIM.utanforByn(g, horn[0], horn[1]) > 30 ? { nara, langt, horn } : undefined;
    });
    if (!plats) return [['kartan har plats för hus långt från elden med mark utanför', false]];
    for (const h of hem) stall(h.id, plats.horn[0], plats.horn[1]);
    const inget = foljdKrok.viltNara(g), mitt = SIM.bynsMitt(g), f = (x: number) => x.toFixed(1);
    const prov = (id: number) => { const fore = g.djurFlykt; stall(id, plats.nara.x, plats.nara.y); const q = grupper().find(x => x.id === id)!, nara = foljdKrok.viltNara(g); stall(id, plats.langt.x, plats.langt.y); const langt = foljdKrok.viltNara(g); g.djurFlykt = fore; return { nara, langt, ut: SIM.utanforByn(g, q.x, q.y), mitt: Math.hypot(q.x - mitt.x, q.y - mitt.y) }; };
    const hare = prov(SIM.grupperOf(g)[0]!.id), rad = prov(SIM.radjurGrupper(g)[0]!.id);
    return [
      [`två myrrutor är lika rika på malm och mossa (${rikt.map(r => r.join(' och ')).join('; ')}) och resten av myren är tom`, rikt.every(r => r[0] === r[1] && r[0]! > 0) && kvar.every(r => r.length === 2)],
      [`den ena ligger ${f(ut(s, a))} rutor utanför byn och ${f(fran(e, a))} från elden, den andra ${f(ut(s, b))} och ${f(fran(e, b))}`, ut(s, a) < ut(s, b) && fran(e, a) > fran(e, b)],
      ['malmen grävs på den som ligger närmast byns område, fast den andra ligger närmare elden', lika[0] === a],
      ['mossan plockas på den som ligger närmast byns område, fast den andra ligger närmare elden', lika[1] === a],
      ['när platsen närmast byn är hälften så rik väljs den rikare längre bort, för både malmen och mossan', rikare.every(i => i === b)],
      ['när allt vilt är långt bort är inget vilt nära byn', !inget],
      [`harar ${f(hare.ut)} rutor utanför husen i områdets bortre ände (${f(hare.mitt)} rutor från byns mitt) är nära byn, 25 rutor utanför är de inte nära`, Math.abs(hare.ut - 15) < 0.5 && hare.mitt > 30 && hare.nara && !hare.langt],
      [`rådjur ${f(rad.ut)} rutor utanför (${f(rad.mitt)} från mitten) är nära byn, 25 rutor utanför är de inte nära`, Math.abs(rad.ut - 15) < 0.5 && rad.mitt > 30 && rad.nara && !rad.langt],
    ];
  },
};

SCENARIER.farannara = {
  text: 'Steg 16.3.383: korta steg bara när hotet kan nå någon. Ett gäng som byn sett och som väntar 60 rutor bort, ett gäng och en vargflock som anfaller 60 rutor bort och ett uppretat bo 60 rutor från närmaste bybo ger vanliga slag; när hotet eller bybon kommer närmare börjar de korta stegen innan någon är inom synhåll (14 rutor); och larmet och budbäraren når lika många som när varje steg är kort',
  kor: () => {
    const { KLOCKA, STRID } = SIM, AVST = 60;
    // en by mitt på dagen där klanerna är fiender, och en plats d rutor från mitten av förrådet dit det går att gå
    const ny = () => { const s = SIM.createState(6, START); klockan(s, 12); s.bjornFalld = SIM.yearNo(s, s.now); for (const c of SIM.klanerOf(s)) c.inst = -60; return s; };
    const mitt = (s: SIM.State) => { const z = SIM.zoneOf(s)!; return SIM.freeNear(s, z.x + z.w / 2, z.y + z.h / 2); };
    const platsVid = (s: SIM.State, m: { x: number; y: number }, d: number, ok: (p: { x: number; y: number }) => boolean = () => true) => {
      const vt = SIM.vattenNu(s);
      for (let i = 0; i < 180; i++) {
        const v = i * Math.PI / 90, x = m.x + Math.cos(v) * d, y = m.y + Math.sin(v) * d, X = Math.floor(x), Y = Math.floor(y);
        if (X > 2 && Y > 2 && X < SIM.W - 3 && Y < SIM.H - 3 && vt[Y * SIM.W + X] !== SIM.T.Vatten && !SIM.bitAt(s, X, Y) && ok({ x, y }) && SIM.findPath(SIM.groundOf(s), m.x, m.y, x, y)) return { x, y };
      }
      return undefined;
    };
    const sta = (s: SIM.State, p: SIM.Person, at: { x: number; y: number }, act = 'samla') => { p.x = at.x; p.y = at.y; p.task = { act, phase: 'do', tx: at.x, ty: at.y, until: s.now + 20 * HOUR, carry: 0 } as SIM.Task; };
    const narmast = (s: SIM.State, hot: { x: number; y: number }[]) => Math.min(...hot.flatMap(h => living(s).map(q => Math.hypot(q.x - h.x, q.y - h.y))));
    type Prov = { d: number; steg: number; borjar?: number; missar: number; inom: boolean };
    // hotet står AVST rutor från bybon: hur långt är nästa slag? Sedan går byn slag för slag tills någon är inom synhåll:
    // hur långt bort var hotet när de korta stegen började, och hur många slag var långa fast det var inom synhåll?
    const prov = (s: SIM.State, hot: () => { x: number; y: number }[]): Prov => {
      const r: Prov = { d: narmast(s, hot()), steg: SIM.nastaSteg(s), missar: 0, inom: false };
      for (let i = 0; i < 4000 && hot().length && !r.inom; i++) {
        const d = narmast(s, hot()), n = SIM.nastaSteg(s);
        if (n === STRID.kortSteg) r.borjar ??= d;
        r.inom = d < KLOCKA.faraSyn;
        if (r.inom && (n !== STRID.kortSteg || r.borjar === d)) r.missar++;
        SIM.step(s, n);
      }
      return r;
    };
    const rovare = (anfaller: boolean) => {
      const s = ny(), m = mitt(s), at = platsVid(s, m, AVST);
      if (!at) return undefined;
      for (const p of living(s)) sta(s, p, m, 'sova');
      const f = rovarGang(s, 3, at, { anfaller });
      f.vantat = true; f.sedd = s.now; f.gissning = 3; f.till = s.now + 2 * SIM.MIN; // det väntande gänget går till anfall om två minuter
      const hot = () => rovarFlock(s, f);
      // avståndet räknas från den närmaste rövaren: flytta byborna så att hen står precis AVST rutor bort
      const n = hot().sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]!, l = Math.hypot(m.x - n.x, m.y - n.y);
      for (const p of living(s)) sta(s, p, { x: n.x + (m.x - n.x) / l * AVST, y: n.y + (m.y - n.y) / l * AVST }, 'sova');
      return prov(s, hot);
    };
    const rovarFlock = (s: SIM.State, f: SIM.Rovarflock) => s.rovare === f || (s.rovareFler ?? []).includes(f) ? SIM.rovarna(s, f).map(r => ({ x: r.x, y: r.y })) : [];
    // en ensam vuxen, de andra är borta: då håller ingen annan slaget kort
    const ensam = (s: SIM.State) => { const p = vuxna(s)[0]!; for (const q of living(s)) if (q !== p) q.died = s.now; s.tamdjur = []; return p; };
    const varg = () => {
      const s = ny(), m = mitt(s), p = ensam(s), ute = platsVid(s, m, 30), at = ute && platsVid(s, ute, AVST, q => Math.hypot(q.x - m.x, q.y - m.y) > 30);
      if (!ute || !at) return undefined;
      sta(s, p, ute, 'sova'); // hen sover ute och går inte undan
      s.vargar = [{ id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: at.x, y: at.y, mx: ute.x, my: ute.y, gar: s.now + 48 * HOUR, hunger: 0.9, gor: 'anfaller', byte: p.id }];
      const f = s.vargar[0]!;
      return prov(s, () => f.gor === 'anfaller' ? [f] : []);
    };
    const bin = () => {
      const s = ny(), m = mitt(s), p = ensam(s), at = platsVid(s, m, AVST);
      if (!at) return undefined;
      sta(s, p, m);
      s.retade = [{ x: at.x, y: at.y, slut: s.now + SIM.BIN.retadTid * SIM.MIN, st: 1 }];
      p.task = { act: 'promenad', phase: 'go', tx: at.x, ty: at.y, until: s.now + HOUR, carry: 0, dark: !SIM.isLight(s.now), why: 'prov' } as SIM.Task; // hen går rakt mot boet
      return prov(s, () => s.retade ?? []);
    };
    const hot = { 'gänget som väntar': rovare(false), 'gänget som anfaller': rovare(true), 'vargflocken som anfaller': varg(), 'det uppretade boet': bin() };
    // larmet: gänget väntar AVST rutor från den som sett det. De andra står i en rad med 25 rutor emellan (hörhållet är 30), och
    // en vuxen är utom hörhåll för alla, så att en budbärare springer. Samma by med spelets steg och med bara korta steg
    const larm = (steg: (s: SIM.State) => number) => {
      const s = ny(), m = mitt(s), at = platsVid(s, m, AVST);
      if (!at) return undefined;
      const f = rovarGang(s, 3, at); f.vantat = true; f.sedd = s.now; f.gissning = 3; f.till = s.now + 30 * SIM.MIN;
      const v = vuxna(s), langt = v.find(p => SIM.horsel(p) >= SIM.LARM.dov && SIM.ageOf(p, s.now) < SIM.ALDER.gammal && !SIM.isSick(p, s.now) && p !== v[0])!;
      const bort = (d: number) => (q: { x: number; y: number }) => Math.hypot(q.x - at.x, q.y - at.y) >= AVST + d;
      const rad = platsVid(s, m, 25, bort(0)), ute = rad && platsVid(s, rad, 40, q => bort(0)(q) && Math.hypot(q.x - m.x, q.y - m.y) > 34);
      if (!rad || !ute) return undefined;
      living(s).forEach((p, i) => sta(s, p, p === langt ? ute : p !== v[0] && i % 2 ? rad : m));
      v[0]!.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, om: [f.id] } }; v[0]!.task = undefined;
      const t0 = s.now, vet = () => living(s).filter(p => p.larm?.rovare).length;
      let korta = 0, slag = 0, alla: number | undefined;
      while (s.now < t0 + 10 * SIM.MIN && !f.anfaller) { const n = steg(s); slag++; if (SIM.nastaSteg(s) === STRID.kortSteg) korta++; SIM.step(s, n); if (vet() === living(s).length) alla ??= (s.now - t0) / 1000; }
      return { vet: vet(), folk: living(s).length, langt: !!langt.larm?.rovare, bud: s.stat?.rovarBud ?? 0, korta, slag, alla };
    };
    const nu = larm(SIM.nastaSteg), forut = larm(() => STRID.kortSteg), f1 = (x?: number) => x === undefined ? 'aldrig' : x.toFixed(1);
    return [
      ...Object.entries(hot).flatMap(([namn, r]): [string, boolean][] => r ? [
        [`${namn} ${f1(r.d)} rutor från närmaste bybo ger ett vanligt slag (${r.steg} s)`, Math.abs(r.d - AVST) < 0.5 && r.steg === KLOCKA.slag],
        [`${namn}: de korta stegen börjar ${f1(r.borjar)} rutor bort, innan någon är inom synhåll (${KLOCKA.faraSyn} rutor)`, r.inom && r.missar === 0 && (r.borjar ?? 0) >= KLOCKA.faraSyn && r.borjar! < AVST / 2],
      ] : [[`${namn} gick att ställa upp`, false]]),
      ...(nu && forut ? [
        [`larmet når alla ${nu.folk} (${nu.vet}), lika många som med bara korta steg (${forut.vet}), efter ${f1(nu.alla)} s mot ${f1(forut.alla)} s`, nu.vet === nu.folk && forut.vet === nu.vet],
        [`också den som är utom hörhåll, som en budbärare springer till (${nu.bud} bud mot ${forut.bud})`, nu.langt && forut.langt && nu.bud > 0 && forut.bud > 0],
        [`medan gänget väntar går byn i vanliga slag (${nu.korta} korta av ${nu.slag})`, nu.korta === 0 && nu.slag > 0],
      ] as [string, boolean][] : [['raden för larmet gick att ställa upp', false] as [string, boolean]]),
    ];
  },
};

SCENARIER.chanstid = {
  lang: true,
  text: 'Steg 16.3.384: de sista chanserna räknas per tid. Att en vargflock kommer, att den tar en kanin eller ett rådjur, jakten på vargarna och björnen, vanhelgandet, vindfällena och upptäckten av komposten händer ungefär lika många gånger under 200 timmar när raden räknas var tionde minut som en gång i timmen; vargarnas hunger växer lika mycket och regnet tvättar bort lika mycket. Björnjakten som räknas första gången (raden björnjakten i TAKTER) har slagets chans, inte en hel timmes',
  kor: () => {
    const { MIN, DAY, SEC } = SIM, TIM = 200, DELAR = 6;
    const jn = (v: number) => v.toFixed(1);
    // händelserna per 200 timmar, som medel av varv omgångar: timmen räknas i en eller sex delar, och efter en händelse börjar nästa timme
    // om från samma läge, så att det är chansen i en timme som jämförs
    const antal = (varv: number, delar: number, prov: (dt: number, tim: number, del: number) => boolean) => {
      let n = 0;
      for (let h = 0; h < TIM * varv; h++) for (let d = 0; d < delar; d++) if (prov(3600 / delar, h, (d + 1) / delar)) { n++; break; }
      return n;
    };
    const lika = (namn: string, varv: number, gor: () => ((dt: number, tim: number, del: number) => boolean) | undefined): [string, boolean] => {
      const a = gor(), b = gor();
      if (!a || !b) return [`${namn} gick att ställa upp`, false];
      const hel = antal(varv, 1, a), delat = antal(varv, DELAR, b);
      return [`${namn}: ${jn(hel / varv)} gånger på 200 timmar räknat en gång i timmen, ${jn(delat / varv)} räknat var tionde minut (${varv} omgångar)`, hel >= 100 && Math.abs(delat - hel) < 0.2 * hel];
    };
    const rad = (namn: string) => SIM.TAKTER.find(t => t.namn === namn)!;
    const kor1 = (s: SIM.State, namn: string, dt: number) => rad(namn).fn(s, dt, { dt, t0: s.now - dt * SEC, now: s.now, ai: SIM.ageIndex(s), ppl: living(s), social: [] });

    // ---------- vargarna ----------
    const flock = (s: SIM.State, x: number, y: number, mer: Partial<SIM.Vargflock> = {}) => { const f: SIM.Vargflock = { id: s.vargNr = (s.vargNr ?? 0) + 1, vargar: [10_000_008, 10_000_009], x, y, mx: x, my: y, gar: s.now + 48 * HOUR, hunger: 0.9, gor: 'stryker', ...mer }; s.vargar = [f]; return f; };
    const kommer = () => {
      const s = SIM.createState(1, START);
      for (let i = 0; i < 40 && !SIM.iIstiden(SIM.ageIndex(s)); i++) s.now += DAY;
      if (!SIM.iIstiden(SIM.ageIndex(s))) return undefined;
      return (dt: number) => { SIM.vargTimme(s, dt); const kom = !!s.vargar?.length; s.vargar = undefined; return kom; };
    };
    // en hungrig flock intill ett byte: samma läge efter varje fångst, men slumpen går vidare
    const byte = (stat: 'vargKanin' | 'vargRadjur') => () => {
      const bas = SIM.createState(1, START); klockan(bas, 12);
      const plats = (s: SIM.State) => stat === 'vargKanin' ? SIM.grupperOf(s).find(g => g.n > 0) : SIM.flockGrupper(s, SIM.FLOCKARTER.radjur).find(g => g.n > 0);
      for (let i = 0; i < 400 && !plats(bas); i++) bas.now += HOUR;
      const g = plats(bas);
      if (!g) return undefined;
      let s = SIM.cloneState(bas); flock(s, g.x, g.y);
      return (dt: number) => {
        const fore = s.stat?.[stat] ?? 0;
        s.vargar![0]!.hunger = 0.9; SIM.vargTimme(s, dt);
        if ((s.stat?.[stat] ?? 0) === fore) return false;
        const rngs = s.rngs; s = SIM.cloneState(bas); s.rngs = { ...rngs }; flock(s, g.x, g.y);
        return true;
      };
    };
    const hunger = (delar: number) => {
      const s = SIM.createState(1, START), f = flock(s, 1, 1, { hunger: 0 });
      s.djurDoda = []; for (let i = 0; i < 6 * delar; i++) SIM.vargTimme(s, 3600 / delar); // under kaninHunger: inget byte tas
      return f.hunger;
    };
    // ett slag i taget: raden vargarnas timme i TAKTER räknas när timmen börjar, med tiden sedan sist (steg 16.3.385)
    const hungerSlag = () => {
      const s = SIM.createState(1, START), f = flock(s, 1, 1, { hunger: 0 });
      s.now = Math.ceil(s.now / HOUR) * HOUR; f.gar = s.now + 48 * HOUR;
      for (let i = 0; i < 6 * 6; i++) SIM.taktRader(s, ['vargarnas timme', 'vargarna'], 600);
      return f.hunger;
    };
    const jagare = (s: SIM.State) => {
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40], ['k', 33]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 60, bar: 60 });
      const v = living(s).filter(q => ageOf(q, s.now) >= 18 && ageOf(q, s.now) < 50);
      for (const q of v) { SIM.addTool(s, 'flintspjut', q).hos = q.id; q.pot.mod = 18; q.pot.styrka = 16; }
      return v;
    };
    const ledig = (s: SIM.State) => { for (const q of living(s)) q.task = undefined; };
    const vargjakt = () => {
      const s = SIM.createState(1, START); klockan(s, 10); tandEld(s);
      const v = jagare(s), c = SIM.bynsMitt(s);
      const ny = () => { ledig(s); flock(s, c.x + 14, c.y, { hunger: 0, sedd: s.now, sag: v[0]!.id }); };
      ny();
      return (dt: number) => { s.vargar![0]!.hunger = 0; SIM.vargTimme(s, dt); const blev = !!s.vargar![0]!.jagare; if (blev) ny(); return blev; };
    };

    // ---------- björnen ----------
    const bjornBy = () => {
      const s = SIM.createState(6, START);
      for (let i = 0; i < 60 * 72; i++, s.now += 20 * MIN) if (SIM.bjornarOf(s).length === 1 && SIM.isLight(s.now) && SIM.isLight(s.now + HOUR)) break;
      if (SIM.bjornarOf(s).length !== 1) return undefined;
      const v = jagare(s), ny = () => { ledig(s); s.bjornJakt = { ar: SIM.yearNo(s, s.now), sedd: s.now, sag: v[0]!.id }; };
      ny();
      return { s, ny };
    };
    const bjornjakt = () => {
      const b = bjornBy();
      return b && ((dt: number) => { SIM.bjornjaktTimme(b.s, dt); const blev = !!b.s.bjornJakt!.jagare; if (blev) b.ny(); return blev; });
    };
    // raden björnjakten räknas första gången: slaget har slagets chans, och räknades den för en timme sedan har det timmens (sist: när)
    const direkt = (sist?: (nu: number) => number) => {
      const b = bjornBy();
      if (!b) return -1;
      let n = 0;
      b.s.bjornMott = { ar: SIM.yearNo(b.s, b.s.now), ids: living(b.s).map(q => q.id) }; // ingen möter björnen på nytt
      const t0 = b.s.now;
      for (let i = 0; i < TIM; i++) { b.s.now = t0; b.ny(); b.s.takter = sist ? { björnjakten: sist(t0) } : {}; SIM.taktRader(b.s, ['björnen', 'björnjakten'], 10); if (b.s.bjornJakt!.jagare) n++; }
      return n;
    };

    // ---------- tron, skogen och komposten ----------
    const vanhelgat = () => {
      const { s, tr } = medTro();
      const annan: SIM.Tro = { ...tr, id: 2, namn: 'Den andra tron', sk: {} };
      s.tron = [{ ...tr, sk: { ...tr.sk, oppen: 100 } }, annan];
      const h: SIM.HeligPlats = { x: 5, y: 5, k: Object.keys(SIM.HELIGA_PLATSER)[0] as SIM.HeligPlats['k'], tro: 2, t: s.now, om: '' };
      s.heliga = [{ ...h }];
      return (dt: number) => { SIM.vanhelga(s, dt / 3600); const blev = !!s.heliga![0]!.skandad; if (blev) s.heliga = [{ ...h }]; return blev; };
    };
    // vindfällena: antalet träd under 200 timmar med hård vind (skogen är hel igen inför varje timme)
    const storm = (() => { const s = SIM.createState(1, START), t: number[] = []; for (let x = Math.ceil(s.now / HOUR) * HOUR, i = 0; i < 24 * 1500 && t.length < TIM; i++, x += HOUR) if ([0, 1, 2, 3, 4, 5].every(k => SIM.vaderNu(s, x + k * 10 * MIN).vind > SIM.VINDFALL.fran + 0.05 && !SIM.tornadoNu(s, x + k * 10 * MIN))) t.push(x); return t; })();
    const fallna = (delar: number) => {
      const s = SIM.createState(1, START), g = SIM.groundOf(s), trad = g.trees.slice();
      for (const x of storm) { g.trees.set(trad); s.stockar = []; s.stubbar = []; for (let d = 0; d < delar; d++) { s.now = x + d * HOUR / delar; kor1(s, 'vindfallen', 3600 / delar); } }
      return s.stat?.vindfall ?? 0;
    };
    const kompost = () => {
      const s = SIM.createState(1, START), p = vuxna(s)[0]!, t0 = Math.ceil(s.now / HOUR) * HOUR;
      p.tek = { ...p.tek, odling: 1 }; s.stationer = [];
      s.sophog = { x: 5, y: 5, n: SIM.REST.upptack + 5 };
      return (dt: number, tim: number, del: number) => { s.now = t0 + (tim + del) * HOUR; kor1(s, 'stepKompost', dt); const kom = SIM.knows(p, 'kompost'); if (kom) for (const q of living(s)) delete q.tek?.kompost; return kom; };
    };
    // regnet: hur många timmar äldre blodet och fläcken ute blir under 200 timmar i det väder som är
    const regn = (delar: number) => {
      const s = SIM.createState(5, START), c = SIM.bynsMitt(s); let t = Math.ceil(s.now / HOUR) * HOUR;
      for (let i = 0; i < 24 * 100 && !(SIM.vaderNu(s, t).nb > 0.3 && !SIM.vaderNu(s, t).sno); i++) t += HOUR;
      s.now = t; SIM.blodas(s, c.x + 3.5, c.y + 3.5, 'forblodning', 1);
      s.flackar = [{ k: 'toa', i: Math.floor(c.y + 5) * SIM.W + Math.floor(c.x + 5), n: 1, t }];
      const b0 = SIM.blodOf(s)[0]!.t;
      for (let i = 0; i < TIM * delar; i++) { s.now = t + (i + 0.5) * HOUR / delar; kor1(s, 'regnetTvattar', 3600 / delar); }
      return { blod: (b0 - SIM.blodOf(s)[0]!.t) / HOUR, flack: (t - s.flackar[0]!.t) / HOUR };
    };

    const h1 = hunger(1), h6 = hunger(DELAR), hs = hungerSlag(), f1 = fallna(1), f6 = fallna(DELAR), r1 = regn(1), r6 = regn(DELAR);
    const nyss = direkt(), forra = direkt(nu => nu + 10 * SEC - HOUR);
    return [
      lika('en vargflock kommer', 40, kommer),
      lika('flocken tar en kanin', 4, byte('vargKanin')),
      lika('flocken tar ett rådjur', 4, byte('vargRadjur')),
      [`vargarnas hunger växer lika mycket på sex timmar (${h1.toFixed(3)} en gång i timmen, ${h6.toFixed(3)} var tionde minut, ${hs.toFixed(3)} slag för slag)`, h1 > 0 && Math.abs(h1 - 6 * SIM.VARG.hungerTim) < 1e-9 && Math.abs(h6 - h1) < 1e-9 && Math.abs(hs - h1) < 1e-9],
      lika('jakten på vargarna', 4, vargjakt),
      lika('jakten på björnen', 4, bjornjakt),
      [`björnjakten i det första slaget raden räknas: ${nyss} av ${TIM}, mot ${forra} av ${TIM} när en timme gått`, nyss >= 0 && nyss <= TIM * 0.03 && forra > TIM * 0.15],
      lika('en helig plats vanhelgas', 3000, vanhelgat),
      [`vindfällena: ${f1} träd på ${storm.length} timmar hård vind räknat en gång i timmen, ${f6} räknat var tionde minut`, storm.length === TIM && f1 >= 100 && Math.abs(f6 - f1) < 0.2 * f1],
      lika('komposten upptäcks', 100, kompost),
      [`regnet gör blodet ${jn(r1.blod)} timmar äldre på 200 timmar räknat en gång i timmen, ${jn(r6.blod)} räknat var tionde minut, och fläcken ${jn(r1.flack)} och ${jn(r6.flack)}`, r1.blod > 0 && r1.flack > 0 && Math.abs(r6.blod - r1.blod) < 0.05 * r1.blod && Math.abs(r6.flack - r1.flack) < 0.05 * r1.flack],
    ];
  },
};

SCENARIER.taktrader = {
  env: { BALANS: 'kult.vanhelgaChans=1,bjornjakt.chans=1' }, // varje gång raden räknas händer det, så att gångerna går att räkna
  text: 'Steg 16.3.385: inga dolda klockor i systemen. Vargarnas timme (hungern), björnjakten och vanhelgandet räknas så ofta som deras rad i TAKTER säger, en gång i timmen och en gång om dygnet, och med en annan period på raden ändras hur ofta de räknas, medan hungern växer lika mycket. Raderna vargarna, björnen och kultTimme räknar dem inte själva, och en sparad by läses in utan fältet timme',
  kor: () => {
    const { SEC } = SIM, rad = (namn: string) => SIM.TAKTER.find(t => t.namn === namn);
    // raderna räknade slag för slag i tim timmar: gångerna hant såg att något hände. Den nya byns första räkning går direkt och räknas inte
    const rakna = (s: SIM.State, namn: string[], tim: number, slag: number, hant: () => boolean) => {
      SIM.taktRader(s, namn, slag); hant();
      const till = s.now + tim * HOUR;
      let n = 0;
      while (s.now < till) { SIM.taktRader(s, namn, slag); if (hant()) n++; }
      return n;
    };
    const varg = (namn: string[]) => {
      const s = SIM.createState(1, START), f: SIM.Vargflock = { id: s.vargNr = 1, vargar: [10_000_008, 10_000_009], x: 1, y: 1, mx: 1, my: 1, gar: s.now + 48 * HOUR, hunger: 0, gor: 'stryker' };
      s.now = Math.ceil(s.now / (2 * HOUR)) * 2 * HOUR; s.vargar = [f];
      let h = 0; // timmarna är så få att hungern inte når kaninHunger: inget byte tas
      const n = rakna(s, namn, 6, SIM.KLOCKA.slag, () => { const vaxt = f.hunger !== h; h = f.hunger; return vaxt; });
      return { n, vaxt: h };
    };
    // jägare med spjut och en björn som är här i fyra ljusa timmar, där jägarna kan nå den varje halvtimme; varje jakt som kallas nollställs
    const bjorn = (namn: string[]) => {
      const s = SIM.createState(6, START);
      const har = (t: number) => { const b = SIM.bjornarOf({ ...s, now: t } as SIM.State); return b.length === 1 && SIM.isLight(t) && !!jaktPlatsVid(s, b[0]!.x, b[0]!.y); };
      s.now = Math.ceil(s.now / (2 * HOUR)) * 2 * HOUR;
      for (let i = 0; i < 24 * 60 && ![0, 1, 2, 3, 4, 5, 6, 7, 8, 9].every(k => har(s.now + k * HOUR / 2)); i++) s.now += 2 * HOUR;
      for (const [x, a] of [['m', 30], ['k', 28], ['m', 35], ['k', 24], ['m', 40], ['k', 33]] as const) nyInvanare(s, x, a);
      setMat(s, { vilt: 60, bar: 60 });
      const v = vuxna(s).filter(q => ageOf(q, s.now) < 50);
      for (const q of v) { SIM.addTool(s, 'flintspjut', q).hos = q.id; q.pot.mod = 18; q.pot.styrka = 16; }
      s.bjornMott = { ar: SIM.yearNo(s, s.now), ids: living(s).map(q => q.id) }; // ingen möter björnen på nytt
      const ny = () => { for (const q of living(s)) q.task = undefined; s.bjornJakt = { ar: SIM.yearNo(s, s.now), sedd: s.now, sag: v[0]!.id }; };
      ny();
      return rakna(s, namn, 4, SIM.KLOCKA.slag, () => { const kallad = !!s.bjornJakt?.jagare; ny(); return kallad; });
    };
    const vanhelgat = (namn: string[]) => {
      const { s, tr } = medTro();
      s.tron = [{ ...tr, sk: { ...tr.sk, oppen: 100 } }, { ...tr, id: 2, namn: 'Den andra tron', sk: {} }];
      const ny = () => { s.heliga = [{ x: 5, y: 5, k: Object.keys(SIM.HELIGA_PLATSER)[0] as SIM.HeligPlats['k'], tro: 2, t: s.now, om: '' }]; };
      ny();
      return rakna(s, namn, 8 * 24, 60, () => { const skandad = !!s.heliga![0]!.skandad; if (skandad) ny(); return skandad; });
    };
    // med en annan period på raden (faktorn f gånger den i registret)
    const medPeriod = <T>(namn: string, f: number, gor: () => T): T => { const t = rad(namn)!, sek = t.sek; t.sek = sek * f; try { return gor(); } finally { t.sek = sek; } };
    const NAMN = [['vargarnas timme', 3600], ['björnjakten', 3600], ['vanhelgandet', 86400]] as const;
    const finns = NAMN.every(([n, sek]) => rad(n)?.sek === sek);
    if (!finns) return [['vargarnas timme, björnjakten och vanhelgandet har egna rader i TAKTER med perioden en timme, en timme och ett dygn', false]];
    const FAKTOR = [1, 0.5, 2] as const;
    const v = FAKTOR.map(f => medPeriod('vargarnas timme', f, () => varg(['vargarnas timme', 'vargarna'])));
    const b = FAKTOR.map(f => medPeriod('björnjakten', f, () => bjorn(['björnen', 'björnjakten'])));
    const h = FAKTOR.map(f => medPeriod('vanhelgandet', f, () => vanhelgat(['kultTimme', 'vanhelgandet'])));
    const utan = [varg(['vargarna']).n, bjorn(['björnen']), vanhelgat(['kultTimme'])];
    // en by som sparats med björnjaktens gamla fält
    const g = SIM.createState(1, START); g.bjornJakt = { ar: 1, sedd: g.now - 60 * SEC, sag: 1, x: 3, y: 4 };
    const gammal = JSON.parse(JSON.stringify(g)); gammal.v = 82; gammal.bjornJakt.timme = Math.floor(g.now / HOUR);
    const inlast = SIM.migrate(gammal).bjornJakt;
    return [
      ['vargarnas timme, björnjakten och vanhelgandet har egna rader i TAKTER med perioden en timme, en timme och ett dygn', finns],
      [`vargarnas hunger växer ${v[0]!.n} gånger på sex timmar, ${v[1]!.n} med en halv timme på raden och ${v[2]!.n} med två`, v[0]!.n === 6 && v[1]!.n === 12 && v[2]!.n === 3],
      [`och lika mycket vilken period raden än har (${v.map(x => x.vaxt.toFixed(3)).join(', ')})`, v.every(x => Math.abs(x.vaxt - 6 * SIM.VARG.hungerTim) < 1e-9)],
      [`beslutet om björnjakten tas ${b[0]} gånger på fyra timmar, ${b[1]} med en halv timme på raden och ${b[2]} med två`, b[0] === 4 && b[1] === 8 && b[2] === 2],
      [`vanhelgandet räknas ${h[0]} gånger på åtta dygn (åtta år i spelet), ${h[1]} med ett halvt dygn på raden och ${h[2]} med två`, h[0] === 8 && h[1] === 16 && h[2] === 4],
      [`utan de raderna räknar raderna vargarna, björnen och kultTimme dem inte själva (${utan.join(', ')})`, utan.every(n => n === 0)],
      ['en sparad by läses in utan fältet timme, och det byn vet om björnen är kvar', !!inlast && !('timme' in inlast) && inlast.x === 3 && inlast.sedd === g.bjornJakt.sedd],
    ];
  },
};

// Steg 16.3.386: nattens och skuggornas filter läser hela paletten. Sökningen efter närmaste färg görs här med lika många varv som
// i filtrets text, så att en färg som inte ryms i slingan byts mot en annan också i scenariot
SCENARIER.nattpalett = {
  text: 'Blått och lila på natten (16.3.386): nattens och skuggornas filter har lika många platser och varv som paletten har färger, varje rad i MORKARE är lika lång, och blå och lila kläder behåller sin färg i eldens ljus och byts mot sin egen rad i MORKARE i skymningen, på natten och i skuggan',
  kor: () => {
    const N = FARGER.length, filter = [['nattens', NATT_FRAG, ['uPal', 'uM1', 'uM2']], ['skuggornas', SKUGG_FRAG, ['uPal', 'uM1', 'uM2']]] as const;
    const platser = (frag: string, namn: string) => Number(new RegExp(`uniform vec[34] ${namn}\\[(\\d+)\\]`).exec(frag)?.[1]);
    // varven i slingorna som läser paletten: gränsen i den for-sats som står närmast före varje uPal[i]
    const varv = (frag: string) => [...frag.matchAll(/for \(int i = 0; i < (\d+); i\+\+\) \{\s*vec3 d = uPal\[i\]/g)].map(m => Number(m[1]));
    const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const narmast = (h: string, n: number) => { let bi = -1, bd = 1e9; const c = rgb(h); for (let i = 0; i < n; i++) { const d = rgb(FARGER[i]!).reduce((s, v, k) => s + (v - c[k]!) ** 2, 0); if (d < bd) { bd = d; bi = i; } } return bi; };
    const tyg = PALETT.filter(r => r.id === 'bla' || r.id === 'lila').flatMap(r => r.toner);
    // färgerna filtret verkligen får: de tre första kanalerna är färgen, och de fjärde i de tre listorna är det tredje steget
    const p = nattPalett(), tal = (f: Float32Array, i: number, k: number) => Math.round(f[i * 4 + k]! * 255);
    const steg = (i: number) => [[0, 1, 2].map(k => tal(p.uPal, i, k)), [0, 1, 2].map(k => tal(p.uM1, i, k)), [0, 1, 2].map(k => tal(p.uM2, i, k)), [tal(p.uPal, i, 3), tal(p.uM1, i, 3), tal(p.uM2, i, 3)]];
    const fel = FARGER.filter((_, i) => steg(i).some((c, m) => String(c) !== String(rgb(MORKARE[m]![i]!))));
    const rader = [...NATT_FRAG.matchAll(/uniform vec[34] \w+\[(\d+)\]/g)].reduce((s, m) => s + Number(m[1]), 0);
    return [
      ...filter.flatMap(([namn, frag, listor]): [string, boolean][] => {
        const pl = listor.map(l => platser(frag, l)), v = varv(frag), sok = Math.min(...pl, ...v);
        const byts = tyg.filter(h => FARGER[narmast(h, sok)] !== h);
        return [
          [`${namn} filter har plats för ${pl.join(', ')} färger (paletten har ${N})`, pl.every(x => x === N)],
          [`och slingorna går ${v.join(', ')} varv`, v.length === (frag.match(/= uPal\[i\](\.rgb)? - col/g) ?? []).length && v.length > 0 && v.every(x => x === N)],
          ['och inget fast 32 står kvar', !/\b32\b/.test(frag)],
          [`blått och lila tyg hittar sin egen färg (${byts.length ? byts.join(', ') + ' byts mot en annan' : tyg.join(', ')})`, tyg.length === 8 && byts.length === 0],
        ];
      }),
      [`varje rad i MORKARE är lika lång som paletten (${MORKARE.map(m => m.length).join(', ')})`, MORKARE.length === 4 && MORKARE.every(m => m.length === N)],
      [`nattens filter får rätt färg för varje färg i alla fyra stegen${fel.length ? ' utom ' + fel.join(', ') : ''}`, fel.length === 0 && p.uPal.length === N * 4 && p.uM1.length === N * 4 && p.uM2.length === N * 4],
      [`och listorna tar ${rader} av de 224 platser varje grafikkort har`, rader <= 210],
    ];
  },
};

// Steg 16.3.387: arbetets rörelse kommer ur slaget av arbete eller fältet rorelse i ACTS. Bilden prövas med samma figur som kartan
// ritar (kartFigur): under fyra slag i animationernas klocka ska armarna synas på mer än ett ställe
SCENARIER.arbetsrorelse = {
  text: 'Alla arbeten har en rörelse i bild (16.3.387): varje handling med ett slag av arbete ger en rörelse eller säger ingen, varje handling vid en station med sittplats ger en rörelse, armarna rör sig i bilden både på stolen med ryggen mot oss och stående, och ingen lista med handlingsnamn finns kvar i ui/arbetsbild.ts eller ui/manniskor.ts.',
  kor: () => {
    const acts = Object.entries(SIM.ACTS) as [string, SIM.ActDef][], rader = Object.keys(ARBETSRORELSER);
    const arbeten = acts.filter(([, d]) => d.slag), sager = (d: SIM.ActDef) => d.rorelse ?? (d.slag && SIM.SLAG_RORELSE[d.slag]);
    const utan = arbeten.filter(([a, d]) => !arbeteAv(a) && sager(d) !== 'ingen').map(([a]) => a);
    const okand = [...Object.values(SIM.SLAG_RORELSE), ...acts.flatMap(([, d]) => d.rorelse ?? [])].filter(r => r !== 'ingen' && !rader.includes(r));
    const slagUtan = Object.keys(SIM.SLAG).filter(k => !(k in SIM.SLAG_RORELSE));
    // hantverket, träet, bygget och odlingen är arbete med händerna: den som är stilla där säger det på sin egen rad
    const stilla = arbeten.filter(([, d]) => ['hantverk', 'tra', 'bygga', 'odla', 'samla', 'elda'].includes(d.slag!) && sager(d) === 'ingen');
    const sittande = (Object.entries(SIM.STATIONER) as [string, SIM.StationDef][]).filter(([, d]) => d.sitt).flatMap(([k, d]) => d.gor.map(a => [k, a as string] as const));
    // figuren i bilden: hur många olika bilder fyra slag ger, i en riktning och med benen som de står
    const figur = SIM.createState(1, START).people.find(p => SIM.ageOf(p, START) >= SIM.ALDER.vuxen)!, by = SIM.createState(1, START), q = skapad(by, figur);
    const bilder = (a: string, rikt: string, sitter: boolean) => {
      const A = arbeteAv(a);
      return A ? new Set([0, 1, 2, 3].map(i => { const b = arbetsBild(A, i); return JSON.stringify(Object.values(KARNA.kartFigur(q, rikt, sitter ? 'sitta' : b.ben, b.arm, {}))); })).size : 0;
    };
    const vidStol = sittande.filter(([, a]) => bilder(a, 'bak', true) < 2).map(([k, a]) => `${k}: ${a}`);
    const staende = arbeten.filter(([a]) => arbeteAv(a) && ['fram', 'bak', 'sida', 'vast'].some(r => bilder(a, r, false) < 2)).map(([a]) => a);
    const namnda = ['tvinna', 'tunika', 'skriva', 'lerkruka', 'tunna', 'smida', 'klippa', 'mjolka'], stillaNamnda = namnda.filter(a => bilder(a, 'sida', false) < 2);
    // listor med handlingsnamn i källkoden: en rad i ett register eller två handlingar bredvid varandra i en lista
    const kalla = (f: string) => readFileSync(new URL(`../../ui/${f}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    const andra = new Set([...rader, ...Object.keys(RORELSER), ...Object.keys(REDSKAP), ...Object.keys(STRIDBILD), ...PALETT.map(r => r.id as string)]);
    const egna = acts.map(([a]) => a).filter(a => !andra.has(a) && new RegExp(`'${a}'|[{,]\\s*${a}: `).test(kalla('arbetsbild.ts')));
    const listor = [...kalla('manniskor.ts').matchAll(/\[('\w+'(?:, *'\w+')+)\]/g)].map(m => m[1]!.split(/, */).map(x => x.slice(1, -1))).filter(l => l.filter(x => x in SIM.ACTS).length > 1);
    const smida = arbeteAv('smida');
    // en by som lever: den som gör ett arbete på sin plats rör sig i bilden, också med materialet i händerna, och den som går går
    const lever = testBy(20), sedda = new Set<string>(), stillaNu = new Set<string>(); let medBorda = 0;
    for (let i = 0; i < STEG_TIM * 2; i++) {
      SIM.step(lever, BEAT);
      for (const p of SIM.living(lever)) {
        const tk = p.task, d = tk?.phase === 'do' ? SIM.ACTS[tk.act] : undefined;
        if (!tk || !d?.slag || sager(d) === 'ingen') continue;
        const st = stalle(lever, { ligger: false, gor: tk.act, x: p.x, y: p.y, vidBank: false, rorde: false });
        if (arbeteNu(tk.act, { ligger: false, vidBank: false, st })) { sedda.add(tk.act); if (SIM.load(tk, lever) > 0) medBorda++; } else stillaNu.add(tk.act);
      }
    }
    const lage = (st: 'sta' | 'ga' | 'sitta' | 'ligga', vidBank = false, ligger = false) => !!arbeteNu('tvinna', { ligger, vidBank, st });
    return [
      [`varje slag av arbete har en standard${slagUtan.length ? ' utom ' + slagUtan.join(', ') : ''}, och varje namn är en rad i ARBETSRORELSER${okand.length ? ' utom ' + okand.join(', ') : ''}`, slagUtan.length === 0 && okand.length === 0],
      [`alla ${arbeten.length} handlingar med ett slag av arbete ger en rörelse eller säger ingen${utan.length ? ' utom ' + utan.join(', ') : ''}`, arbeten.length > 100 && utan.length === 0],
      [`den som är stilla i ett arbete med händerna säger det på sin rad (${stilla.map(([a]) => a).join(', ')})`, stilla.every(([, d]) => d.rorelse === 'ingen')],
      [`alla ${sittande.length} handlingar vid stationer med sittplats rör armarna i bilden, med ryggen mot oss på stolen${vidStol.length ? ' utom ' + vidStol.join(', ') : ''}`, sittande.length > 30 && vidStol.length === 0],
      [`och den som arbetar stående rör armarna åt alla håll${staende.length ? ' utom ' + staende.join(', ') : ''}`, staende.length === 0],
      [`den som tvinnar, syr, skriver, drejar, snickrar, smider, klipper och mjölkar rör armarna${stillaNamnda.length ? ' utom ' + stillaNamnda.join(', ') : ''}`, stillaNamnda.length === 0],
      ['smeden slår med klubban så att det sprutar gnistor', smida?.rorelse === 'sla' && smida.redskap === 'klubba' && smida.effekt === 'splitter'],
      [`i en by under två timmar rör sig alla som arbetar (${[...sedda].join(', ')})${stillaNu.size ? ' utom ' + [...stillaNu].join(', ') : ''}, också med materialet i händerna (${medBorda} gånger)`, sedda.size > 3 && stillaNu.size === 0 && medBorda > 0],
      ['vid bänken och stående, men inte den som går till nästa ruta, sitter någon annanstans eller ligger', lage('sta') && lage('sitta', true) && !lage('ga') && !lage('sitta') && !lage('ligga', false, true)],
      [`ingen handling har en egen rad i ui/arbetsbild.ts${egna.length ? ' utom ' + egna.join(', ') : ''}`, egna.length === 0 && acts.every(([, d]) => !d.slag || !d.rorelse || rader.includes(d.rorelse) || d.rorelse === 'ingen')],
      [`och ingen lista med handlingsnamn finns i ui/manniskor.ts${listor.length ? ' utom ' + listor.map(l => l.join(', ')).join(' och ') : ''}`, listor.length === 0 && !/\bSLA\b/.test(kalla('manniskor.ts'))],
    ];
  },
};

// Steg 16.3.388: den som klipper, mjölkar eller slaktar ett djur ritas på en ruta intill djuret och vänd mot det. Platsen
// kommer ur raderna i ARBETEN, så att den är den bilden får
SCENARIER.viddjuret = {
  text: 'Den som arbetar med ett djur står bredvid det (16.3.388): i en by med ett får som klipps, en get som mjölkas och ett djur som slaktas i en hage ger vidArbetet, som bilden frågar, en ruta intill djurets ruta, aldrig samma, och riktningen pekar mot djuret. Det gäller också när rutan söder om djuret är blockerad eller har hagens staket och när flera arbetar med samma djur.',
  kor: () => {
    // en by med en hage och ett djur av arten i den, som p kan arbeta med på sätt a
    const by = (a: SIM.Act, art: SIM.TamArtId, dygn: number) => {
      const s = SIM.createState(3, START); klockan(s, 10);
      const p = vuxna(s)[0], x = Math.floor(p.x) + 3, y = Math.floor(p.y);
      (s.stationer ??= []).push({ id: 9901, k: 'slaktbank', x: Math.floor(p.x) - 2, y, kvar: 0 }); SIM.touch(s);
      (p.tek ??= {}).kniv = 1; SIM.setAmount(s, 'kniv', 1); setFood(s, 200);
      SIM.addTool(s, 'lerkruka_mellan', p).hos = undefined;
      const h = { id: 1, x: x - 2, y: y - 2, w: 5, h: 5 }; s.hagar = [h]; s.staket = SIM.hageKant(s, h);
      const d = SIM.nyttTamdjur(s, art, x + 0.3, y + 0.7, undefined, s.now - dygn * SIM.DAY); d.hage = 1; d.hona = true;
      d.ull = a === 'klippa' ? 1 : 0; d.mjolk = a === 'mjolka' ? 1 : 0;
      return { s, p, d };
    };
    // håller riktningen mot djuret? sett från figurens ruta till djurets
    const mot = (va: { x: number; y: number; rikt: string }, d: { x: number; y: number }) => {
      const dx = Math.floor(d.x) - Math.floor(va.x), dy = Math.floor(d.y) - Math.floor(va.y);
      return Math.abs(dx) + Math.abs(dy) === 1 && ({ sida: dx === 1, vast: dx === -1, fram: dy === 1, bak: dy === -1 } as Record<string, boolean>)[va.rikt];
    };
    const ut: [string, boolean][] = [];
    for (const [a, art, dygn, namn] of [['klippa', 'far', 3, 'den som klipper ett får'], ['mjolka', 'get', 3, 'den som mjölkar en get'], ['avliva', 'far', 9, 'den som slaktar ett får i hagen']] as [SIM.Act, SIM.TamArtId, number, string][]) {
      const { s, p, d } = by(a, art, dygn), v = { act: 'vila', why: '', dur: 0 } as SIM.Val;
      const ok = !!SIM.ARBETEN.find(r => r.id === a)?.prova?.({ s, p, v, a: ageOf(p, s.now) } as never) && v.act === a && v.ref === d.id && !!v.spot;
      const q = v.spot ?? d, va = ok ? vidArbetet(s, a, q.x, q.y) : undefined;
      ut.push([`${namn} går till djuret${va ? ` och ritas på rutan ${va.x - Math.floor(d.x) - 0.5}, ${va.y - Math.floor(d.y) - 0.5} från det, vänd ${va.rikt}` : ', men ritas ovanpå det'}`, !!va && mot(va, d)]);
      // två vid samma djur, och fyra sidor: var och en på sin ruta och vänd mot djuret
      const tagna = new Set<number>(), alla = [0, 1, 2, 3].map(() => vidArbetet(s, a, q.x, q.y, tagna));
      ut.push([`och fler vid samma djur står på var sin sida, alla vända mot det (${alla.map(w => w?.rikt ?? '–').join(', ')})`, alla.every(w => !!w && !!mot(w, d)) && new Set(alla.map(w => `${w?.x},${w?.y}`)).size === 4]);
      // är rutan söder om djuret blockerad av en station står hen på en annan sida
      s.stationer!.push({ id: 9902, k: 'slaktbank', x: Math.floor(d.x), y: Math.floor(d.y) + 1, kvar: 0 }); SIM.touch(s);
      const om = vidArbetet(s, a, q.x, q.y);
      ut.push([`är rutan söder om djuret upptagen står hen på en annan (${om?.rikt ?? '–'})`, !!om && !!mot(om, d) && om.rikt !== 'bak']);
      // vid hagens södra kant är rutan söder om djuret staketet: ingen ritas i det
      const kant = { x: d.x, y: s.hagar![0].y + s.hagar![0].h - 0.5 }, vk = vidArbetet(s, a, kant.x, kant.y);
      ut.push([`vid hagens kant står hen inte i staketet (${vk?.rikt ?? '–'})`, !!vk && !!mot(vk, kant) && SIM.harStaket(s, Math.floor(kant.x) + (Math.floor(kant.y) + 1) * SIM.W) && !SIM.harStaket(s, Math.floor(vk.x) + Math.floor(vk.y) * SIM.W)]);
    }
    return ut;
  },
};

// Steg 16.3.389: kronorna runt det markerade blir genomskinliga. Listan är den som drawTona ger till tonaTrad (naraPlatser)
SCENARIER.markeradkrona = {
  text: 'Kronorna runt det markerade blir genomskinliga (16.3.389): när en stubbe, en station, en hög, en stock, en grav, en fältruta eller en lagerruta med ett träd intill är markerad finns platsen i listan som tonaTrad får, tillsammans med folkets platser. Den är borta när rutan stängs eller något annat markeras, och ett markerat träd ger ingen plats i listan utan skickas som förut för sig.',
  kor: () => {
    const s = SIM.createState(3, START); klockan(s, 10); setByn(s);
    const p = vuxna(s)[0], folk = [{ x: p.x, y: p.y }], W = SIM.W;
    const x = Math.floor(p.x) + 4, y = Math.floor(p.y), trad = y * W + x + 1;
    SIM.groundOf(s).trees[trad] = 1; // trädet står intill
    s.stubbar = [{ x, y, t: s.now }];
    s.stockar = [{ id: 9905, x: x + 0.4, y: y + 1.4, ved: 4 } as never];
    (s.stationer ??= []).push({ id: 9901, k: 'slaktbank', x, y: y + 3, kvar: 0 }); SIM.touch(s);
    const st = SIM.stationById(s, 9901)!, { w, h } = SIM.storlekAv(st);
    const f = { id: 77, x: x + 3, y, w: 2, dir: 1, n: 4 } as never as SIM.Falt; (s.falt ??= []).push(f);
    SIM.setAmount(s, 'ved', 3000); nyBild(); // mer än lagret rymmer, så att en hög ligger på marken
    const lista = () => naraPlatser(folk, []), har = (q: { x: number; y: number }) => lista().some(r => r.x === q.x && r.y === q.y);
    const xy = (i: number) => ({ x: i % W, y: Math.floor(i / W) });
    const ut: [string, boolean][] = [];
    // markera, pröva att platserna och bara de är med utöver folket, och stäng rutan
    const prova = (namn: string, markera: () => void, platser: { x: number; y: number }[]) => {
      markera();
      const med = platser.length > 0 && platser.every(har) && lista().length === folk.length + platser.length && valtTrad() === undefined && har(folk[0]);
      ui.tab = undefined;
      ut.push([`${namn}: platsen finns i listan medan rutan är öppen (${platser.length} ${platser.length === 1 ? 'ruta' : 'rutor'}) och är borta när den stängts`, med && lista().length === folk.length]);
    };
    const sak = (k: string) => () => { ui.sak = k; ui.tab = 'sak'; };
    try {
      ut.push(['utan markering finns bara folket i listan', lista().length === folk.length]);
      prova('en markerad stubbe', sak(`u:${y * W + x}`), [{ x, y }]);
      const alla = Array.from({ length: w * h }, (_, i) => ({ x: st.x + i % w, y: st.y + Math.floor(i / w) }));
      prova('en markerad station', () => { ui.stationId = st.id; ui.tab = 'station'; }, alla);
      prova('en markerad stock', sak('v:9905'), [{ x, y: y + 1 }]);
      prova('en markerad grav', sak(`g:${y * W + x - 1}`), [{ x: x - 1, y }]);
      prova('en markerad lagerruta (en stack på den)', sak(`s:${x},${y + 2},ved`), [{ x, y: y + 2 }]);
      prova('en markerad fältruta', () => { ui.faltId = 77; ui.faltRuta = 2; ui.tab = 'falt'; }, [xy(SIM.faltRuta(f, 2))]);
      const z = SIM.zonesOf(s)[0];
      prova('en markerad lagerplats', () => { ui.lagerNr = 0; ui.tab = 'lager'; }, Array.from({ length: z.w * z.h }, (_, i) => ({ x: z.x + i % z.w, y: z.y + Math.floor(i / z.w) })));
      // en hög utanför lagret, en som finns i byn
      const hog = SIM.pilesOf(s).find(q => q.out);
      if (hog) prova('en markerad hög', () => { ui.hogAt = { x: hog.x, y: hog.y }; ui.tab = 'hog'; }, [{ x: hog.x, y: hog.y }]);
      else ut.push(['byn har en hög utanför lagret att markera', false]);
      // något annat markeras: den förra platsen är borta
      sak(`u:${y * W + x}`)(); const fore = har({ x, y }); ui.stationId = st.id; ui.tab = 'station';
      ut.push(['markeras stationen efter stubben är stubbens plats borta', fore && !har({ x, y }) && har(st)]);
      // trädet: ingen plats i listan, men rutan skickas för sig
      sak(`r:${trad}`)();
      ut.push(['ett markerat träd ger ingen plats i listan, och dess ruta skickas för sig som förut', lista().length === folk.length && !har(xy(trad)) && valtTrad() === trad]);
      ui.tab = undefined;
      ut.push(['och är rutan stängd är inget träd valt', valtTrad() === undefined]);
    } finally { ui.tab = undefined; ui.sak = ''; ui.stationId = -1; ui.faltId = -1; ui.faltRuta = -1; }
    const kod = readFileSync(new URL('../../ui/tona.ts', import.meta.url), 'utf8');
    ut.push(['bilden ger samma lista till tonaTrad', /tonaTrad\(pt, naraPlatser\(nara, djurSynliga\(\)\), W, H, valtTrad\(\)\)/.test(kod)]);
    return ut;
  },
};

// Steg 16.3.390: varje gäst på kartan har en figur, ett namn och en sida (GASTER i ui/gaster.ts)
SCENARIER.gastfigur = {
  text: 'Följet, fången och besökaren syns på kartan (16.3.390): en by med en karavan, en fånge och en besökare ger en gäst i gaster() för var och en, med namn, plats och det hen gör, och varje levande gäst på kartan har en rad. Den som dött, är ute ur kartan eller står utanför den har ingen. Personsidan öppnas för var och en, följet syns där det går och sitter, fången har sina egna rader, och besökaren i en väckt by har samma ansikte och familj som hemma',
  kor: () => {
    utanWebblasare();
    const s = SIM.cloneState(testBy(3, x => !!x.varld?.rader?.length && !x.handlare && !x.people.some(p => p.gast && p.died === undefined))), vl = s.varld!;
    // karavanen genom spelets egen väg in
    const rad = SIM.klanerOf(s).map(k => k.rad).find(nr => nr !== undefined && vl.rader!.some(r => r.nr === nr))!, r = vl.rader!.find(x => x.nr === rad)!;
    r.tal.folk = 80; r.tal.rikedom = 100000; r.tek = [...new Set([...r.tek, 'ryggsack', 'vagn'])];
    handlarenKommer(s, rad, SIM.packaRad(r, () => 0.5, () => 100000, 'vagn', 'oxe'));
    const h = s.handlare!, folje = SIM.gasterNu(s, 'folje');
    // fången: en rövare som ger upp
    const [v] = vuxna(s), rov = SIM.rovarna(s, rovarGang(s, 2, { x: v.x + 3, y: v.y }));
    SIM.geUpp(s, rov[0]);
    const fange = SIM.gasterNu(s, 'fange')[0];
    delete fange.gast!.spar; // gänget ställdes här direkt, utan att gå hit från kanten
    const ny = (sort: SIM.GastSort, namn: string) => { const p = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn, sex: 'k', fodd: s.now - 30 * SIM.DAY, rad: { sort, fas: 'kommer', hemRad: rad }, x: v.x, y: v.y, nyckel: 7000 + namn.length }); s.people.push(p); return p; };
    const besok = ny('besok', 'Besa');
    setByn(s);
    const lista = () => gaster(s.now), i = (p: SIM.Person) => lista().find(g => g.id === p.id);
    const vid = (p: SIM.Person) => { const g = i(p); return !!g && g.namn === p.name && Math.hypot(g.x - p.x, g.y - p.y) < 0.01 && !!g.gor && SIM.inMap(g.x, g.y); };
    const ut: [string, boolean][] = [];
    ut.push([`karavanens följe är gäster på kartan (${folje.length} i följet, ${folje.filter(vid).length} i listan)`, folje.length > 0 && folje.every(vid)]);
    ut.push([`fången (${i(fange)?.gor}) och besökaren (${i(besok)?.gor}) är gäster på kartan med namn och plats`, vid(fange) && vid(besok) && i(fange)!.sort === 'Fånge' && i(besok)!.sort === 'Besökare' && i(besok)!.fran === SIM.byPlats(vl, rad)?.namn]);
    // följet syns där det går, också mellan slagen, och sitter sedan i lägret
    const pa = (t: number) => folje.map(p => gaster(t).find(g => g.id === p.id)!).map(g => Math.hypot(g.x - h.lager!.x, g.y - h.lager!.y));
    const t1 = h.fran.t + 60 * SIM.SEC, n1 = pa(t1), n2 = pa(t1 + 1000);
    h.fas = 'handlar'; h.gar = s.now + 10 * SIM.HOUR; h.affar = undefined; h.ko = []; SIM.step(s, BEAT); nyBild();
    ut.push([`följet närmar sig lägret i bilden mellan två slag, och sitter där när ledaren handlar (${i(folje[0])?.gor})`, n1.every((d, j) => n2[j] < d) && pa(s.now).every(d => d < 2) && folje.every(vid) && folje.every(p => i(p)!.gor === SIM.ACTS.gastLager.namn)]);
    // varje sort har en rad, och varje levande gäst på kartan finns i listan
    for (const sort of Object.keys(SIM.GASTSORTER) as SIM.GastSort[]) if (!SIM.gasterNu(s, sort).length) ny(sort, `Ny${sort}`);
    const levande = s.people.filter(p => p.gast && p.died === undefined && p.left === undefined), l = lista();
    ut.push([`varje levande gäst på kartan har en rad, alla ${new Set(levande.map(p => p.gast!.sort)).size} sorterna (${l.length} av ${levande.length})`, new Set(levande.map(p => p.gast!.sort)).size === Object.keys(SIM.GASTSORTER).length && l.length === levande.length && levande.every(p => i(p)?.p === p && !!i(p)!.gor && !!i(p)!.liv)]);
    const namn = new Set(skyltFolk(s).map(p => p.id));
    ut.push(['och var och en kan ha sin namnskylt', l.every(g => namn.has(g.id))]);
    // sidan öppnas för var och en
    const sida = (p: SIM.Person) => { ui.selected = p.id; ui.personDel = 'om'; const x = person.html(); ui.selected = undefined; return x; };
    ut.push(['personsidan öppnas för varje gäst, med namnet och sorten', levande.every(p => { const x = sida(p); return x.includes(p.name) && x.includes(i(p)!.sort) && !x.includes('lämnat byn'); })]);
    fange.fange = { hus: 1, t: s.now - 2 * SIM.DAY, varfor: 'Tagen till fånga i en strid med rövare' };
    ut.push(['fångens sida säger hur länge hen suttit inne, och följets vem det följer', /Fånge<\/dt><dd[^>]*>2 dygn/.test(sida(fange)) && new RegExp(`Följer</dt><dd[^>]*>${SIM.hp(s, h).name}`).test(sida(folje[0]))]);
    // den som inte är på kartan ritas inte
    besok.ute = s.now; const ute = !i(besok); besok.ute = undefined;
    const x0 = besok.x; besok.x = -1; const utanfor = !i(besok); besok.x = x0;
    const ater = !!i(besok); besok.died = s.now;
    ut.push(['den som är ute ur kartan, står utanför den eller har dött har ingen figur', ute && utanfor && ater && !i(besok)]);
    // den som burits syns där hen lagts ner och inte där vägen slutade
    fange.gast!.spar = [s.now - 5000, 3, 3]; ut.push(['fången som burits syns där hen är', vid(fange)]);

    // besökarna i en väckt by är huvudbyns egna: samma ansikte och familj som hemma
    const b = SIM.cloneState(testBy(3)), mal = grannby(b.varld!, SIM.byPlats(b.varld!, b.varld!.huvud!)!, 0), bv = SIM.vackTest(b, mal.by!)!;
    const res = vuxna(b).find(p => SIM.childrenOf(b, p).length || p.partner !== undefined)!, sl = SIM.nyttSallskap(b, res, mal.nr, 'handel')!;
    sl.skede = 'framme'; sl.framme = b.now; setByn(b);
    const hemma0 = JSON.stringify(skapad(b, res).del.nasa) + skapad(b, res).har, slakt = [b.people.find(p => p.id === res.partner)?.name, ...SIM.childrenOf(b, res).map(p => p.name)].filter(n => n !== undefined);
    SIM.gaBort(b, res); SIM.besokIn(b, sl);
    try {
      gaIn(bv);
      const g = gaster(bv.now).find(q => q.namn === res.name);
      ut.push([`besökaren i den väckta byn syns där hen är och är från huvudbyn (${g?.fran})`, !!g && g.sort === 'Besökare' && g.x === g.p.x && g.y === g.p.y && g.fran === SIM.bynsNamn(b)]);
      ut.push([`hen har samma ansikte som hemma och sin egen familj (${slakt.join(', ')})`, !!g && JSON.stringify(skapad(bv, g.p).del.nasa) + skapad(bv, g.p).har === hemma0 && slakt.length > 0 && slakt.every(n => g.liv.familj.some(f => f.namn === n))]);
      ui.selected = g?.id; ui.personDel = 'om'; const x = person.html();
      ut.push(['och sidan visar familjen hemma, ingen ur byn hen besöker', slakt.every(n => x.includes(n!)) && !/class="famp/.test(x)]);
    } finally { ui.selected = undefined; gaHem(); }
    return ut;
  },
};

// Steg 16.3.391: kartan är ett steg mörkare i skymningen, två på natten och tre bara mitt i natten
SCENARIER.nattsteg = {
  text: 'Natten har två mörka steg och mitt i natten tre (16.3.391): med klar himmel är kartan 0 steg mörkare kl. 12, 1 kl. 19, 2 kl. 21, 3 kl. 01, 2 kl. 05 och 1 kl. 07. Tre steg är det bara mellan kl. 22 och 04, mörkret växer hela kvällen och minskar hela morgonen, och kartan och regnet läser samma mörker',
  kor: () => {
    const dag = new Date(START).setHours(0, 0, 0, 0), vid = (h: number) => morkerSteg(new Date(dag).setHours(Math.floor(h), Math.round(h % 1 * 60), 0, 0));
    const ut: [string, boolean][] = ([[12, 0], [19, 1], [21, 2], [1, 3], [5, 2], [7, 1]] as const).map(([h, m]) => [`kl. ${String(h).padStart(2, '0')} är kartan ${m} steg mörkare (${vid(h)})`, Math.abs(vid(h) - m) < 1e-9]);
    const kvart = Array.from({ length: 96 }, (_, i) => i / 4), tre = kvart.filter(h => vid(h) > DJUPNATT - 1);
    ut.push([`tre steg är det bara mellan kl. 22 och 04 (${tre.length / 4} timmar)`, tre.length === 24 && tre.every(h => h >= 22 || h < 4)]);
    ut.push(['mörkret växer hela kvällen och minskar hela morgonen, aldrig över tre steg', kvart.every(h => vid(h) <= DJUPNATT && (h === 0 || (h > 12 ? vid(h) >= vid(h - 0.25) : vid(h) <= vid(h - 0.25))))]);
    const kod = (f: string) => readFileSync(new URL(`../../ui/${f}.ts`, import.meta.url), 'utf8');
    ut.push(['kartan ritas med det mörkret och vädret ovanpå, högst tre steg', /klocka = morkerSteg\(t\), m = klocka > 0 \? klocka \+ vaderMork\(t\) : 0/.test(kod('terrang')) && /stallNatt\(mork, world, Math\.min\(DJUPNATT, m\)/.test(kod('terrang'))]);
    ut.push(['och regnet tar sina färger ur samma mörker', /steg: morkerPa\(/.test(kod('nederbord')) && /fallNu\(v, ms, /.test(kod('vaderbild')) && /if \(!sattMorker\(m, performance\.now\(\)\)\)/.test(kod('natt'))]);
    return ut;
  },
};

// Steg 16.3.392: symbolerna över huvudet frågar samma funktion (symbolOver i ui/symbolplats.ts)
SCENARIER.symbolhojd = {
  text: 'Handlarens bubbla och handslaget står ovanför huvudet (16.3.392): för en vuxen, ett barn, ett småbarn och handlaren, stående, gående, sittande och liggande, ligger nederkanten av aktivitetens symbol, pratbubblan och handslaget ovanför figurens översta punkt, också när symbolen gungar, och mitt för figuren. Ett godkänt byte ger handslaget på båda så länge det syns och sedan inte mer, och bilden har ingen egen höjd för någon symbol',
  kor: () => {
    utanWebblasare();
    const s = SIM.cloneState(testBy(3, x => !x.handlare)), [v, w] = vuxna(s), ut: [string, boolean][] = [];
    v.x = 20.5; v.y = 20.5;
    const h = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn: 'Handlaren', sex: 'm', fodd: s.now - 40 * SIM.DAY, rad: { sort: 'handlare', fas: 'kommer' }, x: v.x, y: v.y, nyckel: 7392 });
    s.people.push(h);
    setByn(s);
    const barn = (ar: number) => ({ ...v, id: 90000 + ar, born: s.now - ar * SIM.DAY });
    const LAGEN: [string, Parameters<typeof KARNA.kartFigur>[2], boolean][] = [['står', 'sta', false], ['går', 'gang1', false], ['sitter', 'sitta', false], ['ligger', 'sta', true]];
    for (const [namn, p, q] of [['den vuxna', v, skapad(s, v)], ['barnet', barn(9), skapad(s, barn(9))], ['småbarnet', barn(1), skapad(s, barn(1))], ['handlaren', h, skapad(s, h)]] as const) {
      const fel: string[] = [], a = ageOf(p, s.now), topp: number[] = [];
      for (const [hur, ben, ligga] of LAGEN) {
        // figuren som bilden ritar den: med huvudets översta färgade punkt, där den står i världens punkter
        const F = KARNA.kartFigur(q, 'fram', ben, 'hanga', { ligga, smabarn: a < ALDER.smabarn || undefined });
        const rad = tommaRader(F), x = p.x * 16, y = p.y * 16, oy = ligga ? y - F.h / 2 : staTopp(y, figurR(a), F.h), hjassa = oy + rad;
        topp.push(Math.round(y - hjassa));
        stallFigur(p.id, x, hjassa);
        for (const k of Object.keys(SYMBOLER) as (keyof typeof SYMBOLER)[]) {
          const r = symbolRuta(k, symbolOver(p.id)!), luft = hjassa - (r.y + r.h + GUPP);
          if (!(luft > 0 && luft <= SYMBOL_LUFT + GUPP && Math.abs(r.x + r.w / 2 - x) < 1e-9)) fel.push(`${k} när hen ${hur} (${luft.toFixed(1)})`);
        }
      }
      ut.push([`${namn} har ansiktet fritt under aktivitetens symbol, pratbubblan och handslaget (huvudet ${topp.join(', ')} punkter över platsen)${fel.length ? ': ' + fel.join(', ') : ''}`, !fel.length]);
    }
    // ett godkänt byte mellan en bybo och handlaren, och ett mellan två bybor
    s.log.length = 0;
    const byte = (a: number, b: number) => ({ a, b, ag: [], bg: [], t: s.now }) as unknown as SIM.ByteMinne;
    s.log.push({ t: s.now, text: 'Ett byte', byte: byte(v.id, h.id) } as unknown as (typeof s.log)[number]);
    const H = SIM.BYTE.handslagSek * SIM.SEC, nu = skakarHand(s, s.now + H / 2);
    ut.push([`handslaget syns på båda som byter, bybon och handlaren (${nu.length}), och försvinner efter ${SIM.BYTE.handslagSek} sekunder`, nu.length === 2 && nu.includes(v.id) && nu.includes(h.id) && nu.every(id => !!symbolOver(id)) && !skakarHand(s, s.now + H + 1).length && !skakarHand(s, s.now - 1).length && !nu.includes(w.id)]);
    tomFigurer();
    ut.push(['den som inte har någon figur i bilden får ingen symbol', symbolOver(v.id) === undefined && symbolOver(h.id) === undefined]);
    // bilden: varje symbol kommer ur samma funktion, och ingen har en egen höjd. (manniskor.ts och handel.ts ritar med PIXI, så källan läses)
    const kod = (f: string) => readFileSync(new URL(`../../ui/${f}.ts`, import.meta.url), 'utf8'), man = kod('manniskor'), han = kod('handel');
    ut.push(['bilden ställer varje figur, byborna och gästerna, och ritar varje symbol ur symbolOver', /stallFigur\(g\.id, [^\n]*figurTomt/.test(man) && /stallFigur\(p\.id, [^\n]*figurTomt/.test(man) && /pratRuta\(s\.handlare\.id, /.test(man) && /const o = symbolOver\(id\)/.test(man) && /const o = symbolOver\(id\)[^\n]*'handslag'/.test(han)]);
    ut.push(['och ingen symbol har en egen höjd över platsen', !/\* TS - 1\d/.test(man) && !/handslag'[^\n]*\* TS/.test(han)]);
    return ut;
  },
};

// Steg 16.3.393: regnet och snön är lika mörka som kartan bakom (morkerPa i ui/natt.ts, fallNu i ui/nederbord.ts)
// kartans steg på en plats, räknat med filtrets egna rader ur NATT_FRAG (från u till sb), med de tal filtret får
function filtretsSteg(x: number, y: number, uFran: number, uTill: number, uSvep: number) {
  const a = NATT_FRAG.indexOf('float u = '), b = NATT_FRAG.indexOf(';', NATT_FRAG.indexOf('float sb = ')) + 1;
  const js = NATT_FRAG.slice(a, b).replace('vec2 px = floor(w);', '').replace('vec2 q1 = mod(px, 2.0), q2 = mod(floor(px / 2.0), 2.0);', 'const pt = f => ({ x: f(w.x), y: f(w.y) }), q1 = pt(v => mod(floor(v), 2)), q2 = pt(v => mod(floor(floor(v) / 2), 2));').replace(/\bfloat /g, 'let ');
  const { uKart, uRand } = { uKart: SIM.W * 16, uRand: Number(readFileSync(new URL('../../ui/natt.ts', import.meta.url), 'utf8').match(/const RAND = ([\d.]+)/)![1]) };
  return new Function('w', 'uFran', 'uTill', 'uSvep', 'uKart', 'uRand', 'floor', 'min', 'mod', 'clamp', `${js} return sb;`)({ x, y }, uFran, uTill, uSvep, uKart, uRand, Math.floor, Math.min, (p: number, q: number) => p - q * Math.floor(p / q), (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))) as number;
}
SCENARIER.regnmorker = {
  text: 'Regnet och snön är lika mörka som kartan bakom (16.3.393): i kraftigt regn i skymningen är varje droppes steg detsamma som kartans på samma plats, före, under och efter ett svep, hur kartan än är flyttad och zoomad, och likadant för snöflingorna. Vädret gör dropparna mörkare än klockan ensam, och under svepet är de droppar som svepet passerat mörkare än de andra',
  kor: () => {
    const s = SIM.cloneState(testBy(1)), ut: [string, boolean][] = [], MINUT = 60000;
    setByn(s);
    // en skymning med kraftigt regn, där klockan ensam ger ett steg mindre än klockan och vädret tillsammans
    const letaTid = (sno: boolean) => {
      for (let t = s.now; t < s.now + 400 * SIM.DAY; t += 5 * SIM.MIN) {
        const m = morkerSteg(t); if (m < 0.5 || m > 1.5) continue;
        const v = SIM.vaderNu(s, t); if (v.nb > 0.5 && v.sno === sno && Math.round(m) < Math.round(m + vaderMork(t))) return { t, v };
      }
    };
    let start = 1e6; // datorns tid
    for (const [namn, x] of [['regnet', letaTid(false)], ['snön', letaTid(true)]] as const) {
      ut.push([`${namn}: en skymning med kraftig nederbörd finns (${x ? `styrka ${x.v.nb.toFixed(2)}, klockan ${morkerSteg(x.t).toFixed(2)} och vädret ${vaderMork(x.t).toFixed(2)} steg` : 'ingen'})`, !!x]);
      if (!x) continue;
      const { t, v } = x, klockan = Math.round(morkerSteg(t)), kartan = Math.round(Math.min(DJUPNATT, morkerSteg(t) + vaderMork(t)));
      // kartan ligger ett steg ljusare, det nya steget sveper över den på en minut, och sedan ligger det överallt
      sattMorker(klockan, start); sattMorker(klockan, start += 2 * MINUT);
      const fel: string[] = [], fore = new Set<number>(); let droppar = 0, blandat = 0, efter = new Set<number>();
      const vyer = [{ x: 0, y: 0, skala: 1280 / (SIM.W * 16) }, { x: -700, y: -430, skala: 2 }, { x: -2100, y: -1500, skala: 3 }];
      const prova = (nu: number, fran: number, del: number) => {
        const steg = new Set<number>();
        for (const vy of vyer) for (const d of fallNu(v, nu, 1280, 800, vy)) {
          const wx = (d.x - vy.x) / vy.skala, wy = (d.y - vy.y) / vy.skala, k = filtretsSteg(wx, wy, fran, kartan, del);
          droppar++; steg.add(d.steg);
          if (d.steg !== k) fel.push(`${d.steg} mot ${k} efter ${del} vid ${wx.toFixed(1)}, ${wy.toFixed(1)}`);
        }
        return steg;
      };
      for (const d of fallNu(v, start, 1280, 800, vyer[0]!)) { droppar++; fore.add(d.steg); if (d.steg !== filtretsSteg((d.x - vyer[0]!.x) / vyer[0]!.skala, d.y / vyer[0]!.skala, klockan, klockan, 1)) fel.push('före svepet'); }
      for (let k = 0; k <= 20; k++) { sattMorker(kartan, start + k / 20 * MINUT); const st = prova(start + k / 20 * MINUT, k < 20 ? klockan : kartan, k / 20); if (st.size > 1) blandat++; efter = st; }
      ut.push([`${namn}: varje droppe är lika mörk som kartan där den faller, före, under och efter svepet (${droppar} prövade${fel.length ? `, ${fel.length} fel: ${fel.slice(0, 3).join('; ')}` : ''})`, droppar > 1000 && !fel.length]);
      ut.push([`${namn}: före svepet är alla på steg ${klockan} (${[...fore]}), efter det på steg ${kartan} (${[...efter]}), och under det finns båda (${blandat} av 21 gånger)`, fore.size === 1 && fore.has(klockan) && efter.size === 1 && efter.has(kartan) && blandat >= 10]);
      // mitt i svepet, från öster: den östra kanten har det nya steget och den västra det gamla
      sattMorker(klockan, start += 2 * MINUT); sattMorker(klockan, start += 2 * MINUT); sattMorker(kartan, start); sattMorker(kartan, start + MINUT / 2);
      ut.push([`${namn}: halvvägs har svepet kommit från öster (väst ${morkerPa(8, 300)}, öst ${morkerPa(SIM.W * 16 - 8, 300)})`, morkerPa(8, 300) === klockan && morkerPa(SIM.W * 16 - 8, 300) === kartan]);
      sattMorker(kartan, start += 2 * MINUT);
    }
    ut.push(['filtret får samma svep och kartans bredd i byn som visas', /u\.uFran = svep\.fran; u\.uTill = svep\.till; u\.uSvep = svep\.del; u\.uKart = kartBredd\(\);/.test(readFileSync(new URL('../../ui/natt.ts', import.meta.url), 'utf8'))]);
    // bilden (vaderbild.ts ritar med PIXI, så källan läses): färgen kommer ur droppens steg, och kartans läge på skärmen skickas med
    const kod = readFileSync(new URL('../../ui/vaderbild.ts', import.meta.url), 'utf8');
    ut.push(['bilden ritar varje droppe med sitt steg och räknar inget eget mörker', /fallNu\(v, ms, w, h, \{ x: world\.position\.x, y: world\.position\.y, skala: world\.scale\.x \}\)/.test(kod) && /rasterSteg\(hex, steg, 0, 0\)/.test(kod) && /if \(f\.steg === steg\) form/.test(kod) && !/morkerSteg|lightLevel/.test(kod)]);
    return ut;
  },
};

// Steg 16.3.394: gästerna sitter, ligger och sover i bild som byborna (figurLage och gastUppgift i ui/stalle.ts)
// bilden av gästerna, med samma funktioner som ritaGasterna i ui/manniskor.ts (den ritar med PIXI). Prövar i varje bild att den som
// ritas gående har flyttat sig i simuleringen sedan förra bilden, och räknar själv med sina egna platser
function gastBild(s: SIM.State) {
  const forra = new Map<number, BildSteg>(), simForra = new Map<number, { x: number; y: number }>(), egna = new Map<number, { x: number; y: number }>();
  const ut = { fel: [] as string[], bilder: 0, gar: 0, vid: new Map<number, { hur: string; ikon?: string; x: number; y: number; bord: boolean; sang: boolean; gor: string }>() };
  const rita = (t: number) => {
    for (const g of gaster(t)) {
      const rikt = bildSteg(forra, g.id, g.x, g.y, garNu(s, g.p, t, simForra, g)), tk = g.uppgift, sover = !!tk && SIM.soverNu(g.p, tk);
      const l = figurLage(s, { x: g.x, y: g.y, rikt: rikt.rikt, rorde: rikt.rorde, gor: tk?.phase === 'do' ? tk.act : undefined, ligger: sover || !SIM.kanGa(g.p), sover });
      const e = egna.get(g.id), flyttat = !!e && Math.hypot(g.x - e.x, g.y - e.y) > 1e-4;
      egna.set(g.id, { x: g.x, y: g.y }); ut.bilder++;
      if (l.st === 'ga') { ut.gar++; if (!flyttat) ut.fel.push(`${g.namn} (${g.sort}) går på stället`); }
      if (flyttat && g.gar && l.st !== 'ga') ut.fel.push(`${g.namn} (${g.sort}, ${g.gor}) förflyttar sig men ${l.st}`);
      if (l.st === 'sitta' && !SIM.sittAt(s, g.x, g.y)) ut.fel.push(`${g.namn} sitter utan sittplats`);
      ut.vid.set(g.id, { hur: l.st, ikon: uppgiftIkon(tk), x: l.x, y: l.y, bord: !!SIM.bordVid(s, { x: Math.floor(g.x), y: Math.floor(g.y) }), sang: !!l.iS, gor: g.gor });
    }
  };
  // ett slag av spelet, och bilderna under det
  const slag = () => { const t0 = s.now; SIM.step(s, SIM.BEAT); for (let j = 1; j <= 10; j++) rita(t0 + (s.now - t0) * j / 10); };
  return { ut, slag, till: (om: () => boolean, max: number) => { for (let i = 0; i < max && !om(); i++) slag(); return om(); } };
}
SCENARIER.gaststalle = {
  text: 'Gästerna sitter, ligger och sover i bild som byborna (16.3.394): en kund som köpt mat går till bordet och sitter när hen äter, en kund som köpt en bädd ligger i sängen och en besökare som somnar ligger på marken, båda med Zzz över huvudet. En marknadsgäst som vilar sitter när det finns en sittplats och ligger annars på marken, aldrig stående. Ingen gäst ritas gående när hen står still, och den som går ritas aldrig sittande eller liggande',
  kor: () => {
    utanWebblasare();
    const ut: [string, boolean][] = [];
    // kunden vid bordet och i bädden, i ett företag med disk, bord och bädd
    const { s, f, r, disk } = foretagBy(), k = SIM.klanerOf(s).find(q => q.rad !== undefined)!, W = SIM.W;
    setByn(s);
    const o = SIM.koPlats(s, disk), kund = (rang: 'vanlig' | 'rik') => { const g = SIM.nyForetagsgast(s, f, k, rang)!; g.x = o.x; g.y = o.y; g.gast!.fas = 'pratar'; return g; };
    const ater = kund('vanlig'); SIM.gastKund.klar(s, ater, 'servering', true);
    const bild = gastBild(s), vid = (p: SIM.Person) => bild.ut.vid.get(p.id);
    const satt = bild.till(() => vid(ater)?.hur === 'sitta', 30), v = vid(ater);
    ut.push([`kunden går till bordet och sitter när hen äter (${v?.hur}, ${v?.gor}, vid bordet: ${v?.bord})`, satt && !!v?.bord && ater.gast!.gor === 'ater' && ater.gast!.vx === ater.x && ater.gast!.vy === ater.y]);
    const kvar = bild.ut.bilder; let stod = 0; bild.till(() => { if (ater.gast!.gor === 'ater' && vid(ater)?.hur !== 'sitta') stod++; return ater.gast!.gor !== 'ater'; }, 600);
    ut.push([`och sitter kvar hela måltiden (${bild.ut.bilder - kvar} bilder, ${stod} slag utan att sitta), sedan inte mer (${vid(ater)?.hur})`, bild.ut.bilder - kvar > 100 && !stod && ater.gast!.gor !== 'ater']);
    // bädden (gastKund: nattlogiet): hen går dit och somnar
    const b = r.tiles.map(t => ({ x: t % W, y: Math.floor(t / W) })).find(q => [0, 1].every(d => r.tiles.includes(q.y * W + q.x + d) && !SIM.stationAt(s, q.x + d, q.y)) && Math.hypot(q.x - o.x, q.y - o.y) > 1.5)!;
    s.stationer!.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'halmbadd', x: b.x, y: b.y, kvar: 0, inne: 1 } as unknown as SIM.Station); SIM.touch(s);
    const sovare = kund('rik'), m = { x: b.x + 0.5, y: b.y + 0.5 };
    Object.assign(sovare.gast!, { gor: 'sover', vx: m.x, vy: m.y }); sovare.rest = 0.1;
    // en besökare som är trött och somnar där hen står
    const mark = living(s).filter(p => !p.gast && !SIM.roomAt(s, Math.floor(p.x), Math.floor(p.y)) && !SIM.stationAt(s, p.x, p.y))[0] ?? SIM.freeNear(s, disk.x + 8, disk.y + 8);
    const besok = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn: 'Besa', sex: 'k', fodd: s.now - 30 * SIM.DAY, rad: { sort: 'besok', fas: 'pratar', hemRad: k.rad }, x: mark.x, y: mark.y, nyckel: 7394 });
    besok.rest = 0.1; s.people.push(besok);
    bild.till(() => !!sovare.gast!.sover && !!besok.gast!.sover, 60); bild.slag();
    const vs = vid(sovare), vb = vid(besok);
    ut.push([`den som köpt en bädd ligger i sängen och har symbolen för sömn (${vs?.hur}, ${vs?.ikon}, i sängen: ${vs?.sang})`, vs?.hur === 'ligga' && vs.ikon === 'zzz' && vs.sang]);
    ut.push([`besökaren som somnar ligger och har symbolen för sömn (${vb?.hur}, ${vb?.ikon})`, vb?.hur === 'ligga' && vb.ikon === 'zzz']);
    besok.rest = 1; sovare.rest = 1; bild.till(() => !sovare.gast!.sover && !besok.gast!.sover, 60);
    ut.push([`vakna ligger de inte längre (${vid(besok)?.hur}, ${vid(sovare)?.hur})`, vid(besok)?.hur === 'sta' && !!vid(sovare) && vid(sovare)!.hur !== 'ligga' && vid(besok)?.ikon !== 'zzz']);
    // marknadsgästen, i en by utan sittplatser och sedan med ett bord bredvid marknaden: platsen kommer ur gästens egen vila (GASTFRITID)
    const s2 = SIM.cloneState(testBy(3, x => !!x.varld?.rader?.length)), k2 = SIM.klanerOf(s2).find(q => q.rad !== undefined)!, VILA = SIM.GASTFRITID.find(q => q.akt === 'gastVila')!;
    s2.stationer = (s2.stationer ?? []).filter(t => { const d = SIM.stationDef(t.k); return !d?.platser && !d?.sitt; }); SIM.touch(s2);
    klockan(s2, 12);
    const mitt = SIM.freeNear(s2, vuxna(s2)[0]!.x + 3, vuxna(s2)[0]!.y + 3), oppen = s2.marknad = { x: mitt.x, y: mitt.y, t: s2.now - HOUR, slut: s2.now + 6 * HOUR, lust: {}, byten: 0 } as SIM.Marknad;
    const gast = SIM.nyMarknadsgast(s2, k2, oppen)!; gast.x = mitt.x + 6; gast.y = mitt.y; gast.gast!.fas = 'pratar'; gast.rest = 0.5;
    setByn(s2);
    const bild2 = gastBild(s2), vila = () => {
      const q = VILA.val({ s: s2, p: gast, m: oppen, oppen: true, kvar: 1, bybor: 0, med: [] })!;
      gast.gast!.fri = { k: VILA.id, x: q.x, y: q.y, till: s2.now + 3 * HOUR, fas: 'pratar' }; gast.gast!.path = undefined; gast.gast!.pk = undefined;
      bild2.till(() => Math.hypot(gast.x - q.x, gast.y - q.y) < 0.01, 60); bild2.slag();
      return { ...bild2.ut.vid.get(gast.id)!, plats: SIM.sittAt(s2, q.x, q.y) };
    };
    const utan = vila(), t = SIM.stationSite(s2, 'bord');
    ut.push([`marknadsgästen som vilar utan sittplats ligger på marken (${utan.hur}, ${utan.ikon}, sittplats: ${utan.plats})`, utan.hur === 'ligga' && !utan.plats && utan.ikon === 'zzz']);
    if (t) { s2.stationer.push({ id: s2.nextStation = (s2.nextStation ?? 0) + 1, k: 'bord', x: t.x, y: t.y, rot: t.rot, kvar: 0 } as unknown as SIM.Station); SIM.touch(s2); oppen.x = t.x + 1; oppen.y = t.y + 4; }
    const med = vila();
    ut.push([`och med ett bord nära sitter hen på en av stubbarna (${med.hur}, sittplats: ${med.plats})`, !!t && med.plats && med.hur === 'sitta' && med.bord]);
    const alla = [bild.ut, bild2.ut], fel = alla.flatMap(q => q.fel);
    ut.push([`ingen gäst ritas gående när hen står still, eller sittande och liggande när hen går (${alla[0]!.bilder + alla[1]!.bilder} bilder, ${alla[0]!.gar + alla[1]!.gar} gående${fel.length ? `; ${fel.length} fel: ${fel.slice(0, 3).join(', ')}` : ''})`, !fel.length && alla.every(q => q.gar > 0)]);
    // samma regel för alla handlingar man vilar i: fältet på raden, inget namn i bilden
    const kod = (n: string) => readFileSync(new URL(`../../ui/${n}.ts`, import.meta.url), 'utf8'), man = kod('manniskor'), gastKod = man.slice(man.indexOf('function ritaGasterna('), man.indexOf('const utseenden'));
    ut.push(['bilden frågar figurLage för gästerna som för byborna, med gästens uppgift, och ritar symbolen ur markOf', /figurLage\([^\n]*gor: tk\?\.phase === 'do'/.test(gastKod) && /tk = g\.uppgift/.test(gastKod) && /l\.st === 'sitta' \? 'sitta'/.test(gastKod) && /ligga: ligger/.test(gastKod) && /ritaMark\(g\.id, markOf\(g\.p, g\.uppgift\)/.test(man) && /ritaMark\(p\.id, markOf\(p\)/.test(man)]);
    ut.push(['att man ligger utan sittplats är ett fält i ACTS, för bybon och gästen', !!SIM.ACTS.vila.liggAnnars && !!SIM.ACTS.gastVila.liggAnnars && !/=== 'vila'/.test(kod('stalle'))]);
    return ut;
  },
};

// Steg 16.3.395: gästens utseende är en funktion (skapad i ui/utseende.ts) för kartan och porträttet, och sortens eget står i GASTSORTER
SCENARIER.gastutseende = {
  text: 'Gästens utseende står på gästsortens rad (16.3.395): för varje gästsort är kartfiguren och porträttet samma utseende, med det hen bär. En sort utan eget utseende har personens egna drag, så att två marknadsgäster ser olika ut också när de heter lika, och ett sändebud eller en kund inte ser ut som en handlare. Rövaren ser likadan ut när hen blir fånge, ansiktet i striden läggs ovanpå utan att resten ändras, och ritningen nämner ingen gästsort vid namn',
  kor: () => {
    utanWebblasare(); glomArv();
    const s = SIM.cloneState(testBy(3)), ut: [string, boolean][] = [], [v] = vuxna(s), SORTER = Object.keys(SIM.GASTSORTER) as SIM.GastSort[];
    setByn(s);
    let nyckel = 7395;
    const ny = (sort: SIM.GastSort, namn: string, sex: 'm' | 'k' = 'k') => { const p = SIM.nyGast(s, { id: SIM.nyttGastId(s), namn, sex, fodd: s.now - 30 * SIM.DAY, rad: { sort }, x: v.x, y: v.y, nyckel: nyckel++ }); s.people.push(p); return p; };
    // det som är personen (ansiktet, håret, huden), utan det hen bär och humöret
    const DRAG = ['huvudform', 'ora', 'nasa', 'oga', 'ogonbryn', 'mun', 'frisyr', 'skagg'];
    const ansikte = (q: ReturnType<typeof skapad>) => JSON.stringify([DRAG.map(d => q.del[d] ?? null), q.hud, q.har, q.ogon, q.kon]);
    const eget = (sort: SIM.GastSort) => (SIM.GASTSORTER[sort] as SIM.GastSortDef).utseende;
    // kartan ritar ritaGasternas utseende: samma funktion och samma person som porträttet. (manniskor.ts ritar med PIXI, så källan läses)
    const kod = (f: string) => readFileSync(new URL(`../../ui/${f}.ts`, import.meta.url), 'utf8'), man = kod('manniskor');
    const rita = man.slice(man.indexOf('function ritaGasterna('), man.indexOf('const utseenden')), minne = man.slice(man.indexOf('function utseendeAv('), man.indexOf('const skyltPlats'));
    ut.push(['kartan ritar varje gäst med det som skapad ger för personen, utan att välja mellan sorter', /ut = utseendeAv\(g\.p\)/.test(rita) && /figurTex\(ut\.q, /.test(rita) && (rita.match(/figurTex\(/g) ?? []).length === 1 && /const q = skapad\(s, p\);/.test(minne)]);
    ut.push(['porträttet på sidan och i raden längst ner frågar samma funktion', /portrattImg\(skapad\(s, p\)/.test(kod('flikar/person')) && /portrattUrl\(skapad\(s, p\)\)/.test(kod('portratt'))]);
    // varje sort: porträttet och kartfiguren ur samma utseende, med plaggen och vapnet hen bär
    const N = 24, folk = SORTER.map(sort => ({ sort, l: Array.from({ length: N }, (_, i) => ny(sort, `${sort}${i}`, i % 2 ? 'm' : 'k')) }));
    const fel: string[] = [], UTAN = new Set(['kniv', 'bage', 'slunga']); // vapnen som inte har någon bild i handen än
    for (const { sort, l } of folk) for (const p of l) {
      const q = skapad(s, p), pa = SIM.paSig(s, p), har = (slag: string) => pa.some(t => SIM.kladAv(t.k)?.plagg === slag), vapen = SIM.gastVapen(s, p);
      if (!eget(sort) && ansikte(q) !== ansikte(skapad(s, { ...p, gast: undefined }))) fel.push(`${sort}: inte personens drag`);
      if (har('rock') && !q.klader.rock) fel.push(`${sort}: rocken syns inte`);
      if (har('skor') && !q.klader.skor) fel.push(`${sort}: skorna syns inte`);
      if (eget(sort) !== 'kladd' && !har('skor') && q.klader.skor) fel.push(`${sort}: skor hen inte har`);
      if (vapen && !UTAN.has(vapen) && !q.del.redskap) fel.push(`${sort}: ${vapen} syns inte`);
      if (JSON.stringify(q) !== JSON.stringify(skapad(s, p))) fel.push(`${sort}: olika varje gång`);
      // kartfiguren går att rita ur porträttets utseende, och en annan person ger en annan figur
      if (!KARNA.kartFigur(q, 'fram', 'sta', 'hanga', {}).h) fel.push(`${sort}: ingen figur`);
    }
    ut.push([`för varje gästsort (${SORTER.length}) visar utseendet personens drag och det hen bär${fel.length ? `: ${[...new Set(fel)].slice(0, 5).join(', ')}` : ''}`, !fel.length]);
    const antal = folk.map(({ sort, l }) => ({ sort, n: new Set(l.map(p => ansikte(skapad(s, p)))).size }));
    ut.push([`och gästerna av samma sort är olika personer (${antal.map(q => `${q.sort} ${q.n}`).join(', ')} av ${N})`, antal.every(q => q.n >= N - 2)]);
    // två marknadsgäster med samma namn, och den som inte är handlare ser inte ut som en
    const a = ny('torg', 'Tora'), b = ny('torg', 'Tora'), h = ny('handlare', 'Tora'), figur = (p: SIM.Person) => { const F = KARNA.kartFigur(skapad(s, p), 'fram', 'sta', 'hanga', {}); return JSON.stringify(F); };
    ut.push(['två marknadsgäster ser olika ut, i ansiktet och på kartan, också när de heter lika', ansikte(skapad(s, a)) !== ansikte(skapad(s, b)) && figur(a) !== figur(b)]);
    const som = (['torg', 'kund', 'sandebud', 'framling', 'folje', 'besok'] as const).filter(sort => ansikte(skapad(s, ny(sort, 'Tora'))) === ansikte(skapad(s, h)));
    ut.push([`ingen annan sort får handlarens utseende (${som.join(', ') || 'ingen'})`, !som.length && ansikte(skapad(s, h)) !== ansikte(drag(s, h))]);
    // fången är samma rövare
    const r = ny('rovare', 'Rolf', 'm'), fore = skapad(s, r); r.gast!.sort = 'fange'; const efter = skapad(s, r); r.gast!.sort = 'rovare';
    ut.push(['rövaren ser likadan ut när hen blir fånge', JSON.stringify(fore) === JSON.stringify(efter)]);
    // ansiktet i striden: bara humöret byts, för rövaren och för en gäst utan eget utseende
    for (const p of [r, a]) {
      const lugn = skapad(s, p), G = p.gast!;
      const gor = Object.entries(SIM.ROVARHANDLINGAR) as [string, { ansikte?: string }][], med = (an: string) => { G.gor = gor.find(([, d]) => d.ansikte === an)![0]; return skapad(s, p); };
      const radd = med('radd'), arg = med('arg'); delete G.gor;
      const lika = [radd, arg].every(q => JSON.stringify({ ...q, humor: '' }) === JSON.stringify({ ...lugn, humor: '' }));
      ut.push([`${p.name} är ${radd.humor} på flykten och ${arg.humor} i striden, och ser i övrigt likadan ut`, radd.humor === 'radd' && arg.humor === 'arg' && lika]);
    }
    // inget namn på en sort i ritningen eller i utseendet
    const namnda = SORTER.filter(k => [rita, minne, kod('utseende')].some(t => new RegExp(`'${k}'|\\b(g|gast)\\.${k}\\b|'${SIM.GASTSORTER[k].namn}'`).test(t)));
    ut.push([`ritningen och utseendet nämner ingen gästsort vid namn (${namnda.join(', ') || 'ingen'})`, !namnda.length]);
    return ut;
  },
};

// Steg 16.3.396: vem som pratar är ett svar (pratNu i ui/prat.ts) för bubblan, rutan i hörnet och personsidan, för bybor och gäster
SCENARIER.gastprat = {
  text: 'Gästernas samtal syns och går att läsa (16.3.396): en marknadsgäst som samtalar med en bybo ger en händelse och en bubbla hos båda, och rutans text för gästens plats har gästens namn, vad hen gör, samtalets ord och vem hen pratar med. När samtalet är slut är bubblan och orden borta hos båda. Handlaren, rövarna och byborna får sina bubblor på samma sätt, och byn blir densamma med och utan bildens händelser',
  kor: () => {
    utanWebblasare();
    const s = SIM.cloneState(testBy(3, x => !!x.varld?.rader?.length)), ut: [string, boolean][] = [], k = SIM.klanerOf(s).find(q => q.rad !== undefined)!;
    klockan(s, 12); setByn(s); setFood(s, 5000);
    const b0 = vuxna(s)[0]!, mitt = SIM.freeNear(s, b0.x + 3, b0.y + 3), marknad = s.marknad = { x: mitt.x, y: mitt.y, t: s.now - HOUR, slut: s.now + 12 * HOUR, lust: {}, byten: 0 } as SIM.Marknad;
    const gast = SIM.nyMarknadsgast(s, k, marknad)!; gast.x = mitt.x; gast.y = mitt.y; gast.gast!.fas = 'pratar'; gast.rest = 1;
    // en helt vanlig stund på marknaden: gästen väljer själv samtalet och med vem (GASTFRITID), och händelserna är slagets
    const ev: SIM.TalkEvent[] = []; let e: SIM.TalkEvent | undefined, slag = 0, sover = 0;
    const by = (id: number) => s.people.find(p => p.id === id)!;
    for (; slag < 8 * 60 * 60 / SIM.BEAT && !e; slag++) {
      ev.length = 0; gast.social = Math.min(gast.social, 0.2); SIM.step(s, SIM.BEAT, ev); if (gast.gast!.sover) sover++;
      e = ev.find(x => x.a === gast.id && !by(x.b).gast);
    }
    ut.push([`marknadsgästens samtal med en bybo ger en händelse (${e ? `${gast.name} och ${by(e.b).name}, ${e.kind}` : 'ingen'}, efter ${slag} slag, ${sover} sovande)`, !!e]);
    if (!e) return ut;
    const bybo = by(e.b), nu = performance.now();
    ui.nu = s.now - 1; ut.push(['bubblan väntar tills tiden som visas nått samtalet', !pratNu(gast) || gast.prat!.t <= ui.nu]);
    ui.nu = s.now; addTalks([e], nu, ui.nu);
    const g1 = pratNu(gast), b1 = pratNu(bybo);
    ut.push([`bubblan syns hos båda, i samtalets färg och med samma ämne (${g1?.med.name}, ${b1?.med.name}, ${g1?.kind}, ${b1?.kind}, ${g1?.ikon}, ${b1?.ikon})`, g1?.med === bybo && b1?.med === gast && g1.kind === e.kind && b1.kind === e.kind && g1.ikon === b1.ikon]);
    const var_ = (p: SIM.Person) => ({ x: p.x, y: p.y }), rad = (p: { x: number; y: number }) => folkPa(Math.floor(p.x), Math.floor(p.y), var_);
    const syns = gaster().find(g => g.id === gast.id)!, text = rad(syns), byText = rad(bybo), ord = Object.values(PRATORD);
    ut.push([`rutan på gästens plats: ${text}`, text.includes(`${gast.name} (`) && text.toLowerCase().includes(syns.gor.toLowerCase()) && ord.some(o => text.includes(`${o} ${bybo.name}`))]);
    ut.push([`och på bybons plats: ${byText}`, byText.includes(bybo.name) && ord.some(o => byText.includes(`${o} ${gast.name}`))]);
    ui.selected = gast.id; const sida = person.html().replace(/<[^>]+>/g, ''); ui.selected = undefined;
    ut.push(['gästens sida säger också vem hen pratar med', new RegExp(`(Samtalar|Pratar) med ${bybo.name}`).test(sida)]);
    // samtalets färg går över, men bubblan står kvar medan de är kvar i samtalet; sedan är den och orden borta
    addTalks([{ ...e }], nu - 5000, ui.nu);
    const kvar = [pratNu(gast), pratNu(bybo)], r = s.rels[SIM.relKey(gast.id, bybo.id)]!, op = r.op, rom = r.rom;
    ut.push(['bubblan står kvar hos båda en stund efter samtalet, i relationens färg', kvar[0]?.med === bybo && kvar[1]?.med === gast && !kvar[0].kind && !kvar[1].kind]);
    r.rom = 0; const farg = [[SIM.REL.gral - 5, 'ovan'], [0, 'neutral'], [SIM.REL.van + 5, 'van']].map(([v, sort]) => { r.op = v as number; const o = PRATORD[sort as keyof typeof PRATORD]; return rad(syns).includes(`${o} ${bybo.name}`) && rad(bybo).includes(`${o} ${gast.name}`); });
    r.op = op; r.rom = rom;
    ut.push(['och ordet följer relationen: grälar, pratar eller pratar vänskapligt', farg.every(Boolean)]);
    const t0 = gast.prat!.t; gast.prat!.t = bybo.prat!.t = s.now - (SIM.PRATAR_SEK + 1) * SIM.SEC;
    ut.push([`efter samtalet är bubblan och orden borta (${rad(syns)})`, !pratNu(gast) && !pratNu(bybo) && !ord.some(o => rad(syns).includes(o))]);
    gast.prat!.t = bybo.prat!.t = t0;
    // handlaren: händelsen säger vem som pratar, och bubblan och orden kommer på samma väg
    const h = SIM.cloneState(s); setByn(h); const hrad = vanligBy(h, k.rad!);
    handlarenKommer(h, hrad, SIM.packaRad(SIM.radNr(h.varld!, hrad)!, () => 0.5, () => 100000));
    for (let i = 0; i < 400 && h.handlare && h.handlare.fas !== 'handlar'; i++) { SIM.step(h, SIM.BEAT); utanVantan(h); }
    const H = SIM.hp(h, h.handlare!), p = vuxna(h)[0]!, he: SIM.TalkEvent[] = []; delete h.handlare!.affar;
    p.x = H.x + 1; p.y = H.y + 1; p.task = { act: 'samtal', phase: 'do', tx: p.x, ty: p.y, until: h.now + HOUR, carry: 0, why: '' } as SIM.Task;
    SIM.pratMedHandlare(h, SIM.HANDEL.pratSek * 2, he); ui.nu = h.now; const hans = he.filter(x => x.a === p.id); addTalks(hans, performance.now(), ui.nu);
    ut.push([`handlaren som småpratar har bubblan och orden som alla andra (${pratNu(H)?.med.name}, ${pratNu(p)?.med.name})`, pratNu(H)?.med === p && pratNu(p)?.med === H && folkPa(Math.floor(H.x), Math.floor(H.y), var_).includes(`pratar med ${p.name}`)]);
    // två rövare på rastplatsen
    const R = ['Rolf', 'Rut'].map((namn, i) => { const x = SIM.nyGast(h, { id: SIM.nyttGastId(h), namn, sex: i ? 'k' : 'm', fodd: h.now - 30 * SIM.DAY, rad: { sort: 'rovare' }, x: H.x + 6 + i, y: H.y + 6, nyckel: 7396 + i }); h.people.push(x); return x; }), re: SIM.TalkEvent[] = [];
    SIM.converse(h, R[0]!, [R[1]!], re); addTalks(re, performance.now(), ui.nu);
    ut.push(['två rövare som pratar har var sin bubbla', pratNu(R[0]!)?.med === R[1] && pratNu(R[1]!)?.med === R[0]]);
    R[1]!.gast!.sover = 1; const sovande = pratNu(R[1]!); R[1]!.gast!.sover = undefined;
    ut.push(['den som somnat pratar inte', !sovande]);
    // två bybor: som förut, bara så länge de gör något man pratar under
    delete h.kartStrider; // (den som slåss pratar inte)
    const [a, b] = vuxna(h).filter(q => q !== p) as [SIM.Person, SIM.Person], be: SIM.TalkEvent[] = [];
    for (const [i, q] of [a, b].entries()) { q.x = H.x - 6 - i; q.y = H.y; q.task = { act: 'samtal', phase: 'do', tx: q.x, ty: q.y, until: h.now + HOUR, carry: 0, why: '' } as SIM.Task; }
    SIM.converse(h, a, [b], be); addTalks(be, performance.now(), ui.nu);
    const tva = pratNu(a)?.med === b && pratNu(b)?.med === a; b.task!.act = 'hugga' as SIM.Act;
    ut.push(['två bybor har också var sin bubbla, och den som börjat arbeta har ingen', tva && !pratNu(b)]);
    // bildens händelser ändrar inget i byn
    const utan = SIM.cloneState(s), med = SIM.cloneState(s), lista: SIM.TalkEvent[] = [];
    for (let i = 0; i < 600; i++) { SIM.step(utan, SIM.BEAT); SIM.step(med, SIM.BEAT, lista); }
    ut.push([`byn blir densamma med och utan händelserna (${lista.length} samtal, ${lista.filter(x => x.a < 0).length} av gäster)`, lista.length > 0 && SIM.serialize(utan) === SIM.serialize(med)]);
    // bilden (PIXI, så källan läses) frågar samma svar för byborna och gästerna, utan fall för handlaren eller rövarna
    const kod = (f: string) => readFileSync(new URL(`../../ui/${f}.ts`, import.meta.url), 'utf8'), man = kod('manniskor');
    ut.push(['kartan ritar bubblan ur pratNu för byborna och gästerna, och rutan i hörnet visar folkPa', /const x = pratNu\(p\);/.test(man) && /if \(skakarEllerPratar\(p\)\) continue;/.test(man) && /!skakarEllerPratar\(g\.p\)/.test(man) && !/medGast|bubbles/.test(man) && /folkPa\(x, y, posOf\)/.test(kod('interaktion'))]);
    return ut;
  },
};

// Steg 16.3.397: skenet tar bort en andel av mörkret (skenLjus och morkerKvar i ui/natt.ts, och samma räkning i NATT_FRAG)
// mörkret kvar på ett avstånd från en ljuskälla (del av räckvidden), räknat med filtrets egna rader för ljuset (li) och mörkret (m)
function filtretsMorker(d: number, sb: number, folk = 0, skuggad = false) {
  const natt = readFileSync(new URL('../../ui/natt.ts', import.meta.url), 'utf8');
  const rad = (borjan: string, fran = 0) => { const a = NATT_FRAG.indexOf(borjan, fran); if (a < 0) throw new Error(`filtret saknar ${borjan}`); return NATT_FRAG.slice(a, NATT_FRAG.indexOf(';', a) + 1).replace(/^float /, 'let '); };
  const minus = NATT_FRAG.match(/li = max\(0\.0, li - ([\d.]+) \* smoothstep/)![1]; // skuggan, långt bakom väggen
  if (!/u\.uBorjar = SKEN_BORJAR \/ \(1 \+ MORKER\.skenUt\);/.test(natt)) throw new Error('uBorjar räknas på ett annat sätt');
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v)), smoothstep = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const borjar = Number(natt.match(/const SKEN_BORJAR = 1 \/ (\d+);/)![1]);
  return new Function('d', 'e', 'uBorjar', 'sb', 'folk', 'clamp', 'smoothstep', 'max', `${rad('float li = ')} ${skuggad ? `li = max(0, li - ${minus});` : ''} const ljus = max(0, li); ${rad('float m = ')} return m;`)(
    d / (1 + SIM.MORKER.skenUt), { w: -1 }, 1 / borjar / (1 + SIM.MORKER.skenUt), sb, folk, clamp, smoothstep, Math.max) as number;
}
SCENARIER.skenkurva = {
  text: 'Skenet tonar ut från en tredjedel av räckvidden (16.3.397): vid ett, två och tre steg mörker är mörkret noll ut till en tredjedel av räckvidden, större än noll vid hälften och växer hela vägen till skenets kant, där det är fullt. Andelen som är borta på ett avstånd är densamma i skymningen som mitt i natten, filtret räknar som funktionen, eldens skugga är ungefär ett och ett halvt steg mörkare mitt i natten, och cirkeln kring en människa tar högst ett steg',
  kor: () => {
    const ut: [string, boolean][] = [], kant = 1 + SIM.MORKER.skenUt, N = 200, kvar = (d: number, m: number) => morkerKvar(m, skenLjus(d));
    for (const [m, namn] of [[1, 'ett'], [2, 'två'], [3, 'tre']] as const) {
      const inre = Array.from({ length: N + 1 }, (_, i) => kvar(i / N / 3, m)), yttre = Array.from({ length: N + 1 }, (_, i) => kvar(1 / 3 + i / N * (kant - 1 / 3), m));
      ut.push([`${namn} steg mörker: noll ut till en tredjedel av räckvidden (${Math.max(...inre).toFixed(3)}), ${kvar(0.5, m).toFixed(2)} vid hälften, ${kvar(1, m).toFixed(2)} vid räckvidden och ${kvar(kant, m).toFixed(2)} vid skenets kant`,
        Math.max(...inre) < 1e-9 && kvar(0.5, m) > 0.01 && kvar(1, m) < m && Math.abs(kvar(kant, m) - m) < 1e-9]);
      ut.push([`och det växer hela vägen till kanten`, yttre.every((v, i) => !i || v > yttre[i - 1]!)]);
    }
    const olika = Array.from({ length: N + 1 }, (_, i) => i / N * 1.4).filter(d => Math.abs(kvar(d, 1) - kvar(d, 2) / 2) > 1e-9 || Math.abs(kvar(d, 1) - kvar(d, 3) / 3) > 1e-9);
    ut.push([`samma andel av mörkret är borta i skymningen som mitt i natten, på alla avstånd (${olika.length} skiljer)`, !olika.length]);
    let prov = 0; const fel: string[] = [];
    for (const m of [1, 2, 3]) for (const folk of [0, 0.4, 1]) for (let i = 0; i <= N; i++) {
      const d = i / N * 1.4, a = filtretsMorker(d, m, folk), b = morkerKvar(m, skenLjus(d), folk); prov++;
      if (Math.abs(a - b) > 1e-9) fel.push(`${a} mot ${b} vid ${d}`);
    }
    ut.push([`filtret räknar som funktionen (${prov} prov, ${fel.length} skiljer${fel[0] ? `: ${fel[0]}` : ''})`, !fel.length]);
    const skugga = [1, 2, 3].map(m => filtretsMorker(0.2, m, 0, true) - filtretsMorker(0.2, m));
    ut.push([`eldens skugga nära elden är ${skugga.map(v => v.toFixed(1)).join(', ')} steg mörkare vid ett, två och tre steg mörker`, Math.abs(skugga[2]! - 1.5) < 0.25 && skugga[0]! > 0 && skugga[1]! > skugga[0]!]);
    ut.push(['cirkeln kring en människa tar ett steg långt från elden, och inget där elden redan tagit mer', filtretsMorker(2, 3, 1) === 2 && filtretsMorker(0.5, 3, 1) === filtretsMorker(0.5, 3) && /if \(sb \* ljus < 1\.0\) for \(int i = 0; i < \d+; i\+\+\) \{\s*if \(float\(i\) >= uAntalFolk\)/.test(NATT_FRAG)]);
    return ut;
  },
};

// Steg 16.3.398: människornas ljuscirklar väljs efter skärmen, med samma urval som ljuskällorna (ljusIVyn i ui/ljusvy.ts)
SCENARIER.folkljus = {
  text: 'Alla människor på skärmen har sin ljuscirkel i mörkret (16.3.398): med 60 bybor utanför skärmen och 20 gäster på den får alla 20 gästerna en cirkel. Den som står strax utanför skärmen men vars cirkel når in är med. Är fler än 64 på skärmen är det de längst från mitten som blir utan, också när de står först i listan',
  kor: () => {
    const ut: [string, boolean][] = [], vy = { x0: 1600, y0: 800, x1: 2400, y1: 1400 }, mx = 2000, my = 1100, r = 24;
    const avst = (p: { x: number; y: number }) => Math.hypot(p.x - mx, p.y - my);
    const borta = Array.from({ length: 60 }, (_, i) => ({ x: 100 + (i % 10) * 40, y: 200 + (i % 7) * 60, r }));
    const har = Array.from({ length: 20 }, (_, i) => ({ x: 1650 + (i % 10) * 75, y: 900 + (i % 4) * 130, r }));
    const val = ljusIVyn([...borta, ...har], 0, vy, MAX_FOLK);
    ut.push([`60 bybor utanför skärmen och 20 gäster på den: ${har.filter(g => val.includes(g)).length} gäster och ${borta.filter(b => val.includes(b)).length} bybor får en cirkel`, val.length === 20 && har.every(g => val.includes(g))]);
    const kant = { x: vy.x0 - r + 4, y: my, r }, utom = { x: vy.x0 - r - 4, y: my, r };
    const vid = ljusIVyn([kant, utom, ...har], 0, vy, MAX_FOLK);
    ut.push(['den vars cirkel når in på skärmen är med, den vars cirkel inte gör det är inte med', vid.includes(kant) && !vid.includes(utom)]);
    // hundra på skärmen, de längst från mitten först i listan
    const manga = Array.from({ length: 100 }, (_, i) => ({ x: 1610 + (i % 10) * 85.3, y: 810 + Math.floor(i / 10) * 63.7, r })).sort((a, b) => avst(b) - avst(a));
    const fick = ljusIVyn(manga, 0, vy, MAX_FOLK), utan = manga.filter(p => !fick.includes(p));
    ut.push([`hundra på skärmen: ${fick.length} får en cirkel, och de ${utan.length} utan står längst från mitten (${Math.min(...utan.map(avst)).toFixed(0)} mot högst ${Math.max(...fick.map(avst)).toFixed(0)} punkter)`,
      MAX_FOLK === 64 && fick.length === 64 && Math.min(...utan.map(avst)) >= Math.max(...fick.map(avst))]);
    // bilden (PIXI, så källan läses): byborna och gästerna går genom urvalet på samma väg, och filtret har plats för alla som valts
    const terrang = readFileSync(new URL('../../ui/terrang.ts', import.meta.url), 'utf8');
    ut.push(['drawNight skickar byborna och gästerna genom urvalet, och filtret rymmer alla som valts',
      /const folk = m > 0 \? \[\.\.\.living\(s\)\.map\(posOf\), \.\.\.gaster\(t\)\]/.test(terrang) && /ljusIVyn\(eldar, lagereldar\.length, vy\), ljusIVyn\(folk, 0, vy, MAX_FOLK\), skuggor\)/.test(terrang) && NATT_FRAG.includes(`uniform vec3 uFolk[${MAX_FOLK}]`)]);
    return ut;
  },
};

// Steg 16.3.408: byns projekt nås också när byn delar allt eller nästan allt (familjens gräns i hela saker, jagVikt i val.ts)
SCENARIER.delaprojekt = {
  lang: true,
  text: 'Byns projekt nås också när byn delar allt (16.3.408): i en by med fyra vuxna, nog med mat och allt eller nästan allt gemensamt gräver man malm till en blåsning järn inom tolv timmar. Den vars familj har mindre än sin gräns arbetar för den egna maten först, men en gräns under en hel portion är ingen gräns',
  kor: () => {
    const ut: [string, boolean][] = [], takt = SIM.TAKTER.find(x => x.namn === 'stepDelning')!, forut = takt.fn, behovs = SIM.BRANNINGAR.blasterugn.in.malm;
    // en by med myr, fyra vuxna som kan järnet, spadar, ugnen och milan, och bär för många dygn i byns förråd
    const by = (fro: number, andel: number) => {
      const s = myrBy(fro); klockan(s, 7); tandEld(s);
      const alla = () => living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen);
      while (alla().length < 4) nyInvanare(s, alla().length % 2 ? 'm' : 'k', 28);
      for (const q of alla()) { Object.assign((q.tek ??= {}), { kolmila: 1, blasterugn: 1 }); SIM.addTool(s, 'benspade', q); }
      medBank(s, 'kolmila'); medBank(s, 'blasterugn'); setMat(s, { bar: 400 }); SIM.setStock(s, { ved: 80, grenar: 30 });
      s.delning = { andel };
      return { s, vuxna: alla(), mat: SIM.foodDays(s) / SIM.buffert(s, 'mat') };
    };
    try {
      for (const andel of [1, 0.97]) {
        takt.fn = s => { s.delning = { andel }; };
        const malm: number[] = [], folk: number[] = [], mat: number[] = [];
        medJarnBehov(() => { for (const fro of [40, 80, 120]) { const b = by(fro, andel); folk.push(b.vuxna.length); mat.push(b.mat); kor(b.s, 12); malm.push(b.s.stat?.malmGravd ?? 0); } });
        ut.push([`${Math.round(andel * 100)} % går till byn: tre byar med ${folk.join(', ')} vuxna och mat för ${mat.map(x => x.toFixed(1)).join(', ')} gånger bufferten grävde ${malm.join(', ')} malm på tolv timmar (en blåsning tar ${behovs})`, folk.every(n => n === 4) && mat.every(x => x >= 1) && malm.every(n => n >= behovs)]);
      }
    } finally { takt.fn = forut; }
    // samma by, och en person vars familj inte äger någon mat: gränsen i portioner, och vikten för den egna maten
    const vikt = (andel: number) => {
      const { s, vuxna } = by(40, andel), q = vuxna[0]!, j = SIM.jagVikt(s, q, 'mat', SIM.foodDays(s), 0);
      return { grans: SIM.familjOf(s, q.id).reduce((n, r) => n + SIM.egenGrans(s, r), 0), fam: j.fam, w: j.wFam, max: SIM.FORRAD.behovTomt };
    };
    const [halv, mycket, allt] = [0.5, 0.97, 1].map(vikt) as [ReturnType<typeof vikt>, ReturnType<typeof vikt>, ReturnType<typeof vikt>];
    ut.push([`den vars familj inte äger någon mat vill ha egen mat fullt ut när familjens gräns är ${halv.grans.toFixed(1)} portioner (vikten ${halv.w.toFixed(1)}, byn får hälften), men inte när den är ${mycket.grans.toFixed(1)} (${mycket.w.toFixed(1)}, byn får 97 %) eller ${allt.grans.toFixed(1)} (${allt.w.toFixed(1)}, allt)`, [halv, mycket, allt].every(x => x.fam === 0) && halv.grans >= 1 && halv.w === halv.max && mycket.grans > 0 && mycket.grans < 1 && mycket.w === 0 && allt.w === 0]);
    return ut;
  },
};
