// Scenarier för fas 16.3: rummen och husen (steg 16.3.1–16.3.26).
import * as SIM from '../../sim';
import { SCENARIER, klockan, kor, medBank, setFood, testBy } from './hjalp';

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
