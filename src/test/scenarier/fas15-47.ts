// Scenarier för fas 15, grupp 47 (byns flagga, banret, banret som byte och merkesmannen, steg 15.5.11–15.5.14).
import * as SIM from '../../sim';
import { SCENARIER, klockan, kor, korTills, medBank, testBy } from './hjalp';
import { readFileSync } from 'node:fs';
import { FK, FLAGGMOTIV, flaggPal, flaggRader } from '../../ui/flaggbild';
import { ritaPergament } from '../../ui/pergament';
import { PALETT } from '../../palett';

const PAL = new Set(PALETT.flatMap(r => r.toner));

SCENARIER.flagga = {
  text: 'Steg 15.5.11: byns flagga sätts ihop ur FLAGGDELAR (form, kant, fält och motiv) ur byns frö och historia, med de färger vars växter byn har (steg 16.1.83). Två byar med olika frö får olika flaggor, samma by får samma flagga i spelet och i ikappräkningen, en by som fällt en björn kan få björnen som motiv, och flaggan ritas i paletten på världskartan, över färderna och i byns ruta',
  // hotet får en hög vikt i banrets värde, som byggstenen i scenariot pavag, så att inget viktigare väntar i den hotade byn (steg
  // 16.3.552). Banrets vikt utan hot och seden Fejd räknas inte, så det är bara hotet som avgör om banret vävs. De vanliga vikterna
  // prövas i scenariot baner
  env: { BALANS: 'baner.hot=100,baner.vikt=0,baner.fejd=0' },
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    // olika frö: huvudbyn med 40 frön och byarna i världen
    const nycklar = new Set<string>(), utan = SIM.cloneState(s); delete utan.bjornFalld; if (utan.stat) delete utan.stat.bjornDodadIStrid;
    for (let i = 0; i < 40; i++) { const t = SIM.cloneState(utan); t.seed = s.seed + i * 7919; nycklar.add(SIM.flaggNyckel(SIM.flaggaNu(t))); }
    const rader = (vl.rader ?? []).filter(r => r.nr !== vl.huvud), radNyck = new Set(rader.map(r => SIM.flaggNyckel(SIM.radFlagga(vl, r))));
    const a = SIM.cloneState(s); a.seed = s.seed + 1;
    // samma by: samma flagga efter sparningen, och flaggan drar inget ur slumpen
    const f0 = SIM.flaggNyckel(SIM.byFlagga(s)), rng0 = JSON.stringify(s.rngs);
    const sparad = SIM.cloneState(s), f1 = SIM.flaggNyckel(SIM.byFlagga(sparad));
    // björnen: en by som fällt en björn har björnen bland motiven, och många frön ger den björnen
    const med = SIM.cloneState(utan); med.bjornFalld = SIM.yearNo(med, med.now);
    let bjorn = 0;
    for (let i = 0; i < 20; i++) { const t = SIM.cloneState(med); t.seed = s.seed + i * 104729; if (SIM.flaggaNu(t).motiv === 'bjorn') bjorn++; }
    // färgerna: ofärgad utan färgväxter i förrådet, de färger vars växter byn har annars (steg 16.1.83)
    const ofargad = SIM.cloneState(s); for (const k of ['naver', 'malm', 'bar', 'rolleka', 'mara', 'krapp', 'vejde']) SIM.setAmount(ofargad, k, 0);
    const rod = SIM.cloneState(ofargad); SIM.setAmount(rod, 'mara', 2);
    const fo = SIM.flaggaNu(ofargad), fr = SIM.flaggaNu(rod);
    // bilden: alla former och motiv är platshållare i 16 × 16 i paletten, och formerna skiljer sig
    const alla = Object.keys(SIM.FLAGGDELAR.form).flatMap(form => Object.keys(SIM.FLAGGDELAR.kant).flatMap(kant => Object.keys(SIM.FLAGGDELAR.falt).flatMap(falt => Object.keys(SIM.FLAGGDELAR.motiv).map(motiv => ({ form, kant, falt, motiv, f1: 'rott', f2: 'blatt' } as SIM.Flagga)))));
    const form = alla.every(f => { const r = flaggRader(f), p = flaggPal(f); return r.length === FK && r.every(x => x.length === FK && [...x].every(c => c === '.' || (p[c] && PAL.has(p[c])))); });
    const formBild = new Set(Object.keys(SIM.FLAGGDELAR.form).map(k => flaggRader({ ...alla[0], form: k, motiv: 'runa' }).join('')));
    const motivOk = Object.keys(SIM.FLAGGDELAR.motiv).every(k => FLAGGMOTIV[k]?.length === 7 && FLAGGMOTIV[k].every(r => r.length === 7));
    // världskartan: byns flagga ritas vid byn
    const v = SIM.varldMark(s)!, hb = (vl.platser ?? []).find(p => p.by === vl.huvud)!;
    const b0 = ritaPergament(vl, v, undefined, []), b1 = ritaPergament(vl, v, undefined, [], undefined, new Map([[hb.nr, SIM.byFlagga(s)]]));
    let skiljer = 0;
    for (let i = 0; i < b0.data.length; i += 4) if (b0.data[i] !== b1.data[i] || b0.data[i + 1] !== b1.data[i + 1]) skiljer++;
    const kod = readFileSync(new URL('../../ui/varldskarta.ts', import.meta.url), 'utf8');
    // färgväxterna är material som banret behöver (steg 16.3.42): en hotad by med vejde mogen på åkern men ingen i förrådet
    const vb = vejdeBy(), fore = SIM.flaggVaxter(vb.s), bv = SIM.PROJEKT.baner, ingenFarg = SIM.cloneState(vb.s);
    const kanFore = SIM.living(vb.s).some(p => SIM.ageOf(p, vb.s.now) >= SIM.ALDER.vuxen && bv.kan(vb.s, p, { kyla: false, gras: 0 }));
    SIM.projektSaknarRakna(vb.s);
    const saknas = vb.s.projektSaknar?.vejde?.beh ?? 0;
    let skordat = 0;
    // De 72 timmarna är bara provets slut, om banret aldrig vävs. Hur snart en hotad by väver det är inget krav: det mäts i fasens Balans
    const tim = korTills(vb.s, () => SIM.banerOf(vb.s).length > 0, 72 * 3600, () => { skordat = Math.max(skordat, SIM.amountOf(vb.s, 'vejde')); utanVildaFarger(vb.s); for (const r of vb.s.stridRapporter ?? []) r.t = Math.max(r.t, vb.s.now - SIM.HOUR); }); // (hotet är kvar, som i baner)
    const vb1 = SIM.banerOf(vb.s)[0];
    // samma by utan någon som kan Färgning: växterna behövs inte, och banret vävs ofärgat
    for (const p of SIM.living(ingenFarg)) if (p.tek) delete p.tek.fargning;
    return [
      [`olika frön ger olika flaggor i en by utan minnen (${nycklar.size} av 40), och byarna i världen olika (${radNyck.size} av ${rader.length})`, nycklar.size >= 30 && radNyck.size >= Math.min(rader.length, Math.ceil(rader.length * 0.7))],
      ['två byar med olika frö har olika flaggor', SIM.flaggNyckel(SIM.flaggaNu(a)) !== SIM.flaggNyckel(SIM.flaggaNu(s))],
      [`samma by får samma flagga efter sparningen (${SIM.flaggText(SIM.byFlagga(s))}), och flaggan drar inget ur slumpen`, f0 === f1 && JSON.stringify(s.rngs) === rng0],
      [`en by som fällt en björn har björnen bland motiven, och får den ibland (${bjorn} av 20 frön)`, SIM.flaggMotiv(med).includes('bjorn') && !SIM.flaggMotiv(utan).includes('bjorn') && bjorn >= 3],
      [`utan färgväxter är flaggan ofärgad (${SIM.flaggText(fo)}), och en by med måra får rött (${SIM.flaggText(fr)})`, fo.f1 === undefined && fo.f2 === undefined && fr.f1 === 'rott' && fr.falt === 'en'],
      [`varje flagga är 16 × 16 punkter i paletten (${alla.length} flaggor), formerna skiljer sig och varje motiv har en platshållare`, form && formBild.size === Object.keys(SIM.FLAGGDELAR.form).length && motivOk],
      [`flaggan ritas vid byn på världskartan (${skiljer} punkter)`, skiljer >= 40],
      ['kartan ritar flaggan över färderna och sällskapen och i byns ruta', /radensFlagga\(s, f\.fran\)/.test(kod) && /byFlagga\(s\); g\.drawImage\(flaggBild/.test(kod) && /class="vkFlagga"/.test(kod)],
      [`vejden på åkern är material som banret behöver när någon kan Färgning (${Object.entries(fore).map(([k, n]) => `${n} ${k}`).join(', ') || 'inget'}; projekten saknar ${saknas} vejde), och banret vävs inte innan den finns`, !!vb.f && fore.vejde === 2 && saknas >= 2 && !kanFore],
      [`utan någon som kan Färgning behöver banret inga växter (${Object.keys(SIM.flaggVaxter(ingenFarg)).join(', ') || 'inga'})`, !Object.keys(SIM.flaggVaxter(ingenFarg)).length],
      [`byn skördar vejden (${skordat} i förrådet som mest) och väver ett baner efter ${(tim / 3600).toFixed(1)} timmar som väntar på ${vb1?.fargMal?.join(' och ') ?? 'inga bad'}`, skordat >= 2 && !!vb1 && !!vb1.fargMal?.includes('blatt')],
    ];
  },
};

// en testby med en vävstol, någon som kan väva och ylle och virke till ett baner; hotad: tre strider de senaste dygnen och Fejd
export const banerBy = (hotad: boolean) => {
  const s = SIM.cloneState(testBy(10)); klockan(s, 9);
  if (!SIM.stationerOf(s).some(t => t.k === 'vavstol' && SIM.isKlar(t))) medBank(s, 'vavstol');
  for (const p of SIM.living(s)) if (SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen) (p.tek ??= {}).vavstol = 1;
  s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.flagga;
  SIM.setAmount(s, 'ylle', Math.max(SIM.amountOf(s, 'ylle'), 6)); SIM.setAmount(s, 'virke', Math.max(SIM.amountOf(s, 'virke'), 10));
  s.stridRapporter = hotad ? [0, 1, 2].map(i => ({ t: s.now - i * SIM.HOUR, orsak: 'rovare', n: 4 })) : [];
  s.seder.v.fejd = hotad ? 1 : -0.5;
  if (!hotad) { s.vargar = []; delete s.rovare; delete s.bjornJakt; } // inga rovdjur eller rövare nära
  return s;
};
// banerBy(true) med en som kan Färgning, inga färgväxter i förrådet och ett fält med vejde som är mogen (steg 16.3.42)
const vejdeBy = () => {
  const s = banerBy(true);
  for (const k of ['naver', 'malm', 'bar', 'rolleka', 'mara', 'krapp', 'vejde']) SIM.setAmount(s, k, 0);
  const folk = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen), p = folk[0];
  p.tek = { ...p.tek, fargning: 1 };
  const f = SIM.faltOf(s)[0];
  if (f) { f.r = SIM.rutorAv(f).map(() => ({ st: 'mogen' as const, g: 'vejde' as const, m: s.now })); SIM.sammanfatta(f); }
  SIM.setAmount(s, 'ylle', 30); SIM.setAmount(s, 'virke', 30); // också till kläderna och husen som byn hellre gör
  utanVildaFarger(s);
  return { s, f };
};
// de vilda färgväxterna nära byn är redan plockade: vejden på åkern är byns enda färg (annars väljs flaggans två färger bland alla
// färgerna, och vejden är kanske inte en av dem)
const utanVildaFarger = (s: SIM.State) => { for (const k of ['naver', 'bar', 'rolleka', 'mara', 'krapp'] as const) if (k in SIM.FYND) (SIM.takenOf(s) as Record<string, Float32Array>)[k]?.fill(1); };
SCENARIER.baner = {
  lang: true,
  text: 'Steg 15.5.12: banret är byns flagga som en sak, vävd av ylle vid vävstolen och satt på en stång, ägt av byn, med ett värde i projekten som växer med hotet och seden Fejd. En hotad by med vävstol, ylle och virke väver ett baner med spelets vanliga vikter, när den hinner, hellre än samma by i samma stund utan hotet, och en fridfull by väver det sällan',
  kor: () => {
    const h = banerBy(true), f = banerBy(false);
    const vh = SIM.projektVarde(h, 'baner'), vf = SIM.projektVarde(f, 'baner');
    // hotet och seden Fejd höjer värdet var för sig
    const bara = (hot: boolean) => { const s = SIM.cloneState(h); if (hot) s.seder.v.fejd = f.seder.v.fejd; else s.stridRapporter = []; return SIM.projektVarde(s, 'baner'); };
    const vHot = bara(true), vFejd = bara(false);
    // den hotade byn har hela tiden ylle och virke till ett baner och till det den hellre gör: provet gäller vad en hotad by med vävstol och
    // ylle väljer, inte om materialet räcker
    const material = (s: SIM.State) => { SIM.setAmount(s, 'ylle', Math.max(SIM.amountOf(s, 'ylle'), 6)); SIM.setAmount(s, 'virke', Math.max(SIM.amountOf(s, 'virke'), 10)); };
    // hotet är kvar: striderna flyttas med klockan, och lekarna och brottningarna tränger inte ut dem ur listan, som har en gräns
    const halla = (s: SIM.State) => { material(s); s.stridRapporter = (s.stridRapporter ?? []).filter(r => !r.lek); for (const r of s.stridRapporter) r.t = Math.max(r.t, s.now - SIM.HOUR); };
    // en gång i timmen: hur mycket byn kan göra då som är värt mer än banret, och samma sak i samma stund om hotet inte fanns (Fejd är kvar).
    // Byn sparas och frågas först när den har gått klart, så att frågorna inte ändrar vad den gör
    const fore = (s: SIM.State) => { const v = SIM.projektVarde(s, 'baner'), vux = SIM.living(s).filter(p => !p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen); return SIM.PROJEKT_LIST.filter(k => SIM.projektVarde(s, k) > v && vux.some(p => SIM.PROJEKT[k].kan(s, p, { kyla: false, gras: 0 }))).length; };
    const stunder: SIM.State[] = [];
    const spara = () => { if (stunder.length < 48 && h.now - (stunder.at(-1)?.now ?? 0) >= SIM.HOUR && !SIM.banerOf(h).length) stunder.push(SIM.cloneState(h)); };
    // den fridfulla byn förblir fridfull: inget slagsmål efter ett gräl under provet, men brottningen och leken får vara kvar,
    // eftersom de inget hot är (hotNu)
    let lekar = 0;
    const fred = (s: SIM.State) => { if (s.stridRapporter?.length) { s.stridRapporter = s.stridRapporter.filter(r => r.lek); lekar = s.stridRapporter.length; } };
    // den hotade byn väger banret mot allt annat och får vänta tills den hinner (steg 16.3.552): den går tills banret är vävt, och de tio
    // dygnen (tio år i spelet) är bara provets slut, om det aldrig vävs. Hur snart det kommer mäts i fasens Balans
    const tim = korTills(h, () => SIM.banerOf(h).length > 0, 240 * 3600, () => { halla(h); spara(); }) / 3600;
    const matt = stunder.length, medHot = stunder.reduce((n, s) => n + fore(SIM.cloneState(s)), 0) / matt;
    const utanHot = stunder.reduce((n, s) => { const u = SIM.cloneState(s); u.stridRapporter = []; u.vargar = []; delete u.rovare; delete u.bjornJakt; return n + fore(u); }, 0) / matt;
    kor(f, 72, fred);
    const bh = SIM.banerOf(h), bf = SIM.banerOf(f), b = bh[0];
    const r = SIM.RECEPT.baner, d = SIM.SAKER.baner!;
    const ls = SIM.stationerOf(h).find(t => t.k === 'hogsate' || t.k === 'vapenstall');
    return [
      [`receptet: ylle och en stång av virke vid vävstolen (${Object.entries(r.av ?? {}).map(([k, n]) => `${n} ${k}`).join(', ')}, ${r.min} minuter)`, !!r.av?.ylle && !!r.av?.virke && r.min <= 5 && SIM.stationDef('vavstol')!.bara!.includes('baner') && !!d.redskap],
      [`värdet i projekten växer med hotet och Fejd (${vh.toFixed(3)} mot ${vf.toFixed(3)}), och med vart och ett av dem (${vHot.toFixed(3)} och ${vFejd.toFixed(3)})`, vh > 3 * vf && vHot > 3 * vf && vFejd > 3 * vf],
      [`den hotade byn vävde ett baner (${bh.length}, efter ${tim.toFixed(1)} timmar)`, bh.length >= 1],
      [`hotet gör att byn hellre väver banret: i snitt är ${medHot.toFixed(1)} saker byn kan göra värda mer än banret, mot ${utanHot.toFixed(1)} i samma stund utan hotet (${matt} timmar)`, matt > 0 && medHot < utanHot],
      [`den fridfulla byn vävde inget (${bf.length}), fast den brottades (${lekar} lekar och brottningar)`, bf.length === 0],
      [`banret ägs av byn och bär flaggan (${b?.flagga ? SIM.flaggText(b.flagga) : 'ingen'}), som blir byns`, !!b && b.agare === SIM.BYN && !!b.flagga && SIM.flaggNyckel(SIM.byFlagga(h)) === SIM.flaggNyckel(b.flagga)],
      [`banret hänger vid högsätet i långhuset eller vapenstället i hirdhuset när de finns (${ls ? (SIM.stationerOf(h).find(t => t.id === b?.vid)?.k ?? `vid ${b?.vid}`) : 'inget av dem'})`, !ls || ['hogsate', 'vapenstall'].includes(SIM.stationerOf(h).find(t => t.id === b?.vid)?.k ?? '')],
      ['högsätet och vapenstället har plats för banret', !!SIM.stationDef('hogsate')!.vid?.baner && !!SIM.stationDef('vapenstall')!.vid?.baner],
    ];
  },
};

SCENARIER.banerbyte = {
  text: 'Steg 15.5.14: ett baner som tas i strid blir en trofé hos vinnarna, som ger en stolt tanke hos den som ser det, och en skam hos förlorarna, med en rad i krönikan, ett rykte i världens krönika och en sämre relation till byn som tog det. Byn som förlorat sitt baner vill väva ett nytt. Ett baner med färgbad kvar som rövas och tas tillbaka behåller färgerna som återstår (steg 16.3.41)',
  kor: () => {
    const s = SIM.cloneState(testBy(10)), vl = s.varld!;
    s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.flagga; delete s.banerForlust;
    const rad = (vl.rader ?? []).find(r => r.nr !== vl.huvud && SIM.lever(vl, r))!;
    // byns eget baner
    const eget = SIM.newTing(s, 'baner', 1, SIM.BYN); eget.flagga = SIM.flaggaNu(s); s.flagga = eget.flagga;
    const v0 = SIM.projektVarde(s, 'baner'), rel0 = SIM.relation(vl, vl.huvud!, rad.nr) ?? 0, bk0 = (s.hist?.kronika ?? []).length;
    // rövarna från grannbyn tar det (taEn i rovare.ts)
    s.ting = s.ting!.filter(t => t !== eget);
    SIM.ROVAT.baner(s, { ur: rad.nr } as SIM.Rovarflock, eget, { id: -999 } as SIM.Person);
    const skam = SIM.living(s).filter(p => !p.gast && p.thoughts.some(t => t.k === 'banerSkam')).length;
    const rel1 = SIM.relation(vl, vl.huvud!, rad.nr) ?? 0, v1 = SIM.projektVarde(s, 'baner');
    const rykte = (vl.kronika ?? []).find(h => h.k === 'baner' && h.by === rad.nr && h.mot === vl.huvud);
    const krona = (s.hist?.kronika ?? []).slice(bk0).some(k => k[2] === 'k_banerTaget');
    // steg 16.3.41: ett baner med två färgbad kvar rövas och tas tillbaka, och färgerna som återstår följer med
    const sf = SIM.cloneState(testBy(10));
    sf.ting = (sf.ting ?? []).filter(t => t.k !== 'baner'); delete sf.banerForlust;
    const ofargat = SIM.newTing(sf, 'baner', 1, SIM.BYN); ofargat.flagga = SIM.flaggaNu(sf); ofargat.fargMal = ['blatt', 'rott'];
    sf.ting = sf.ting!.filter(t => t !== ofargat);
    SIM.ROVAT.baner(sf, { ur: rad.nr } as SIM.Rovarflock, ofargat, { id: -999 } as SIM.Person);
    const hosRovaren = (sf.gastTing ?? []).find(t => t.k === 'baner' && t.hos === -999);
    if (hosRovaren) SIM.ATERTAGET.baner(sf, hosRovaren, { id: -999 } as SIM.Person);
    const tillbaka = (sf.ting ?? []).find(t => t.k === 'baner' && t.agare === SIM.BYN && t.trofe === undefined);
    // byn tar ett baner från grannbyn: en trofé med deras flagga, som byn äger
    const relT0 = SIM.relation(vl, rad.nr, vl.huvud!) ?? 0;
    const tr = SIM.banerTrofe(s, rad.nr);
    const relT1 = SIM.relation(vl, rad.nr, vl.huvud!) ?? 0;
    const deras = SIM.flaggNyckel(SIM.radFlagga(vl, rad));
    // trofén räknas inte som byns eget: byn vill fortfarande ha ett eget
    const brist = SIM.PROJEKT.baner.brist(s);
    // den som är vaken i rummet där trofén hänger blir stolt
    const p = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    let rum = SIM.roomAt(s, Math.floor(p.x), Math.floor(p.y));
    if (!rum) { const h = (s.hus ?? []).find(x => x.klar); if (h) for (let y = h.y; y < h.y + h.h && !rum; y++) for (let x = h.x; x < h.x + h.w && !rum; x++) if (SIM.roomAt(s, x, y)) { rum = SIM.roomAt(s, x, y); p.x = x + 0.5; p.y = y + 0.5; } }
    p.task = undefined; p.thoughts = p.thoughts.filter(t => t.k !== 'banerStolt');
    Object.assign(tr, { x: Math.floor(p.x), y: Math.floor(p.y) });
    SIM.banerTimme(s);
    const stolt = p.thoughts.find(t => t.k === 'banerStolt');
    return [
      [`skammen: alla i byn skäms (${skam} av ${SIM.living(s).filter(q => !q.gast).length})`, skam === SIM.living(s).filter(q => !q.gast).length && skam > 0],
      [`en rad i byns krönika och ett rykte i världens krönika (${rykte ? SIM.varldHandelseText(vl, rykte) : 'inget'})`, krona && !!rykte],
      [`byns syn på dem som tog det sjunker (${rel0} till ${rel1})`, rel1 < rel0],
      [`byn vill väva ett nytt: värdet i projekten växer (${v0.toFixed(3)} till ${v1.toFixed(3)})`, v1 > v0],
      [`banret som rövats och tagits tillbaka har färgerna kvar att bada (hos rövaren ${hosRovaren?.fargMal?.join(', ') ?? 'inga'}, tillbaka ${tillbaka?.fargMal?.join(', ') ?? 'inga'})`, !!hosRovaren && tillbaka?.fargMal?.join(',') === 'blatt,rott' && tillbaka.hos === undefined],
      [`trofén bär deras flagga och ägs av byn (${tr.flagga ? SIM.flaggText(tr.flagga) : 'ingen'})`, tr.agare === SIM.BYN && tr.trofe === rad.nr && !!tr.flagga && SIM.flaggNyckel(tr.flagga) === deras],
      [`förlorarnas syn på byn sjunker (${relT0} till ${relT1})`, relT1 < relT0],
      [`trofén räknas inte som byns eget baner (bristen ${brist.toFixed(2)})`, brist > 0],
      [`den som ser trofén i rummet blir stolt (${stolt?.text ?? 'ingen tanke'})`, !!rum && !!stolt && stolt.v > 0],
    ];
  },
};

type K = SIM.Uppstallning['kampar'][number];
const mk = (id: number, sida: 0 | 1, vapen: SIM.Vapen, o: Partial<K> = {}, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 20, smidighet: 10, skicklighet: 10, ...st }, vapen, klader: [], fart: 1, x: sida ? 11 : 9, y: 7, ...o });
const stridar = (avsikt: SIM.Avsikt, k: K[], n: number, fro = 5) => Array.from({ length: n }, (_, i) => SIM.stridTillSlut(SIM.nyStrid({ avsikt, w: 20, h: 14, kampar: k }, i * 7919 + fro)));
SCENARIER.merkesman = {
  lang: true,
  text: 'Steg 15.5.13: att bära banret är en roll i striden, och banret ger mod 0,1 till dem på bärarens sida inom 8 rutor, i registret MODGIVARE. Faller bäraren sjunker sidans mod, och den som tar upp det ger modet tillbaka och får anseende. Tre mot tre 200 gånger: sidan med ett baner flyr mer sällan, och modet sjunker när bäraren faller. Banret faller på samma sätt när bäraren ger upp (steg 16.1.81)',
  kor: () => {
    const tre = (baner: boolean): K[] => [
      mk(1, 0, 'kniv', { y: 5, ...(baner ? { baner: 0 as const } : {}) }, { mod: 6 }), mk(2, 0, 'kniv', { y: 7 }, { mod: 6 }), mk(3, 0, 'kniv', { y: 9 }, { mod: 6 }),
      mk(4, 1, 'kniv', { y: 5 }, { mod: 8 }), mk(5, 1, 'kniv', { y: 7 }, { mod: 8 }), mk(6, 1, 'kniv', { y: 9 }, { mod: 8 }),
    ];
    const flyr = (sts: SIM.Strid[]) => sts.reduce((a, st) => a + st.logg.filter(r => (r.h === 'flykt' || r.h === 'ger' || r.h === 'avstar') && (r.a === 2 || r.a === 3)).length, 0);
    const med = stridar('skada', tre(true), 200), utan = stridar('skada', tre(false), 200);
    const upp = med.reduce((a, st) => a + st.logg.filter(r => r.h === 'banerUpp').length, 0), tas = med.reduce((a, st) => a + st.logg.filter(r => r.h === 'banerTas').length, 0), faller = med.reduce((a, st) => a + st.logg.filter(r => r.h === 'banerFaller').length, 0);
    const traffad = (sts: SIM.Strid[]) => sts.reduce((a, st) => a + st.logg.filter(r => r.sl && r.b === 1).length, 0) / Math.max(1, sts.reduce((a, st) => a + st.logg.filter(r => r.sl && (r.b === 2 || r.b === 3)).length, 0));
    // modet sjunker när bäraren faller: de andras mod direkt efter hens fall
    const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: tre(true) }, 3), st2 = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: tre(false) }, 3);
    for (const x of [st, st2]) { x.kampar.find(k => k.id === 1)!.blod = 0; SIM.stridSteg(x); }
    const sjunk = st2.kampar.find(k => k.id === 2)!.modNu - st.kampar.find(k => k.id === 2)!.modNu;
    // en vän står bredvid när bäraren faller och fienden är långt borta: hen tar upp banret och ger de andra modet tillbaka
    const nara = SIM.nyStrid({ avsikt: 'skada', w: 30, h: 14, kampar: [mk(1, 0, 'kniv', { x: 5, y: 7, baner: 0 }), mk(2, 0, 'kniv', { x: 5, y: 8 }), mk(3, 0, 'kniv', { x: 5, y: 10 }), mk(4, 1, 'kniv', { x: 28, y: 7 }), mk(5, 1, 'kniv', { x: 28, y: 9 })] }, 11);
    nara.kampar.find(k => k.id === 1)!.blod = 0; SIM.stridSteg(nara);
    const efterFall = nara.kampar.find(k => k.id === 3)!.modNu;
    for (let i = 0; i < 40 && !nara.logg.some(r => r.h === 'banerUpp'); i++) SIM.stridSteg(nara);
    const tog = nara.kampar.find(k => k.baner === 0), tillbaka = nara.kampar.find(k => k.id === 3)!.modNu - efterFall;
    // bäraren ger upp (steg 16.1.81): banret faller som när hen faller, modet sjunker lika mycket och kommer tillbaka när en vän tar upp det
    const gerStrid = (baner: boolean) => SIM.nyStrid({ avsikt: 'kuva', w: 30, h: 14, kampar: [mk(1, 0, 'kniv', { x: 5, y: 7, ...(baner ? { baner: 0 as const } : {}) }), mk(2, 0, 'kniv', { x: 5, y: 8 }), mk(3, 0, 'kniv', { x: 5, y: 10 }), mk(4, 1, 'kniv', { x: 28, y: 7 }), mk(5, 1, 'kniv', { x: 28, y: 9 })] }, 11);
    const gm = gerStrid(true), gu = gerStrid(false);
    for (const x of [gm, gu]) { x.kampar.find(k => k.id === 1)!.modNu = -1; SIM.stridSteg(x); }
    const fm = gerStrid(true), fu = gerStrid(false);
    for (const x of [fm, fu]) { x.kampar.find(k => k.id === 1)!.blod = 0; SIM.stridSteg(x); }
    const fallSjunk = fu.kampar.find(k => k.id === 3)!.modNu - fm.kampar.find(k => k.id === 3)!.modNu;
    const gav = gm.kampar.find(k => k.id === 1)!.lage === 'ger', gerFaller = gm.logg.some(r => r.h === 'banerFaller' && r.a === 1);
    const gerSjunk = gu.kampar.find(k => k.id === 3)!.modNu - gm.kampar.find(k => k.id === 3)!.modNu, gerEfter = gm.kampar.find(k => k.id === 3)!.modNu;
    for (let i = 0; i < 40 && !gm.logg.some(r => r.h === 'banerUpp'); i++) SIM.stridSteg(gm);
    const gerTog = gm.kampar.find(k => k.baner === 0 && k.id !== 1), gerTillbaka = gm.kampar.find(k => k.id === 3)!.modNu - gerEfter;
    // på kartan: den bybo som är bäst att bära banret och står nära tar det med sig, och har det i handen i striden
    const s = SIM.cloneState(testBy(10));
    s.ting = (s.ting ?? []).filter(t => t.k !== 'baner');
    const vuxna = SIM.living(s).filter(p => !p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    const b = SIM.newTing(s, 'baner', 1, SIM.BYN); b.flagga = SIM.flaggaNu(s); b.x = vuxna[0].x; b.y = vuxna[0].y;
    for (const p of vuxna) { p.x = b.x; p.y = b.y; }
    for (const f of SIM.STRIDSTART) f(s, 'skada', [vuxna, []], { typ: 'rovare', egen: true, flock: 0 } as SIM.Efter);
    const bast = [...vuxna].sort((x, y) => SIM.merkesVarde(s, y) - SIM.merkesVarde(s, x) || x.id - y.id)[0];
    const bar = vuxna.find(p => p.id === b.hos), kb = bar && SIM.personKampe(s, bar, 1, 0, bar.x, bar.y);
    // på kartan ger bäraren upp: tinget ligger på marken och bärs vidare av den som tog upp det (stridens rader genom STRIDLOGG)
    const kart = SIM.cloneState(s), kb2 = SIM.banerOf(kart).find(t => t.id === b.id)!, kv = SIM.living(kart).filter(p => vuxna.some(q => q.id === p.id));
    const g = { id: 1, st: { ...gm, kampar: gm.kampar.map(k => ({ ...k, pid: k.id <= 3 ? kv[k.id - 1]?.id : undefined })) }, orsak: 'slagsmal', t0: kart.now, rest: 0 } as unknown as SIM.KartStrid;
    kb2.hos = kv[0]?.id;
    let pamark = false;
    for (const r of gm.logg) if (r.h === 'banerFaller' || r.h === 'banerUpp') { SIM.STRIDLOGG[r.h]!(kart, g, r); if (r.h === 'banerFaller') pamark = kb2.hos === undefined && kb2.x !== undefined; }
    const kartTog = gerTog && kv[gerTog.id - 1];
    // ett gäng från en by i världen har sin bys baner med sig
    const vl = s.varld!, rad = (vl.rader ?? []).find(r => r.nr !== vl.huvud && SIM.lever(vl, r))!;
    SIM.rovarnaKommer(s, 3, true, undefined, undefined, rad);
    const rov = SIM.rovarna(s, s.rovareFler?.length ? s.rovareFler[s.rovareFler.length - 1] : s.rovare!), gb = (s.gastTing ?? []).find(t => t.k === 'baner');
    const rb = gb && rov.find(r => r.id === gb.agare), krb = rb && SIM.personKampe(s, rb, 9, 1, rb.x ?? 0, rb.y ?? 0);
    return [
      [`registret har banret (${Object.keys(SIM.MODGIVARE).join(', ')})`, !!SIM.MODGIVARE.baner && SIM.MODTAL.baner === 0.1 && SIM.MODTAL.banerRack === 8],
      [`sidan med ett baner flyr och ger upp mer sällan (${flyr(med)} mot ${flyr(utan)} gånger på 200 strider)`, flyr(med) < flyr(utan)],
      [`modet sjunker när bäraren faller (${sjunk.toFixed(2)} lägre)`, sjunk > 0.1],
      [`banret föll ${faller} gånger på 200 strider och togs upp ${upp + tas} gånger (${upp} av en vän)`, faller > 0 && upp + tas > 0],
      [`en vän bredvid tar upp banret (${tog?.namn ?? 'ingen'}) och ger de andra modet tillbaka (${tillbaka.toFixed(2)})`, tog?.id === 2 && tillbaka >= SIM.MODTAL.banerFaller - 0.05],
      [`fienden går mot banret: bäraren träffas oftare än de andra (${traffad(med).toFixed(2)} mot ${traffad(utan).toFixed(2)} per träff på de två andra)`, traffad(med) > traffad(utan)],
      [`den bästa bybon nära banret tar det med sig (${bar?.name ?? 'ingen'}, bäst: ${bast.name})`, !!bar && bar.id === bast.id],
      [`bäraren som ger upp tappar banret (${gav ? 'gav upp' : 'gav inte upp'}): raden banerFaller finns och modet sjunker lika mycket som när hen faller (${gerSjunk.toFixed(2)} och ${fallSjunk.toFixed(2)})`, gav && gerFaller && gerSjunk > 0.05 && Math.abs(gerSjunk - fallSjunk) < 0.01],
      [`en vän tar upp det (${gerTog?.namn ?? 'ingen'}) och modet kommer tillbaka (${gerTillbaka.toFixed(2)})`, !!gerTog && gerTillbaka >= gerSjunk - 0.01],
      [`på kartan ligger tinget på marken och bärs vidare av den som tog det (${kartTog?.name ?? 'ingen'})`, pamark && !!kartTog && kb2.hos === kartTog.id],
      [`bäraren har banret i handen och ingen sköld (baner ${kb?.baner}, sköld ${kb?.skold ?? 'ingen'})`, kb?.baner === 0 && !kb.skold],
      [`gänget från ${rad.namn} har sin bys baner med sig (${gb?.flagga ? SIM.flaggText(gb.flagga) : 'inget'}), och den som bär det är merkesman`, !!gb && SIM.flaggNyckel(gb.flagga!) === SIM.flaggNyckel(SIM.radFlagga(vl, rad)) && krb?.baner === 1],
    ];
  },
};

SCENARIER.banerkarta = {
  text: 'Steg 16.1.79: gängets baner kan tas som byte i striden på kartan. Bäraren har det i handen från början; faller hen ligger det på marken och följer inte hens andra ting. En bybo som tar upp det ger byn en trofé med gängets flagga, och ett baner som ligger kvar när byn vunnit blir också en trofé. Inget ofärgat baner blir kvar som byns',
  kor: () => {
    // en kartstrid mot ett gäng från en by i världen: bäraren (kämpe 1) faller, och en bybo (kämpe 2) står där
    const kortning = (plocka: boolean) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!;
      s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.banerForlust;
      const rad = (vl.rader ?? []).find(r => r.nr !== vl.huvud && SIM.lever(vl, r))!;
      SIM.rovarnaKommer(s, 3, true, undefined, undefined, rad);
      const f = s.rovareFler?.length ? s.rovareFler[s.rovareFler.length - 1] : s.rovare!, rov = SIM.rovarna(s, f);
      const gb = (s.gastTing ?? []).find(t => t.k === 'baner'), bar = gb && rov.find(r => r.id === gb.hos);
      const p = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      const vapen0 = bar && SIM.gastVapen(s, bar);
      if (bar) SIM.gastVapenSatt(s, bar, 'kniv'); // vapnet byts: banret är kvar i handen
      const kvar = !!gb && (s.gastTing ?? []).includes(gb) && gb.hos === bar?.id;
      const x = p.x, y = p.y;
      const st = SIM.nyStrid({ avsikt: 'skada', w: 20, h: 14, kampar: [mk(1, 1, 'kniv', { x, y, baner: 1, pid: bar?.id } as Partial<K>), mk(2, 0, 'kniv', { x, y, pid: p.id } as Partial<K>)] }, 3);
      const g = { id: 1, st, orsak: 'rovare', t0: s.now, rest: 0, efter: { typ: 'rovare', flock: f.id } } as unknown as SIM.KartStrid;
      SIM.STRIDLOGG.banerFaller!(s, g, { h: 'banerFaller', a: 1 } as never);
      if (bar) SIM.gastTingBort(s, bar, true); // bäraren dör: det hen bar löst ligger på rutan
      if (plocka) SIM.STRIDLOGG.banerTas!(s, g, { h: 'banerTas', a: 2 } as never);
      else { st.slut = { vinnare: 0 } as never; for (const fn of SIM.STRIDSLUT) fn(s, g); }
      const tr = SIM.troferOf(s)[0], ofargad = SIM.banerOf(s).some(t => t.agare === SIM.BYN && !t.flagga);
      return { rad, gb, bar, vapen0, kvar, tr, ofargad, vl, p };
    };
    const a = kortning(true), b = kortning(false);
    const flagga = (r: typeof a) => !!r.tr?.flagga && SIM.flaggNyckel(r.tr.flagga) === SIM.flaggNyckel(SIM.radFlagga(r.vl, r.rad));
    // en by sparad medan ett baner låg på en plats med decimaler: den laddas med banret på rutan, och de andra tingen ligger kvar
    const g0 = SIM.cloneState(testBy(10)), gt = SIM.newTing(g0, 'baner', 1, SIM.BYN), gm = SIM.bynsMitt(g0); gt.x = gm.x + 3.63; gt.y = gm.y + 4.41; g0.v = 104;
    (g0.gastTing ??= []).push({ id: -99, k: 'baner', c: 1, agare: SIM.BYN, x: gm.x + 5.2, y: gm.y + 1.7 } as SIM.Ting); // och gängets, som blir byns om byn vinner
    const g1 = SIM.cloneState(g0), gb1 = g1.ting!.find(t => t.id === gt.id)!, gg1 = g1.gastTing!.find(t => t.id === -99)!, andraKvar = g1.ting!.every((t, i) => t.id === gt.id || t.x === g0.ting![i]!.x && t.y === g0.ting![i]!.y);
    return [
      [`gängets bärare har banret i handen från början (${a.bar?.name ?? 'ingen'}), och det är inget vapen (${a.vapen0 ?? 'inget'})`, !!a.bar && a.vapen0 !== 'baner'],
      ['banret är kvar i handen när vapnet byts', a.kvar],
      [`en bybo tar upp det: byn har en trofé med gängets flagga från ${a.rad.namn} (${a.tr?.flagga ? SIM.flaggText(a.tr.flagga) : 'ingen'})`, !!a.tr && a.tr.trofe === a.rad.nr && flagga(a) && a.tr.hos === a.p.id],
      [`ett baner som ligger kvar när byn vunnit blir en trofé (${b.tr?.flagga ? SIM.flaggText(b.tr.flagga) : 'ingen'})`, !!b.tr && b.tr.trofe === b.rad.nr && flagga(b)],
      ['inget ofärgat baner blir kvar som byns', !a.ofargad && !b.ofargad],
      [`det ligger på en hel ruta (${b.tr?.x}, ${b.tr?.y})`, Number.isInteger(b.tr?.x) && Number.isInteger(b.tr?.y)],
      [`i en by som sparats med ett baner på (${gt.x.toFixed(2)}, ${gt.y.toFixed(2)}) ligger det på rutan (${gb1.x}, ${gb1.y}) när byn laddas, och gängets baner också (${gg1.x}, ${gg1.y})`, gb1.x === gm.x + 3 && gb1.y === gm.y + 4 && gg1.x === gm.x + 5 && gg1.y === gm.y + 1 && andraKvar],
    ];
  },
};

SCENARIER.banertillbaka = {
  text: 'Steg 16.1.80: byn kan ta tillbaka sitt eget baner från rövarna som tog det. Rövaren behåller banret med flaggan i handen, och fäller en bybo hen innan gänget är borta hänger byns baner med samma flagga igen, förlusten är glömd och det räknas som taget tillbaka. Kommer gänget undan är banret borta och byn vill väva ett nytt',
  kor: () => {
    const kortning = (falls: boolean) => {
      const s = SIM.cloneState(testBy(10)), vl = s.varld!;
      s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.flagga; delete s.banerForlust; if (s.stat) delete s.stat.banerTillbaka;
      const rad = (vl.rader ?? []).find(r => r.nr !== vl.huvud && SIM.lever(vl, r))!;
      const eget = SIM.newTing(s, 'baner', 1, SIM.BYN); eget.flagga = SIM.flaggaNu(s); s.flagga = eget.flagga;
      const nyckel = SIM.flaggNyckel(eget.flagga);
      SIM.rovarnaKommer(s, 3, true, undefined, undefined, rad);
      const f = s.rovareFler?.length ? s.rovareFler[s.rovareFler.length - 1] : s.rovare!, r = SIM.rovarna(s, f)[0]!;
      const p = SIM.living(s).find(q => !q.gast && SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      SIM.rovarTarTing(s, f, r, eget);
      const hos = (s.gastTing ?? []).find(t => t.k === 'baner' && t.hos === r.id && t.trofe === undefined), iBar = r.gast?.bar?.baner ?? 0;
      const v0 = SIM.projektVarde(s, 'baner');
      if (falls) SIM.gastKrok.dod!(s, r, p); else SIM.gastGar(s, r.id);
      const ater = SIM.banerOf(s).find(t => t.trofe === undefined && t.flagga && SIM.flaggNyckel(t.flagga) === nyckel);
      return { s, hos, iBar, ater, nyckel, v0 };
    };
    const a = kortning(true), b = kortning(false);
    return [
      [`rövaren har byns baner i handen med flaggan, och det räknas inte i det hen bär (${a.iBar})`, !!a.hos && a.hos.flagga !== undefined && SIM.flaggNyckel(a.hos.flagga) === a.nyckel && a.iBar === 0],
      ['en bybo fäller rövaren: byns baner med samma flagga hänger igen', !!a.ater && !(a.s.gastTing ?? []).some(t => t.k === 'baner' && t.trofe === undefined)],
      [`förlusten är glömd och banret räknas som taget tillbaka (${a.s.stat?.banerTillbaka ?? 0})`, a.s.banerForlust === undefined && a.s.stat?.banerTillbaka === 1],
      ['kommer gänget undan är banret borta', !b.ater && !SIM.banerOf(b.s).length && !(b.s.gastTing ?? []).some(t => t.k === 'baner' && t.trofe === undefined)],
      [`och byn vill väva ett nytt (värdet ${b.v0.toFixed(3)}, förlusten finns kvar)`, !!b.s.banerForlust && SIM.PROJEKT.baner.brist(b.s) > 0],
    ];
  },
};

// p badar byns baner vid örtköket ort, ett bad i taget som valet säger, med vattnet ur säcken: färgerna i badens ordning
function badaBanret(s: SIM.State, p: SIM.Person, ort: SIM.Station, sack: SIM.Ting) {
  const bad: string[] = [];
  for (let i = 0; i < 4; i++) {
    sack.inne = { v: 'vatten', n: 3 } as typeof sack.inne;
    const v = SIM.fargVal(s, p);
    if (!v?.t.baner) break;
    p.x = SIM.vidStation(ort).x; p.y = SIM.vidStation(ort).y;
    SIM.fargaKlar(s, p, { act: 'farga', phase: 'do', tool: SIM.fargTool(v.bad, false, true), ref: v.t.id } as SIM.Task);
    bad.push(v.bad);
  }
  return bad;
}
SCENARIER.banerfarg = {
  text: 'Steg 16.1.83: banret har de färger byn faktiskt färgat det med. Det vävs ofärgat och färgas vid örtköket som mattan, ett bad per färg i flaggan med samma växter, kruka och tid som ett plagg. En by med måra och vejde får ett rött och blått baner och växterna går åt; samma by utan färgväxter har en ofärgad flagga fast den färgat förut',
  kor: () => {
    const by = (vaxter: boolean) => {
      const s = SIM.cloneState(testBy(10)); klockan(s, 10);
      const ort = SIM.stationerOf(s).find(t => t.k === 'ortkok' && SIM.isKlar(t)) ?? medBank(s, 'ortkok');
      s.ting = (s.ting ?? []).filter(t => t.k !== 'baner'); delete s.flagga;
      for (const k of ['naver', 'malm', 'bar', 'rolleka', 'mara', 'krapp', 'vejde']) SIM.setAmount(s, k, 0);
      (s.stat ??= {}).fargat_gult = 4; // byn har färgat gult förut
      if (vaxter) { SIM.setAmount(s, 'mara', 2); SIM.setAmount(s, 'vejde', 2); }
      const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
      p.tek = { ...p.tek, fargning: 1, ortkok: 1, kruka: 1 };
      const kruka = SIM.addTool(s, 'lerkruka_mellan', p); kruka.hos = undefined;
      const sack = SIM.addTool(s, 'vattensack', p); sack.hos = undefined;
      // banret vävs
      const b = SIM.newTing(s, 'baner', 1, SIM.BYN); SIM.GJORD.baner(s, p, b);
      const vavt = { ...b.flagga! }, mal = [...(b.fargMal ?? [])];
      // baden vid örtköket: det som valet säger, ett i taget
      const bad = badaBanret(s, p, ort, sack);
      return { s, b, vavt, mal, bad };
    };
    const a = by(true), u = by(false), fl = a.b.flagga!;
    const farger = [fl.f1, fl.f2].filter(Boolean).sort().join(' och ');
    return [
      [`banret vävs ofärgat och väntar på ${a.mal.join(' och ') || 'inga bad'}`, a.vavt.f1 === undefined && a.vavt.f2 === undefined && a.mal.length === 2],
      [`ett bad per färg vid örtköket (${a.bad.join(', ')}), och banret blir ${farger}`, a.bad.length === 2 && farger === 'blatt och rott' && !a.b.fargMal],
      [`växterna går åt (måra ${SIM.amountOf(a.s, 'mara')}, vejde ${SIM.amountOf(a.s, 'vejde')})`, SIM.amountOf(a.s, 'mara') === 0 && SIM.amountOf(a.s, 'vejde') === 0],
      ['byns flagga är banrets', SIM.flaggNyckel(SIM.byFlagga(a.s)) === SIM.flaggNyckel(fl)],
      [`utan färgväxter är flaggan ofärgad fast byn färgat gult förut (${SIM.flaggText(u.b.flagga!)})`, u.b.flagga!.f1 === undefined && u.b.flagga!.f2 === undefined && !u.b.fargMal && !u.bad.length],
    ];
  },
};
SCENARIER.banerfarger = {
  lang: true,
  text: 'Steg 16.3.420: banret väntar bara på flaggans egna färger. En hotad by som kan få fyra färger (vejde på åkern, vild färgväxt till de andra) väljer två av dem ur sitt frö. Banret vävs inte när bara växterna till de två andra finns, eller bara den ena av de valda, men när växterna till de två valda finns. Färgerna väljs när vävningen börjar, så ett nytt växtslag under vävningen byter dem inte, och efter baden har banret de valda färgerna',
  kor: () => {
    const VAXT: Record<string, [string, number]> = { gult: ['rolleka', 2], rott: ['mara', 2], blatt: ['vejde', 2], lila: ['bar', 4] };
    const { s, f } = vejdeBy(), vaxter = Object.values(VAXT).map(v => v[0]);
    const vilda = (t: SIM.State) => { // rölleka, måra och bär växer nära byn; nävern är plockad
      for (const k of ['rolleka', 'mara', 'bar'] as const) (SIM.takenOf(t) as Record<string, Float32Array>)[k]?.fill(0);
      if ('naver' in SIM.FYND) (SIM.takenOf(t) as Record<string, Float32Array>).naver?.fill(1);
    };
    // en kopia ett slag senare i timmen, där bara växterna i har finns i förrådet (krapp, näver och malm finns inte)
    const med = (har: string[], fro = s.seed) => {
      const t = SIM.cloneState(s); t.seed = fro; vilda(t);
      for (const k of vaxter) SIM.setAmount(t, k, 0);
      for (const g of har) SIM.setAmount(t, VAXT[g][0], VAXT[g][1]);
      return t;
    };
    const kan = (t: SIM.State) => SIM.living(t).some(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen && SIM.PROJEKT.baner.kan(t, p, { kyla: false, gras: 0 }));
    const tomt = med([]), fyra = SIM.flaggFarger(tomt), valda = SIM.flaggVal(tomt), andra = fyra.filter(x => !valda.includes(x)), beh = SIM.flaggVaxter(tomt);
    const vantat = Object.fromEntries(valda.map(x => VAXT[x] ?? [x, 0]));
    // valet följer fröet och är detsamma som i flaggan
    // ett nytt frö är en ny karta under samma by: de frön där lagret hamnar i vatten eller berg, så att ingen når växterna, hoppas över
    const par = new Set<string>(); let samma = 0;
    for (let i = 0, n = 0; n < 20 && i < 60; i++) { const t = med(Object.keys(VAXT), s.seed + i * 7919); if (SIM.amountOf(t, 'vejde') < VAXT.blatt![1]) continue; n++; const v = SIM.flaggVal(t), fl = SIM.flaggaNu(t); par.add([...v].sort().join('+')); if (fl.f1 === v[0] && fl.f2 === v[1] && v.length === Math.min(2, SIM.flaggFarger(t).length)) samma++; }
    // byn väver banret själv när växterna till de två valda finns. De andra växterna finns inte i förrådet förrän vävningen
    // börjat; då kommer näver och malm (två nya färger), och de valda växterna ligger kvar. borjan = färgerna byn valde när vävningen
    // började, och fore = det val den hade slaget innan: täljer någon näver till något annat medan byn väntar kan brunt vara en av dem
    const h = med(valda); let halv: SIM.Ting | undefined, borjan: SIM.FargId[] = [], fore: SIM.FargId[] = [], omval: string[] = [], hel = false;
    // banret får en stor vikt, så att byn väver det så snart den kan: annars går ett fyrtiotal projekt före, och när det blir av är en slump
    // (att hotet får byn att väva prövas i baner, och hur snart det blir mäts i fasens Balans)
    const B = SIM.PROJEKT.baner!, vikt = B.vikt; B.vikt = 50;
    const tim = korTills(h, () => SIM.banerOf(h).length > 0, 72 * 3600, () => {
      for (const r of h.stridRapporter ?? []) r.t = Math.max(r.t, h.now - SIM.HOUR); // hotet är kvar, som i baner
      const nu = SIM.tingOf(h).find(t => t.halv?.gor === 'baner');
      for (const x of valda) SIM.setAmount(h, VAXT[x][0], VAXT[x][1]);
      if (nu) { if (!halv) borjan = [...nu.fargMal ?? []]; if (!halv) hel = andra.every(x => SIM.amountOf(h, VAXT[x][0]) < VAXT[x][1]); halv = nu; SIM.setAmount(h, 'naver', 2); SIM.setAmount(h, 'malm', 1); for (const x of andra) SIM.setAmount(h, VAXT[x][0], VAXT[x][1]); omval = SIM.flaggVal(h); }
      else { vilda(h); for (const x of andra) SIM.setAmount(h, VAXT[x][0], 0); if (!halv) fore = SIM.flaggVal(h); }
    }) / 3600;
    B.vikt = vikt;
    const b = SIM.banerOf(h)[0], mal = [...(b?.fargMal ?? [])];
    // baden
    const p = SIM.living(h).find(q => q.tek?.fargning)!; p.tek = { ...p.tek, ortkok: 1, kruka: 1 }; delete p.smak; // utan avsmak för någon färg
    for (const q of SIM.living(h)) q.task = undefined; // örtköket är ledigt
    const ort = SIM.stationerOf(h).find(t => t.k === 'ortkok' && SIM.isKlar(t)) ?? medBank(h, 'ortkok');
    const kruka = SIM.addTool(h, 'lerkruka_mellan', p); kruka.hos = undefined;
    const sack = SIM.addTool(h, 'vattensack', p); sack.hos = undefined;
    // inget ligger eller står i vägen framför örtköket
    for (const q of SIM.framfor(ort)) {
      h.stackar = (h.stackar ?? []).filter(x => x.x !== q.x || x.y !== q.y);
      for (const x of SIM.tingOf(h)) if (x.x === q.x && x.y === q.y) { x.x = p.x; x.y = p.y; }
    }
    // växterna till baden är byns egna: en bybo kan ha skördat vejde på sitt fält medan banret vävdes, och den får ingen annan ta
    const tillBad: Record<string, number> = {};
    for (const x of borjan) for (const [k, n] of Object.entries((SIM.FARGER[x] as { av: Record<string, number>[] }).av[0]!)) tillBad[k] = (tillBad[k] ?? 0) + n;
    for (const [k, n] of Object.entries(tillBad)) { SIM.setAmount(h, k, 0); SIM.setAmount(h, k, n); }
    const bad = b ? badaBanret(h, p, ort, sack) : [];
    const lika = (x: readonly (string | undefined)[], y: readonly string[]) => x.length === y.length && y.every((q, i) => x[i] === q);
    return [
      [`byn kan få fyra färger (${fyra.join(', ')}) och flaggan har två av dem (${valda.join(', ')})`, !!f && lika([...fyra].sort(), ['blatt', 'gult', 'lila', 'rott']) && valda.length === 2],
      [`banret behöver bara de två färgernas växter (${Object.entries(beh).map(([k, n]) => `${n} ${k}`).join(', ')})`, Object.keys(beh).length === 2 && Object.entries(vantat).every(([k, n]) => beh[k] === n)],
      [`tjugo frön väljer olika par (${par.size}), och flaggan har de valda färgerna (${samma} av 20)`, par.size >= 3 && samma === 20],
      ['banret väntar när inga växter finns, när bara de andra två färgernas finns och när bara en av de valda finns', !kan(tomt) && !kan(med(andra)) && valda.every(x => !kan(med([x])))],
      ['och kan vävas när de två valda färgernas växter finns, utan de andras', kan(med(valda))],
      [`byn väver banret efter ${tim.toFixed(1)} timmar, och de andras växter fanns inte när det började`, !!b && !!halv && hel],
      [`banret väntar på bad i ${mal.join(' och ') || 'inga färger'}, fast ett nytt val under vävningen hade gett ${omval.join(' och ') || 'inga'}`, borjan.length === 2 && lika(borjan, fore) && lika(mal, borjan)],
      [`efter baden (${bad.join(', ')}) har banret de valda färgerna: ${b?.flagga ? SIM.flaggText(b.flagga) : 'inget baner'}`, borjan.length === 2 && lika(bad, borjan) && lika([b?.flagga?.f1, b?.flagga?.f2], borjan) && !b?.fargMal],
    ];
  },
};
