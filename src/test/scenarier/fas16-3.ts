// Scenarier för fas 16.3: rummen och husen (steg 16.3.1–16.3.26).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, byggKlart, klockan, kor, medBank, medHus, setFood, testBy } from './hjalp';

const { living, ageOf, ALDER } = SIM;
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
