// Scenarier för fas 15, grupp 24 (stegen 15.1.198–15.1.225).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, jaktFran, klockan, tandEld, testBy } from './hjalp';

SCENARIER.oxkon = {
  text: 'Steg 15.1.203: oxen är alltid en hane. Oxar som kommer till byn, köpta eller nya, är hanar, också när byn redan har en oxe, och en oxe i en gammal sparfil som stod som hona räknas som hane',
  kor: () => {
    const s = SIM.createState(3, START), x = SIM.living(s)[0]!.x, y = SIM.living(s)[0]!.y;
    for (let i = 0; i < 12; i++) SIM.nyttTamdjur(s, 'oxe', x, y);
    SIM.setAmount(s, 'levoxe', 3); SIM.stepBoskap(s);
    const oxar = SIM.tamdjurOf(s).filter(d => d.art === 'oxe'), honor = oxar.filter(SIM.arHona).length;
    const gammal = oxar[0]!; gammal.hona = true; // en sparfil från före steget
    const far = Array.from({ length: 12 }, () => SIM.nyttTamdjur(s, 'far', x, y)), farHonor = far.filter(SIM.arHona).length;
    return [
      [`${oxar.length} oxar kom till byn, alla hanar (${honor} honor)`, oxar.length === 15 && honor === 0],
      ['en oxe som stod som hona i sparfilen räknas som hane', !SIM.arHona(gammal)],
      [`fåren har fortfarande båda könen (${farHonor} honor av 12)`, farHonor > 0 && farHonor < 12],
    ];
  },
};

// en jägare i byn b jagar i timmar timmar: hur långt från byn hen går som längst innan hen gör ett försök, och hur långt från byn hargruppen låg där hen
// gjorde sitt första försök
function jaktTur(b: SIM.State, timmar: number) {
  klockan(b, 8);
  const p = SIM.living(b).find(q => SIM.ageOf(q, b.now) >= SIM.ALDER.vuxen && SIM.kanGa(q))!;
  const behov = () => Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
  behov(); tandEld(b); SIM.setAmount(b, 'ved', 100); SIM.put(b, 'torrkott', 300, { [p.id]: 300 }); // egen mat och värme, så att hen jagar klart
  const tk: SIM.Task = { act: 'jakt', phase: 'do', tx: p.x, ty: p.y, until: b.now + timmar * SIM.HOUR, carry: 0, why: 'test', dark: !SIM.isLight(b.now) };
  p.task = tk;
  const f0 = b.stat?.jaktForsok ?? 0, ut = (x: number, y: number) => SIM.utanforByn(b, Math.floor(x), Math.floor(y));
  // det jägaren tror om djuren när hen ger sig ut (trorOm, steg 16.1.123): hen letar där hen tror att de är, inte där grupperna
  // är. Måttet är rutan hen helst går till, som letaPlats i jakt.ts väger tron mot vägen dit, utan slumpen. Spelet ändras inte
  const tro = SIM.trorOm(b, p, 'jakt'), fart = Math.max(1e-6, SIM.kroppFart(p, b.now));
  let troNara = 0, bv = 0;
  for (let y = 0; y < SIM.H; y++) for (let x = 0; x < SIM.W; x++) {
    const v = tro(x, y), u = ut(x, y); if (!(v > 0)) continue;
    const sc = v / ((Math.hypot(x - p.x, y - p.y) + u) / fart + SIM.JAKT.smygSek);
    if (sc > bv) { bv = sc; troNara = u; }
  }
  let langst = 0, forsok = -1, hare = -1;
  for (let i = 0; i < timmar * 3600 / 2 && p.task === tk; i++) {
    SIM.step(b, 2); behov();
    if (forsok < 0) langst = Math.max(langst, ut(p.x, p.y)); // så långt hen letade innan hen fann ett byte
    if (forsok < 0 && (b.stat?.jaktForsok ?? 0) > f0) forsok = ut(tk.smyg?.dx ?? p.x, tk.smyg?.dy ?? p.y);
    // det första försöket mot en hare (fåglarna nära byn är också byten, steg 6.6.3)
    const sm = tk.smyg; if (hare < 0 && sm && !SIM.flockArtAv(sm.id) && !SIM.arFagel(sm.id)) hare = ut(sm.dx, sm.dy);
  }
  return { langst, forsok, hare, troNara };
}

SCENARIER.jaktlangt = {
  lang: true,
  text: 'Steg 15.1.221: jägarna letar så långt det lönar sig. En jägare i en by där hargrupperna håller till långt bort (den närmaste minst 60 rutor bort) letar sig fram till dem, och en by med harar nära (den närmaste levande gruppen högst 30 rutor bort) letar inte längre än dit hen tror att djuren är (högst 15 rutor bortom de rutor hen tror mest på, trorOm, steg 16.1.123)',
  kor: () => {
    // byarna väljs efter var hargrupperna ligger, inte efter fröet: testbyarna byts med varje nytt facit
    const narmast = (v: SIM.State) => Math.min(...SIM.grupperOf(v).filter(g => g.n > 0).map(g => SIM.utanforByn(v, Math.floor(g.x), Math.floor(g.y))));
    const langt = SIM.cloneState(testBy(5, v => narmast(v) >= 60 && narmast(v) < Infinity)), /* en by utan levande hargrupper har ingen närmast */ naraGrupper = SIM.grupperOf(langt).filter(g => g.n > 0).map(g => Math.round(SIM.utanforByn(langt, Math.floor(g.x), Math.floor(g.y))));
    const a = jaktTur(langt, 6);
    const nara = SIM.cloneState(testBy(5, v => narmast(v) <= 30)), gN = SIM.grupperOf(nara).filter(g => g.n > 0).map(g => Math.round(SIM.utanforByn(nara, Math.floor(g.x), Math.floor(g.y))));
    const b = jaktTur(nara, 3);
    return [
      [`i ${langt.seed} ligger grupperna långt bort (${naraGrupper.sort((x, y) => x - y).join(', ')} rutor), och jägaren gör sitt första försök mot en hare ${a.hare < 0 ? 'aldrig' : `${Math.round(a.hare)} rutor från byn`}`, a.hare > 45],
      [`i en by med harar nära (${nara.seed}, ${gN.sort((x, y) => x - y).join(', ')} rutor; jägaren tror helst på en plats ${Math.round(b.troNara)} rutor bort) gör jägaren ett försök ${b.forsok < 0 ? 'aldrig' : `${Math.round(b.forsok)} rutor från byn`} och letade som längst ${Math.round(b.langst)} rutor bort`, b.forsok >= 0 && b.forsok <= b.troNara + 15 && b.langst <= b.troNara + 15],
    ];
  },
};

SCENARIER.barnjakt = {
  text: 'Steg 15.1.223: barnen och de farliga djuren. Barn kan jaga, men faran väger tyngre i ett barns val, eftersom barnet är svagare: barn på 11 och 12 år jagar haren, men sällan vildsvinet som en vuxen går mot',
  kor: () => {
    const s0 = SIM.createState(6, START); klockan(s0, 10);
    const p0 = SIM.living(s0).find(q => SIM.ageOf(q, s0.now) >= SIM.ALDER.vuxen)!, tiles = SIM.getMap(s0.seed).tiles;
    // jägaren är stark som vuxen (vildsvinet har 12), i alla slumpföljder: faran hänger på kroppen, och en svag vuxen går inte heller mot vildsvinet
    p0.pot.styrka = 18;
    // platser med en hare och ett vildsvin inom räckhåll (haren 2–5 rutor bort, vildsvinet 4–12), och inget rådjur och ingen fågel dit
    // jägaren letar: valet prövas mellan haren och vildsvinet
    const platser: { t: number; x: number; y: number }[] = [];
    for (let i = 0; i < 2000 && platser.length < 12; i++) {
      const t = s0.now + i * SIM.HOUR / 4, hararna = SIM.djurOf(s0, t, []), svin = SIM.flockOf(s0, SIM.FLOCKARTER.vildsvin, t, []);
      for (const v of svin) {
        const h = hararna.find(q => { const d = Math.hypot(q.x - v.x, q.y - v.y); return d > 4 && d < 9; });
        if (!h) continue;
        const x = h.x + (v.x - h.x) * 0.35, y = h.y + (v.y - h.y) * 0.35;
        const annat = () => [...SIM.flockOf(s0, SIM.FLOCKARTER.radjur, t, []), ...SIM.faglarOf(s0, t, [])].some(q => Math.hypot(q.x - x, q.y - y) < SIM.JAKT.letaR);
        if (SIM.inMap(Math.floor(x), Math.floor(y)) && tiles[Math.floor(y) * SIM.W + Math.floor(x)] !== SIM.T.Vatten && !SIM.blocked(s0, x, y) && !annat()) { platser.push({ t, x, y }); break; }
      }
    }
    // jägaren i en ålder: vad hen väljer på var och en av platserna
    const val = (alder: number) => {
      const r = { svin: 0, hare: 0, annat: 0 };
      for (const pl of platser) {
        const s = SIM.cloneState(s0); s.now = pl.t;
        const p = SIM.byId(s, p0.id)!; p.born = s.now - alder * SIM.DAY; p.x = pl.x; p.y = pl.y;
        const tk = jaktFran(s, p, 'flintspjut', pl); SIM.jaktForsok(s, p, tk);
        const art = tk.smyg ? SIM.flockArtAv(tk.smyg.id)?.art ?? (SIM.arFagel(tk.smyg.id) ? 'fagel' : 'hare') : 'inget';
        if (art === 'vildsvin') r.svin++; else if (art === 'hare') r.hare++; else r.annat++;
      }
      return r;
    };
    const vuxen = val(30), barn11 = val(11), barn12 = val(12), n = platser.length;
    const t = (r: { svin: number; hare: number; annat: number }) => `${r.svin} vildsvin, ${r.hare} harar, ${r.annat} annat`;
    return [
      [`${n} platser med en hare och ett vildsvin inom räckhåll`, n >= 6],
      [`en vuxen går ofta mot vildsvinet (${t(vuxen)})`, vuxen.svin >= n / 2],
      [`barn på 11 och 12 år jagar haren (${t(barn11)}; ${t(barn12)})`, barn11.hare + barn12.hare >= n],
      [`och går sällan mot vildsvinet`, barn11.svin + barn12.svin <= Math.max(1, (vuxen.svin * 2) / 4)],
    ];
  },
};

SCENARIER.avel = {
  text: 'Steg 15.1.225: slakten väger ungarna. Ett köpt fårpar i en by med hage och hö är värt mer levande när det kan nå nästa vår: det slaktas inte som gammalt före våren och får ungar',
  kor: () => {
    // en by med en hage och vatten där, i istiden några dygn före våren
    let s: SIM.State | undefined, h: SIM.Hage | undefined;
    for (let seed = 3; seed < 40 && !s; seed++) {
      const b = SIM.createState(seed, START); klockan(b, 8);
      // sista dagen av hösttiden: våren börjar om drygt sju dygn, när de köpta fåren (ett år gamla) är över åtta år och gamla
      for (let i = 0; i < 60 && !(SIM.kalender(b).ai === 3 && SIM.kalender(b).dag === SIM.kalender(b).av); i++) b.now += SIM.DAY;
      if (SIM.kalender(b).ai !== 3) continue;
      const p = SIM.living(b).find(r => SIM.ageOf(r, b.now) >= SIM.ALDER.vuxen)!;
      for (const q of SIM.living(b)) (q.tek ??= {}).staket = 1;
      SIM.setAmount(b, 'levfar', 1); SIM.stepBoskap(b); // hagen märks ut när byn har betesdjur
      SIM.setAmount(b, 'grenar', 400); SIM.setAmount(b, 'rep', 4);
      const mat = SIM.hageUppgift(b, p); if (mat?.ref === -1) SIM.hageKlar(b, p, -1);
      for (let v = SIM.hageVal(b, p), n = 0; v && n < 200; v = SIM.hageVal(b, p), n++) SIM.hageKlar(b, p, v.i);
      const hg = SIM.hagarOf(b)[0];
      if (!hg || !SIM.hageHel(b, hg)) continue;
      const ho = SIM.hageVidVatten(b, hg) ? undefined : SIM.siteHo(b);
      if (ho) { b.stationer = [...(b.stationer ?? []), { id: b.nextStation = (b.nextStation ?? 0) + 1, k: 'vattenho', x: ho.x, y: ho.y, kvar: 0, vatten: SIM.HO.rymmer } as unknown as SIM.Station]; SIM.touch(b); }
      SIM.setAmount(b, 'levfar', 1); SIM.stepBoskap(b); // paret: det andra fåret har det kön som fattas
      s = b; h = hg;
    }
    if (!s || !h) return [['en by med en hage sista dagen av hösten', false]];
    const far = SIM.tamdjurOf(s).filter(d => d.art === 'far'), par = far.length === 2 && SIM.arHona(far[0]) !== SIM.arHona(far[1]);
    for (const d of far) d.hage = h.id;
    const kopAlder = far.map(d => Math.round(SIM.tamAlder(s!, d))).join(' och '), gamla: string[] = [];
    let varAlder = 0, uv = 0;
    let ungar = 0, varen = false;
    const ids = new Set(far.map(d => d.id));
    for (let i = 0; i < 24 * 30 && !(varen && SIM.kalender(s).ai !== 1); i++) {
      s.now += SIM.HOUR;
      if (SIM.kalender(s).ai === 1 && !varen) { varen = true; varAlder = SIM.tamAlder(s, far[0]); uv = SIM.avelVarde(s, far[0]).ung; }
      for (const d of SIM.tamdjurOf(s)) { d.hunger = 0; d.torstTim = 0; d.torst = 0; }
      SIM.setAmount(s, 'torrgras', 60); s.stationer?.forEach(t => { if (t.k === 'vattenho') (t as { vatten?: number }).vatten = SIM.HO.rymmer; });
      if (!varen) for (const d of SIM.tamdjurOf(s)) if (ids.has(d.id)) { const o = SIM.slaktOrsak(s, d); if (o) gamla.push(o); }
      SIM.stepBoskap(s, 3600); SIM.stepTamdjur(s, 3600); // ungarna föds, och det gamla djuret kan dö av ålder
      for (const d of SIM.tamdjurOf(s)) d.hunger = 0;
      ungar = SIM.tamdjurOf(s).filter(d => d.art === 'far' && !ids.has(d.id)).length;
    }
    return [
      [`ett köpt par (${far.map(d => SIM.arHona(d) ? 'tacka' : 'bagge').join(' och ')}, ${kopAlder} år när de köptes)`, par],
      [`paret är gamla när våren kommer (${SIM.kortTal(varAlder)} år, gamla från ${SIM.kortTal(SIM.tamArt('far').liv * (1 - SIM.SLAKTDJUR.kvarLiv))}) men slaktas inte före våren (${gamla.length ? [...new Set(gamla)].join(', ') : 'inget skäl'}): ungarna är värda ${SIM.kortTal(uv)}`, varAlder > SIM.tamArt('far').liv * (1 - SIM.SLAKTDJUR.kvarLiv) && gamla.length === 0],
      [`och får ungar på våren (${ungar})`, ungar >= 1],
    ];
  },
};
