// Scenarierna för fas 10 från och med 10.10 (fler djur, kälken, släden …)
import { createState } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, medTal, jaktFran, smygPlats, jaktKlart, smygTill, byggKlart, byggare, kor, klockan, medBank, setMat, tandEld, testBy, bearbetaVid, harHamtat, medHus, setFood, vittjaHem } from './hjalp';

// en landruta i byns närhet, d rutor öster om mitten (eller närmast efter)
const landVid = (s: SIM.State, d: number) => {
  const c = SIM.bynsMitt(s), g = SIM.groundOf(s);
  for (let i = d; i < d + 20; i++) for (const sg of [1, -1]) {
    const x = Math.floor(c.x) + sg * i, y = Math.floor(c.y);
    if (SIM.inMap(x, y) && g.tiles[SIM.tileOf(x + 0.5, y + 0.5)] !== 0 && !SIM.isStored(s, x, y)) return { x, y };
  }
  return { x: Math.floor(c.x) + d, y: Math.floor(c.y) };
};

// byns fordon k (kälken eller släden) på rutan där at står
const fordon = (s: SIM.State, k: string, at: { x: number; y: number }) => { const g = SIM.newTing(s, k, 1, SIM.BYN); g.x = Math.floor(at.x); g.y = Math.floor(at.y); return g; };
// en by (fröna 3–29) där en vuxen med staketet byggt en hage som inte når vattnet och vallat in faren djur
const hageUtanVatten = (faren: number): { s?: SIM.State; h?: SIM.Hage } => {
  for (let seed = 3; seed < 30; seed++) {
    const b = createState(seed, START); klockan(b, 8);
    const p = SIM.living(b).filter(r => SIM.ageOf(r, b.now) >= SIM.ALDER.vuxen)[0];
    SIM.setAmount(b, 'levfar', faren); SIM.stepBoskap(b);
    for (const q of SIM.living(b)) (q.tek ??= {}).staket = 1;
    SIM.setAmount(b, 'grenar', 400); SIM.setAmount(b, 'rep', 4);
    const mat = SIM.hageUppgift(b, p); if (mat?.ref === -1) SIM.hageKlar(b, p, -1);
    for (let v = SIM.hageVal(b, p), n = 0; v && n < 200; v = SIM.hageVal(b, p), n++) SIM.hageKlar(b, p, v.i);
    for (let d = SIM.vallaVal(b, p), n = 0; d && n < 5; d = SIM.vallaVal(b, p), n++) SIM.vallaKlar(b, p, d.id);
    const hg = SIM.hagarOf(b)[0];
    if (hg && !SIM.hageVidVatten(b, hg)) for (const d of SIM.tamdjurOf(b)) d.hage ??= hg.id; // ingen vallar in djuren i en hage utan vatten (steg 15.1.144): de står där redan
    if (hg && !SIM.hageVidVatten(b, hg) && SIM.tamdjurOf(b).some(d => d.hage === hg.id)) return { s: b, h: hg };
  }
  return {};
};
SCENARIER.kalke = {
  text: 'Steg 10.10.2: kälken. Den tar tre virken och går i full fart på snö men långsamt på barmark. Den som hämtar virke tar händerna eller kälken efter vad turen ger per tid, och det ingen kan bära ligger kvar tills en kälke hämtar det. Bär och grenar körs inte',
  kor: () => {
    const { FORDON, fordonFart, fordonTar, fordonRyms, valjFordon, living, ageOf, ALDER } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!, k = FORDON.kalke, at = landVid(s, 8), c = SIM.bynsMitt(s);
    s.vader = { ...(s.vader ?? { fukt: 0.5 }), sno: 1 } as typeof s.vader; const faSno = fordonFart(s, k, at.x, at.y);
    s.vader!.sno = 0; const faBar = fordonFart(s, k, at.x, at.y);
    const tar = fordonTar(SIM.lassAv(k), 'virke'), utanKalke = valjFordon(s, p, 'virke', at.x, at.y, 1, 6);
    fordon(s, 'kalke', c);
    s.vader!.sno = 1; const snoTre = valjFordon(s, p, 'virke', at.x, at.y, 1, 3);
    s.vader!.sno = 0; const barTre = valjFordon(s, p, 'virke', at.x, at.y, 1, 3), barEtt = valjFordon(s, p, 'virke', at.x, at.y, 1, 1), ingenHand = valjFordon(s, p, 'virke', at.x, at.y, 0, 1);
    const bar = valjFordon(s, p, 'bar', at.x, at.y, 0, 9), grenar = valjFordon(s, p, 'grenar', at.x, at.y, 0, 9);
    const ryms = fordonRyms(SIM.lassAv(k)), lass = ryms({ virke: 3 * SIM.viktOf('virke') }) && !ryms({ virke: 4 * SIM.viktOf('virke') }) && !ryms({ bar: 1 }) && !ryms({ grenar: 1 });
    // samma virkeshög hämtas i en by med snö och kälke, och i en utan kälke
    const hamta = (sno: number, medKalke: boolean) => {
      const b = createState(4, START); klockan(b, 9);
      const m = SIM.bynsMitt(b), pl = landVid(b, 8);
      b.stackar = (b.stackar ?? []).filter(q => q.k !== 'virke');
      b.stackar.push({ k: 'virke', n: 6, c: 1, x: pl.x, y: pl.y }); SIM.touch(b);
      if (medKalke) { fordon(b, 'kalke', m); }
      let tim = 0;
      const kvar = () => (b.stackar ?? []).some(q => q.k === 'virke' && q.x === pl.x && q.y === pl.y);
      for (; tim < 10 && kvar(); tim++) kor(b, 1, x => { x.vader = { ...(x.vader ?? { fukt: 0.5 }), sno } as typeof x.vader; });
      const turer = b.stat?.fordonTur ?? 0, saker = b.stat?.fordonSaker ?? 0;
      return { tim: kvar() ? Infinity : tim, turer, perTur: turer ? saker / turer : 0 };
    };
    // byn vill ha hela högen: över förrådets tak bärs inget in (steg 15.1.45), och utan ett bygge vill byn bara ha ett par virken
    const virke: { min: (s: SIM.State) => number } = SIM.MATERIALMAL.virke, min0 = virke.min; virke.min = () => 12;
    let snoK, barK, snoH; try { snoK = hamta(1, true); barK = hamta(0, true); snoH = hamta(1, false); } finally { virke.min = min0; }
    return [
      [`kälken går i full fart på snö (${faSno.toFixed(2)}) och ${faBar.toFixed(2)} av farten på barmark`, Math.abs(faSno - 1) < 1e-9 && Math.abs(faBar - SIM.FORDON_TAL.kalkeBar) < 1e-9],
      [`kälken rymmer tre virken (${tar}), och bara det som lyfts med båda händerna`, tar === 3 && lass],
      ['utan kälke bärs virket i händerna', !utanKalke],
      [`på snö tas kälken till tre virken (${snoTre ? 'kälken' : 'händerna'}); på barmark till tre (${barTre ? 'kälken' : 'händerna'}) men inte till ett (${barEtt ? 'kälken' : 'händerna'})`, !!snoTre && !!barTre && !barEtt],
      [`det ingen kan bära i händerna hämtas med kälken (${ingenHand ? 'ja' : 'nej'})`, !!ingenHand],
      [`bär och grenar körs inte (${bar ? 'bär' : ''}${grenar ? ' grenar' : ''})`, !bar && !grenar],
      [`på snö drar kälken tre virken per tur (${snoK.turer} turer, ${snoK.perTur.toFixed(1)} per tur)`, snoK.turer > 0 && snoK.perTur >= 2.5],
      [`högen på sex virken hämtas: snö och kälke ${snoK.tim} h, barmark och kälke ${barK.tim} h, snö och händerna ${snoH.tim} h`, snoK.tim < Infinity && barK.tim < Infinity && snoH.tim < Infinity && snoH.turer === 0 && snoK.tim <= snoH.tim],
    ];
  },
};

SCENARIER.dragdjur = {
  text: 'Steg 10.10.3: oxen, hästen och släden. Ett köpt dragdjur betar i hagen, spänns för släden och står i hagen igen efter turen. Oxen tar större lass och hästen går fortare, den som kör tar det djur som ger mest per tid för lasset, en by utan dragdjur gör ingen släde, och en människa kan inte dra släden',
  kor: () => {
    const { FORDON, lassAv, fordonFart, valjFordon, nyttTamdjur, stepBoskap, setAmount, tamdjurOf, tamArt, villAv, betesTal, slaktOrsak, spand, DAY } = SIM;
    // en by med en hage och staket runt, som i scenariot hage
    const medHage = (seed: number, oxe = true) => {
      const s = createState(seed, START); klockan(s, 9);
      const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
      if (oxe) { setAmount(s, 'levoxe', 1); stepBoskap(s); } // handlarens oxe blir byns; hagen märks ut när byn har betesdjur
      (p.tek ??= {}).staket = 1; setAmount(s, 'grenar', 400); setAmount(s, 'rep', 2);
      const mat = SIM.hageUppgift(s, p); if (mat?.ref === -1) SIM.hageKlar(s, p, -1);
      for (let v = SIM.hageVal(s, p), n = 0; v && n < 200; v = SIM.hageVal(s, p), n++) SIM.hageKlar(s, p, v.i);
      setAmount(s, 'rep', 2);
      const hg = SIM.hagarOf(s)[0], ho = hg && !SIM.hageVidVatten(s, hg) ? SIM.siteHo(s) : undefined; // vatten i hagen, annars vallas inga djur dit (steg 15.1.144)
      if (ho) { s.stationer = [...(s.stationer ?? []), { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'vattenho', x: ho.x, y: ho.y, kvar: 0, vatten: SIM.HO.rymmer } as unknown as SIM.Station]; SIM.touch(s); }
      for (let d = SIM.vallaVal(s, p), n = 0; d && n < 5; d = SIM.vallaVal(s, p), n++) SIM.vallaKlar(s, p, d.id);
      return { s, p, h: hg };
    };
    const utanDjur = villAv(medHage(5, false).s, 'slade');
    const { s, p, h } = medHage(5);
    const m = SIM.bynsMitt(s);
    const oxe = tamdjurOf(s).find(d => d.art === 'oxe');
    const iHagen = !!oxe && !!h && oxe.hage === h.id, medDjur = villAv(s, 'slade');
    const hast = nyttTamdjur(s, 'hast', m.x, m.y, undefined, s.now - 4 * DAY); hast.hage = h?.id;
    // lasset och farten
    const sl = FORDON.slade, artOxe = { art: 'oxe' } as SIM.Tamdjur, artHast = { art: 'hast' } as SIM.Tamdjur, lOxe = lassAv(sl, artOxe), lHast = lassAv(sl, artHast); // arternas värden; individerna skiljer sig kring dem (steg 10.10.29)
    s.vader = { ...(s.vader ?? { fukt: 0.5 }), sno: 1 } as typeof s.vader;
    const fOxe = fordonFart(s, sl, m.x + 6, m.y, artOxe), fHast = fordonFart(s, sl, m.x + 6, m.y, artHast);
    // vem som tas: det djur som ger mest per tid för lasset (byggstenens vikt prövas med en tung sak: virket i högar om 40)
    fordon(s, 'slade', m);
    const per = (d: SIM.Tamdjur, n: number) => Math.min(n, Math.floor(lassAv(sl, d) / SIM.viktOf('virke'))) * fordonFart(s, sl, m.x + 6, m.y, d);
    const val5 = valjFordon(s, p, 'virke', m.x + 6, m.y, 1, 5), basta5 = per(hast, 5) >= per(oxe!, 5) ? hast : oxe;
    // utan dragdjur kan ingen dra släden
    const utan = medHage(7, false); fordon(utan.s, 'slade', utan.p);
    const manniska = valjFordon(utan.s, utan.p, 'virke', utan.p.x + 6, utan.p.y, 0, 3);
    // oxen får inga ungar, hästen får föl och slaktas inte
    const ungar = !tamArt('oxe').unge && !!tamArt('hast').unge, hastSlakt = slaktOrsak(s, hast);
    // en tur: högen hämtas på släden och oxen står i hagen igen
    const b = medHage(4), bm = SIM.bynsMitt(b.s);
    const bo = tamdjurOf(b.s).find(d => d.art === 'oxe')!;
    fordon(b.s, 'slade', bm);
    let pl = { x: Math.floor(bm.x) + 9, y: Math.floor(bm.y) };
    for (let i = 9; i < 25; i++) { const x = Math.floor(bm.x) + i, y = Math.floor(bm.y); if (SIM.inMap(x, y) && SIM.groundOf(b.s).tiles[SIM.tileOf(x + 0.5, y + 0.5)] !== 0 && !SIM.isStored(b.s, x, y) && !(b.h && x >= b.h.x && x < b.h.x + b.h.w && y >= b.h.y && y < b.h.y + b.h.h)) { pl = { x, y }; break; } }
    b.s.stackar = (b.s.stackar ?? []).filter(q => q.k !== 'virke');
    b.s.stackar.push({ k: 'virke', n: 9, c: 1, x: pl.x, y: pl.y }); SIM.touch(b.s);
    let tim = 0;
    const kvar = () => (b.s.stackar ?? []).some(q => q.k === 'virke' && q.x === pl.x && q.y === pl.y);
    for (; tim < 10 && kvar(); tim++) kor(b.s, 1, x => { x.vader = { ...(x.vader ?? { fukt: 0.5 }), sno: 1 } as typeof x.vader; });
    // efter turen: byn kan köra fler turer med det som ligger kvar, så det prövas timme för timme om oxen står i hagen mellan turerna
    const iHagenNu = () => !spand(b.s, bo.id) && !!b.h && bo.hage === b.h.id && bo.x >= b.h.x && bo.x < b.h.x + b.h.w && bo.y >= b.h.y && bo.y < b.h.y + b.h.h;
    let hemma = false;
    for (let i = 0; i < 6 && !hemma; i++) { kor(b.s, 1); hemma = iHagenNu(); }
    const sagsSpand = b.s.stat?.dragdjurTur ?? 0, turer = b.s.stat?.fordonTur_slade ?? 0, perTur = turer ? (b.s.stat?.fordonSaker ?? 0) / Math.max(1, b.s.stat?.fordonTur ?? 0) : 0;
    return [
      [`handlarens oxe blir byns och leds in i hagen (${oxe ? 'oxe' : 'ingen'}, ${iHagen ? 'i hagen' : 'utanför'}), och äter som två får (${betesTal(s)} med hästen)`, !!oxe && iHagen && betesTal(s) === 4],
      [`en by utan dragdjur gör ingen släde (vill ha ${utanDjur}), med en oxe en (${medDjur})`, utanDjur === 0 && medDjur === 1],
      [`oxen drar ${lOxe} vikt och hästen ${lHast}; hästen går fortare (${fHast.toFixed(2)} mot ${fOxe.toFixed(2)})`, lOxe === 240 && lHast === 180 && fHast > fOxe],
      [`till fem virken tas det djur som ger mest per tid (${val5?.d ? tamArt(val5.d.art).namn : 'inget'}, väntat ${basta5 ? tamArt(basta5.art).namn : '?'})`, !!val5?.d && val5.d === basta5],
      [`en människa kan inte dra släden (${manniska ? 'drar' : 'nej'})`, !manniska],
      [`oxen får inga ungar och hästen föl; hästen slaktas inte (${hastSlakt ?? 'nej'})`, ungar && !hastSlakt],
      [`virkeshögen körs hem på släden (${turer} turer, ${perTur.toFixed(1)} virken per tur, ${tim} h) med oxen spänd för (${sagsSpand} turer)`, turer > 0 && perTur > 3 && sagsSpand > 0 && !kvar()],
      [`efter turen står oxen i hagen igen (${hemma ? 'ja' : `nej: ${bo.x.toFixed(1)},${bo.y.toFixed(1)}`})`, hemma],
    ];
  },
};

SCENARIER.vildsvin = {
  text: 'Steg 10.10.4: vildsvinet. En flock om 3 till 6 står inne i skogen, långt från byn, och räknas som rådjuren (en rad i FLOCKARTER). Jägaren med spjut fäller vildsvin; ibland vänder det sig mot hen och det blir en strid. Det fällda vildsvinet styckas i tre stycken som bärs ett i taget, och slakten ger hela saker',
  kor: () => {
    const { FLOCKARTER, flockGrupper, flockOf, startGround, getMap, living, ageOf, amountOf, setAmount, cloneState } = SIM;
    const f = FLOCKARTER.vildsvin, s0 = createState(6, START); klockan(s0);
    const g = flockGrupper(s0, f), m = getMap(s0.seed), sg = startGround(s0.seed);
    const iSkog = g.every(q => sg.trees[Math.floor(q.y) * SIM.W + Math.floor(q.x)] >= 0.5), langt = g.every(q => Math.hypot(q.x - m.fire.x, q.y - m.fire.y) >= f.tal.hemAvst - 3);
    const v0 = flockOf(s0, f)[0];
    const p0 = living(s0).find(q => ageOf(q, s0.now) >= 16)!;
    // jakten: många försök nära flocken med spjut
    const ut = { mal: 0, fallt: 0, del: 0, anfall: 0, strid: 0, stridFallt: 0 };
    const s = cloneState(s0), p = SIM.byId(s, p0.id)!;
    p.tek = { ...p.tek, kniv: 1 }; SIM.newTing(s, 'kniv', 1, p.id);
    const t0 = s.now;
    for (let i = 0; i < 200; i++) {
      const tk = jaktFran(s, p, 'flintspjut', v0, { stackar: [], kartStrider: undefined });
      s.now = t0; Object.assign(p, smygPlats(s, v0, 7, Math.PI + i)); p.skador?.splice(0); p.health = 1; p.died = undefined;
      const f = smygTill(s, p, tk); if (!f) continue;
      if (SIM.flockArtAv(f.id)?.art === 'vildsvin') ut.mal++;
      const anf = f.anfall;
      jaktKlart(s, p, tk);
      if (tk.items?.vildsvin || tk.items?.vildsvindel) { ut.fallt++; if (tk.items?.vildsvindel) ut.del++; }
      if (anf) {
        ut.anfall++;
        for (let n = 0; n < 2000 && s.kartStrider?.length; n++) { s.now += 1000; SIM.kartStridSteg(s, 1); } // striden räknar tiden sedan den började (steg B.1)
        if (!s.kartStrider?.length) ut.strid++;
        if (p.task?.items?.vildsvindel) ut.stridFallt++;
      }
    }
    // styckningen: ett fällt vildsvin blir tre stycken, och jägaren bär ett
    const st = cloneState(s0), sp = SIM.byId(st, p0.id)!; sp.pot = { ...sp.pot, styrka: 1 }; sp.tek = { ...sp.tek, kniv: 1 }; SIM.newTing(st, 'kniv', 1, sp.id); st.stackar = [];
    const stk = { act: 'jakt', phase: 'do', tx: sp.x, ty: sp.y, until: st.now + SIM.HOUR, carry: 0, items: { vildsvin: 1 } } as SIM.Task;
    const kvar = SIM.styckaFallt(st, sp, stk, 'vildsvin'), hog = (st.stackar ?? []).reduce((a, q) => { a[q.k] = (a[q.k] ?? 0) + q.n; return a; }, {} as Record<string, number>);
    // slakten, helt och i stycken
    const slakta = (k: string) => {
      const b = createState(3, START); medBank(b);
      const q = living(b).find(x => ageOf(x, b.now) >= 16)!;
      for (const r of b.people) r.tek = { ...r.tek, kniv: 1 };
      b.ting = (b.ting ?? []).filter(t => t.k !== 'kniv'); SIM.newTing(b, 'kniv', 1, q.id);
      setMat(b, {}); for (const x of ['svinkott', 'ben', 'svinskinn', 'talg']) setAmount(b, x, 0); setAmount(b, k, 1);
      bearbetaVid(b, q, (SIM.DJUR as Record<string, SIM.Djurart>)[k], 1);
      return [...['svinkott', 'ben', 'svinskinn', 'talg'].map(x => amountOf(b, x)), SIM.kottAv(q, (SIM.DJUR as Record<string, SIM.Djurart>)[k].slakt.svinkott)];
    };
    const hel = slakta('vildsvin'), del = slakta('vildsvindel');
    const heltal = [...hel.slice(0, 4), ...del.slice(0, 4)].every(x => Number.isInteger(x));
    return [
      [`en flock på kartan (${g.length}, ${g.map(q => q.n).join(', ')} vildsvin)`, g.length === 1 && g.every(q => q.n >= 3 && q.n <= 6)],
      ['flocken står inne i skogen, långt från byns eld', iSkog && langt],
      [`med spjut går jägaren mot vildsvinet (${ut.mal} av 200) och fäller några (${ut.fallt})`, ut.mal > 100 && ut.fallt > 0],
      [`ibland vänder vildsvinet sig mot jägaren (${ut.anfall} gånger), och striden tar slut (${ut.strid}); ${ut.stridFallt} fälldes i striden`, ut.anfall > 0 && ut.strid === ut.anfall],
      [`det fällda vildsvinet styckas i tre stycken: ett i händerna (${stk.items?.vildsvindel ?? 0}), ${kvar} kvar i högen med skinnen (${JSON.stringify(hog)})`, stk.items?.vildsvindel === 1 && kvar === 2 && hog.vildsvindel === 2 && hog.svinskinn === 2],
      [`slakten av ett helt vildsvin gav fläsk ${hel[0]} (12 gånger slaktarens skicklighet: ${hel[4]}), ben ${hel[1]}, skinn ${hel[2]}, talg ${hel[3]}`, hel[0] === hel[4] && hel[4] >= 6 && hel[1] === 3 && hel[2] === 2 && hel[3] === 4],
      [`ett stycke gav fläsk ${del[0]}, ben ${del[1]}, talg ${del[3]}, och allt är hela saker`, del[0] === del[4] && del[1] === 1 && del[3] === 1 && heltal],
    ];
  },
};

SCENARIER.byggsten = {
  lang: true,
  text: 'Steg 10.10.5: byggstenen. Den bryts vid berget när Byggplanen planerat något av sten, blir liggande där eftersom ingen orkar bära den, och körs hem på kälken, en i taget, eller på släden: fyra med hästen och sex med oxen. Utan kälke eller släde blir stenen liggande',
  // scenariot prövar brytandet och frakten, inte hur högt byn sätter stenen bland projekten: i en ny by går latrinen, spjuten
  // och det andra före, så stenen får en hög vikt här (om stenen bryts i byarna avgörs i fasens Balans)
  env: { BALANS: 'projekt.byggsten=100' },
  kor: () => {
    const { FORDON, lassAv, fordonTar, living, ageOf, ALDER, amountOf, bergPlats, stenFrakt, TEK } = SIM;
    const tek = TEK.byggsten;
    const by = (medKalke: boolean) => {
      const s = createState(3, START); klockan(s, 8);
      for (const p of living(s)) if (ageOf(p, s.now) >= ALDER.vuxen) p.tek = { ...p.tek, byggsten: 1 };
      const m = SIM.bynsMitt(s);
      if (medKalke) { fordon(s, 'kalke', m); }
      // Byggplanen har planerat två rutor stenlagd väg: bygget hämtar stenen själv (steg 13.8.12)
      for (const dx of [4, 5]) { const f = SIM.freeNear(s, Math.floor(m.x) + dx, Math.floor(m.y) + 3); SIM.bitsOf(s).push({ id: s.nextBit!++, x: f.x, y: f.y, k: 'golv', m: 'stenvag', b: 0, mat: 0, c: 0, forb: 1 }); }
      SIM.touch(s);
      const frakt = stenFrakt(s);
      let tim = 0;
      for (; tim < 48 && !(medKalke ? amountOf(s, 'byggsten') >= 1 : (s.stat?.byggstenBruten ?? 0) >= 1); tim++) kor(s, 1, x => { x.vader = { ...(x.vader ?? { fukt: 0.5 }), sno: 0 } as typeof x.vader; });
      kor(s, 1);
      // stenen vid berget räknas för sig: ligger berget nära byn är högen där en del av byns förråd, fast ingen kört den
      const t = SIM.groundOf(s).tiles, vidBerget = (x: number, y: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => t[(y + dy) * SIM.W + x + dx] === SIM.T.Sten);
      const vid = (s.stackar ?? []).filter(q => q.k === 'byggsten' && vidBerget(q.x, q.y)), liggande = vid.reduce((a, q) => a + q.n, 0);
      const hemma = amountOf(s, 'byggsten') - vid.filter(q => SIM.isStored(s, q.x, q.y)).reduce((a, q) => a + q.n, 0);
      return { tim, frakt, bruten: s.stat?.byggstenBruten ?? 0, hemma, liggande, turer: s.stat?.fordonTur_kalke ?? 0 };
    };
    const med = by(true), utan = by(false);
    let inget;
    { const s = createState(3, START); inget = SIM.materialBuffert(s, 'byggsten'); }
    const sv = createState(3, START), ber = bergPlats(sv);
    const hast = fordonTar(lassAv(FORDON.slade, { art: 'hast' } as SIM.Tamdjur), 'byggsten'), oxe = fordonTar(lassAv(FORDON.slade, { art: 'oxe' } as SIM.Tamdjur), 'byggsten'), kalke = fordonTar(lassAv(FORDON.kalke), 'byggsten');
    return [
      [`tekniken Byggsten kräver stenhuggarplatsen och stockvägen (${tek.krav.join(', ')})`, tek.krav.includes('stenhuggarplats') && tek.krav.includes('stockvag')],
      [`stenen väger mer än någon orkar bära (${SIM.viktOf('byggsten')}) och bryts på en ruta intill berget`, SIM.viktOf('byggsten') > 30 && !!ber && SIM.GRANNAR4.some(([dx, dy]) => SIM.groundOf(sv).tiles[(Math.floor(ber!.y) + dy) * SIM.W + Math.floor(ber!.x) + dx] === SIM.T.Sten)],
      [`utan något planerat av sten vill byn inte ha någon (${inget})`, inget === 0],
      [`kälken tar en sten, släden fyra med hästen (${hast}) och sex med oxen (${oxe})`, kalke === 1 && hast === 4 && oxe === 6],
      [`med kälken bröts ${med.bruten} och ${med.hemma} kördes hem på ${med.turer} turer (${med.tim} h)`, med.bruten >= 1 && med.hemma >= 1 && med.turer >= 1],
      [`utan kälke bröts ${utan.bruten}, och ${utan.liggande} ligger kvar vid berget (${utan.hemma} hemma); frakten går inte (${utan.frakt})`, utan.bruten >= 1 && utan.hemma === 0 && utan.liggande >= 1 && utan.frakt === Infinity && med.frakt < Infinity],
    ];
  },
};

SCENARIER.stenvag = {
  text: 'Steg 10.10.6: stenbron. Vägen av byggsten (Stenlagd väg) föreslås när byn kan bryta och köra sten, och sparar lika mycket gångtid som stockvägen men håller längre; den föreslås först när den kostar minst per tid vägen håller, med stenens frakt och utan virke i förrådet. En by som inte kan köra hem stenen lägger stock, och frakten kostar mer från ett berg längre bort. En sliten stockväg får sten i stället för att lagas. Stenen brinner inte, och ett hus kan byggas på en vägruta',
  kor: () => {
    const { BYGGATGARDER, MATERIAL, BYGG, newTing, BYN, living, bitsOf, bitAt } = SIM;
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const by = () => {
      const s = createState(3, START); klockan(s); byggare(s);
      for (const p of living(s)) Object.assign((p.tek ??= {}), { stockvag: 1, byggsten: 1 });
      SIM.planBuild(s); byggKlart(s);
      SIM.setAmount(s, 'virke', 0); // utan virke i förrådet kostar stockvägen mer (steg 16.3.25)
      const m = SIM.bynsMitt(s); fordon(s, 'kalke', m);
      const st = SIM.straken(s); s.vagnytta = {}; // folk har gått mycket på stråken i regn och snö (vägnyttans minne, steg 16.3.25)
      for (let i = 0; i < SIM.W * SIM.H; i++) if (st.ruta[i] > 0) s.vagnytta[i] = [1e6 * st.ruta[i], s.now];
      return s;
    };
    const s = by(), f = BYGGATGARDER.stockvagA.foresla(s, behov, () => true);
    const forst = f[0], stenForst = forst?.ritning.every(a => a.m === 'stenvag'), stockOcksa = f.some(q => q.ritning.every(a => a.m === 'stockvag'));
    const st = SIM.straken(s), paStrak = !!forst && forst.ritning.some(a => st.ruta[a.y * SIM.W + a.x] > 0);
    // utan kälke går stenen inte att köra hem: byn lägger stock. Och frakten kostar mer ju längre bort berget är
    const s2 = by(); s2.ting = SIM.tingOf(s2).filter(q => q.k !== 'kalke');
    const langt = BYGGATGARDER.stockvagA.foresla(s2, behov, () => true);
    const nara = SIM.stenFraktKostnad(s), fjarr = (() => { const q = createState(5, START); const g = newTing(q, 'kalke', 1, BYN); g.x = 1; g.y = 1; return SIM.stenFraktKostnad(q); })();
    const langtStock = langt.length > 0 && langt.every(q => q.ritning.every(a => a.m === 'stockvag'));
    // en sliten stockväg får sten
    const s3 = by(), r = forst?.ritning[0] ?? { x: 1, y: 1 };
    bitsOf(s3).push({ id: s3.nextBit!++, x: r.x, y: r.y, k: 'golv', m: 'stockvag', b: 1, mat: 1, c: BYGG.laga / 2 }); SIM.touch(s3);
    const f3 = BYGGATGARDER.stockvagA.foresla(s3, behov, () => true), sten3 = f3.find(q => q.ritning[0]?.m === 'stenvag');
    const sliten = !!sten3?.ritning.some(a => a.x === r.x && a.y === r.y);
    // en hel stockväg byts inte
    bitAt(s3, r.x, r.y)!.c = 1; SIM.touch(s3);
    const hel = !BYGGATGARDER.stockvagA.foresla(s3, behov, () => true).some(q => q.ritning.some(a => a.x === r.x && a.y === r.y));
    // stenen brinner inte, stockvägen gör det
    const brinner = !MATERIAL.stenvag.brinner && !!MATERIAL.stockvag.brinner && MATERIAL.stenvag.slit * 5 <= MATERIAL.stockvag.slit + 1e-12;
    // ett hus kan stå på en vägruta
    const s4 = by(), v = bitsOf(s4).length;
    let x4 = -1, y4 = -1;
    for (let y = 5; y < SIM.H - 5 && x4 < 0; y++) for (let x = 5; x < SIM.W - 5; x++) if (SIM.usable(s4, x, y, false, true)) { x4 = x; y4 = y; break; }
    bitsOf(s4).push({ id: s4.nextBit!++, x: x4, y: y4, k: 'golv', m: 'stenvag', b: 1, mat: 1, c: 1 }); SIM.touch(s4);
    const husPa = !SIM.usable(s4, x4, y4, false, true) && SIM.usable(s4, x4, y4, false, true, true) && bitsOf(s4).length === v + 1;
    return [
      [`byn nära berget med kälke föreslår sten först (${f.map(q => `${q.ritning.length} ${q.ritning[0]?.m} k ${q.kostnad.toFixed(1)} v ${q.varde.toFixed(3)}`).join(', ')}), och stocken som ett förslag till`, !!stenForst && stockOcksa],
      ['stenen läggs på det mest trampade stråket', paStrak],
      [`en by utan kälke lägger stock (${langt.length} förslag)`, langtStock],
      [`frakten kostar mer från ett berg längre bort (${nara.toFixed(2)} mot ${fjarr.toFixed(2)})`, fjarr > nara],
      ['en sliten stockväg får sten i stället för att lagas', sliten],
      ['en hel stockväg byts inte', hel],
      ['stenen brinner inte och slits fem gånger långsammare', brinner],
      ['ett hus kan byggas på en vägruta', husPa],
    ];
  },
};

SCENARIER.stenvagg = {
  text: 'Steg 10.10.7 och 16.3.83: väggar av staplad sten. En by med berg nära, seden Förutseende och bränder bakom sig bygger sten; en by utan bränder bygger inga stenväggar (stenfot och timmer är båda rätt), och en by utan något att köra stenen på bygger inte heller stenväggar (stenfotens stenar plockas från marken och behöver ingen frakt, steg 16.3.404). Stenen brinner inte och rummet är varmare. En timmervägg som rasat byggs upp i sten, och ett timmerhus byter vägg en ruta i taget',
  kor: () => {
    const { MATERIAL, living, bitsOf, BYGGATGARDER, vaggVal } = SIM;
    const behov = { fn: 'forbattra', a: { v: 1, plats: 0 }, sc: 0 } as SIM.ByggBehov;
    const by = (sed: number, brann: number, kalke = true) => {
      const s = createState(3, START); klockan(s); byggare(s);
      for (const p of living(s)) Object.assign((p.tek ??= {}), { stockvag: 1, byggsten: 1 });
      s.seder = { ...(s.seder ?? {}), v: { ...(s.seder?.v ?? {}), forsiktighet: sed } } as typeof s.seder;
      (s.stat ??= {})['brand vagg'] = brann;
      if (kalke) { const m = SIM.bynsMitt(s); fordon(s, 'kalke', m); }
      return s;
    };
    const s = by(1, 20); SIM.planBuild(s);
    const vaggar = bitsOf(s).filter(b => b.k === 'vagg'), stenHus = vaggar.length > 0 && vaggar.every(b => b.m === 'sten');
    const dagens = vaggVal(by(-1, 0)), utanKalke = vaggVal(by(1, 20, false)), utanBrand = vaggVal(by(1, 0));
    // ett timmerhus: en rasad vägg byggs upp i sten, och väggarna byts en ruta i taget
    const t = by(-1, 0); SIM.planBuild(t); byggKlart(t);
    const timmerHus = bitsOf(t).filter(b => b.k === 'vagg').every(b => b.m === 'timmer');
    t.seder!.v.forsiktighet = 1; t.stat!['brand vagg'] = 20;
    const f = BYGGATGARDER.stenVaggA.foresla(t, behov, () => true), en = f.length === 1 && f[0].ritning.length === 1;
    const w = bitsOf(t).find(b => b.k === 'vagg' && b.x === f[0]?.ritning[0].x && b.y === f[0]?.ritning[0].y)!;
    SIM.rasar(t, w); const uppISten = w?.m === 'sten';
    const medan = BYGGATGARDER.stenVaggA.foresla(t, behov, () => true).length === 0;
    return [
      [`Förutseende, berg nära och bränder bakom sig: huset får stenväggar (${vaggar.length} väggrutor)`, stenHus],
      [`utan kälke blir det ingen stenvägg (${utanKalke})`, utanKalke !== 'sten'],
      [`utan bränder bakom sig bygger varken den förutseende byn (${utanBrand}) eller Dagens behov (${dagens}) stenväggar`, utanBrand !== 'sten' && dagens !== 'sten'],
      ['stenväggen brinner inte, är varmare än timmer och slits en femtedel så fort', !MATERIAL.sten.brinner && (MATERIAL.sten.isol ?? 0) > (MATERIAL.timmer.isol ?? 0) && Math.abs(MATERIAL.sten.slit * 5 - MATERIAL.timmer.slit) < 1e-12],
      ['timmerhuset byggdes av timmer', timmerHus],
      ['ett timmerhus byter en väggruta i taget till sten', en],
      ['en vägg som rasat byggs upp i sten', uppISten],
      ['medan en vägg står öppen byts ingen annan', medan],
    ];
  },
};

SCENARIER.ho = {
  text: 'Steg 10.10.9: höet är gräset. En orörd ruta har 3 hö och en nedtrampad 2, varje hö sänker gräset, inget hö under stubben, under träd, på en buske, i hagen eller på ängen, höet kommer tillbaka när gräset växer, och en tomplockad ruta är inte bar jord',
  kor: () => {
    const { hoPaRutan, tandPlocka, groundOf, isSoil, VAG, BUSKE, MARK, BAR, HOUR, growGround } = SIM;
    const s = createState(3, START); klockan(s); s.now += 60 * 24 * HOUR; // sommaren
    const W = SIM.W;
    const g = groundOf(s), m = SIM.bynsMitt(s);
    let i = -1;
    for (let d = 8; d < 40 && i < 0; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const j = (Math.floor(m.y) + dy) * W + Math.floor(m.x) + dx; if (isSoil(g.tiles[j]) && g.trees[j] === 0 && !SIM.arBuske(g, j) && !g.built?.[j]) { i = j; break; } }
    const x = i % W, y = Math.floor(i / W);
    g.cover[i] = 1; const orord = hoPaRutan(s, x, y);
    g.cover[i] = 0.75; const trampad = hoPaRutan(s, x, y);
    g.cover[i] = 1; tandPlocka(s, 'torrgras', x, y); const lagre = Math.abs(g.cover[i] - (1 - MARK.hoTacke)) < 1e-6 && hoPaRutan(s, x, y) === 2;
    tandPlocka(s, 'torrgras', x, y); tandPlocka(s, 'torrgras', x, y); tandPlocka(s, 'torrgras', x, y);
    const tom = hoPaRutan(s, x, y) === 0, inteBar = g.cover[i] >= MARK.stubb && g.cover[i] >= BAR;
    const fore = g.cover[i]; for (let h = 0; h < 48; h++) { s.now += HOUR; growGround(s, 1, 2); }
    const efter = g.cover[i], tillbaka = hoPaRutan(s, x, y) >= 1 && efter > fore;
    g.cover[i] = 1;
    const t0 = g.trees[i]; g.trees[i] = VAG.ungskog; const trad = hoPaRutan(s, x, y); g.trees[i] = t0;
    const b0 = g.buske![i]; g.buske![i] = BUSKE; const buske = hoPaRutan(s, x, y); g.buske![i] = b0;
    s.hagar = [{ x, y, w: 1, h: 1 } as SIM.Hage]; const hage = hoPaRutan(s, x, y); s.hagar = [];
    s.angar = [{ x, y, w: 1, h: 1 } as NonNullable<SIM.State['angar']>[number]]; const ang = hoPaRutan(s, x, y); s.angar = [];
    const c = SIM.cloneState(s); c.v = 61; c.plockat = { 'ho:5': { n: 2, t: s.now }, 'kvist:5': { n: 1, t: s.now } }; SIM.migrate(c);
    const gammal = !c.plockat?.['ho:5'] && !!c.plockat?.['kvist:5'];
    return [
      [`en orörd ruta har 3 hö (${orord}) och en nedtrampad 2 (${trampad})`, orord === 3 && trampad === 2],
      ['ett hö sänker gräset', lagre],
      [`under stubben finns inget hö, och den tomplockade rutan är inte bar jord (${g.cover[i].toFixed(2)})`, tom && inteBar],
      [`höet kommer tillbaka när gräset växer (${fore.toFixed(2)} blev ${efter.toFixed(2)} på två dygn)`, tillbaka],
      [`inget hö under träd (${trad}), på en buske (${buske}), i hagen (${hage}) eller på ängen (${ang})`, trad + buske + hage + ang === 0],
      ['en sparad by från före rensningen (uppgradering 62) rensas från de gamla hötuvorna', gammal],
    ];
  },
};

SCENARIER.djurmotgang = {
  text: 'Steg 10.10.10: djuren i motgångarna. Ett får i tornadons kärna dör, av tio hönor nära dör några men inte alla, staketet i kärnan är borta och djuren rymmer genom hålet, ett får på en brinnande ruta dör och staketet där brinner upp, fähusets vägg rasar som en annan vägg, och fältets staket går sönder lika fort med korta som med långa slag',
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,hage.slit=1' },
  kor: () => {
    let W = SIM.W; const ut: [string, boolean][] = [];
    // tornadon
    {
      const s = createState(5, START); W = SIM.W;
      tandEld(s);
      SIM.skickaTornado(s, 'medel');
      const t = s.tornado!, L = t.L, e = SIM.eldPlats(s);
      const ledig = (x: number, y: number) => SIM.inMap(x, y) && SIM.vattenNu(s)[y * W + x] !== SIM.T.Vatten && !SIM.blocked(s, x, y) && !SIM.stationAt(s, x, y) && !SIM.bitAt(s, x, y) && Math.hypot(x - e.x, y - e.y) > 8;
      const pl: { x: number; y: number; u: number }[] = [];
      for (let u = 0.3; u < 0.9 && pl.length < 3; u += 2.5 / L) {
        const p = SIM.tornadoPos(t, u), x = Math.floor(p.x), y = Math.floor(p.y);
        if (ledig(x, y) && !pl.some(q => Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3)) pl.push({ x, y, u });
      }
      if (pl.length < 3) return [['tre lediga rutor mitt på banan', false]];
      const [pf, ph, pv] = pl;
      // fåret i kärnan, hönsen 2,5 rutor vid sidan av banan (nära), staketet på en ruta i kärnan och en vägg av fähuset
      const far = SIM.nyttTamdjur(s, 'far', pf.x + 0.5, pf.y + 0.5);
      const a = SIM.tornadoPos(t, ph.u), b = SIM.tornadoPos(t, ph.u + 1 / L), dl = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const hx = a.x - (b.y - a.y) / dl * 2.5, hy = a.y + (b.x - a.x) / dl * 2.5;
      const honor = Array.from({ length: 10 }, () => SIM.nyttTamdjur(s, 'hona', hx, hy)); // tio hönor (steg 16.3.60)
      const hage = { id: 77, x: pv.x + 1, y: pv.y - 3, w: 6, h: 6 };
      (s.hagar ??= []).push(hage);
      s.staket = [...(s.staket ?? []), ...SIM.hageKant(s, hage)];
      const hal = pv.y * W + pv.x, harFore = SIM.harStaket(s, hal);
      const bits = SIM.bitsOf(s), id = Math.max(0, ...bits.map(q => q.id)) + 1;
      bits.push({ id, x: ph.x, y: ph.y, k: 'vagg', m: 'timmer', b: 1, mat: 5, c: 1 }); // en vägg i fähuset rasar som alla väggar (rasar i bygg.ts)
      SIM.touch(s);
      for (let k = 0; k < 900 && s.tornado; k++) {
        if (s.tamdjur?.includes(far)) { far.x = pf.x + 0.5; far.y = pf.y + 0.5; }
        for (const h of honor) if (s.tamdjur?.includes(h)) { h.x = hx; h.y = hy; }
        SIM.step(s, 5);
      }
      const vagg = SIM.bitAt(s, ph.x, ph.y), hon = honor.filter(h => s.tamdjur?.includes(h)).length, staketBorta = harFore && !SIM.harStaket(s, hal);
      ut.push([`fåret i kärnan dog (${s.tamdjur?.includes(far) ? 'lever' : 'dött'})`, !s.tamdjur?.includes(far)]);
      ut.push([`av hönorna nära dör några men inte alla (${hon} av 10 kvar)`, hon > 0 && hon < 10]);
      ut.push([`staketet i kärnan är borta (${staketBorta ? 'borta' : 'kvar'})`, staketBorta]);
      ut.push([`fähusets vägg i kärnan rasade (${vagg && vagg.b >= 1 ? 'står' : 'rasad'})`, !vagg || vagg.b < 1]);
      // ett får i hagen rymmer genom hålet (gräset i hagen har vuxit igen efter tornadon)
      for (const i of SIM.hageRutor(hage)) SIM.groundOf(s).cover[i] = 1;
      const in2 = SIM.nyttTamdjur(s, 'far', hage.x + 1.5, hage.y + 1.5); in2.hage = hage.id;
      const r0 = s.stat?.tamRymde ?? 0;
      for (let k = 0; k < 96 && in2.hage !== undefined; k++) { SIM.stepHagar(s); SIM.betesdjurSteg(s, 3600); } // hagens timmar, utan resten av byn
      ut.push([`fåret i hagen rymde genom hålet (${(s.stat?.tamRymde ?? 0) - r0} rymde)`, in2.hage === undefined]);
    }
    // eldsvådan: fyra får på var sin skogsruta som brinner, och ett staket på en gräsruta
    {
      const s = createState(5, START); W = SIM.W; const g = SIM.groundOf(s), m = SIM.bynsMitt(s);
      const rutor: number[] = [];
      for (let y = 5; y < SIM.H - 5 && rutor.length < 5; y++) for (let x = 5; x < W - 5 && rutor.length < 5; x++) {
        const i = y * W + x;
        if (Math.hypot(x - m.x, y - m.y) < 30 || g.trees[i] < SIM.FOREST || SIM.bitAt(s, x, y) || rutor.some(j => Math.abs(j % W - x) + Math.abs(Math.floor(j / W) - y) < 3)) continue;
        rutor.push(i);
      }
      if (rutor.length < 5) return [...ut, ['fem skogsrutor långt från byn', false]];
      const stk = rutor[4];
      s.staket = [...(s.staket ?? []), stk];
      const fa = rutor.slice(0, 4).map(i => SIM.nyttTamdjur(s, 'far', i % W + 0.5, Math.floor(i / W) + 0.5));
      for (const i of rutor) SIM.tand(s, i, 'blixt', 0);
      const d0 = s.stat?.['brand djur'] ?? 0;
      for (let k = 0; k < 6 * 720 && s.brand; k++) {
        for (const [j, d] of fa.entries()) if (s.tamdjur?.includes(d)) { d.x = rutor[j] % W + 0.5; d.y = Math.floor(rutor[j] / W) + 0.5; d.mal = undefined; } // fåret hålls kvar på rutan, också utan att gå därifrån (steg 16.1.163)
        SIM.step(s, 5);
      }
      const doda = fa.filter(d => !s.tamdjur?.includes(d)).length;
      ut.push([`fåren på de brinnande rutorna dog (${doda} av 4, ${(s.stat?.['brand djur'] ?? 0) - d0} i elden)`, doda >= 3]);
      ut.push([`staketet på rutan som brann är borta (${SIM.harStaket(s, stk) ? 'kvar' : 'brunnit'}, ${s.stat?.['brand staket'] ?? 0} brunna)`, !SIM.harStaket(s, stk) && (s.stat?.['brand staket'] ?? 0) >= 1]);
    }
    // fältets staket slits per timme: lika många hål med korta som med långa slag (hage.slit=1: ett hål i timmen)
    const hal = (slag: number) => {
      const s = createState(5, START);
      const p = SIM.living(s)[0];
      const f: SIM.Falt = { id: 991, x: Math.floor(p.x) - 8, y: Math.floor(p.y), w: 4, dir: 1, n: 8, agare: p.id, steg: 'bereda', klara: 0, kvar: 0, rord: s.now };
      f.r = Array.from({ length: 8 }, () => ({ st: 'bereda' as const }));
      s.falt = [...(s.falt ?? []), f]; SIM.sammanfatta(f);
      s.staket = [...(s.staket ?? []), ...SIM.staketRutor(s, f)];
      const s0 = s.stat?.staketSonder ?? 0;
      for (let k = 0; k < 6 * 3600 / slag; k++) SIM.step(s, slag);
      return (s.stat?.staketSonder ?? 0) - s0;
    };
    const kort = hal(10), lang = hal(120);
    ut.push([`fältets staket går sönder lika fort med korta som med långa slag (${kort} och ${lang} hål på sex timmar)`, kort === lang && kort >= 5]);
    return ut;
  },
};

SCENARIER.bur = {
  text: 'Steg 10.10.13: buren. Den görs vid fångstbänken av fyra grenar och två rep, sätts ut i skogen utanför byn och fångar en kulting med chansen 0,002 i timmen för varje vildsvin nära den (steg 16.3.514). Den som vittjar bär hem kultingen levande, och den blir en ung gris som hen äger och som går lös i byn',
  kor: () => {
    const { RECEPT, FALLOR, STATIONER, TEK, sattUt, stepBoskap, tamdjurOf, tamUte, tamAlder, tamArt, living, ageOf, ALDER, iByn } = SIM;
    const s = createState(6, START); klockan(s, 10);
    const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!;
    const r = RECEPT.bur, recept = r.av.grenar === 4 && r.av.rep === 2 && r.min === 4;
    const tek = TEK.bur, krav = !!tek && tek.krav.includes('fangstbank') && tek.krav.includes('snara');
    const bank = STATIONER.fangstbank.gor.includes('bur') && STATIONER.fangstbank.bara.includes('bur');
    const f = FALLOR.bur, fall = f.fangst === 0.002 && f.plats === 'skog' && f.arter?.join() === 'vildsvin' && f.ger?.(s, p, 0, 0) === 'kulting' && f.slits > 0;
    const m = sattUt(s, p, 'bur')!, ute = !!m && !iByn(s, m.x, m.y);
    m.fisk = { kulting: 1 }; m.n = 1; vittjaHem(s, p, m); stepBoskap(s);
    const g = tamdjurOf(s).find(d => d.art === 'gris');
    const ung = !!g && tamAlder(s, g) < tamArt('gris').vuxen, agd = g?.agare === p.id, los = !!g && tamUte(s).includes(g);
    const kvar = SIM.amountOf(s, 'kulting');
    return [
      ['buren görs av fyra grenar och två rep på fyra minuter', recept],
      ['tekniken Bur kräver fångstbänken och snaran, och buren görs bara vid fångstbänken', krav && bank],
      ['buren står i skogen, fångar vildsvinens kultingar med chansen 0,002 i timmen för varje vildsvin, och den slits', fall],
      ['buren sätts utanför byn', ute],
      [`kultingen blir en ung gris (${g ? tamAlder(s, g).toFixed(2) : '–'} dygn gammal), ägd av den som vittjade`, ung && agd && kvar === 0],
      ['grisen går lös, så att vargen och rövarna kan ta den', los],
    ];
  },
};

SCENARIER.gris = {
  text: 'Steg 10.10.13: grisen. Ägaren ger den resterna från slakten och skörden före rötterna; de rester grisarna behöver bärs inte till sophögen. Den slaktas när den blir gammal och på hösten när fodret inte räcker över istiden, och slakten ger hela saker',
  kor: () => {
    const { nyttTamdjur, foderFor, mataVal, setAmount, amountOf, slaktOrsak, avlivaKlar, canProcess, DJUR, resterMal, resterOver, soporKlar, DAY, living, ageOf, ALDER } = SIM;
    const s = createState(3, START); klockan(s, 10);
    const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!;
    for (const k of ['slaktrens', 'vaxtrest', 'rotter']) setAmount(s, k, 0);
    const g = nyttTamdjur(s, 'gris', p.x + 1, p.y, p.id, s.now - 2 * DAY); g.hunger = 0.9;
    setAmount(s, 'rotter', 10); setAmount(s, 'vaxtrest', 2); setAmount(s, 'slaktrens', 2);
    const f1 = foderFor(s, p, g); setAmount(s, 'slaktrens', 0);
    const f2 = foderFor(s, p, g); setAmount(s, 'vaxtrest', 0);
    const f3 = foderFor(s, p, g), vald = mataVal(s, p) === g;
    // förrådsmålet för resterna
    const mal = resterMal(s);
    setAmount(s, 'slaktrens', mal + 5); harHamtat(s, p, 'sopor', SIM.HAMTAS.sopor!.av(s, p, p.task!)!); soporKlar(s, p);
    const kvarEfter = amountOf(s, 'slaktrens');
    setAmount(s, 'slaktrens', mal); const inget = resterOver(s) === 0;
    // slakten: den unga grisen bara på hösten utan foder, den gamla alltid
    setAmount(s, 'slaktrens', 0); setAmount(s, 'rotter', 0);
    s.kal = SIM.nyKalender(s.now, SIM.HOST);
    const host = slaktOrsak(s, g);
    setAmount(s, 'rotter', 50); const mett = slaktOrsak(s, g);
    s.kal = SIM.nyKalender(s.now, SIM.VAR); setAmount(s, 'rotter', 0); const var_ = slaktOrsak(s, g);
    g.born = s.now - 9 * DAY; const gammal = slaktOrsak(s, g);
    (s.stationer ??= []).push({ id: 9902, k: 'slaktbank', x: Math.floor(p.x) + 2, y: Math.floor(p.y), kvar: 0 }); SIM.touch(s);
    (p.tek ??= {}).kniv = 1; setAmount(s, 'kniv', 1); setAmount(s, 'kott', 200); p.skill.jakt = 100; // köttet efter skickligheten (kottAv): den skickliga får allt
    const allt = (k: string) => amountOf(s, k) + SIM.paMarken(s, k); // också det som läggs utanför förrådet när det är över taket (steg 15.1.45)
    const fore = { k: allt('svinkott'), b: allt('ben'), sk: allt('svinskinn'), t: allt('talg') };
    avlivaKlar(s, p, g.id);
    const kropp = amountOf(s, 'slaktgris');
    if (canProcess(s, p, DJUR.gris)) bearbetaVid(s, p, DJUR.gris, 2);
    const fick = { k: allt('svinkott') - fore.k, b: allt('ben') - fore.b, sk: allt('svinskinn') - fore.sk, t: allt('talg') - fore.t };
    const hela = Object.values(fick).every(n => Number.isInteger(n));
    return [
      [`grisen får slaktrensen, sedan växtresterna och sist rötterna (${f1}, ${f2}, ${f3})`, f1 === 'slaktrens' && f2 === 'vaxtrest' && f3 === 'rotter'],
      ['ägaren väljer att mata den hungriga grisen', vald],
      [`resterna grisen behöver (${mal}) bärs inte till sophögen (${kvarEfter} kvar)`, mal >= 1 && kvarEfter === mal && inget],
      [`den unga grisen slaktas på hösten när fodret inte räcker (${host ?? '–'}), inte när det räcker (${mett ?? '–'}) eller på våren (${var_ ?? '–'})`, host === 'host' && !mett && !var_],
      [`den gamla grisen slaktas fast den är ensam (${gammal ?? '–'})`, gammal === 'gammal'],
      [`slakten ger hela saker: ${fick.k} fläsk, ${fick.b} ben, ${fick.sk} skinn, ${fick.t} talg`, kropp === 1 && hela && fick.k === SIM.kottAv(p, 10) && fick.b === 2 && fick.sk === 1 && fick.t === 5],
    ];
  },
};

SCENARIER.drag = {
  text: 'Steg 10.10.14: binas drag. Ängsblommor, bärbuskar och ett bönfält inom räckhåll höjer draget var för sig, utom räckhåll gör de det inte, rovor ger inget, hösten och istiden ger noll, torkan sänker och talet stannar vid 1. Scenariot skriver ut draget i utkanten av de sparade testbyarna',
  kor: () => {
    const { BIN, drag, dragDelar, takenOf, groundOf, BUSKE, BARBUSKE, nyKalender, VAR, SOMMAR, HOST, ISTID, inMap } = SIM;
    const s = createState(4, START); let W = SIM.W;
    s.kal = nyKalender(s.now, VAR);
    // en ruta där ängsblommor växer, med land 15 rutor åt väster: punkten P ligger 5 rutor väster om den
    takenOf(s).blomma!.fill(0);
    let bi = -1; for (let i = 0; i < W * SIM.H && bi < 0; i++) if (i % W >= 25 && i % W < W - 25 && SIM.fyndAt(s, 'blomma', i) > 0.5) bi = i;
    const px = bi % W - 5, py = Math.floor(bi / W);
    // inga blommor och inga buskar någonstans till att börja med
    takenOf(s).blomma!.fill(1);
    const g = groundOf(s); const b0 = g.buske ? g.buske.slice() : undefined; if (g.buske) g.buske.fill(0); else g.buske = new Uint8Array(W * SIM.H);
    s.falt = [];
    const tom = drag(s, px, py);
    // ängsblommorna 5 rutor bort, och samma ruta sedd från 15 rutor bort
    const vid = (dx: number) => (py * W + px + dx);
    takenOf(s).blomma![vid(5)] = 0;
    const blomVid = SIM.fyndAt(s, 'blomma', vid(5)), blomNara = SIM.dragSumma(s, 'blomma', px, py, VAR, false), blomLangt = SIM.dragSumma(s, 'blomma', px - 10, py, VAR, false);
    takenOf(s).blomma![vid(5)] = 1;
    // en bärbuske 4 rutor bort och en 14 rutor bort
    g.buske![vid(4)] = BUSKE + BARBUSKE;
    const buskVar = SIM.dragSumma(s, 'barbuske', px, py, VAR, false), buskSommar = SIM.dragSumma(s, 'barbuske', px, py, SOMMAR, false), buskTorr = SIM.dragSumma(s, 'barbuske', px, py, VAR, true);
    g.buske![vid(4)] = 0; g.buske![vid(14)] = BUSKE + BARBUSKE;
    const buskLangt = SIM.dragSumma(s, 'barbuske', px, py, VAR, false); g.buske![vid(14)] = 0;
    // ett bönfält med fyra rutor som växer, 3 rutor bort; samma fält med rovor; och bönfältet 14 rutor bort
    const falt = (x: number, gr: SIM.GrodaSlag): SIM.Falt => ({ id: 992, x, y: py, w: 4, dir: 1, n: 4, agare: 0, steg: 'vaxer', klara: 4, kvar: 0, rord: s.now, groda: gr, r: [0, 1, 2, 3].map(() => ({ st: 'vaxer' as const, g: gr, v: 0.5 })) });
    s.falt = [falt(px + 3, 'bonor')];
    const bonor = SIM.dragSumma(s, 'grodor', px, py, VAR, false), bonorHost = dragDelar(s, px, py).grodor;
    s.falt = [falt(px + 3, 'rovor')]; const rovor = SIM.dragSumma(s, 'grodor', px, py, VAR, false);
    s.falt = [falt(px + 14, 'bonor')]; const bonLangt = SIM.dragSumma(s, 'grodor', px, py, VAR, false);
    // årstiderna och taket
    s.falt = [falt(px + 3, 'bonor')];
    const iVar = drag(s, px, py);
    s.kal = nyKalender(s.now, HOST); const iHost = drag(s, px, py);
    s.kal = nyKalender(s.now, ISTID); const iIstid = drag(s, px, py);
    s.kal = nyKalender(s.now, VAR);
    takenOf(s).blomma!.fill(0); for (let i = 0; i < W * SIM.H; i++) if (inMap(i % W, Math.floor(i / W))) g.buske![i] = BUSKE + BARBUSKE;
    const fullt = drag(s, px, py);
    if (b0) g.buske!.set(b0);
    return [
      [`utan blommor, buskar och fält är draget noll (${tom})`, tom === 0],
      [`en ruta ängsblommor inom räckhåll ger det den har (${blomNara.toFixed(2)}), utom räckhåll inget (${blomLangt})`, blomNara > 0 && Math.abs(blomNara - blomVid) < 1e-9 && blomLangt === 0],
      [`en bärbuske ger 0,5 på våren (${buskVar}), 0,25 på sommaren (${buskSommar}), 0,3 i torkan (${buskTorr.toFixed(2)}) och inget utom räckhåll (${buskLangt})`, buskVar === 0.5 && buskSommar === 0.25 && Math.abs(buskTorr - 0.3) < 1e-9 && buskLangt === 0],
      [`fyra rutor bönor ger 4 (${bonor}), rovor inget (${rovor}), och bönorna utom räckhåll inget (${bonLangt})`, bonor === 4 && rovor === 0 && bonLangt === 0 && bonorHost === 4],
      [`draget är summan delad med ${BIN.dragFullt} på våren (${iVar}), och noll på hösten (${iHost}) och i istiden (${iIstid})`, Math.abs(iVar - 4 / BIN.dragFullt) < 1e-9 && iHost === 0 && iIstid === 0],
      [`talet stannar vid 1 (${fullt})`, fullt === 1],
    ];
  },
};
SCENARIER.vildbo = {
  text: 'Steg 10.10.15 och 12.1.263: vildbona syns. Boet syns på sommaren och hösten där vildbinas lager är rikt och ett vuxet träd står, inte på våren och inte där trädet fällts. Samlaren väger boet efter vad rutan ger per timme (turRuta i minne.ts): när bären är slut eller bara finns långt bort väljer hen boet, när det finns bär nära väljer hen bären. Vid boet tas BIN.vildTim kakor i timmen, och byn räknar den vilda honungen',
  kor: () => {
    const { BIN, vildboSyns, nyKalender, SOMMAR, HOST, VAR, groundOf, fyndAt, FOREST, takenOf, lagren, spotFor, living, ageOf, ALDER } = SIM;
    const s = createState(10, START), W = SIM.W; // by 10 har bon inom en halv dags gång
    s.kal = nyKalender(s.now, SOMMAR);
    let bo = -1; for (let i = 0; i < W * SIM.H && bo < 0; i++) if (fyndAt(s, 'honung', i) >= BIN.boSyns && groundOf(s).trees[i] >= FOREST) bo = i;
    const sommar = bo >= 0 && vildboSyns(s, bo);
    s.kal = nyKalender(s.now, HOST); const host = bo >= 0 && vildboSyns(s, bo);
    s.kal = nyKalender(s.now, VAR); const var_ = bo >= 0 && vildboSyns(s, bo);
    s.kal = nyKalender(s.now, SOMMAR);
    const tr = groundOf(s).trees[bo]; groundOf(s).trees[bo] = 0; const fallt = vildboSyns(s, bo); groundOf(s).trees[bo] = tr;
    // valet av plats: tio val med bären kvar och tio när bären och rötterna är plockade överallt
    const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!;
    const vidBo = (at: { x: number; y: number }) => SIM.richness(s, 'honung', Math.floor(at.x) + 0.5, Math.floor(at.y) + 0.5) > 0;
    let medBar = 0; for (let n = 0; n < 10; n++) if (vidBo(spotFor(s, 'samla', p))) medBar++;
    const tagna = takenOf(s), forut = lagren('samla').map(j => tagna[j as keyof typeof tagna]?.slice());
    for (const j of lagren('samla')) tagna[j as keyof typeof tagna]?.fill(1);
    SIM.touch(s);
    // samlaren har gått runt och sett att bären är plockade: hen minns varje område inom en halv dags gång som tomt
    const mid = SIM.bynsMitt(s);
    for (let y = Math.max(0, mid.y - SIM.PLATS.dagY); y <= Math.min(SIM.H - 1, mid.y + SIM.PLATS.dagY); y += SIM.AREA) for (let x = Math.max(0, mid.x - SIM.PLATS.dagX); x <= Math.min(W - 1, mid.x + SIM.PLATS.dagX); x += SIM.AREA) SIM.observe(s, p, 'samla', x, y);
    let utanBar = 0; for (let n = 0; n < 10; n++) if (vidBo(spotFor(s, 'samla', p))) utanBar++;
    // ... och när bären bara finns kvar långt bort, mer än dubbelt så långt från byn som bona (5–7 rutor)
    lagren('samla').forEach((j, n) => { const f = forut[n], tj = tagna[j as keyof typeof tagna]; if (f && tj) for (let i = 0; i < f.length; i++) tj[i] = SIM.utanforByn(s, i % W, Math.floor(i / W)) > 16 ? f[i] : 1; });
    SIM.touch(s);
    for (let y = Math.max(0, mid.y - SIM.PLATS.dagY); y <= Math.min(SIM.H - 1, mid.y + SIM.PLATS.dagY); y += SIM.AREA) for (let x = Math.max(0, mid.x - SIM.PLATS.dagX); x <= Math.min(W - 1, mid.x + SIM.PLATS.dagX); x += SIM.AREA) SIM.observe(s, p, 'samla', x, y);
    let langtBar = 0; for (let n = 0; n < 10; n++) if (vidBo(spotFor(s, 'samla', p))) langtBar++;
    for (const j of lagren('samla')) tagna[j as keyof typeof tagna]?.fill(1);
    SIM.touch(s);
    // en by utan mat och utan bär på sommaren i tolv timmar: samlarna går till bona och bär hem honung
    setMat(s, {}); SIM.setAmount(s, 'ved', 300);
    const tid: number[] = [];
    for (let h = 0; h < 12 * 3600; h++) { SIM.step(s, 1); for (const q of living(s)) if (q.task?.act === 'samla' && q.task.phase === 'do' && !q.task.hopp && SIM.richness(s, 'honung', Math.floor(q.task.tx) + 0.5, Math.floor(q.task.ty) + 0.5) > 0) tid.push(q.id); }
    const vild = s.stat?.honungVild ?? 0, hemma = SIM.amountOf(s, 'honung');
    const takt = tid.length ? vild / (tid.length / 3600) : 0;
    lagren('samla').forEach((j, n) => { const f = forut[n]; if (f) tagna[j as keyof typeof tagna]!.set(f); });
    return [
      [`boet syns på sommaren (${sommar}) och hösten (${host}), inte på våren (${var_}) och inte där trädet fällts (${fallt})`, sommar && host && !var_ && !fallt],
      [`med bär nära väljer samlaren bären (${10 - medBar} av 10 val), när bären är slut boet (${utanBar} av 10) och när bären bara finns långt bort boet (${langtBar} av 10)`, medBar <= 2 && utanBar >= 8 && langtBar >= 6],
      [`samlarna tog ${vild.toFixed(1)} kakor vild honung och ${hemma} hela kakor kom hem`, vild > 1 && hemma >= 1],
      [`vid boet tas ungefär ${BIN.vildTim} kakor i timmen (${takt.toFixed(2)})`, takt > BIN.vildTim * 0.7 && takt <= BIN.vildTim * 1.05],
    ];
  },
};
SCENARIER.bikupa = {
  text: 'Steg 10.10.16: bikupan. Tekniken kommer den som kan korgen på när byn tagit 6 honungskakor ur vildbon (antal-sättet, steg 16.2.11), och försöken vid slöjdbänken går så fort tekniken är öppen. Kupan flätas av 4 hö på 2 grenar och byggs i utkanten där draget är störst; ingen byggs där draget är under 0,6 eller medan en tom kupa står. Byggaren äger den, arvingen får den, och den är av sådant som brinner',
  kor: () => {
    const { RECEPT, STATIONER, TEK, BIN, STATION, drag, kupBrist, stationSite, forsokVal, startStation, inherit, heirsOf, takenOf, groundOf, BUSKE, BARBUSKE, nyKalender, SOMMAR, HOST, living, ageOf, ALDER, utanforByn, setAmount } = SIM;
    const s = createState(5, START), W = SIM.W; klockan(s, 10);
    s.kal = nyKalender(s.now, SOMMAR);
    const r = RECEPT.bikupa, recept = r.av.torrgras === 4 && r.av.grenar === 2 && r.min === 10 && !(STATIONER.bikupa as SIM.StationDef).enda; // byn kan ha flera (steg 16.3.159)
    const tek = TEK.bikupa, krav = tek.krav.includes('korg') && tek.niva === 4 && tek.forsok?.vid.includes('flatarbank') && tek.forsok.skill === 'hantverk';
    // försöken: en skicklig slöjdare som kan korgen, vid slöjdbänken, med hö och grenar
    const p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen && heirsOf(s, q).length > 0) ?? living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!;
    medBank(s, 'flatarbank'); setAmount(s, 'torrgras', 20); setAmount(s, 'grenar', 20); setMat(s, { kott: 200 }); setAmount(s, 'ved', 300);
    p.tek = { ...(p.tek ?? {}), korg: 1, flatarbank: 1, bikupa: 0.9 }; p.skill.hantverk = 12;
    s.stat = { ...(s.stat ?? {}), honungVild: 0 }; const efter = forsokVal(s, p)?.id; // försöken utan honung ur vildbon
    // antal-sättet: 6 kakor ur vildbon för en medelmåttig, färre för den nyfiknare och klokare
    for (const q of living(s)) if (q !== p && q.tek) delete q.tek.bikupa;
    p.tek.bikupa = 0; delete s.tekAntal; SIM.antalSteg(s);
    const fp = SIM.stat(p, 'nyfikenhet', s.now) / 10 * SIM.stat(p, 'intelligens', s.now) / 10, behov = 6 / fp;
    s.stat.honungVild += behov * 0.9; SIM.antalSteg(s); const nastan = SIM.knows(p, 'bikupa');
    s.stat.honungVild += behov * 0.2; SIM.antalSteg(s); const kom = SIM.knows(p, 'bikupa');
    // draget: inga ängsblommor och inga buskar, utom ett snår av bärbuskar en bit öster om byn
    p.tek.bikupa = 1;
    takenOf(s).blomma!.fill(1);
    const g = groundOf(s); g.buske ??= new Uint8Array(W * SIM.H); g.buske.fill(0);
    SIM.touch(s);
    const tom = kupBrist(s, 'bikupa');
    const m = SIM.bynsMitt(s), R = Math.ceil(Math.sqrt(SIM.omrade(s).n / Math.PI)) + 4;
    const sx = Math.floor(m.x + R), sy = Math.floor(m.y);
    for (let dy = -4; dy <= 4; dy++) for (let dx = 0; dx <= 8; dx++) { const i = (sy + dy) * W + sx + dx; if (SIM.inMap(sx + dx, sy + dy)) g.buske[i] = BUSKE + BARBUSKE; }
    s.now += SIM.HOUR; SIM.touch(s); // platsen räknas om
    const at = stationSite(s, 'bikupa'), dAt = at ? drag(s, at.x, at.y) : 0, avst = at ? utanforByn(s, at.x, at.y) : -1;
    const motSnar = !!at && at.x >= m.x; // på snårets sida av byn
    const motsatt = drag(s, Math.floor(m.x - R), sy);
    const brist = kupBrist(s, 'bikupa');
    s.kal = nyKalender(s.now, HOST); const host = kupBrist(s, 'bikupa'); s.kal = nyKalender(s.now, SOMMAR);
    // byggaren
    const tk = { act: 'station', tool: 'bikupa', phase: 'do', until: s.now } as SIM.Task;
    startStation(s, p, tk);
    const kupa = SIM.stationerOf(s).find(t => t.k === 'bikupa');
    const agd = kupa?.ag === p.id;
    if (kupa) kupa.kvar = 0;
    const medTom = kupBrist(s, 'bikupa');
    // arvet
    const arv = heirsOf(s, p); inherit(s, p);
    const arvd = !arv.length || arv.some(q => q.id === kupa?.ag);
    const brinner = Object.keys(STATIONER.bikupa.av).every(k => !SIM.SAKER[k]?.brinnerInte);
    return [
      ['kupan flätas av 4 hö på 2 grenar på 10 minuter, och byn kan ha flera', recept],
      ['tekniken Bikupa (nivå 4) kräver korgen och prövas fram vid slöjdbänken med hantverket', !!krav],
      [`försöken går utan honung ur vildbon (${efter ?? 'inget'})`, efter === 'bikupa'],
      [`${p.name} kommer på bikupan när byn tagit ${behov.toFixed(1)} kakor ur vildbon, inte före`, !nastan && kom],
      [`utan något som blommar vill byn ingen kupa (${tom})`, tom === 0],
      [`kupan ska stå i utkanten (${avst.toFixed(1)} rutor från byn, högst ${STATION.kupaTill}) vid snåret, där draget är ${dAt.toFixed(2)} (på andra sidan byn ${motsatt.toFixed(2)})`, !!at && avst >= STATION.utkantMin && avst <= STATION.kupaTill && motSnar && dAt > motsatt],
      [`draget där är minst ${BIN.dragNog}: byn vill ha en kupa (${brist}), men inte på hösten (${host})`, dAt >= BIN.dragNog && brist === 1 && host === 0],
      [`byggaren äger kupan (${kupa?.ag} = ${p.id}), och medan den står tom vill byn ingen till (${medTom})`, agd && medTom === 0],
      [`arvingen får kupan (${arv.map(q => q.id).join(', ') || 'inga arvingar'} → ${kupa?.ag})`, arvd && arv.length > 0],
      ['kupan är av hö och grenar, som brinner, så eldsvådan tar den som andra stationer', brinner],
    ];
  },
};
SCENARIER.bisvarm = {
  lang: true,
  text: 'Steg 10.10.17: svärmen flyttar in. En tom kupa nära rika vildbon får bin på sommaren men aldrig på våren, hösten eller i istiden, och utan vildbin inom räckhåll kommer ingen svärm. Svärmarna kommer lika ofta med korta som med långa slag, två samhällen intill varandra får halva draget var, en andra kupa byggs först när den första har bin, och en kupa som brinner tar samhället med sig',
  kor: () => {
    const { BIN, binSteg, samhallen, dragDelat, drag, svarmTillgang, kupBrist, stationSite, takenOf, groundOf, BUSKE, BARBUSKE, nyKalender, VAR, SOMMAR, HOST, ISTID, HOUR, taBort, formogenheter } = SIM;
    const s = createState(5, START), W = SIM.W; klockan(s, 10);
    s.kal = nyKalender(s.now, SOMMAR);
    // den rikaste platsen för svärmar på kartan, som inte är vatten
    let bx = 0, by = 0, bv = -1;
    for (let y = 25; y < SIM.H - 25; y += 3) for (let x = 25; x < W - 25; x += 3) { const v = svarmTillgang(s, x, y); if (v > bv) { bv = v; bx = x; by = y; } }
    const kupa = (n: number, x = bx, y = by): SIM.Station[] => Array.from({ length: n }, () => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x, y, kvar: 0 }; (s.stationer ??= []).push(t); return t; });
    const rensa = () => { s.stationer = (s.stationer ?? []).filter(t => t.k !== 'bikupa'); };
    // en sommar (7 dygn) i slag om dt sekunder: hur stor del av n tomma kupor som fick bin
    const sommar = (ai: number, n: number, dt: number, timmar = 168) => { rensa(); const k = kupa(n); const t0 = s.now; s.kal = nyKalender(s.now, ai); for (let t = 0; t < timmar * 3600; t += dt) { s.now = t0 + t * 1000; binSteg(s, dt); } s.now = t0; return k.filter(q => q.bi !== undefined).length / n; };
    const iSommar = sommar(SOMMAR, 200, 14400), vantat = 1 - Math.exp(-168 / 48 * bv);
    const andra = [VAR, HOST, ISTID].map(ai => sommar(ai, 50, 14400));
    const kort = sommar(SOMMAR, 400, 600, 24), lang = sommar(SOMMAR, 400, 14400, 24);
    s.kal = nyKalender(s.now, SOMMAR);
    const sparat = takenOf(s).honung!.slice(); takenOf(s).honung!.fill(1); const utanVild = sommar(SOMMAR, 50, 14400); takenOf(s).honung!.set(sparat);
    const notisen = (s.notiser?.lista ?? []).some(q => q.id === 'bin');
    // draget: buskar överallt, två samhällen intill varandra får halva var
    rensa(); s.kal = nyKalender(s.now, SOMMAR);
    const g = groundOf(s); g.buske ??= new Uint8Array(W * SIM.H); for (let i = 0; i < W * SIM.H; i++) g.buske[i] = BUSKE + BARBUSKE;
    takenOf(s).blomma!.fill(0);
    const [a, b] = kupa(2); a.bi = 2; b.bi = 2;
    const ensam = drag(s, a.x, a.y), delat = dragDelat(s, a.x, a.y, a);
    rensa();
    // en andra kupa: medan den första står tom vill byn ingen till, men när den har bin
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), bikupa: 1 };
    s.now += HOUR; SIM.touch(s);
    const at = stationSite(s, 'bikupa')!, [forsta] = kupa(1, at.x, at.y); forsta.ag = p.id; SIM.touch(s);
    const medTom = kupBrist(s, 'bikupa');
    forsta.bi = 2; s.now += HOUR; SIM.touch(s);
    const medBin = kupBrist(s, 'bikupa'), andraPlats = stationSite(s, 'bikupa');
    const rik = formogenheter(s).egen.get(p.id) ?? 0; forsta.bi = undefined; const fattig = formogenheter(s).egen.get(p.id) ?? 0; forsta.bi = 2;
    // branden tar kupan, och samhället med den
    const fore = samhallen(s).length; taBort(s, forsta); const efter = samhallen(s).length;
    return [
      [`på sommaren får ${(iSommar * 100).toFixed(0)} % av de tomma kuporna bin (väntat ${(vantat * 100).toFixed(0)} %, tillgången ${bv.toFixed(2)})`, Math.abs(iSommar - vantat) < 0.12 && iSommar > 0],
      [`på våren, hösten och i istiden kommer ingen svärm (${andra.join(', ')})`, andra.every(v => v === 0)],
      [`utan vildbin inom räckhåll kommer ingen (${utanVild})`, utanVild === 0],
      [`svärmarna kommer lika ofta med 10 minuters slag (${(kort * 100).toFixed(0)} %) som med fyra timmars (${(lang * 100).toFixed(0)} %)`, Math.abs(kort - lang) < 0.08],
      ['byns första bisamhälle får en notis', notisen],
      [`två samhällen intill varandra delar på draget (${ensam.toFixed(2)} → ${delat.toFixed(2)})`, Math.abs(delat - ensam / 2) < 1e-9],
      [`medan den första kupan står tom vill byn ingen till (${medTom}); när den har bin vill den det (${medBin}), en bit bort (${andraPlats ? Math.hypot(andraPlats.x - at.x, andraPlats.y - at.y).toFixed(1) : '–'} rutor)`, medTom === 0 && medBin === 1 && !!andraPlats],
      [`samhället räknas i ägarens rikedom (${fattig.toFixed(0)} → ${rik.toFixed(0)})`, Math.abs(rik - fattig - BIN.varde) < 1e-6],
      [`en kupa som brinner tar samhället med sig (${fore} → ${efter})`, fore === 1 && efter === 0],
    ];
  },
};
SCENARIER.binasar = {
  text: 'Steg 10.10.18: binas år. Ett samhälle med fullt drag fyller kupan på en vår och sommar och stannar vid 10, ett med draget 0,4 går jämnt upp över ett år, ett med 3 kakor när hösten börjar lever till våren i en vanlig vinter men inte i en hård, ett med 2 dör, honungen ändras lika mycket med korta som med långa slag, och den tomma kupan kan få en ny svärm',
  kor: () => {
    const { BIN, binSteg, svarmTillgang, DRAGKALLOR, DRAG_LIST, MOTGANGAR, nyKalender, kalender, VAR, SOMMAR, HOST, DAY } = SIM;
    const s = createState(5, START), W = SIM.W; klockan(s, 0); s.founded -= 100 * DAY;
    // en dragkälla bara för provet, som ger draget v på våren och sommaren
    let dragNu = 0; (DRAGKALLOR as Record<string, SIM.DragKalla>).prov = { namn: 'Prov', ikon: 'blomma', rutor: (_s, _ai, _torr, r, add) => add(Math.floor((r.y0 + r.y1) / 2) * W + Math.floor((r.x0 + r.x1) / 2), dragNu * BIN.dragFullt) };
    DRAG_LIST.push('prov');
    const sparat = SIM.takenOf(s).blomma!.slice(); SIM.takenOf(s).blomma!.fill(1);
    const g = SIM.groundOf(s), buskar = g.buske?.slice(); g.buske?.fill(0); s.falt = [];
    const harda = (pa: boolean) => { MOTGANGAR.hardVinter.chans = pa ? 1 : 0; };
    try { return medTal(MOTGANGAR, 'chans', 0, () => {
      // tidsåldern ai börjar nu, och de följande är hela veckor: börja i tidsåldern före och vänta tills ai börjar
      const borja = (ai: number) => { s.kal = nyKalender(s.now, (ai + 3) % 4); while (kalender(s).ai !== ai) s.now += 3600 * 1000; s.now = kalender(s).start; };
      const kupa = (bi: number, x = 60, y = 60): SIM.Station => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x, y, kvar: 0, bi }; s.stationer = [...(s.stationer ?? []).filter(q => q.k !== 'bikupa'), t]; return t; };
      let hogst = 0; const kor = (dagar: number, dt = 14400) => { hogst = 0; for (let t = 0; t < dagar * 86400; t += dt) { s.now += dt * 1000; binSteg(s, dt); for (const q of s.stationer ?? []) if (q.k === 'bikupa') hogst = Math.max(hogst, q.bi ?? 0); } };
      harda(false);
      // fullt drag en vår och sommar
      borja(VAR); dragNu = 1; const full = kupa(2); kor(14); const fullt = hogst, slut = full.bi;
      // draget 0,4 ett helt år
      borja(VAR); dragNu = 0.4; const jamn = kupa(5); kor(28); const ar = jamn.bi;
      // vintern: 3 och 2 kakor när hösten börjar
      dragNu = 0;
      borja(HOST); const tre = kupa(3); kor(14); const treVanlig = tre.bi, varNu = kalender(s).ai;
      borja(HOST); const tva = kupa(2); kor(14); const tvaVanlig = tva.bi;
      harda(true); borja(HOST); const treH = kupa(3); kor(14); const treHard = treH.bi; harda(false);
      const dodNotis = (s.notiser?.lista ?? []).some(q => q.id === 'bin' && q.rader.some(r => r.includes('dog')));
      // korta och långa slag en sommar
      borja(SOMMAR); dragNu = 0.7; const t0 = s.now; const a = kupa(1); kor(6, 600); const kort = a.bi;
      s.now = t0; const b = kupa(1); kor(6, 14400); const lang = b.bi;
      // den tomma kupan får en ny svärm: den rikaste platsen för svärmar
      let bx = 0, by = 0, bv = -1; for (let y = 25; y < SIM.H - 25; y += 3) for (let x = 25; x < W - 25; x += 3) { const v = svarmTillgang(s, x, y); if (v > bv) { bv = v; bx = x; by = y; } }
      borja(SOMMAR); const tom = kupa(0, bx, by); tom.bi = undefined; kor(7); const ny = tom.bi;
      return [
        [`fullt drag en vår och sommar fyller kupan och stannar vid ${BIN.rymmer} (högst ${fullt.toFixed(2)}, ${slut?.toFixed(2)} när hösten börjar)`, fullt === BIN.rymmer && slut !== undefined && slut > BIN.rymmer - 0.1],
        [`med draget 0,4 går året jämnt upp (5 → ${ar?.toFixed(2)})`, ar !== undefined && Math.abs(ar - 5) < 0.05],
        [`3 kakor när hösten börjar räcker till våren i en vanlig vinter (${treVanlig?.toFixed(2)}, nu ${varNu === VAR ? 'vår' : varNu})`, treVanlig !== undefined && treVanlig > 0 && varNu === VAR],
        [`men inte i en hård (${treHard ?? 'dött'}), och 2 kakor räcker inte (${tvaVanlig ?? 'dött'})`, treHard === undefined && tvaVanlig === undefined],
        ['en notis säger när ett samhälle dött', dodNotis],
        [`honungen ändras lika mycket med 10 minuters slag (${kort?.toFixed(3)}) som med fyra timmars (${lang?.toFixed(3)})`, kort !== undefined && lang !== undefined && Math.abs(kort - lang) < 0.01],
        [`den tomma kupan får en ny svärm på sommaren (${ny ?? 'ingen'})`, ny !== undefined],
      ];
    }); } finally {
      DRAG_LIST.splice(DRAG_LIST.indexOf('prov'), 1); delete (DRAGKALLOR as Record<string, unknown>).prov;
      SIM.takenOf(s).blomma!.set(sparat); if (buskar) g.buske!.set(buskar);
    }
  },
};
SCENARIER.svarmning = {
  lang: true,
  text: 'Steg 10.10.19: svärmningen. Ett starkt samhälle ger en tom kupa intill bin på sommaren också utan vildbin, och mister 2 hela kakor; ett svagt samhälle svärmar inte, utan en tom kupa händer inget, på hösten och i istiden svärmar inget, och svärmarna kommer lika ofta med korta som med långa slag',
  kor: () => {
    const { BIN, binSteg, svarmTillgang, nyKalender, VAR, SOMMAR, HOST, ISTID, takenOf } = SIM;
    const s = createState(5, START); klockan(s, 10);
    takenOf(s).honung!.fill(1); // inga vildbin någonstans
    const vildNu = svarmTillgang(s, 60, 60);
    const par = (stark: number, tom = true): SIM.Station[] => {
      const a: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: 60, y: 60, kvar: 0, bi: stark, ag: 1 };
      const ut = [a];
      if (tom) ut.push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: 64, y: 60, kvar: 0, ag: 2 });
      s.stationer = [...(s.stationer ?? []).filter(q => q.k !== 'bikupa'), ...ut]; return ut;
    };
    // n försök à timmar timmar i tidsåldern ai: hur stor del som svärmade
    const forsok = (ai: number, n: number, dt: number, stark = 9, timmar = 24, tom = true) => {
      let svarm = 0; const t0 = s.now; s.kal = nyKalender(t0, ai);
      for (let k = 0; k < n; k++) { const [a, b] = par(stark, tom); s.now = t0; for (let t = 0; t < timmar * 3600; t += dt) { s.now += dt * 1000; binSteg(s, dt); } if (b?.bi !== undefined) svarm++; else if (!tom && a.bi! < stark - 1) svarm++; }
      s.now = t0; return svarm / n;
    };
    // ett starkt samhälle och en tom kupa: en sommardag, tills svärmen kommit
    s.kal = nyKalender(s.now, SOMMAR);
    let fore = 0, efter = 0, nyBi: number | undefined, nyAg: number | undefined;
    for (let k = 0; k < 200 && nyBi === undefined; k++) { const [a, b] = par(9); for (let t = 0; t < 24 * 3600 && b.bi === undefined; t += 14400) { fore = a.bi!; s.now += 14400 * 1000; binSteg(s, 14400); } efter = a.bi!; nyBi = b.bi; nyAg = b.ag; }
    const at = BIN.aterTim * 4 + 1e-6; // vad samhället kan ha ätit och samlat på ett slag
    const svag = forsok(SOMMAR, 100, 14400, BIN.svarmVid - 1);
    const utanTom = forsok(SOMMAR, 100, 14400, 9, 24, false);
    const andra = [VAR, HOST, ISTID].map(ai => forsok(ai, 100, 14400));
    const kort = forsok(SOMMAR, 400, 600), lang = forsok(SOMMAR, 400, 14400), vantat = 1 - Math.exp(-24 / 48 * BIN.kupSvarm);
    return [
      [`utan vildbin (tillgången ${vildNu.toFixed(2)}) ger ett starkt samhälle den tomma kupan bin (${nyBi ?? 'ingen'}), och den tomma kupans ägare äger det (${nyAg})`, vildNu === 0 && nyBi === BIN.svarmHonung && nyAg === 2],
      [`samhället som svärmade mister ${BIN.svarmHonung} hela kakor (${fore.toFixed(2)} → ${efter.toFixed(2)})`, Math.abs(fore - efter - BIN.svarmHonung) < at],
      [`ett samhälle med ${BIN.svarmVid - 1} kakor svärmar inte (${svag})`, svag === 0],
      [`utan en tom kupa händer inget (${utanTom})`, utanTom === 0],
      [`på våren, hösten och i istiden svärmar inget (${andra.join(', ')})`, andra.every(v => v === 0)],
      [`svärmarna kommer lika ofta med 10 minuters slag (${(kort * 100).toFixed(0)} %) som med fyra timmars (${(lang * 100).toFixed(0)} %), väntat ${(vantat * 100).toFixed(0)} %`, Math.abs(kort - lang) < 0.08 && Math.abs(lang - vantat) < 0.08],
    ];
  },
};
SCENARIER.skattning = {
  text: 'Steg 10.10.20: skattningen. Ägaren skattar den av sina kupor där mest finns att ta, tar de hela kakor som ligger över den kaka hen lämnar åt bina och så många hen kan bära, och varannan kaka ger ett bivax räknat på kupan. Honungen och vaxet är ägarens, arbetet övar djurskötseln, en annans kupa skattas inte, en kupa utan ägare skattas av vem som helst men aldrig av två, och på våren finns inget att ta',
  kor: () => {
    const { skattaVal, skattaKlar, capacity, ownedAll, ALDER, ageOf } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const vuxna = SIM.living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen), [p, q] = vuxna;
    const kupa = (bi: number | undefined, ag?: number, x = 60): SIM.Station => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x, y: 60, kvar: 0, bi, ag }; (s.stationer ??= []).push(t); return t; };
    const rensa = () => { s.stationer = (s.stationer ?? []).filter(t => t.k !== 'bikupa'); };
    const agt = (id: number, k: string) => ownedAll(s, id)[k] ?? 0;
    // två egna kupor: den med mest att ta väljs
    const liten = kupa(4.5, p.id, 58), stor = kupa(7.6, p.id, 70);
    const val = skattaVal(s, p), annans = skattaVal(s, q);
    const hon0 = agt(p.id, 'honung'), vax0 = agt(p.id, 'bivax'), sk0 = p.skill.skotsel;
    skattaKlar(s, p, stor.id);
    const tog = agt(p.id, 'honung') - hon0, vax = agt(p.id, 'bivax') - vax0, kvar = stor.bi, rest = stor.skattat;
    const ovat = p.skill.skotsel > sk0, gjordes = SIM.gjortDygn(s, p, 'skattat') >= 1;
    // varannan kaka: en kaka i taget två gånger ger ett vax
    rensa(); const en = kupa(2.5, p.id); const v1 = agt(p.id, 'bivax'); skattaKlar(s, p, en.id); const efterEn = agt(p.id, 'bivax') - v1; en.bi = 2.5; skattaKlar(s, p, en.id); const efterTva = agt(p.id, 'bivax') - v1;
    // bärförmågan: så många som ryms, kilona eller stacken (iBorda, steg 16.3.295)
    const orkar = Math.floor(SIM.iBorda('honung', capacity(s, p)) + 1e-9);
    rensa(); const full = kupa(1 + orkar + 3, p.id); const h1 = agt(p.id, 'honung'); skattaKlar(s, p, full.id); const bar = agt(p.id, 'honung') - h1;
    // utan ägare: vem som helst, men aldrig två
    rensa(); const fri = kupa(5); const qVal = skattaVal(s, q);
    q.task = { act: 'skatta', phase: 'do', ref: fri.id, until: s.now } as SIM.Task; const pVal = skattaVal(s, p); q.task = undefined;
    const qh = agt(q.id, 'honung'); skattaKlar(s, q, fri.id); const qFick = agt(q.id, 'honung') - qh;
    // på våren: kupan har en och en halv kaka
    rensa(); kupa(1.6, p.id); const var_ = skattaVal(s, p);
    rensa();
    return [
      [`ägaren väljer den kupa där mest finns att ta (${val?.id === stor.id ? 'den stora' : val?.id === liten.id ? 'den lilla' : 'ingen'}), och en annan tar inte hens (${annans ? 'tog' : 'nej'})`, val?.id === stor.id && !annans],
      [`hen tar de hela kakor som ligger över den hen lämnar (7,6 → ${kvar?.toFixed(2)}, ${tog} kakor) och får ${vax} bivax (${rest} kvar mot nästa)`, tog === 6 && Math.abs(kvar! - 1.6) < 1e-9 && vax === 3 && rest === 0],
      [`varannan kaka ger ett bivax räknat på kupan (efter en: ${efterEn}, efter två: ${efterTva})`, efterEn === 0 && efterTva === 1],
      [`hen tar så många hen kan bära (${bar} av ${orkar + 3}, orkar ${orkar})`, bar === orkar],
      [`skattningen övar djurskötseln (${sk0} → ${p.skill.skotsel}) och räknas i det hen gjort (${gjordes})`, ovat && gjordes],
      [`en kupa utan ägare skattas av vem som helst (${qVal ? 'ja' : 'nej'}), men aldrig av två (${pVal ? 'två' : 'en'}), och honungen blir hens (${qFick})`, !!qVal && !pVal && qFick === 4],
      [`med en och en halv kaka i kupan finns inget att ta (${var_ ? 'tog' : 'inget'})`, !var_],
    ];
  },
};
SCENARIER.vinterhonung = {
  text: 'Steg 10.10.21: Vinterhonungen. Den som inget vet skattar ner till en kaka och samhället dör före våren; ägaren och den som skattade kan kunskapen efteråt och lämnar 3 nästa gång, och det samhället lever till våren. Kunskapen går vidare i ett samtal, bleknar inte hos den som äger ett levande samhälle, och den som kan skattar inte en kupa med mindre än 4 kakor',
  kor: () => {
    const { BIN, binSteg, skattaVal, skattaKlar, kn, share, SAMTALSSLAG, MOTGANGAR, nyKalender, kalender, VAR, HOST, DAY, ALDER, ageOf } = SIM;
    const s = createState(5, START); klockan(s, 0); s.founded -= 100 * DAY;
    const [p, o, q] = SIM.living(s).filter(x => ageOf(x, s.now) >= ALDER.vuxen);
    for (const x of [p, o, q]) delete x.kunskap?.vinterhonung;
    return medTal(MOTGANGAR, 'chans', 0, () => {
      const borja = (ai: number) => { s.kal = nyKalender(s.now, (ai + 3) % 4); while (kalender(s).ai !== ai) s.now += 3600 * 1000; s.now = kalender(s).start + 10 * 3600 * 1000; };
      const kupa = (bi: number, ag?: number): SIM.Station => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: 60, y: 60, kvar: 0, bi, ag }; s.stationer = [...(s.stationer ?? []).filter(x => x.k !== 'bikupa'), t]; return t; };
      const kor = (dagar: number) => { for (let t = 0; t < dagar * 86400; t += 14400) { s.now += 14400 * 1000; binSteg(s, 14400); } };
      // den som inget vet skattar på hösten, och samhället dör i istiden
      borja(HOST); const a = kupa(6, o.id); a.ag = undefined; const fore = skattaVal(s, p)?.id === a.id; skattaKlar(s, p, a.id); a.ag = o.id;
      const kvarA = a.bi; kor(14); const dogA = a.bi === undefined, iVar = kalender(s).ai === VAR;
      const kanP = kn(p, 'vinterhonung'), kanO = kn(o, 'vinterhonung'), kanQ = kn(q, 'vinterhonung');
      // nästa höst lämnar hen 3, och samhället lever till våren
      borja(HOST); const b = kupa(6); skattaKlar(s, p, b.id); const kvarB = b.bi; kor(14); const leverB = b.bi !== undefined && kalender(s).ai === VAR;
      // den som kan skattar inte under 4 kakor
      const liten = kupa(3.9); const val39 = skattaVal(s, p); liten.bi = 4; const val4 = skattaVal(s, p);
      // samtalet
      for (let n = 0; n < 400 && kn(q, 'vinterhonung') < 0.3; n++) share(s, p, q, { op: 60 } as never, SAMTALSSLAG['berättelse']);
      const kanQEfter = kn(q, 'vinterhonung');
      // ägaren till ett levande samhälle glömmer inte: kunskapen har inte använts på tio dygn, och binas takt håller den vid liv
      const c = kupa(5, o.id); o.kunskap!.vinterhonung.t = s.now - 10 * DAY; q.kunskap!.vinterhonung.t = s.now - 10 * DAY;
      binSteg(s, 14400); const oT = o.kunskap!.vinterhonung.t, qT = q.kunskap!.vinterhonung.t; void c;
      return [
        [`den som inget vet skattar en kupa utan ägare ner till en kaka (6 → ${kvarA?.toFixed(2)})`, fore && Math.abs(kvarA! - 1) < 1e-9],
        [`samhället dör före våren (${dogA ? 'dog' : a.bi?.toFixed(2)}, ${iVar ? 'nu vår' : 'inte vår än'})`, dogA && iVar],
        [`ägaren och den som skattade kan Vinterhonungen efteråt (${kanO}, ${kanP}), men inte någon annan (${kanQ})`, kanO === 1 && kanP === 1 && kanQ === 0],
        [`nästa gång lämnar hen ${BIN.vinter} (6 → ${kvarB?.toFixed(2)}), och det samhället lever till våren (${b.bi?.toFixed(2) ?? 'dött'})`, Math.abs(kvarB! - BIN.vinter) < 1e-9 && leverB],
        [`den som kan skattar inte en kupa med 3,9 kakor (${val39 ? 'tog' : 'nej'}) men med 4 (${val4 ? 'ja' : 'nej'})`, !val39 && !!val4],
        [`kunskapen går vidare i ett samtal (${kanQEfter.toFixed(2)})`, kanQEfter >= BIN.kan],
        [`den bleknar inte hos den som äger ett levande samhälle (${oT === s.now ? 'använd nu' : 'gammal'}), men hos den som inte gör det (${qT === s.now ? 'använd nu' : 'gammal'})`, oT === s.now && qT < s.now],
      ];
    });
  },
};
SCENARIER.bistick = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=1' },
  text: 'Steg 10.10.22: bisticken. Av många skattningar av en full kupa utan fackla ger ungefär var fjärde ett stick och med fackla färre än var tionde; den skickliga i djurskötsel får färre, vildboet dubbelt så många som kupan, en liten kupa färre än en full och den med kläder färre än den utan. Flera stick läggs ihop till ett antal på kroppsdelen och läker på 12 timmar, den som har ont nog vilar hellre, 30 stick sänker medvetandet hos en vuxen och 15 hos ett barn, och sticken blir lika många med korta som med långa slag',
  kor: () => {
    const { BIN, OLYCKOR, binStick, halsaSteg, gift, medvetande, vilaHellre, kladVarme, chooseTask, ALDER, ageOf } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const vuxna = SIM.living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen), p = vuxna[0], barn = SIM.living(s).find(q => ageOf(q, s.now) < ALDER.vuxen);
    const kupa: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: 60, y: 60, kvar: 0, bi: BIN.rymmer, ag: p.id }; (s.stationer ??= []).push(kupa);
    const klader = SIM.tingOf(s).filter(t => t.bar === p.id), avKlad = () => { for (const t of klader) t.bar = undefined; }, paKlad = () => { for (const t of klader) t.bar = p.id; };
    const rent = () => { p.skador = undefined; p.gift = undefined; p.hunger = 1; p.torst = 1; p.warm = 1; p.rest = 1; p.blod = 1; };
    // n skattningar på två minuter i slag om dt sekunder: sticken per skattning
    const skatta = (n: number, opt: { tool?: string; skotsel?: number; bi?: number; dt?: number } = {}) => {
      const sk = p.skill.skotsel; p.skill.skotsel = opt.skotsel ?? 0; kupa.bi = opt.bi ?? BIN.rymmer; let st = 0; const dt = opt.dt ?? 10;
      for (let i = 0; i < n; i++) { rent(); p.task = { act: 'skatta', phase: 'do', ref: kupa.id, tool: opt.tool, tx: kupa.x + 0.5, ty: kupa.y + 0.5, until: s.now + 2 * 60000, carry: 0, dark: false, why: '' } as SIM.Task; for (let t = 0; t < 120; t += dt) { halsaSteg(s, p, dt); } st += (p.skador ?? []).reduce((a, w) => a + (w.k === 'bistick' ? w.n ?? 1 : 0), 0); }
      p.skill.skotsel = sk; p.task = undefined; rent(); return st / n;
    };
    avKlad();
    const utan = skatta(3000), fackla = skatta(3000, { tool: 'fackla' }), skicklig = skatta(3000, { skotsel: 15 }), liten = skatta(3000, { bi: 3 });
    const kort = skatta(3000, { dt: 2 }), lang = skatta(3000, { dt: 120 });
    // vildboet: lika stort bo, med BIN.vildStick
    let vild = 0; for (let i = 0; i < 3000; i++) { rent(); vild += binStick(s, p, 120, BIN.vildStick); } vild /= 3000; rent();
    paKlad(); const varme = kladVarme(s, p), medKlad = skatta(3000); avKlad();
    // flera stick på samma del läggs ihop och läker på 12 timmar
    const rad = { ...OLYCKOR.skatta!, delar: ['handV'] as SIM.Kroppsdel[] };
    rent(); const paHand = () => (p.skador ?? []).reduce((a, w) => a + (w.n ?? 1), 0); while (paHand() < 2) binStick(s, p, 10, 1, rad);
    const hand = (p.skador ?? []).filter(w => w.k === 'bistick'), antal = hand.length === 1 ? hand[0].n ?? 1 : -1;
    let timmar = 0; while ((p.skador ?? []).some(w => w.k === 'bistick') && timmar < 30) { for (let k = 0; k < 6; k++) { p.hunger = 1; p.torst = 1; halsaSteg(s, p, 600); } timmar++; }
    // smärtan: den som fått 25 stick vilar hellre och skattar inte
    rent(); while (paHand() < 25) binStick(s, p, 10, 1, { ...rad, delar: ['handV', 'handH', 'armV', 'armH'] as SIM.Kroppsdel[] });
    const ont = (p.skador ?? []).reduce((a, w) => a + (w.n ?? 1), 0), vill = vilaHellre(p); chooseTask(s, p); const valde = p.task?.act;
    // giftet: 30 stick sänker medvetandet hos en vuxen, 15 hos ett barn
    rent(); p.skador = [{ d: 'bal', k: 'bistick', g: 1, b: 0, n: 29 }]; const g29 = gift(s, p); p.gift = g29; const m29 = medvetande(p);
    p.skador = [{ d: 'bal', k: 'bistick', g: 1, b: 0, n: 40 }]; p.gift = gift(s, p); const m40 = medvetande(p); p.skador = [{ d: 'bal', k: 'bistick', g: 1, b: 0, n: 29 }]; p.gift = undefined; const m0 = medvetande(p);
    let gBarn = 0; if (barn) { barn.skador = [{ d: 'bal', k: 'bistick', g: 1, b: 0, n: 15 }]; gBarn = gift(s, barn); barn.skador = undefined; }
    rent();
    return [
      [`en full kupa utan fackla ger ${utan.toFixed(2)} stick per skattning (ungefär var fjärde)`, utan > 0.2 && utan < 0.33],
      [`med fackla ${fackla.toFixed(3)} (färre än var tionde)`, fackla < 0.1],
      [`den skickliga i djurskötsel får färre (${skicklig.toFixed(2)})`, skicklig < utan * 0.6],
      [`vildboet ger dubbelt så många som kupan (${vild.toFixed(2)} mot ${utan.toFixed(2)})`, Math.abs(vild / utan - 2) < 0.3],
      [`en liten kupa ger färre än en full (${liten.toFixed(2)})`, liten < utan * 0.5],
      [`den med kläder (värmen ${varme.toFixed(2)}) får färre (${medKlad.toFixed(2)})`, varme > 0 && medKlad < utan * (1 - BIN.kladSkydd * varme) + 0.04],
      [`två stick på handen blir en skada med antalet ${antal.toFixed(2)}, som läkt efter ${timmar} timmar`, Math.abs(antal - 2) < 0.01 && timmar >= 11 && timmar <= 13],
      [`den som fått ${ont} stick vilar hellre (${vill}) och skattar inte (${valde})`, vill && valde !== 'skatta'],
      [`29 stick sänker inte medvetandet genom giftet (${m29.toFixed(3)} = ${m0.toFixed(3)}), 40 gör det (${m40.toFixed(3)})`, Math.abs(m29 - m0) < 1e-9 && m40 < m29 - 0.05],
      [`hos ett barn räknas 15 stick som 30 (${gBarn})`, !barn || gBarn === 30],
      [`sticken blir lika många med 2 sekunders slag (${kort.toFixed(2)}) som med två minuters (${lang.toFixed(2)})`, Math.abs(kort - lang) < 0.05],
    ];
  },
};

SCENARIER.vaxljus = {
  text: 'Steg 10.10.24: vaxljuset. Det görs av ett bivax och ett hö och brinner 16 timmar, ställs på samma möbler som talgljuset, en by med vax gör vaxljus och sparar talgen, en by utan vax gör talgljus som förut, och målet för ljus räknar båda sorterna',
  kor: () => {
    const { LJUSSORTER, kindFor, makeTask, harAv, friLjus, finishLjus, newTing, BYN, setStock, ALDER, ageOf } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const p = SIM.living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen)!;
    (p.tek ??= {}).fackla = 1;
    const r = SIM.SAKER.vaxljus?.skaffa?.av, rad = SIM.RECEPT.vaxljus;
    // valet: med vax, talg och hö görs vaxljus; utan vax talgljus
    s.ting = (s.ting ?? []).filter(t => SIM.gruppOf(t.k) !== 'talgljus');
    setStock(s, { torrgras: 10, talg: 4, bivax: 2 });
    const medVax = kindFor(s, p, 'talgljus'), uppg = makeTask(s, p, 'talgljus');
    setStock(s, { bivax: 0 });
    const utanVax = kindFor(s, p, 'talgljus');
    // samma möbler: ett vaxljus är det lediga ljuset och ställs på bordet med sin sort
    const bord = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bord', x: 60, y: 60, kvar: 0 } as SIM.Station;
    (s.stationer ??= []).push(bord); SIM.touch(s);
    newTing(s, 'vaxljus', 1, BYN);
    const fri = friLjus(s)?.k;
    finishLjus(s, p, { tx: 60.5, ty: 60.5, ref: bord.id } as SIM.Task);
    const l = s.ljus?.find(x => x.st === bord.id);
    // det brinner 16 timmar: efter 8 timmar är hälften kvar
    if (l) { l.tand = true; l.tandT = s.now; } s.now += 8 * SIM.HOUR; SIM.facklorTimme(s);
    const halva = l ? l.c : -1;
    // målet räknar båda sorterna
    newTing(s, 'talgljus', 1, BYN); newTing(s, 'vaxljus', 1, BYN);
    const har = harAv(s, 'talgljus');
    return [
      [`vaxljuset görs av ett bivax och ett hö på ${rad?.min} minuter och brinner ${LJUSSORTER.vaxljus?.brinnTim} timmar`, r?.bivax === 1 && r?.torrgras === 1 && rad?.min === 3 && LJUSSORTER.vaxljus?.brinnTim === 16],
      [`med vax görs ett vaxljus (${medVax}, arbetet "${SIM.taskName(uppg as unknown as SIM.Task)}"), och talgen blir kvar`, medVax === 'vaxljus' && uppg.tool === 'vaxljus'],
      [`utan vax görs ett talgljus som förut (${utanVax})`, utanVax === 'talgljus'],
      [`vaxljuset är det lediga ljuset (${fri}) och står på bordet med sin sort (${l?.k})`, fri === 'vaxljus' && l?.k === 'vaxljus'],
      [`efter 8 timmar är hälften kvar (${halva.toFixed(2)})`, Math.abs(halva - 0.5) < 0.01],
      [`målet räknar båda sorterna (${har} ljus)`, har === 2],
    ];
  },
};

SCENARIER.pollinering = {
  text: 'Steg 10.10.25: pollineringen. Bönor, jordgubbar och äppelträd ger en femtedel mer i skörd när ett levande bisamhälle finns inom 10 rutor från fältrutan; rovor ger lika med och utan, en tom kupa och en kupa utom räckhåll ger inget, och skörden är hela saker',
  kor: () => {
    const { workOdla, sammanfatta, amountOf, BIN } = SIM;
    const skord = (g: 'bonor' | 'rovor', kupa?: { d: number; bi?: number }) => {
      const s = createState(1, START); klockan(s, 10);
      const p = SIM.living(s).find(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)!; p.tek = { ...(p.tek ?? {}), odling: 1 };
      const x = Math.floor(p.x) + 3, y = Math.floor(p.y);
      const f: SIM.Falt = { id: 1, x, y, w: 3, dir: 1, n: 6, agare: p.id, steg: 'mogen', klara: 0, kvar: 0, rord: s.now, r: Array.from({ length: 6 }, () => ({ st: 'mogen' as const, g, m: s.now })) };
      s.falt = [f]; sammanfatta(f);
      if (kupa) (s.stationer ??= []).push({ id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: x + kupa.d, y, kvar: 0, bi: kupa.bi } as SIM.Station);
      SIM.touch(s);
      const fore = amountOf(s, g);
      workOdla(s, p, { act: 'odla', tool: 'mogen', ref: f.id, fr: 0, until: s.now + SIM.HOUR, tx: p.x, ty: p.y } as unknown as SIM.Task, SIM.ODLING.skordaMin * 60 * 6);
      return { stat: s.stat?.skord ?? 0, hela: Number.isInteger(amountOf(s, g) - fore), skordat: f.r!.every(r => r.st !== 'mogen') };
    };
    const utan = skord('bonor'), med = skord('bonor', { d: 2, bi: 5 }), tom = skord('bonor', { d: 2 }), langt = skord('bonor', { d: 16, bi: 5 });
    const rUtan = skord('rovor'), rMed = skord('rovor', { d: 2, bi: 5 });
    const kvot = med.stat / utan.stat;
    return [
      [`allt skördades (${[utan, med, tom, langt, rUtan, rMed].every(x => x.skordat) ? 'ja' : 'nej'})`, [utan, med, tom, langt, rUtan, rMed].every(x => x.skordat)],
      [`bönfältet med ett samhälle inom 10 rutor ger ${kvot.toFixed(3)} gånger så mycket`, Math.abs(kvot - (1 + BIN.pollen)) < 1e-9],
      [`rovorna ger lika med och utan (${rUtan.stat.toFixed(2)}, ${rMed.stat.toFixed(2)})`, Math.abs(rUtan.stat - rMed.stat) < 1e-9],
      [`en tom kupa och en kupa 16 rutor bort ger inget (${tom.stat.toFixed(2)}, ${langt.stat.toFixed(2)} mot ${utan.stat.toFixed(2)})`, Math.abs(tom.stat - utan.stat) < 1e-9 && Math.abs(langt.stat - utan.stat) < 1e-9],
      ['skörden i förrådet är hela saker', [utan, med, rMed].every(x => x.hela)],
    ];
  },
};
SCENARIER.retad = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=1' },
  text: 'Steg 10.10.27: det uppretade boet. Det sticker alla inom 3 rutor och lugnar sig efter 10 minuter; den som kan går undan till en plats utanför, och djuren springer; den med kläder får färre stick än den utan och ett får färre än en ko; en medvetslös intill ett fullt uppretat bo dör men inte intill ett litet; trädet med vildboet som fälls och kupan som rivs retar boet; röken och djurskötseln sänker chansen vid skattningen, och sticken och chansen blir lika med korta som med långa slag',
  kor: () => {
    const { BIN, retadeSteg, binStick, halsaSteg, chooseTask, ALDER, ageOf, nyttTamdjur, fyndAt, groundOf, FOREST, MIN } = SIM;
    const s = createState(5, START); klockan(s, 10);
    const vuxna = SIM.living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen), p = vuxna[0], q = vuxna[1];
    const bo = { x: 60.5, y: 60.5 };
    const kupa: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'bikupa', x: 60, y: 60, kvar: 0, bi: BIN.rymmer, ag: p.id }; (s.stationer ??= []).push(kupa);
    const klader = SIM.tingOf(s).filter(t => t.bar === p.id), avKlad = () => { for (const t of klader) t.bar = undefined; }, paKlad = () => { for (const t of klader) t.bar = p.id; };
    const rent = (x: SIM.Person) => { x.skador = undefined; x.gift = undefined; x.hunger = 1; x.torst = 1; x.warm = 1; x.rest = 1; x.blod = 1; x.svimmat = undefined; x.task = undefined; };
    const andra = SIM.living(s).filter(x => x !== p && x !== q); for (const x of andra) { x.x = 10; x.y = 10; }
    const reta = (st = 1) => { s.retade = [{ ...bo, slut: s.now + BIN.retadTid * MIN, st }]; };
    const stick = (x: SIM.Person) => (x.skador ?? []).reduce((a, w) => a + (w.k === 'bistick' ? (w.n ?? 1) * w.g : 0), 0);
    // en minut intill och en bit utanför, utan kläder
    avKlad(); rent(p); rent(q); p.x = bo.x + 2; p.y = bo.y; q.x = bo.x + 5; q.y = bo.y; reta();
    for (let t = 0; t < 60; t++) { p.x = bo.x + 2; p.y = bo.y; p.task = undefined; retadeSteg(s, 1); s.now += 1000; }
    const inom = stick(p), utom = stick(q);
    s.now += BIN.retadTid * MIN; retadeSteg(s, 1); const lugn = !s.retade;
    // korta och långa slag, kläder eller inte: stick per minut i snitt av 40 minuter
    const perMin = (dt: number, klad: boolean) => { if (klad) paKlad(); else avKlad(); let n = 0; for (let i = 0; i < 40; i++) { rent(p); reta(); for (let t = 0; t < 60; t += dt) { p.x = bo.x + 1; p.y = bo.y; p.task = undefined; retadeSteg(s, dt); s.now += dt * 1000; } n += stick(p); } avKlad(); return n / 40; };
    const kort = perMin(1, false), lang = perMin(30, false), klad = perMin(1, true), varme = (paKlad(), SIM.kladVarme(s, p)); avKlad();
    // den som kan går undan
    rent(p); p.x = bo.x + 1; p.y = bo.y; reta(); chooseTask(s, p); const flyr = p.task?.act, flyD = p.task ? Math.hypot(p.task.tx - bo.x, p.task.ty - bo.y) : 0;
    // djuren: ett får och en ko intill boet i en minut, flyttade tillbaka varje sekund (pälsen), och sedan fria (de springer)
    const far = nyttTamdjur(s, 'far', bo.x + 1, bo.y), ko = nyttTamdjur(s, 'ko', bo.x - 1, bo.y);
    let fS = 0, kS = 0; const nSt = (d: SIM.Tamdjur) => d.bistick?.n ?? 0;
    for (let i = 0; i < 20; i++) { far.bistick = undefined; ko.bistick = undefined; reta(); for (let t = 0; t < 60; t++) { far.x = bo.x + 1; far.y = bo.y; ko.x = bo.x - 1; ko.y = bo.y; retadeSteg(s, 1); s.now += 1000; } fS += nSt(far); kS += nSt(ko); }
    far.bistick = undefined; ko.bistick = undefined; far.x = bo.x + 1; far.y = bo.y; reta(); for (let t = 0; t < 10; t++) { retadeSteg(s, 1); SIM.tamFaraSteg(s, 1); s.now += 1000; }
    const farBort = Math.hypot(far.x - bo.x, far.y - bo.y), farStick = nSt(far);
    // den medvetslösa med 40 stick intill ett fullt och ett litet bo i tio minuter
    const ligger = (st: number) => { rent(p); p.svimmat = true; p.skador = [{ d: 'bal', k: 'bistick', g: 1, b: 0, n: 40 }]; reta(st); let dog = false; for (let t = 0; t < BIN.retadTid * 60 && !dog; t += 2) { p.x = bo.x + 1; p.y = bo.y; p.svimmat = true; retadeSteg(s, 2); if (halsaSteg(s, p, 2) === 'bistick') dog = true; s.now += 2000; } rent(p); return dog; };
    const dorFull = ligger(1), dorLiten = ligger(0.25);
    delete s.retade;
    // trädet med vildboet och kupan som rivs
    let tradBo = -1, fall = 0;
    { // en by på sommaren med ett vildbo
      const s2 = createState(42, START); s2.kal = SIM.nyKalender(s2.now, SIM.SOMMAR);
      for (let i = 0; i < SIM.W * SIM.H && tradBo < 0; i++) if (fyndAt(s2, 'honung', i) >= BIN.boSyns && groundOf(s2).trees[i] >= FOREST) tradBo = i;
      if (tradBo >= 0) { SIM.fellTree(s2, SIM.living(s2)[0], tradBo % SIM.W + 0.5, Math.floor(tradBo / SIM.W) + 0.5); fall = (s2.retade ?? []).length; }
    }
    SIM.taBort(s, kupa); const rivs = (s.retade ?? []).length; delete s.retade; (s.stationer ??= []).push(kupa);
    // chansen vid skattningen: hur ofta två minuters skattning retar boet
    const retar = (n: number, opt: { tool?: string; skotsel?: number; dt?: number } = {}) => {
      const sk = p.skill.skotsel; p.skill.skotsel = opt.skotsel ?? 0; let r = 0; const dt = opt.dt ?? 10;
      for (let i = 0; i < n; i++) { rent(p); p.task = { act: 'skatta', phase: 'do', ref: kupa.id, tool: opt.tool, tx: kupa.x + 0.5, ty: kupa.y + 0.5, until: s.now + 2 * 60000, carry: 0, dark: false, why: '' } as SIM.Task; for (let t = 0; t < 120; t += dt) binStick(s, p, dt, 1); if (s.retade?.length) r++; delete s.retade; }
      p.skill.skotsel = sk; rent(p); return r / n;
    };
    const rUtan = retar(4000), rFackla = retar(4000, { tool: 'fackla' }), rSkicklig = retar(4000, { skotsel: 15 }), rKort = retar(4000, { dt: 2 }), rLang = retar(4000, { dt: 120 });
    const vantat = BIN.retas * 2 / 60;
    return [
      [`intill ett fullt uppretat bo får den utan kläder ${inom.toFixed(1)} stick på en minut (10), utanför 3 rutor ${utom}`, inom > 4 && inom < 18 && utom === 0],
      [`boet lugnar sig efter ${BIN.retadTid} minuter (${lugn})`, lugn],
      [`sticken per minut blir lika med 1 sekunds slag (${kort.toFixed(1)}) som med 30 (${lang.toFixed(1)})`, Math.abs(kort - lang) < 1.5],
      [`den med kläder (värmen ${varme.toFixed(2)}) får färre (${klad.toFixed(1)})`, varme > 0 && klad < kort * 0.8],
      [`den som kan gå flyr (${flyr}) till en plats ${flyD.toFixed(1)} rutor från boet`, flyr === 'flyBin' && flyD > BIN.retadR],
      [`ett får får färre stick än en ko (${(fS / 20).toFixed(1)} mot ${(kS / 20).toFixed(1)} på en minut)`, fS < kS * 0.4],
      [`fåret springer ${farBort.toFixed(1)} rutor bort på tio sekunder och får ${farStick} stick`, farBort > BIN.retadR && farStick <= 3],
      [`den medvetslösa intill ett fullt bo dör (${dorFull}), intill ett litet inte (${dorLiten})`, dorFull && !dorLiten],
      [`trädet med vildboet som fälls retar boet (${tradBo >= 0 ? fall : 'inget bo'})`, tradBo >= 0 && fall === 1],
      [`kupan som rivs retar boet (${rivs})`, rivs === 1],
      [`skattningen retar boet ${(rUtan * 100).toFixed(1)} % av gångerna (väntat ${(vantat * 100).toFixed(1)} %), med fackla ${(rFackla * 100).toFixed(1)} % och för den skickliga ${(rSkicklig * 100).toFixed(1)} %`, Math.abs(rUtan - vantat) < vantat * 0.4 && rFackla < rUtan * 0.6 && rSkicklig < rUtan * 0.6],
      [`chansen blir lika med 2 sekunders slag (${(rKort * 100).toFixed(1)} %) som med två minuters (${(rLang * 100).toFixed(1)} %)`, Math.abs(rKort - rLang) < vantat * 0.4],
    ];
  },
};
SCENARIER.angflytt = {
  text: 'Steg 10.10.28: slåtterängen utanför byn. Ängen märks ut utanför byns område där inga stråk går; en äng som byn vuxit över flyttas, ett stråk dras över ängen och flyttar den i stället för att gå runt, den som går en enstaka tur går runt ängen, och den nya ängen räcker åt djuren efter flytten',
  kor: () => {
    const { nyttTamdjur, hageVal, hageKlar, angarOf, angRutor, angIVagen, angMark, iByn, paStrak, straken, findPath, groundOf, HIGH, DAY } = SIM;
    const s = createState(5, START); klockan(s, 10);
    let W = SIM.W; const p = SIM.living(s).filter(r => SIM.ageOf(r, s.now) >= SIM.ALDER.vuxen)[0];
    (p.tek ??= {}).staket = 1; SIM.setAmount(s, 'grenar', 800); SIM.setAmount(s, 'rep', 2);
    const m = SIM.bynsMitt(s);
    for (let k = 0; k < 4; k++) nyttTamdjur(s, k < 3 ? 'far' : 'get', m.x + (k % 2), m.y + (k >> 1), undefined, s.now - 3 * DAY);
    hageKlar(s, p, -1); for (let v = hageVal(s, p), n = 0; v && n < 400; v = hageVal(s, p), n++) hageKlar(s, p, v.i);
    const ute = (a: SIM.Ang) => angRutor(a).every(i => !iByn(s, i % W, Math.floor(i / W)) && !paStrak(s, i % W, Math.floor(i / W)));
    const marka = () => { const u = SIM.angUppgift(s, p); if (u) SIM.angKlar(s, p); return angarOf(s)[angarOf(s).length - 1]; };
    const forsta = marka(), forstaUte = !!forsta && ute(forsta);
    // byn har vuxit över ängen: en äng i byns mitt flyttas, och en ny märks ut utanför
    s.angar = [{ id: 9, x: Math.floor(m.x) - 1, y: Math.floor(m.y) - 1, w: 3, h: 3 }]; s.byggV = (s.byggV ?? 0) + 1;
    angIVagen(s); const byFlytt = angarOf(s).length === 0 && (s.stat?.['angFlyttad byn'] ?? 0) === 1;
    const ny = marka(), nyUte = !!ny && ute(ny), racker = SIM.angBrist(s) === 0;
    // ett stråk över ängen: ängen läggs på ett stråk utanför byn, stråket går kvar över den och ängen flyttas
    const utanfor = (q: SIM.State) => { const Wq = SIM.W; return straken(q).vagar.flatMap(v => v.rutor).find(i => [-1, 0, 1].every(dy => [-1, 0, 1].every(dx => !iByn(q, i % Wq + dx, Math.floor(i / Wq) + dy)))); };
    const b = SIM.cloneState(testBy(10)), Wb = SIM.W; // en by med hus
    // går inget stråk ut ur byn (stråken går mellan husen, elden, lagret och vattnet, som oftast ligger i byn) läggs ett ut på marken
    // närmast elden där rutan och grannarna ligger utanför byn
    const ute3 = (i: number) => [-1, 0, 1].every(dy => [-1, 0, 1].every(dx => SIM.inMap(i % Wb + dx, Math.floor(i / Wb) + dy) && !iByn(b, i % Wb + dx, Math.floor(i / Wb) + dy)));
    const lagt = utanfor(b) === undefined, e0 = SIM.eldPlats(b);
    const r = lagt ? Array.from({ length: Wb * SIM.H }, (_, i) => i).filter(ute3).sort((i, j) => Math.hypot(i % Wb - e0.x, Math.floor(i / Wb) - e0.y) - Math.hypot(j % Wb - e0.x, Math.floor(j / Wb) - e0.y))[0] : utanfor(b);
    let strakFlytt = false, strakKvar = false;
    if (r !== undefined) {
      b.angar = [{ id: 10, x: r % Wb - 1, y: Math.floor(r / Wb) - 1, w: 3, h: 3 }]; b.byggV = (b.byggV ?? 0) + 1;
      if (lagt) straken(b).ruta[r] = 1;
      strakKvar = straken(b).ruta[r] > 0;
      const f0 = b.stat?.['angFlyttad strak'] ?? 0;
      angIVagen(b); strakFlytt = angarOf(b).length === 0 && (b.stat?.['angFlyttad strak'] ?? 0) === f0 + 1;
    }
    // den som går en enstaka tur går runt ängen: en äng med högt gräs mellan två punkter
    W = SIM.W; const g = groundOf(s), a: SIM.Ang = { id: 11, x: ny!.x, y: ny!.y, w: ny!.w, h: ny!.h }; s.angar = [a]; angMark(s);
    for (const i of angRutor(a)) g.cover[i] = Math.max(g.cover[i], HIGH);
    const my = a.y + Math.floor(a.h / 2), v = findPath(g, a.x - 2, my, a.x + a.w + 1, my) ?? [];
    const paAng = v.filter(i => angRutor(a).includes(i)).length;
    return [
      [`ängen märks ut utanför byns område och utanför stråken (${forstaUte})`, forstaUte],
      [`en äng som byn vuxit över flyttas (${byFlytt}), och den nya ligger utanför (${nyUte})`, byFlytt && nyUte],
      [`höet på den nya ängen räcker åt djuren (ingen brist: ${racker})`, racker],
      [`ett stråk går över ängen (${r === undefined ? 'inget stråk utanför byn' : strakKvar}) och flyttar den (${strakFlytt})`, r !== undefined && strakKvar && strakFlytt],
      [`den som går förbi ängen går runt den (${paAng} rutor på ängen av ${v.length})`, v.length > 0 && paAng === 0],
    ];
  },
};

SCENARIER.djuregenskaper = {
  text: 'Steg 10.10.29: djurens egenskaper. Varje djur har styrka, snabbhet, tålighet, mod och tamhet kring artens värden. Den starkare oxen tar större lass, den snabbare hästen kör fortare, det tåligare djuret lever längre utan mat, det rädda djuret flyr först och lämnar släden, och ett vilt djur har tamhet 0',
  kor: () => {
    const { FORDON, fordonFart, lassAv, nyttTamdjur, tamEg, tamFaraSteg, stepTamdjur, newTing, taFordon, tingOf, living, ageOf, ALDER, DAY, BYN, TAMFLYKT, BIN, dragOf } = SIM;
    const s = createState(4, START); klockan(s, 10);
    const m = SIM.bynsMitt(s), sl = FORDON.slade, fler = (art: 'oxe' | 'hast' | 'far') => Array.from({ length: 8 }, () => nyttTamdjur(s, art, m.x, m.y, undefined, s.now - 4 * DAY));
    const ytterst = <T,>(l: T[], f: (x: T) => number) => { const o = [...l].sort((a, b) => f(a) - f(b)); return [o[0], o[o.length - 1]]; };
    // styrkan ger lasset
    const [svag, stark] = ytterst(fler('oxe'), d => tamEg(d).styrka), lSvag = lassAv(sl, svag), lStark = lassAv(sl, stark);
    // snabbheten ger farten
    s.vader = { ...(s.vader ?? { fukt: 0.5 }), sno: 1 } as typeof s.vader;
    const [lang, snabb] = ytterst(fler('hast'), d => tamEg(d).snabbhet), fLang = fordonFart(s, sl, m.x + 6, m.y, lang), fSnabb = fordonFart(s, sl, m.x + 6, m.y, snabb);
    // tåligheten: två får utan mat, det tåliga dör senare
    const [klen, talig] = ytterst(fler('far'), d => tamEg(d).talighet);
    s.tamdjur = (s.tamdjur ?? []).filter(d => d === klen || d === talig);
    let dKlen = 0, dTalig = 0;
    for (let t = 1; t <= 200 && !(dKlen && dTalig); t++) { klen.hunger = talig.hunger = 1; stepTamdjur(s); if (!dKlen && klen.dog !== undefined) dKlen = t; if (!dTalig && talig.dog !== undefined) dTalig = t; }
    // modet: två oxar spända för var sin släde, lika långt från ett uppretat bo; den rädda flyr och lämnar släden
    const b = createState(5, START); klockan(b, 10);
    const bm = SIM.bynsMitt(b), oxar = Array.from({ length: 8 }, () => nyttTamdjur(b, 'oxe', bm.x, bm.y, undefined, b.now - 4 * DAY));
    const [radd, modig] = ytterst(oxar, d => tamEg(d).mod);
    b.tamdjur = (b.tamdjur ?? []).filter(d => d === radd || d === modig);
    const kuskar = living(b).filter(q => ageOf(q, b.now) >= ALDER.vuxen).slice(0, 2);
    const bo = { x: bm.x, y: bm.y }, fr = BIN.retadR / 2, gr = (d: SIM.Tamdjur) => TAMFLYKT.r * (1.5 - tamEg(d).mod) * fr, L = (gr(radd) + gr(modig)) / 2;
    const spann = [radd, modig].map((d, i) => {
      const p = kuskar[i]; p.x = bo.x + L; p.y = bo.y + (i ? 1 : -1) * 0.01; d.x = p.x; d.y = p.y;
      p.task = { act: 'bara', phase: 'back', tx: 0, ty: 0, until: b.now + 3600_000, carry: 0, items: { virke: 2 } };
      const g = newTing(b, 'slade', 1, BYN); taFordon(b, p, p.task!, g.id, d.id); return { p, g };
    });
    b.retade = [{ x: bo.x, y: bo.y, slut: b.now + 10 * 60_000, st: 1 }];
    tamFaraSteg(b, 1);
    const flydde = Math.hypot(radd.x - bo.x, radd.y - bo.y) > L + 0.1, stannade = Math.abs(Math.hypot(modig.x - bo.x, modig.y - bo.y) - L) < 0.01;
    const slitSig = spann[0].g.lass === undefined && spann[0].g.djur === undefined && spann[0].g.x !== undefined && spann[0].p.task === undefined;
    const kvarSpand = spann[1].g.lass === spann[1].p.id && spann[1].g.djur === modig.id && tingOf(b).includes(spann[1].g);
    // det vilda djuret är inte tamt
    const vild = [dragOf('varg', 123), dragOf('kanin', 456), dragOf('radjur', 789)];
    return [
      [`den starkare oxen tar större lass (${lStark.toFixed(0)} mot ${lSvag.toFixed(0)})`, lStark > lSvag],
      [`den snabbare hästen kör fortare (${fSnabb.toFixed(2)} mot ${fLang.toFixed(2)} rutor/s)`, fSnabb > fLang],
      [`det tåligare fåret lever längre utan mat (${dTalig} mot ${dKlen} timmar)`, dKlen > 0 && dTalig > dKlen],
      [`den rädda oxen flyr (${flydde}) och den modiga står kvar (${stannade}) lika långt från bina`, flydde && stannade],
      [`den rädda slet sig: släden står kvar med lasset och kusken slutade (${slitSig}); den modiga är kvar förspänd (${kvarSpand})`, slitSig && kvarSpand],
      [`de vilda djuren har tamhet 0 och ett mod (${vild.map(v => v.mod.toFixed(2)).join(', ')})`, vild.every(v => v.tamhet === 0 && v.mod >= 0 && v.mod <= 1)],
    ];
  },
};

SCENARIER.vattenho = {
  text: 'Steg 10.10.30: vattenhon. En hage med djur som inte når vattnet får en ho som huggs ur en stock (1 virke, 10 minuter) och står i hagen. Vattnet ur en kruka hälls i i hela vatten och krukan blir kvar tom, regnet fyller hon lika mycket med korta som med långa slag, och den rymmer aldrig mer än 20',
  kor: () => {
    const { HO, RECEPT, setAmount, hoarOf, hoI, stationBrist, hoFyll, hoRegn, newTing, BYN, isKlar } = SIM;
    // en by med får i en hage som inte når vattnet
    const { s, h } = hageUtanVatten(2);
    if (!s || !h) return [['en by med får i en hage utan vatten', false]];
    const brist = stationBrist(s, 'vattenho');
    setAmount(s, 'virke', 6);
    for (let t = 0; t < 24 && !hoarOf(s).some(isKlar); t++) kor(s, 1);
    const ho = hoI(s, h), byggd = !!ho && isKlar(ho), efter = stationBrist(s, 'vattenho');
    // vattnet ur en full mellanstor kruka hälls i: fem vatten, och krukan blir kvar tom
    const ho2 = ho ?? { id: -1, k: 'vattenho', x: h.x, y: h.y, kvar: 0, klar: s.now } as SIM.Station;
    ho2.vatten = 0; ho2.regn = undefined;
    const kr = newTing(s, 'lerkruka_mellan', 1, BYN); kr.inne = { v: 'vatten', n: 5 };
    const n1 = hoFyll(s, ho2, kr), tom = kr.inne === undefined && SIM.tingOf(s).includes(kr);
    // fullt: hon tar bara det som får plats, och resten blir kvar i krukan
    ho2.vatten = HO.rymmer - 2; kr.inne = { v: 'vatten', n: 5 };
    const n2 = hoFyll(s, ho2, kr), rest = kr.inne?.n ?? 0, full = ho2.vatten;
    // första gången någon fyller hon står det i loggen (steg 12.1.63)
    const f0 = SIM.cloneState(s), fh = { ...ho2, vatten: 0 }, fk = { ...kr, inne: { v: 'vatten' as const, n: 1 } }, fp = SIM.living(f0)[0];
    if (f0.stat) delete f0.stat.hoFylld;
    hoFyll(f0, fh, fk, fp);
    const forstaRad = f0.log.some(e => e.text.includes('hällde vatten i vattenhon'));
    // regnet: samma tid med korta och långa slag, vid en tid då det regnar (vädret läses vid tiden nu)
    const b0 = SIM.cloneState(s);
    for (let i = 0; i < 24 * 60 && !(SIM.vaderNu(b0).nb > 0.3 && !SIM.vaderNu(b0).sno); i++) b0.now += 3600_000;
    const regn = (slag: number) => {
      const b = SIM.cloneState(b0), t = hoarOf(b).find(isKlar);
      if (!t) return 0;
      t.vatten = 0; t.regn = undefined;
      for (let sek = 0; sek < 3 * 3600; sek += slag) hoRegn(b, slag);
      return t.vatten! + (t.regn ?? 0);
    };
    const kort = regn(60), lang = regn(600);
    // i spelets eget väder: många timmar regn fyller den aldrig över 20
    let max = 0; const b = SIM.cloneState(s); const tb = hoarOf(b).find(isKlar);
    if (tb) { tb.vatten = 0; for (let i = 0; i < 24 * 30; i++) { b.now += 3600_000; hoRegn(b, 3600); max = Math.max(max, tb.vatten ?? 0); } }
    return [
      [`hagen utan vatten saknar en ho (brist ${brist.toFixed(2)}), och den huggs ur ${JSON.stringify(RECEPT.vattenho.av)} på ${RECEPT.vattenho.min} minuter`, brist > 0 && RECEPT.vattenho.av.virke === 1 && RECEPT.vattenho.min === 10],
      [`hon byggdes i hagen (${byggd}) och bristen är mindre (${brist} → ${efter}; en ny hage som inte når vattnet vill också ha en, steg 15.1.144)`, byggd && efter < brist],
      [`en full mellanstor kruka ger ${n1} vatten i hon och krukan blir kvar tom (${tom})`, n1 === 5 && tom],
      [`full ho: ${n2} hälls i, ${rest} blir kvar i krukan och hon har ${full}`, n2 === 2 && rest === 3 && full === HO.rymmer],
      [`första påfyllningen står i loggen (${forstaRad ? 'ja' : 'nej'})`, forstaRad],
      [`regnet fyller lika mycket med korta som långa slag (${kort.toFixed(2)} och ${lang.toFixed(2)})`, Math.abs(kort - lang) < 1e-6 && kort > 0],
      [`i en månad av spelets väder fylls hon högst till ${max} (av ${HO.rymmer})`, !!tb && max > 0 && max <= HO.rymmer],
    ];
  },
};

SCENARIER.djurtorst = {
  text: 'Steg 10.10.31: djurens törst. Djuren i en hage vid stranden dricker själva; i en hage utan vatten dricker de ur hon och skötaren fyller den; ett djur utan vatten slutar ge mjölk och dör efter ett dygn, senare om det är tåligt; snön räcker när den ligger, och törsten växer lika mycket med korta som med långa slag',
  lang: true,
  kor: () => {
    const { TAM, HO, setAmount, stepBoskap, hoarOf, hoI, hageVidVatten, djurTorstSteg, nyttTamdjur, tamdjurOf, tamEg, isKlar, DAY } = SIM;
    const torr = (b: SIM.State) => { b.vader = { ...(b.vader ?? { fukt: 0.5 }), sno: 0 } as typeof b.vader; };
    // en hage vid stranden: en ruta intill vattnet
    const a = createState(4, START); klockan(a, 10); torr(a);
    const tl = SIM.getMap(a.seed).tiles, Wa = SIM.W;
    let vid: { x: number; y: number } | undefined;
    for (let i = 0; i < tl.length && !vid; i++) if (tl[i] === SIM.T.Vatten && tl[i + 1] !== SIM.T.Vatten && tl[i + 2] !== SIM.T.Vatten) vid = { x: i % Wa + 1, y: Math.floor(i / Wa) };
    a.hagar = [{ id: 1, x: vid!.x, y: vid!.y, w: 2, h: 1 }];
    const f1 = nyttTamdjur(a, 'far', vid!.x + 0.5, vid!.y + 0.5, undefined, a.now - 4 * DAY); f1.hage = 1;
    for (let t = 0; t < 13; t++) { torr(a); djurTorstSteg(a, 3600); }
    const strand = hageVidVatten(a, a.hagar[0]) && (a.stat?.djurDrack_stranden ?? 0) >= 1 && !f1.torstTim;
    // törsten per tid: korta och långa slag
    const k1 = nyttTamdjur(a, 'ko', vid!.x, vid!.y), k2 = nyttTamdjur(a, 'ko', vid!.x, vid!.y); k1.torst = 0; k2.torst = 0; k1.hage = k2.hage = 1;
    const b1 = SIM.cloneState(a), b2 = SIM.cloneState(a);
    for (let t = 0; t < 6 * 60; t++) djurTorstSteg(b1, 60);
    djurTorstSteg(b2, 6 * 3600);
    const t1 = tamdjurOf(b1).find(d => d.id === k1.id)!.torst!, t2 = tamdjurOf(b2).find(d => d.id === k1.id)!.torst!;
    // snön: en hage utan vatten och utan ho, med snö på marken
    const c = SIM.cloneState(a); c.hagar = [{ id: 2, x: 5, y: 5, w: 3, h: 3 }];
    for (const d of tamdjurOf(c)) { d.hage = 2; d.torst = 1; }
    c.vader = { ...(c.vader ?? { fukt: 0.5 }), sno: 1 } as typeof c.vader; djurTorstSteg(c, 600);
    const sno = tamdjurOf(c).every(d => d.torst === 0) && (c.stat?.djurDrack_sno ?? 0) >= 1;
    // utan vatten: geten ger ingen mjölk och dör; den tåligare lever längre
    const e = SIM.cloneState(a); e.hagar = [{ id: 3, x: 5, y: 5, w: 3, h: 3 }];
    e.tamdjur = []; const getter = Array.from({ length: 6 }, () => { const g = nyttTamdjur(e, 'get', 6, 6, undefined, e.now - 4 * DAY); g.hage = 3; g.hona = true; g.mjolk = 0; g.torst = 1; return g; });
    const [klen, talig] = [...getter].sort((x, y) => tamEg(x).talighet - tamEg(y).talighet).filter((_, i, l) => i === 0 || i === l.length - 1);
    let mjolkUtan = 0, dKlen = 0, dTalig = 0;
    for (let t = 1; t <= 60 && !(dKlen && dTalig); t++) {
      torr(e); djurTorstSteg(e, 3600); for (const g of tamdjurOf(e)) g.hunger = 0; stepBoskap(e);
      if (t === 6) mjolkUtan = klen.mjolk ?? 0;
      if (!dKlen && klen.dog !== undefined) dKlen = t; if (!dTalig && talig.dog !== undefined) dTalig = t;
    }
    const notis = (e.notiser?.lista ?? []).some(n => n.id === 'djurtorst');
    // en hage utan vatten i en by: hon byggs, djuren dricker ur den och skötaren fyller den
    const { s, h } = hageUtanVatten(3);
    let fylld = 0, drack = 0, levde = false;
    if (s && h) {
      setAmount(s, 'virke', 6);
      for (let t = 0; t < 24 && !hoarOf(s).some(isKlar); t++) kor(s, 1, torr);
      const ho = hoI(s, h);
      if (ho) {
        ho.vatten = 2; const f0 = s.stat?.hoFylld ?? 0, d0 = s.stat?.djurDrack_vattenhon ?? 0, n0 = tamdjurOf(s).length;
        { const [p1, p2] = SIM.living(s).filter(r => SIM.ageOf(r, s!.now) >= SIM.ALDER.vuxen); SIM.addTool(s, 'vattensack', p1); SIM.addTool(s, 'lerkruka_mellan', p2 ?? p1); } // vattnet bärs i en säck eller kruka
        kor(s, 36, torr);
        fylld = (s.stat?.hoFylld ?? 0) - f0; drack = (s.stat?.djurDrack_vattenhon ?? 0) - d0; levde = tamdjurOf(s).length >= n0;
      }
    }
    return [
      [`djuren i en hage vid stranden dricker själva (${strand})`, strand],
      [`törsten växer lika mycket med korta som med långa slag (${t1.toFixed(4)} och ${t2.toFixed(4)})`, Math.abs(t1 - t2) < 1e-9 && t1 > 0.4 && t1 < 0.6],
      [`när snön ligger äter djuren snö (${sno})`, sno],
      [`en get utan vatten ger ingen mjölk (${mjolkUtan})`, mjolkUtan === 0],
      [`utan vatten dör den klena efter ${dKlen} timmar och den tåliga efter ${dTalig} (ett dygn är ${TAM.torstDod} timmar), med en notis (${notis})`, dKlen > 0 && dTalig > dKlen && dKlen >= TAM.torstDod * 0.7 && notis],
      [`i en hage utan vatten dricker djuren ur hon (${drack} gånger) och skötaren fyller den (${fylld} vatten av ${HO.rymmer}); inget djur dog (${levde})`, !!h && drack > 0 && fylld > 0 && levde],
    ];
  },
};
// ---------- kälken är värd stenen som bara den kan köra (steg 16.3.457, stationsvarde.ts och stenensVarde i byggplan.ts) ----------
SCENARIER.kalkesten = {
  lang: true,
  text: 'Steg 16.3.457: ett fordon är värt stenen som bara det kan köra. När byn kan Byggsten och har ett berg inom räckhåll men inget att köra stenen på läggs värdet av Byggplanens bästa stenförslag, med frakten för det billigaste fordonet byn kan göra, till fordonets vikt en gång i timmen (s.fordonsVarde), och snickarbänken där det görs räknar det med. En by som kan Byggsten och har ett berg nära gör en kälke, bryter sten och lägger den i en väg eller ett golv. Utan berg inom räckhåll, där stenen kostar mer än den ger, där ingen kan göra ett fordon och när byn redan har en kälke är tillägget noll, och ingenting planeras förrän fordonet finns. Steg 16.3.595: en förbättring av en ruta i samma by är klar eller släppt inom ett dygn, så att den inte hindrar stenen',
  kor: () => {
    const TEK = ['kniv', 'yxa', 'timmervagg', 'klyvplats', 'kruka', 'korg', 'byggsten', 'slade', 'snickarbank', 'rep', 'stenhuggarplats', 'flatarbank', 'slaktbank'];
    const vuxna = (s: SIM.State) => SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const fyll = (s: SIM.State) => { setFood(s, 80); for (const [k, n] of Object.entries({ ved: 20, grenar: 20, sten: 10, virke: 8, rep: 4 })) if (SIM.amountOf(s, k) < n / 2) SIM.setAmount(s, k, n); };
    // byn: de vuxna kan TEK utom utan, husen den behöver står, och folk går mycket på stråken (vägnyttans minne)
    const by = (...utan: string[]) => {
      const s = createState(1, START); klockan(s, 8); byggare(s);
      for (const p of vuxna(s)) p.tek = Object.fromEntries(TEK.filter(t => !utan.includes(t)).map(t => [t, 1]));
      fyll(s); SIM.planBuild(s); byggKlart(s);
      const st = SIM.straken(s); s.vagnytta = {};
      for (let i = 0; i < SIM.W * SIM.H; i++) if (st.ruta[i] > 0) s.vagnytta[i] = [1e6 * st.ruta[i], s.now];
      SIM.stationsVardenRakna(s);
      return s;
    };
    const K = SIM.PROJEKT.kalke!, tillagg = (s: SIM.State) => Object.entries(s.fordonsVarde ?? {}), visa = (s: SIM.State) => tillagg(s).map(([k, v]) => `${k} ${v}`).join(', ') || 'inget';
    const rakna = (s: SIM.State, andra: (s: SIM.State) => void) => { andra(s); SIM.stationsVardenRakna(s); return s; };

    // 1. tillägget, i samma by med och utan Byggsten
    const s = by(), utanTek = by('byggsten'), forslag = SIM.stenensVarde(s, SIM.FORDON.kalke.lass);
    const bank = (b: SIM.State) => SIM.stationsVantar(b).snickarbank?.find(q => q.k === 'kalke')?.v ?? 0;
    const byggen = JSON.stringify([s.byggen, s.infart, s.hus]); SIM.stationsVardenRakna(s); const inget = JSON.stringify([s.byggen, s.infart, s.hus]) === byggen;
    // ett dragdjur och vagnen: tre fordon kan köra stenen, och bara det billigaste får värdet
    const tre = rakna(by(), b => { for (const p of vuxna(b)) p.tek!.vagn = 1; const m = SIM.bynsMitt(b); SIM.nyttTamdjur(b, 'oxe', m.x, m.y, undefined, b.now - 10 * SIM.DAY); });
    const vill = ['kalke', 'slade', 'vagn'].filter(k => SIM.PROJEKT[k]!.brist(tre) > 0);

    // 2. där stenen inte ger något: inget berg inom räckhåll; ett berg långt bort, där frakten gör att vägen kostar mer än den sparar; och
    // stråk där få går. Berget närmare än r rutor från byns mitt blir gräs på byns egen karta
    const berg = (b: SIM.State, r: number) => { const g = SIM.groundOf(b), m = SIM.bynsMitt(b); g.tiles = g.tiles.map((t, i) => t === SIM.T.Sten && Math.hypot(i % SIM.W - m.x, Math.floor(i / SIM.W) - m.y) < r ? SIM.T.Gras : t); };
    const langt = (b: SIM.State) => { const m = SIM.bynsMitt(b), p = SIM.bergPlats(b); return p ? Math.hypot(p.x - m.x, p.y - m.y) : Infinity; };
    const gang = (b: SIM.State, n: number) => { for (const k in b.vagnytta) b.vagnytta[+k]![0] *= n; };
    const utanBerg = rakna(by(), b => berg(b, Infinity));
    // den minsta gången på stråken där stenen ännu lönar sig från berget intill (halverad sökning), och samma gång med berget långt bort
    const matt = by(), start = Object.fromEntries(Object.entries(matt.vagnytta!).map(([k, e]) => [k, e![0]]));
    let lo = 0, minst = 1;
    for (let n = 0; n < 40; n++) { const q = (lo + minst) / 2; for (const k in start) matt.vagnytta![+k] = [start[k]! * q, matt.now]; if (SIM.stenensVarde(matt, SIM.FORDON.kalke.lass) > 0) minst = q; else lo = q; }
    minst *= 1 + 1e-4; // en hårsmån över gränsen
    // där är värdet nästan noll, så det läses före avrundningen till tre decimaler
    const lonar = (b: SIM.State) => SIM.stenensVarde(b, SIM.FORDON.kalke.lass);
    const naraB = rakna(by(), b => gang(b, minst)), dyr = rakna(by(), b => { berg(b, 40); gang(b, minst); }), langtMycket = rakna(by(), b => berg(b, 40));
    const fa = rakna(by(), b => { for (const k in b.vagnytta) b.vagnytta[+k]![0] = 10; });
    // 3. där fordonet inte går att göra: ingen kan det, ingen kan bygga bänken det görs vid, eller repet går inte att få
    const ingenKan = by('slade'), ingenBank = by('snickarbank'), utanRep = rakna(by('rep'), b => SIM.setAmount(b, 'rep', 0));
    const ingenBygger = by('timmervagg');
    // 4. byn har redan en kälke
    const har = rakna(by(), b => { fordon(b, 'kalke', SIM.bynsMitt(b)); });

    // 5. byn lever, med snickarbänken: kälken, sedan planen, stenen och vägen eller golvet
    const lev = createState(1, START); klockan(lev, 8); byggare(lev); SIM.planBuild(lev); byggKlart(lev); medHus(lev); tandEld(lev);
    for (const p of vuxna(lev)) p.tek = Object.fromEntries(TEK.map(t => [t, 1]));
    for (const g of Object.keys(SIM.PLAGG)) if (SIM.GORS[g]) for (const p of vuxna(lev)) SIM.newTing(lev, SIM.GORS[g]![0]!, 1, p.id);
    medBank(lev, 'snickarbank'); fyll(lev);
    // husen den behöver nu byggs klara före, så att det inte är de som väntar
    for (let n = 0; n < 5; n++) { lev.byggSok = {}; SIM.stepByggplan(lev); for (const k in lev.byggBehov) lev.byggBehov[k] = lev.now - SIM.DAY; SIM.planBuild(lev); byggKlart(lev); }
    lev.byggSok = {};
    const st = SIM.straken(lev); lev.vagnytta ??= {};
    for (let i = 0; i < SIM.W * SIM.H; i++) if (st.ruta[i] > 0) lev.vagnytta[i] = [1e6 * st.ruta[i], lev.now];
    const avSten = (b: SIM.Bit) => SIM.MATERIAL[b.m]!.item === 'byggsten', nar: Record<string, number> = {};
    // rutorna i Byggplanens förbättring och timmen de planerades: hur länge var och en väntade tills den var klar eller släppt (steg 16.3.595)
    const vantar = new Map<string, number>(), lange = { n: 0, max: 0, vad: '' };
    const rutor = () => {
      const nu = new Map(SIM.bitsOf(lev).filter(SIM.forbKvar).map(b => [`${b.x},${b.y} ${b.m}`, b.m])) // platsen, så att en plan som görs om på samma ruta räknas som samma;
      for (const k of vantar.keys()) if (!nu.has(k)) vantar.delete(k);
      for (const [k, m] of nu) {
        if (!vantar.has(k)) { vantar.set(k, tim); lange.n++; }
        const v = tim - vantar.get(k)!;
        if (v > lange.max) { lange.max = v; lange.vad = m; }
      }
    };
    let tim = 0, varde = 0;
    while (tim < 96 && nar.lagd === undefined) {
      fyll(lev); kor(lev, 1); tim++; rutor();
      const kalke = SIM.tingOf(lev).some(g => g.k === 'kalke');
      if (nar.kalke === undefined) { varde = Math.max(varde, lev.fordonsVarde?.kalke ?? 0); if (kalke) lev.byggSok = {}; } // Byggplanen provar igen när kälken finns, i stället för efter BYGG.omforsok timmar
      for (const [k, ja] of Object.entries({ kalke, plan: SIM.bitsOf(lev).some(avSten), bruten: !!lev.stat?.byggstenBruten, lagd: SIM.bitsOf(lev).some(b => avSten(b) && b.b >= 1) })) if (ja) nar[k] ??= tim;
    }
    const lagd = SIM.bitsOf(lev).find(b => avSten(b) && b.b >= 1);

    return [
      [`kälken väger stenen (${visa(s)}, Byggplanens bästa stenförslag ${forslag.toFixed(2)}) utöver sin egen vikt ${K.vikt} (${SIM.viktNu(s, K).toFixed(2)})`, forslag > 0 && Math.abs((s.fordonsVarde?.kalke ?? 0) - forslag) < 1e-3 && Math.abs(SIM.viktNu(s, K) - K.vikt - forslag) < 1e-3],
      [`och är värd mer än i samma by utan Byggsten (${SIM.projektVarde(s, 'kalke').toFixed(3)} mot ${SIM.projektVarde(utanTek, 'kalke').toFixed(3)}), där tillägget är ${visa(utanTek)}`, SIM.projektVarde(s, 'kalke') > SIM.projektVarde(utanTek, 'kalke') && !tillagg(utanTek).length],
      [`snickarbänken räknar kälken med stenen, en gång (${bank(s).toFixed(2)} mot ${bank(utanTek).toFixed(2)})`, Math.abs(bank(s) - bank(utanTek) - forslag) < 1e-3 && Math.abs((s.stationsVikt?.snickarbank ?? 0) - (utanTek.stationsVikt?.snickarbank ?? 0) - forslag) < 2e-3],
      ['familjens egen brist på en kälke väger inte byns sten en gång till', Math.abs(SIM.viktNu(s, K, [vuxna(s)[0]!.id]) - K.vikt) < 1e-9],
      ['räkningen planerar inget', inget && !SIM.bitsOf(s).some(avSten)],
      [`av fordonen byn vill ha (${vill.join(', ')}) får bara det billigaste stenens värde (${visa(tre)})`, vill.length === 3 && tillagg(tre).length === 1 && vill.every(k => SIM.PROJEKT[k]!.kostnad(tre) >= SIM.PROJEKT[tillagg(tre)[0]![0]]!.kostnad(tre))],
      [`utan berg inom räckhåll är tillägget noll (${visa(utanBerg)})`, !tillagg(utanBerg).length],
      [`där stenen kostar mer än den ger är det noll: med lika mycket gång på stråken lönar den sig från berget ${langt(naraB).toFixed(0)} rutor bort (${lonar(naraB).toExponential(1)}) men inte från det ${langt(dyr).toFixed(0)} rutor bort (${lonar(dyr)}), om inte många går där (${visa(langtMycket)}), och aldrig där få går (${visa(fa)})`, langt(dyr) < Infinity && lonar(naraB) > 0 && lonar(dyr) === 0 && !tillagg(dyr).length && tillagg(langtMycket).length === 1 && !tillagg(fa).length],
      [`där ingen kan göra fordonet (${visa(ingenKan)}), bygga bänken (${visa(ingenBank)}) eller få tag på repet (${visa(utanRep)}), och där ingen kan bygga med stenen (${visa(ingenBygger)}), är det noll`, [ingenKan, ingenBank, utanRep, ingenBygger].every(b => !tillagg(b).length)],
      [`när byn har en kälke är det noll (${visa(har)})`, !tillagg(har).length],
      [`byn som lever räknar stenen (${varde}) och gör en kälke (efter ${nar.kalke} timmar), planerar med sten (${nar.plan}), bryter den (${nar.bruten}) och lägger den (${lagd?.m}, ${nar.lagd})`, varde > 0 && nar.kalke! > 0 && nar.plan! >= nar.kalke! && nar.bruten! >= nar.plan! && nar.lagd! >= nar.bruten!],
      [`varje ruta i en förbättring är klar eller släppt inom ett dygn (${lange.n} rutor, den längsta väntan ${lange.max} timmar, ${lange.vad || 'ingen'})`, lange.n > 0 && lange.max <= 24],
    ];
  },
};
