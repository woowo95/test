// Scenarier för fas 15, grupp 43: ämbetena och påbuden (system 15.4).
import * as SIM from '../../sim';
import type { Person, State } from '../../sim';
import { SCENARIER, klockan, setMat, tandEld, testBy } from './hjalp';

// en by med en ledare och påbud, och med seden Allmogen – Envälde satt
export function styrdBy(rang = -0.5, dygn = 20, villkor?: (b: State) => boolean): { s: State; l: Person; vuxna: Person[] } {
  const s = SIM.cloneState(testBy(dygn, villkor));
  const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && !p.gast);
  const st = SIM.styreAv(s), l = SIM.ledareOf(s) ?? vuxna[0]!;
  st.ledare = l.id; st.sedan ??= s.now; st.pabud ??= {}; st.fragor = []; st.nedrostat = {};
  s.seder.v.rang = rang; s.seder.v.gemenskap = 0;
  return { s, l, vuxna };
}
const pabudLista = (s: State, p: Person) => SIM.TAS_UPP.find(r => r.id === 'pabud')!.lista(s, p);

SCENARIER.pabudverkan = {
  text: 'Steg 15.4.1: varje påbud har fältet verkan, och när påbudet sätts högt och lågt i två kopior av samma by ändras talet i verkan åt rätt håll',
  kor: () => {
    const { s } = styrdBy(0.6);
    const ut: [string, boolean][] = [];
    const utan = SIM.PABUD_LIST.filter(k => !SIM.PABUD[k].verkan);
    ut.push([`varje påbud har sin verkan (saknas: ${utan.join(', ') || 'inget'})`, utan.length === 0]);
    for (const k of SIM.PABUD_LIST) {
      const d = SIM.PABUD[k];
      if (!d.verkan) continue;
      const tal = (v: number) => { const b = SIM.cloneState(s); SIM.styreAv(b).pabud![k] = v; return d.verkan!.tal(b); };
      const hi = tal(1), lo = tal(SIM.pabudMin(d)), ratt = (d.verkan.hall ?? 1) * (hi - lo) > 0;
      ut.push([`${d.namn}: ${d.verkan.text} ${SIM.kortTal(lo)} lågt och ${SIM.kortTal(hi)} högt`, ratt]);
    }
    // värdet i ord säger redan talet för maten, veden och lagren (steg 16.1.35): förklaringen skriver inte verkan en gång till
    const iv = SIM.PABUD_LIST.filter(k => SIM.PABUD[k].verkan?.ivardet);
    ut.push([`maten, veden och varje lager har ivardet (${iv.length} påbud)`, !!SIM.PABUD.matlager.verkan?.ivardet && !!SIM.PABUD.vedlager.verkan?.ivardet && SIM.PABUD_LIST.filter(k => k.startsWith('lager_')).every(k => SIM.PABUD[k].verkan?.ivardet) && iv.every(k => k === 'matlager' || k === 'vedlager' || k.startsWith('lager_'))]);
    // lägena: stegen om 0,25 och namnen på delarna av skalan
    const u = SIM.PABUD.utfarder;
    ut.push([`steget närmast 0,3 är 0,25 och närmast −0,9 är −1 (${SIM.pabudSteg(u, 0.3)}, ${SIM.pabudSteg(u, -0.9)})`, SIM.pabudSteg(u, 0.3) === 0.25 && SIM.pabudSteg(u, -0.9) === -1]);
    ut.push([`lägena för Utfärder: ${[-1, 0, 1].map(v => SIM.pabudLage(u, v)).join(', ')}`, SIM.pabudLage(u, -1) === 'Håll er hemma' && SIM.pabudLage(u, 0) === 'Ingen hållning' && SIM.pabudLage(u, 1) === 'Utfärder är viktiga']);
    return ut;
  },
};

SCENARIER.framlaggare = {
  text: 'Steg 15.4.1: det som raden i framläggarnas register säger läggs bara fram av ledaren och de namngivna ministrarna (Förråden av ledaren och förvaltaren), förslaget är steget närmast åsikten, och ett nedröstat steg kommer inte tillbaka nästa kväll',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.5);
    const st = SIM.styreAv(s), forv = vuxna.find(p => p !== l)!, annan = vuxna.find(p => p !== l && p !== forv)!;
    st.ministrar = { forvaltare: forv.id };
    // förvaltarens andra tal i Förråden gäller redan, så att bara maten skiljer
    for (const k of SIM.pabudFraga('forrad')!.tal) st.pabud![k] = SIM.pabudSteg(SIM.PABUD[k], SIM.pabudAsikt(s, forv, k));
    st.pabud!.matlager = 0;
    // förvaltaren vill ha större matlager, alla andra vill ha det som det är
    const d = SIM.PABUD.matlager, orig = d.asikt;
    d.asikt = (_b, p) => p.id === forv.id ? 0.6 : 0;
    try {
      const forslag = (p: Person) => pabudLista(s, p).filter(f => f.fr.d.k === 'forrad' && typeof f.fr.d.matlager === 'number');
      const fv = forslag(forv), an = (() => { d.asikt = () => 0.6; const x = forslag(annan); d.asikt = (_b, p) => p.id === forv.id ? 0.6 : 0; return x; })();
      // det andra som någon vill lägga fram tas inte upp i det här provet
      const andra = () => { for (const p of SIM.framlaggare(s)) for (const r of SIM.TAS_UPP) for (const f of r.lista(s, p)) if (f.fr.fram !== forv.id || f.fr.f !== 'pabud' || f.fr.d.k !== 'forrad') st.nedrostat![f.fr.f + ':' + JSON.stringify(f.fr.d)] = s.now + 99 * SIM.DAY; };
      andra();
      const steg = fv[0]?.fr.d.matlager;
      const kv1 = SIM.tasUppKvall(s), o1 = st.roster?.at(-1);
      const nej = !!o1 && o1.f === 'pabud' && !o1.gick;
      s.now += SIM.DAY; andra(); // också det som någon vill lägga fram nästa kväll (förvaltarens ransonering när maten minskat)
      const fore = st.roster?.length ?? 0, kv2 = SIM.tasUppKvall(s), igen = (st.roster?.length ?? 0) > fore && st.roster!.at(-1)!.namn === o1?.namn;
      // utan förvaltare får hen inte längre lägga fram Förråden
      delete st.ministrar.forvaltare;
      const utan = forslag(forv);
      return [
        [`förvaltaren lägger fram Förråden (${fv.length} förslag)`, fv.length === 1],
        [`förslaget är steget närmast åsikten 0,6: ${steg}`, steg === 0.5],
        [`prioriteten är stegets längd gånger allvaret 1 (${SIM.kortTal(fv[0]?.prio ?? 0)})`, Math.abs((fv[0]?.prio ?? 0) - 0.5) < 1e-9],
        [`den som inte är ledare eller förvaltare lägger inte fram Förråden (${an.length})`, an.length === 0],
        [`förslaget röstades ned första kvällen (${o1?.namn ?? '—'}: ${o1?.gick ? 'ja' : 'nej'})`, kv1 && nej],
        [`det nedröstade steget kommer inte tillbaka nästa kväll`, !igen && !kv2],
        [`utan förvaltare lägger hen inte fram Förråden (${utan.length})`, utan.length === 0],
        ['lagarna kan alla i styret lägga fram', SIM.farLaggaFram(s, annan, SIM.LAGAR.stoldforbud.fram)],
      ];
    } finally { d.asikt = orig; }
  },
};

SCENARIER.hersir = {
  text: 'Steg 15.4.2: krigshövdingen är nu hersir. Vid Fler planerar byn fler vapen (vapnens värde i projekten växer), med mer Vaktplikt vaktar fler, och efter ett rövaranfall lägger hersiren fram Vaktplikt men ledaren inte. Mönstring läggs inte fram förrän träningsdockan finns',
  kor: () => {
    const { s, l, vuxna } = styrdBy(0.2);
    const st = SIM.styreAv(s), h = vuxna.find(p => p !== l)!;
    st.ministrar = { krigshovding: h.id }; // en by från före hersiren: posten finns inte längre
    SIM.seOverMinistrar(s);
    const gammal = st.ministrar.krigshovding === undefined;
    st.ministrar.hersir = h.id;
    // Vapenandelen Fler mot Som byn vill
    const varde = (v: number) => { const b = SIM.cloneState(s); SIM.styreAv(b).pabud!.vapen = v; return SIM.PROJEKT_LIST.filter(k => SIM.PROJEKT[k].vapen).map(k => SIM.projektVarde(b, k)).reduce((a, x) => a + x, 0); };
    const vSom = varde(0), vFler = varde(0.5);
    // Vaktplikt
    const vakter = (v: number) => { const b = SIM.cloneState(s); SIM.styreAv(b).pabud!.vakt = v; return SIM.vaktHot(b); };
    // ett rövaranfall nyss: bristen är full, och bara hersiren lägger fram Vaktplikt och Vapenandelen
    s.rovarVila = s.now; st.pabud!.vakt = 0; st.pabud!.vapen = -0.5; // byn har Få vapen
    const brist = SIM.PABUD.vakt.brist!(s), bVapen = SIM.PABUD.vapen.brist!(s), aVapen = SIM.pabudAsikt(s, h, 'vapen');
    const tar = (p: Person, k: string) => pabudLista(s, p).filter(f => f.fr.d.k === k);
    const hv = tar(h, 'vakt'), lv = tar(l, 'vakt'), hVapen = tar(h, 'vapen'), lVapen = tar(l, 'vapen'), mon = tar(h, 'monstring');
    return [
      [`posten krigshövding finns inte längre, och MINISTRAR har hersiren (${Object.keys(SIM.MINISTRAR).join(', ')})`, gammal && !!SIM.MINISTRAR.hersir && !SIM.MINISTRAR.krigshovding],
      [`vapnens värde i projekten växer vid Fler (${SIM.kortTal(vSom)} mot ${SIM.kortTal(vFler)})`, vFler > vSom * 1.05],
      [`fler vaktar med mer Vaktplikt (${SIM.kortTal(vakter(-1))}, ${SIM.kortTal(vakter(0))}, ${SIM.kortTal(vakter(1))})`, vakter(1) > vakter(0) && vakter(0) > vakter(-1)],
      [`bristen för Vaktplikt är full strax efter ett anfall (${SIM.kortTal(brist)})`, brist > 0.9],
      [`hersiren lägger fram Vaktplikt (${hv.map(f => f.fr.d.vakt).join(', ') || 'inget'}) och ledaren inte (${lv.length})`, hv.length === 1 && (hv[0]!.fr.d.vakt as number) > 0 && lv.length === 0],
      [`bara hersiren lägger fram Vapenandelen (${hVapen.length} mot ${lVapen.length}; bristen ${SIM.kortTal(bVapen)}, hens åsikt ${SIM.kortTal(aVapen)})`, hVapen.length === 1 && lVapen.length === 0],
      [`Mönstring läggs inte fram utan träningsdocka (${mon.length})`, mon.length === 0],
    ];
  },
};

// maten i byn blir så att den räcker ungefär d dygn
function matDygn(s: State, d: number) {
  setMat(s, { torrkott: 100 });
  const f = SIM.foodDays(s);
  setMat(s, { torrkott: Math.max(1, Math.round(100 * d / Math.max(0.01, f))) });
}
// den vuxna med försiktigheten närmast noll (för en ren brist i åsikten)
const lagomForsiktig = (s: State, ppl: Person[]) => [...ppl].sort((a, b) => Math.abs(SIM.drarSed(s, a, 'forsiktighet')) - Math.abs(SIM.drarSed(s, b, 'forsiktighet')))[0]!;

SCENARIER.forvaltare = {
  text: 'Steg 15.4.3: med 1,5 dygns mat och istiden om 1 dygn lägger förvaltaren fram Ransonering och man äter senare (den hungriga äter ändå), när förrådet fyllts till 12 dygn läggs det fram att den hävs, och vid Handel stängd handlar färre, minst de plikttrogna. Den som lyder helt och äter vid sin gräns bryter inte mot påbudet, den som lyder lite gör det (steg 16.1.69)',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    const st = SIM.styreAv(s), f = lagomForsiktig(s, vuxna.filter(p => p !== l));
    st.ministrar = { forvaltare: f.id };
    s.now += (SIM.dygnTillIstid(s) - 1) * SIM.DAY; // istiden om ett dygn
    matDygn(s, 1.5);
    const fd = SIM.foodDays(s), brist = SIM.ransonBrist(s);
    const fram = pabudLista(s, f).filter(x => x.fr.d.k === 'ranson'), steg = fram[0]?.fr.d.ranson as number | undefined;
    // påbudet gäller: man äter senare, och den hungriga äter ändå
    st.pabud!.ranson = 1; st.lyder = SIM.byLyder(s);
    const q = vuxna.find(p => p !== l && SIM.lydnad(s, p) > 0.05)!;
    const g = SIM.ransonGrans(s, q), mellan = SIM.KROPP.hungrig * (1 + g) / 2; q.hunger = mellan; const vantar = g < 0.99 && !SIM.MAT.behover(s, q);
    q.hunger = SIM.KROPP.hungrig * 0.4; const hungrigAter = SIM.MAT.behover(s, q);
    const utan = SIM.cloneState(s); SIM.styreAv(utan).pabud!.ranson = 0; const uq = SIM.byId(utan, q.id)!; uq.hunger = mellan; const aterUtan = SIM.MAT.behover(utan, uq);
    // den som äter vid sin gräns (steg 16.1.69): den som lyder lite bryter mot påbudet, den som lyder helt gör det inte
    const brot = (x: SIM.State, p: SIM.Person) => { const n0 = x.stat?.pabud_brott ?? 0; p.hunger = SIM.KROPP.hungrig * SIM.ransonGrans(x, p) - 1e-6; SIM.atBrott(x, p, SIM.KROPP.hungrig); return (x.stat?.pabud_brott ?? 0) > n0; };
    const lite = vuxna.filter(p => p !== l).sort((a, b) => SIM.lydnad(s, a) - SIM.lydnad(s, b))[0]!, litenLyd = SIM.lydnad(s, lite), liteBrot = brot(SIM.cloneState(s), lite);
    const hs = SIM.cloneState(s), hq = SIM.byId(hs, q.id)!; SIM.styreAv(hs).lyder = 1 / SIM.duty(hs, hq); // q lyder helt
    const heltLyd = SIM.lydnad(hs, hq), heltBrot = brot(hs, hq);
    // förrådet fylls till 12 dygn: förvaltaren lägger fram att den hävs
    matDygn(s, 12);
    const hav = pabudLista(s, f).filter(x => x.fr.d.k === 'ranson'), havNamn = hav[0] ? SIM.FRAGOR.pabud.namn(s, hav[0].fr.d) : '';
    // Handel stängd: färre handlar, minst de plikttrogna
    st.pabud!.handel = -1;
    const ff = vuxna.map(p => ({ d: SIM.duty(s, p), f: SIM.pabudPoang(s, p, 'handla') })).sort((a, b) => a.d - b.d);
    const ok = ff.every(x => x.f < 1) && ff[0]!.f > ff[ff.length - 1]!.f;
    st.pabud!.handel = 1; const oppen = SIM.pabudPoang(s, q, 'handla');
    return [
      [`maten räcker ${SIM.kortTal(fd)} dygn och bristen är ${SIM.kortTal(brist)}`, fd > 1.2 && fd < 1.8 && brist > 0.25],
      [`förvaltaren lägger fram Ransonering (${steg ?? 'inget'})`, (steg ?? 0) >= 0.25],
      [`med Ransonering väntar ${q.name} med att äta till ${SIM.kortTal(g * 100)} % av gränsen (utan påbudet åt hen: ${aterUtan})`, vantar && aterUtan],
      ['den hungriga äter ändå', hungrigAter],
      [`den som lyder lite (${SIM.kortTal(litenLyd)}) och äter vid sin gräns bryter mot Ransoneringen`, litenLyd < 0.9 && liteBrot],
      [`den som lyder helt (${SIM.kortTal(heltLyd)}) och äter vid sin gräns bryter inte mot den`, Math.abs(heltLyd - 1) < 1e-9 && !heltBrot],
      [`med 12 dygns mat läggs det fram att den hävs (${havNamn || 'inget'})`, hav[0]?.fr.d.ranson === 0 && havNamn === 'Häv ransoneringen'],
      [`vid Handel stängd är lusten att handla mindre, minst hos de plikttrogna (${ff.map(x => SIM.kortTal(x.f)).join(', ')})`, ok],
      [`vid Handel öppen är den större (${SIM.kortTal(oppen)})`, oppen > 1],
    ];
  },
};

SCENARIER.overstepraest = {
  env: { BALANS: 'karta.bredd=120,karta.hojd=120,start.klader=0,tyngd.s4=0' }, // tron rymmer kyrkskatten i provet
  text: 'Steg 15.4.4: översteprästens påbud. Vid mer kyrkskatt får kyrkans förråd hela saker och resten är arbetet mot nästa, färre arbetar på helgdagen (de troende mest), och de mätta vuxna äter senare på fastan medan de hungriga äter ändå; den troende som äter vid sin gräns bryter inte mot fastan, den som lyder lite gör det (steg 16.1.69)',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    // en tro med en präst, som hälften av de vuxna har
    const pr = vuxna.find(p => p !== l)!;
    SIM.grunda(s, pr, 'blixt');
    const tr = SIM.troOf(s, pr.tro!)!;
    tr.bud = [{ id: 'prast', t: s.now }]; tr.prast = pr.id;
    vuxna.forEach((p, i) => { if (i % 2 === 0 || p === pr) { p.tro = tr.id; p.troStyrka = 80; } else p.tro = undefined; });
    const st = SIM.styreAv(s), op = SIM.overstePrast(s)!;
    st.lyder = SIM.byLyder(s);
    // kyrkskatten: lagen gäller och påbudet står på Mer
    st.lagar = (st.lagar ?? []).filter(x => x.id !== 'ejKyrkskatt'); // testbyn har förbjudit kyrkskatten
    st.lagar.push({ id: 'kyrkskatt', t: s.now, straff: 0, av: l.id, om: '' });
    st.pabud!.kyrkskatt = 0.5; SIM.setAmount(s, 'ved', 2000); tandEld(s); // skatten tas ur ett överskott av ved, efter hur fort elden bränner
    const fore = SIM.kyrkansAv(s, tr, 'ved');
    for (let i = 0; i < 3; i++) { s.now = s.now - (s.now % SIM.DAY) + SIM.DAY + SIM.KYRKA_TIMME * SIM.HOUR; SIM.kyrkaDygn(s); }
    const fick = SIM.kyrkansAv(s, tr, 'ved') - fore, ved = SIM.ownedStock(s, SIM.kyrkaId(tr.id)).ved ?? 0;
    // helgdagen: en dag då påbudet gäller
    st.pabud!.helgdag = 1;
    for (let i = 0; i < 8 && !SIM.pabudDagNu(s, 'helgdag'); i++) s.now += SIM.DAY;
    const helg = SIM.pabudDagNu(s, 'helgdag') && op === pr, troende = vuxna.find(p => p.tro !== undefined)!, otro = vuxna.find(p => p.tro === undefined);
    const arb = { id: 'prov', niva: 6 }, fri = { id: 'prov', niva: 8, vila: true as const };
    const ft = SIM.pabudPoang(s, troende, 'prov', arb), fo = otro ? SIM.pabudPoang(s, otro, 'prov', arb) : 1, ff = SIM.pabudPoang(s, troende, 'prov', fri);
    st.pabud!.helgdag = 0;
    // fastan
    st.pabud!.fasta = 1;
    for (let i = 0; i < 8 && !SIM.pabudDagNu(s, 'fasta'); i++) s.now += SIM.DAY;
    const fasta = SIM.pabudDagNu(s, 'fasta'), g = SIM.ransonGrans(s, troende);
    troende.hunger = SIM.KROPP.hungrig * (1 + g) / 2; const vantar = !SIM.MAT.behover(s, troende);
    troende.hunger = SIM.KROPP.hungrig * 0.3; const ater = SIM.MAT.behover(s, troende);
    // den som äter vid sin gräns på fastan (steg 16.1.69): den troende bryter inte mot påbudet, den otroende som lyder lite gör det
    const brot = (x: SIM.State, p: SIM.Person) => { const n0 = x.stat?.pabud_brott ?? 0; p.hunger = SIM.KROPP.hungrig * SIM.ransonGrans(x, p) - 1e-6; SIM.atBrott(x, p, SIM.KROPP.hungrig); return (x.stat?.pabud_brott ?? 0) > n0; };
    const troBrot = brot(SIM.cloneState(s), troende);
    const otroLite = vuxna.filter(p => p.tro === undefined && p !== l).sort((a, b) => SIM.lydnad(s, a) - SIM.lydnad(s, b))[0], otroLyd = otroLite ? SIM.lydnad(s, otroLite) : 1, otroBrot = !!otroLite && brot(SIM.cloneState(s), otroLite);
    return [
      [`kyrkan fick ${fick} hela ved på tre dygn, och resten är arbetet mot nästa (${SIM.kortTal(tr.skattRest ?? 0)})`, fick > 0 && Number.isInteger(ved)],
      [`det finns en helgdag (${helg})`, helg],
      [`på helgdagen är arbetet mindre lockande för den troende (${SIM.kortTal(ft)}) än för den som inte tror (${SIM.kortTal(fo)}), och fritiden mer (${SIM.kortTal(ff)})`, ft < 1 && ft <= fo && ff > 1],
      [`det finns en fastedag (${fasta}), och den troende väntar till ${SIM.kortTal(g * 100)} % av gränsen`, fasta && g < 0.7],
      ['den mätta troende väntar med att äta på fastan', vantar],
      ['den hungriga äter ändå', ater],
      ['den troende som äter vid sin gräns på fastan bryter inte mot påbudet', !troBrot],
      [`den som inte tror och lyder lite (${SIM.kortTal(otroLyd)}) och äter vid sin gräns bryter mot det`, otroLyd < 0.9 && otroBrot],
    ];
  },
};

SCENARIER.domare = {
  text: 'Steg 15.4.5: domarens påbud. En ny lag får ett hårdare straff vid Hårdare medan de gamla behåller sitt, ett ja till Amnesti ger de straffade rösten tillbaka, och vid Förbjuden blir färre gräl slagsmål och holmgången väger mindre i tinget',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    const st = SIM.styreAv(s), d = vuxna.find(p => p !== l)!;
    st.ministrar = { domare: d.id }; s.seder.v.fejd = 0;
    st.lagar = [{ id: 'stoldforbud', t: s.now, straff: SIM.LAGAR.stoldforbud.straff, av: l.id, om: '' }];
    st.pabud!.hardhet = 1;
    SIM.FRAGOR.nylag.gor(s, { id: 'slagsmalforbud' }, d);
    const ny = st.lagar.find(x => x.id === 'slagsmalforbud')!.straff, gammal = st.lagar.find(x => x.id === 'stoldforbud')!.straff;
    st.pabud!.hardhet = 0;
    // Amnesti
    const q = vuxna.find(p => p !== l && p !== d)!; q.utanRost = true; q.straffad = true;
    const utan = SIM.utanRost(s, q);
    d.pot.empati = 16; d.pot.aggression = 8;
    const fram = SIM.TAS_UPP.find(r => r.id === 'amnesti')!.lista(s, d);
    SIM.FRAGOR.amnesti.gor(s, {}, d);
    const med = !SIM.utanRost(s, q);
    // Förbud mot fejd
    st.lyder = 0.6;
    const gral = (v: number) => { st.pabud!.fejdforbud = v; return SIM.pabudPoang(s, q, 'gralSlagsmal'); };
    const g0 = gral(0), g5 = gral(0.5), g1 = gral(1), h5 = (st.pabud!.fejdforbud = 0.5, SIM.holmVikt(s)), h1 = (st.pabud!.fejdforbud = 1, SIM.holmVikt(s));
    return [
      [`den nya lagen får ett hårdare straff (${SIM.STRAFF_NAMN[ny]}, raden säger ${SIM.STRAFF_NAMN[SIM.LAGAR.slagsmalforbud.straff]})`, SIM.STRAFF_NAMN[ny] !== SIM.STRAFF_NAMN[SIM.LAGAR.slagsmalforbud.straff] && SIM.straffSteg(s, SIM.LAGAR.slagsmalforbud.straff, 1) === ny],
      [`den gamla lagen behåller sitt straff (${SIM.STRAFF_NAMN[gammal]})`, gammal === SIM.LAGAR.stoldforbud.straff],
      [`domaren lägger fram Amnesti (${fram.length})`, fram.length === 1],
      [`den straffade fick tillbaka rösten (före: utan röst ${utan})`, utan && med && !q.straffad],
      [`gräl blir mer sällan slagsmål med förbudet (${SIM.kortTal(g0)}, ${SIM.kortTal(g5)}, ${SIM.kortTal(g1)})`, g0 === 1 && g5 < 1 && g1 <= g5],
      [`holmgången väger mindre mot Förbjuden, efter hur mycket byn följer påbudet (${SIM.kortTal(h5)} vid Bara holmgång, ${SIM.kortTal(h1)} vid Förbjuden)`, h5 === 1 && h1 < h5],
    ];
  },
};

SCENARIER.lakekunnig = {
  text: 'Steg 15.4.6: den läkekunniges påbud. Med sjuka och sårade läggs fler förband i förrådet fram, mossa och remsor (steg 16.1.71), barnen vårdas först när barnens tal är högt, 3 av 12 sjuka i en smittsam sjukdom ger Karantän: man samtalar, äter och sitter vid elden mer sällan nära den som smittar, och den som ändå gör det bryter mot påbudet (steg 16.1.74), medan vården går som förut, och när alla är friska läggs det fram att den hävs',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    const st = SIM.styreAv(s), lk = lagomForsiktig(s, vuxna.filter(p => p !== l));
    st.ministrar = { lakekunnig: lk.id }; st.lyder = 0.6;
    for (const k of SIM.PABUD_LIST) st.pabud![k] = 0;
    for (const p of SIM.living(s)) p.sjuk = undefined; // ingen är sjuk från början
    const folk = SIM.living(s).filter(p => !p.gast), n = Math.max(1, Math.round(folk.length * 3 / 12));
    const sjuka = folk.filter(p => p !== lk).slice(0, n);
    for (const p of sjuka) { SIM.insjukna(s, p, 'forkylning'); p.sjuk!.tecken = s.now; }
    const kar = SIM.karantanBrist(s), lb = SIM.lakeBrist(s);
    const forslag = pabudLista(s, lk), karFram = forslag.find(f => f.fr.d.k === 'karantan'), lakFram = forslag.find(f => f.fr.d.k === 'lakemedel' && typeof f.fr.d.lager_mossa === 'number');
    // remsorna (steg 16.1.71): ett större lager av remsor ger fler remsor i förrådet
    const remFram = forslag.find(f => f.fr.d.k === 'lakemedel' && typeof f.fr.d.lager_remsa === 'number');
    // i en liten by, där en remsa per invånare är mindre än lagret påbudet ger
    const ls = SIM.cloneState(s); SIM.living(ls).slice(8).forEach(p => { p.died = ls.now; }); SIM.touch(ls);
    const remTak = (v: number) => { SIM.styreAv(ls).pabud!.lager_remsa = v; return SIM.materialBuffert(ls, 'remsa'); };
    const r0 = remTak(0), r1 = remTak(1);
    // barnen först
    const barn = SIM.living(s).find(p => SIM.ageOf(p, s.now) < SIM.ALDER.vuxen), vardare = vuxna.find(p => p !== lk && p !== barn)!;
    const rattBarn = (v: number) => { st.pabud!.vard_barn = v; return barn ? SIM.vardRatt(s, vardare, barn) : 0; };
    const b0 = rattBarn(0), b1 = rattBarn(1); st.pabud!.vard_barn = 0;
    // Karantän: smittan nära en sjuk minskar, vården som förut
    const frisk = vuxna.find(p => !p.sjuk && p !== lk)!, sjuk = sjuka[0]!;
    // Karantänen säger inte om samtal, måltid och elden nära den som smittar (steg 16.1.74)
    frisk.x = sjuk.x + 1; frisk.y = sjuk.y;
    const poang = (v: number, id: string) => { st.pabud!.karantan = v; return SIM.pabudPoang(s, frisk, id); };
    const s0 = poang(0, 'samtal'), s1 = poang(1, 'samtal'), m0 = poang(0, 'maltid'), m1 = poang(1, 'maltid');
    frisk.x = sjuk.x + 3 * SIM.PAB.karNara; const langt = poang(1, 'samtal'); frisk.x = sjuk.x + 1;
    const vard = (v: number) => { st.pabud!.karantan = v; return SIM.vardRatt(s, frisk, sjuk); };
    const v0 = vard(0), v1 = vard(1);
    // den som ändå sätter sig vid samma eld bryter mot påbudet
    st.pabud!.karantan = 1;
    const brot = SIM.pabudBrott(s, frisk, 'fryser'), tanke = SIM.harTanke(frisk, ['brotPabud'], s.now);
    // alla friska: den läkekunnige lägger fram att karantänen hävs
    st.pabud!.karantan = 0.5;
    for (const p of SIM.living(s)) p.sjuk = undefined;
    const hav = pabudLista(s, lk).find(f => f.fr.d.k === 'karantan'), havNamn = hav ? SIM.FRAGOR.pabud.namn(s, hav.fr.d) : '';
    return [
      [`${n} av ${folk.length} sjuka: bristen för Karantän ${SIM.kortTal(kar)} och för Läkemedlen ${SIM.kortTal(lb)}`, kar >= 0.99 && lb > 0.5],
      [`den läkekunnige lägger fram Karantän (${karFram?.fr.d.karantan ?? 'inget'})`, (karFram?.fr.d.karantan as number ?? 0) >= 0.5],
      [`och fler förband i förrådet (mossa ${lakFram?.fr.d.lager_mossa ?? 'inget'})`, (lakFram?.fr.d.lager_mossa as number ?? -1) > 0],
      [`och fler remsor (${remFram?.fr.d.lager_remsa ?? 'inget'}); i en by med 8 invånare vill förrådet med störst lager ha ${r1} remsor i stället för ${r0}`, (remFram?.fr.d.lager_remsa as number ?? -1) > 0 && r1 > r0 && SIM.PABUD.lager_remsa?.grupp === 'lakemedel'],
      [`barnen vårdas före de andra när barnens tal är högt (${SIM.kortTal(b0)} mot ${SIM.kortTal(b1)})`, !barn || b1 > b0],
      [`med Karantän samtalar och äter den friska mer sällan nära den sjuke (samtal ${SIM.kortTal(s0)} mot ${SIM.kortTal(s1)}, måltid ${SIM.kortTal(m0)} mot ${SIM.kortTal(m1)}), men inte långt från hen (${SIM.kortTal(langt)})`, s0 === 1 && s1 < 1 && m1 < m0 && langt === 1],
      [`den som ändå sätter sig vid samma eld får tanken Bröt mot påbudet (${brot ?? 'inget'})`, brot === 'karantan' && tanke],
      ['smittan har ingen egen faktor för Karantänen: den verkar genom det man väljer', !SIM.PABUD.karantan.forbjuder?.rader.includes('smittNara')],
      [`vården går som förut (${SIM.kortTal(v0)} och ${SIM.kortTal(v1)})`, v0 === v1],
      [`när alla är friska läggs det fram att den hävs (${havNamn || 'inget'})`, hav?.fr.d.karantan === 0 && havNamn === 'Häv karantänen'],
      ['posten Läkekunnig finns i MINISTRAR', !!SIM.MINISTRAR.lakekunnig],
    ];
  },
};

SCENARIER.byggmastare = {
  text: 'Steg 15.4.7: byggmästarens påbud. Förrådshuset blir mer akut när förrådets tal är högt, stationerna väger mer när deras tal är högt, Bygg före allt är talet för tak, och ett tomt hus rivs fortare vid Tomma hus',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    const st = SIM.styreAv(s), bm = vuxna.find(p => p !== l)!;
    st.ministrar = { byggmastare: bm.id };
    const akut = (v: number) => { st.pabud!.bygg_forrad = v; return SIM.BYGGNADER.forrad.akut(s).v; };
    const a0 = akut(0), a1 = akut(1); st.pabud!.bygg_forrad = 0;
    const stationer = SIM.PROJEKT_LIST.filter(k => SIM.PROJEKT[k].station && SIM.PROJEKT[k].brist(s) > 0);
    const varde = (v: number) => { st.pabud!.bygg_station = v; return stationer.reduce((a, k) => a + SIM.projektVarde(s, k), 0); };
    const v0 = varde(0), v1 = varde(1); st.pabud!.bygg_station = 0;
    const r0 = (st.pabud!.riv = 0, SIM.rivTid(s)), r1 = (st.pabud!.riv = 0.5, SIM.rivTid(s));
    const bygg = SIM.pabudFraga('byggordning')!;
    // tomma hus: byggmästaren lägger fram att det förfallna rivs
    st.pabud!.riv = 0;
    const h = s.hus?.[0]; for (const x of s.hus ?? []) x.tom = s.now; // husen står tomma
    const rivFram = pabudLista(s, bm).find(f => f.fr.d.k === 'riv'), ledFram = pabudLista(s, l).find(f => f.fr.d.k === 'byggordning');
    return [
      ['posten Byggmästare finns i MINISTRAR', !!SIM.MINISTRAR.byggmastare],
      [`Byggordningen har talen för tak, förråd och stationer (${bygg.tal.join(', ')})`, bygg.tal.includes('bygg') && bygg.tal.includes('bygg_forrad') && bygg.tal.includes('bygg_station')],
      [`förrådshuset blir mer akut när förrådets tal är högt (${SIM.kortTal(a0)} mot ${SIM.kortTal(a1)})`, a0 === 0 || a1 > a0],
      [`stationerna väger mer i projekten när deras tal är högt (${SIM.kortTal(v0)} mot ${SIM.kortTal(v1)})`, !stationer.length || v1 > v0],
      [`ett tomt hus rivs fortare vid Tomma hus (${SIM.kortTal(r0)} mot ${SIM.kortTal(r1)} av tiden)`, r1 < r0],
      [`med tomma hus lägger byggmästaren fram Riv det förfallna (${SIM.kortTal(SIM.forfallAndel(s))}: ${rivFram?.fr.d.riv ?? 'inget'})`, !h || (rivFram?.fr.d.riv as number ?? 0) > 0],
      [`ledaren lägger inte fram Byggordningen (${ledFram ? 'gör det' : 'nej'})`, !ledFram],
    ];
  },
};

SCENARIER.talsman = {
  text: 'Steg 15.4.8: talsmannen. Vid Välkomna tas fler främlingar emot och vid Inte in färre, och talsmannen lägger fram fred med en klan som ser illa på byn; ett ja höjer klanens inställning. Den som talat med främlingen avgör efter sin lydnad och bryter själv mot påbudet (steg 16.1.77)',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.3);
    const st = SIM.styreAv(s), ts = vuxna.find(p => p !== l)!;
    st.ministrar = { talsman: ts.id };
    // den som talat med främlingen avgör efter sin egen lydnad (steg 16.1.77): talsmannen talar, och hens pliktkänsla är hög eller låg
    const tas = (v: number, plikt = 10) => {
      const b = SIM.cloneState(s), bst = SIM.styreAv(b); bst.pabud!.gaster = v; bst.lyder = 1;
      const bts = b.people.find(q => q.id === ts.id)!, bl = b.people.find(q => q.id === l.id)!; bts.pot.flit = plikt; bts.pot.empati = plikt;
      let ja = 0, brot = false, ledBrot = false;
      for (let i = 0; i < 30; i++) {
        const p = SIM.framling(b, { ja: undefined }); if (!p) continue;
        const f = b.people.find(q => q.gast?.sort === 'framling' && q.died === undefined && q.left === undefined && q.gast.fas !== 'gar');
        if (f?.gast) f.gast.prat = bts.id;
        if (f && SIM.framlingBeslut(b, f)) { ja++; brot ||= SIM.harTanke(bts, ['brotPabud'], b.now); ledBrot ||= SIM.harTanke(bl, ['brotPabud'], b.now); } else if (f?.gast) f.gast.fas = 'gar';
      }
      return { ja, brot, ledBrot };
    };
    const inte = tas(-1).ja, valk = tas(1).ja, lyd = tas(-1, 20), olyd = tas(-1, 0);
    const k = SIM.klanerOf(s)[0];
    if (k) k.inst = -60;
    ts.pot.empati = 15; ts.pot.aggression = 8;
    const fred = SIM.TAS_UPP.find(r => r.id === 'fred')!.lista(s, ts)[0];
    const fore = k?.inst ?? 0;
    if (fred) SIM.FRAGOR.fred.gor(s, fred.fr.d, ts);
    const efter = k?.inst ?? 0;
    return [
      ['posten Talsman finns i MINISTRAR', !!SIM.MINISTRAR.talsman],
      [`fler främlingar tas emot vid Välkomna än vid Inte in (${valk} mot ${inte} av 30)`, valk > inte],
      [`vid Inte in tar den som lyder mycket emot färre (${lyd.ja} mot ${olyd.ja} av 30)`, lyd.ja < olyd.ja],
      ['den som ändå tar emot en främling bröt mot påbudet, inte ledaren', olyd.ja > 0 && olyd.brot && !olyd.ledBrot],
      [`talsmannen lägger fram fred med ${k?.namn ?? '(ingen klan)'} (${fred?.varfor ?? 'inget'})`, !!k && !!fred],
      [`ett ja höjer klanens inställning (${fore} till ${efter})`, !k || efter > fore],
      ['freden sluts bara en gång', !k || !SIM.TAS_UPP.find(r => r.id === 'fred')!.lista(s, ts).some(f => f.fr.d.klan === k.id)],
    ];
  },
};

SCENARIER.fortroende = {
  text: 'Steg 15.4.9: förtroendet i ämbetet. En hersir som förlorar två strider mot rövare prövas och byts vid Allmogen, en som vinner prövas inte, de som såg nederlaget röstar oftare för ett byte, och två döda av svält prövar förvaltaren',
  kor: () => {
    const bas = styrdBy(-0.6);
    const hersirBy = (vann: boolean) => {
      const s = SIM.cloneState(bas.s), vuxna = bas.vuxna.map(p => SIM.byId(s, p.id)!), l = SIM.ledareOf(s)!;
      const st = SIM.styreAv(s), h = vuxna.find(p => p !== l)!;
      st.ministrar = { hersir: h.id };
      for (const r of Object.values(s.rels)) r.op = 0; // alla tycker lika om varandra: det enda som skiljer är vad de såg
      const sett = vuxna.filter((p, i) => p !== h && i < vuxna.length - 2), ejSett = vuxna.filter(p => p !== h && !sett.includes(p));
      // de andra sover medan striden pågår: den som är vaken och nära ser den (vittnen i rykten.ts), och alla står i byn
      for (const p of ejSett) p.task = { act: 'sova', phase: 'do', tx: p.x, ty: p.y, until: s.now + SIM.HOUR, carry: 0 };
      for (let i = 0; i < 2; i++) SIM.ambeteStrid(s, vann, sett);
      for (const p of ejSett) p.task = undefined;
      const fram = sett.flatMap(p => SIM.TAS_UPP.find(r => r.id === 'provning')!.lista(s, p)).filter(f => f.fr.d.post === 'hersir');
      st.nedrostat = {}; st.fragor = [];
      let o: SIM.Omrostning | undefined;
      if (fram.length) { const b = fram.sort((a, c) => c.prio - a.prio)[0]!; SIM.rostaOm(s, b.fr); o = st.roster?.at(-1); }
      const andel = (g: Person[]) => { const r = o?.roster.filter(x => g.some(p => p.id === x.id)) ?? []; return r.length ? r.filter(x => x.ja).length / r.length : 0; };
      return { s, h, fram, o, byttes: st.ministrar.hersir !== h.id, sett: andel(sett), ejSett: andel(ejSett), f: SIM.fortroende(s, sett[0]!, h), sym: SIM.bynsFortroende(s, h) };
    };
    const forlust = hersirBy(false), seger = hersirBy(true);
    // förvaltaren och svälten
    const s = SIM.cloneState(bas.s), l = SIM.ledareOf(s)!, f = bas.vuxna.map(p => SIM.byId(s, p.id)!).find(p => p !== l)!;
    SIM.styreAv(s).ministrar = { forvaltare: f.id };
    const dod = SIM.living(s).filter(p => p !== f && p !== l).slice(0, 2);
    for (const d of dod) SIM.ambete(s, 'forvaltare', 'svalt', SIM.living(s), d);
    const svalt = SIM.living(s).filter(p => p !== f).flatMap(p => SIM.TAS_UPP.find(r => r.id === 'provning')!.lista(s, p)).filter(x => x.fr.d.post === 'forvaltare');
    return [
      [`efter två förluster litar den som såg det inte på hersiren (${SIM.kortTal(forlust.f)}; byn: ${SIM.kortTal(forlust.sym.v)}, ${forlust.sym.skal.join(', ')})`, forlust.f < -0.25],
      [`posten prövas (${forlust.fram.length} vill), och hersiren byts (${forlust.o?.namn ?? 'ingen omröstning'}: ${forlust.o?.gick ? 'ja' : 'nej'})`, forlust.fram.length > 0 && forlust.byttes],
      [`de som såg nederlaget röstar oftare för ett byte (${SIM.kortTal(forlust.sett * 100)} % mot ${SIM.kortTal(forlust.ejSett * 100)} %)`, forlust.sett > forlust.ejSett],
      [`en hersir som vinner prövas inte (${seger.fram.length})`, seger.fram.length === 0 && !seger.byttes],
      [`två döda av svält prövar förvaltaren (${svalt.length} vill)`, svalt.length > 0],
    ];
  },
};

SCENARIER.framfoljd = {
  text: 'Steg 15.4.15: följden för den som lägger fram. Går förslaget igenom fast några var emot får hen intrycket får med sig byn och en glad tanke; röstas det ned får hen får inte med sig byn och en sur tanke. Intrycken räknas i förtroendet för ministern',
  kor: () => {
    const { s, l, vuxna } = styrdBy(-0.6);
    const st = SIM.styreAv(s), f = vuxna.find(p => p !== l)!;
    st.ministrar = { forvaltare: f.id };
    for (const p of vuxna) p.intryck = []; // var och en minns högst RYKTE.max intryck, och testbyns folk har redan starkare
    const d = SIM.PABUD.matlager, orig = d.asikt;
    try {
      const rosta = (ja: (p: Person) => boolean) => {
        d.asikt = (_b, p) => ja(p) ? 1 : 0; st.pabud!.matlager = 0;
        const sum = () => vuxna.filter(p => p !== f).reduce((x, p) => x + SIM.fortroende(s, p, f), 0), fore = sum();
        SIM.rostaOm(s, { f: 'pabud', d: { k: 'forrad', matlager: 1 }, fram: f.id });
        const o = st.roster!.at(-1)!;
        return { gick: o.gick, nej: o.nej, d: sum() - fore, tanke: f.thoughts.some(t => t.k === (o.gick ? 'fickMed' : 'fickInteMed')) };
      };
      const ja = rosta(p => p !== vuxna[vuxna.length - 1]); // alla utom en vill
      const nej = rosta(p => p === f); // bara förvaltaren vill
      return [
        [`förslaget gick igenom fast någon var emot (${SIM.kortTal(ja.nej)} emot), och förtroendet växte (${SIM.kortTal(ja.d)})`, ja.gick && ja.nej > 0 && ja.d > 0],
        ['den som lade fram fick en glad tanke', ja.tanke],
        [`förslaget röstades ned, och förtroendet sjönk (${SIM.kortTal(nej.d)})`, !nej.gick && nej.d < 0],
        ['den som lade fram fick en sur tanke', nej.tanke],
      ];
    } finally { d.asikt = orig; }
  },
};

SCENARIER.pabudlag = {
  text: 'Steg 15.4.17: lagen om påbuden. Utan lagen handlar en bybo trots Handel stängd och får bara tanken och ryktet; med lagen Påbuden ska lydas döms hen till böter på tinget när två såg det (den kväll lagen efterlevs), och inte när ingen såg det',
  kor: () => {
    const fall = (lag: boolean, sett: boolean) => {
      const { s, l, vuxna } = styrdBy(0.3);
      const st = SIM.styreAv(s), q = vuxna.find(p => p !== l)!, w = vuxna.find(p => p !== l && p !== q)!;
      st.lagar = lag ? [{ id: 'pabudlag', t: s.now, straff: 4, av: l.id, om: '' }] : [];
      st.pabud!.handel = -1; st.lyder = SIM.byLyder(s); st.ratt = []; st.domt = [];
      klockan(s, 18);
      for (const p of SIM.living(s)) { p.x = 5; p.y = 5; p.task = { act: 'sova', phase: 'do', tx: 5, ty: 5, until: s.now + SIM.HOUR, carry: 0, dark: true, why: '' }; }
      for (const p of SIM.living(s)) p.intryck = []; // var och en minns högst RYKTE.max intryck, och testbyns folk har redan starkare
      q.x = 40; q.y = 40; q.task = undefined;
      if (sett) for (const p of [l, w]) { p.x = 40.5; p.y = 40; p.task = undefined; }
      SIM.pabudBrott(s, q, 'handla');
      const tanke = q.thoughts.some(t => t.k === 'brotPabud'), rykte = SIM.living(s).some(p => p.intryck?.some(e => e.om === q.id && e.k === 'olydig'));
      let domd = false;
      // lagen efterlevs inte alltid (8.4.9): brottet sker igen nästa dag tills tinget dömer
      for (let i = 0; i < (lag ? 6 : 1) && !domd; i++) { /* utan lagen: bara första kvällen (sedan kan byn stifta lagen) */ if (i) { klockan(s, 18); q.pabudBrott = undefined; SIM.pabudBrott(s, q, 'handla'); } klockan(s, 20); SIM.styretsKvall(s); domd = !!st.ratt?.some(r => r.om === q.id); s.now += SIM.DAY; }
      return { tanke, rykte, domd, steg: st.ratt?.find(r => r.om === q.id)?.steg };
    };
    const utan = fall(false, true), med = fall(true, true), ingen = fall(true, false);
    return [
      [`utan lagen får hen tanken (${utan.tanke}) och ryktet (${utan.rykte}) men döms inte (${utan.domd})`, utan.tanke && utan.rykte && !utan.domd],
      [`med lagen döms hen till böter när två såg det (${med.domd}, ${med.steg !== undefined ? SIM.STRAFF_NAMN[med.steg] : '–'})`, med.domd && med.steg === 4],
      [`med lagen döms hen inte när ingen såg det (${ingen.domd})`, !ingen.domd],
      ['lagen finns i LAGAR', !!SIM.LAGAR.pabudlag],
    ];
  },
};

// humöret i alla frågor (steg 15.4.14): den som mår dåligt röstar emot det som kostar något
SCENARIER.humorrost = {
  text: 'Steg 15.4.14: humöret i alla frågor. Humöret är en del i rösten som alla frågor delar, och raden i FRAGOR, LAGAR och PABUD säger hur mycket frågan kostar. En by där alla mår dåligt röstar ned Mönstring Ofta men inte Helgdag, och en högre skatt men inte en lägre (steg 16.1.75)',
  kor: () => {
    const { s, l, vuxna } = styrdBy(0.2);
    const st = SIM.styreAv(s);
    st.pabud = { ...st.pabud, monstring: 0, helgdag: 0 };
    s.rovarVila = s.now; // ett rövaranfall nyss: hotet gör att byn vill öva, när den mår bra
    const fraga = (k: string) => ({ f: 'pabud', d: { k, [k]: 1 }, fram: l.id }) as unknown as SIM.Fraga;
    const del = (p: Person, k: string) => SIM.rostAv(s, p, fraga(k)).delar.find(d => d.id === 'humor')?.v ?? 0;
    const ja = (k: string) => vuxna.filter(p => p !== l && SIM.rostAv(s, p, fraga(k)).ja).length;
    const summa = (k: string) => vuxna.reduce((a, p) => a + (p !== l ? SIM.rostAv(s, p, fraga(k)).v : 0), 0); // (intresset, steg 15.4.16, kan avgöra rösten för dem på gränsen)
    for (const p of vuxna) { p.thoughts = []; p.angr = undefined; p.forv = undefined; } // humöret ur kroppen och umgänget, inte ur det byn varit med om
    const glada = () => { for (const p of vuxna) { p.hunger = 1; p.rest = 1; p.social = 1; } };
    const ledsna = () => { for (const p of vuxna) { p.hunger = 0.05; p.rest = 0.05; p.social = 0.05; } };
    glada(); const glad = vuxna.map(p => SIM.moodOf(p, s.now)), jaGlad = ja('monstring'), sumGlad = summa('monstring'), helgGlad = ja('helgdag'), delGlad = del(vuxna[1]!, 'monstring');
    ledsna(); const ledsen = vuxna.map(p => SIM.moodOf(p, s.now)), jaLedsen = ja('monstring'), sumLedsen = summa('monstring'), helgLedsen = ja('helgdag'), delLedsen = del(vuxna[1]!, 'monstring'), delHelg = del(vuxna[1]!, 'helgdag');
    const rostar = SIM.rostAv(s, vuxna[1]!, fraga('monstring'));
    const nylag = SIM.FRAGOR.nylag.kostnad!(s, { id: 'arbetsplikt' }), bort = SIM.FRAGOR.bortlag.kostnad!(s, { id: 'arbetsplikt' });
    // skattens storlek kostar (steg 16.1.75): en by där alla mår dåligt röstar ned en högre skatt men inte en lägre
    st.lagar = [...(st.lagar ?? []).filter(x => x.id !== 'skatt'), { id: 'skatt', t: s.now, straff: 4, av: l.id, om: '', tal: { procent: 0.05 } } as never];
    const skatt = (v: number) => ({ f: 'lagtal', d: { id: 'skatt', k: 'procent', v }, fram: l.id }) as unknown as SIM.Fraga;
    const kUpp = SIM.FRAGOR.lagtal.kostnad!(s, { id: 'skatt', k: 'procent', v: 0.08 }), kNed = SIM.FRAGOR.lagtal.kostnad!(s, { id: 'skatt', k: 'procent', v: 0.03 });
    const hum = (fr: SIM.Fraga) => SIM.rostAv(s, vuxna[1]!, fr).delar.find(d => d.id === 'humor')?.v ?? 0;
    const humUpp = hum(skatt(0.08)), humNed = hum(skatt(0.03));
    return [
      [`humöret är lägre i den ledsna byn (${SIM.kortTal(Math.max(...ledsen))} mot ${SIM.kortTal(Math.min(...glad))})`, Math.max(...ledsen) < Math.min(...glad)],
      [`den som mår dåligt röstar emot Mönstring Ofta för humörets skull (${SIM.kortTal(delLedsen)}), den som mår bra för (${SIM.kortTal(delGlad)})`, delLedsen < 0 && delGlad > 0],
      [`byn röstar mer emot Mönstring Ofta när alla mår dåligt (${jaLedsen} mot ${jaGlad} ja av ${vuxna.length - 1}, rösterna ${SIM.kortTal(sumLedsen)} mot ${SIM.kortTal(sumGlad)})`, jaLedsen <= jaGlad && sumLedsen < sumGlad && jaLedsen * 2 < vuxna.length - 1],
      [`Helgdag kostar inget, så humöret ändrar inte rösten (${helgLedsen} mot ${helgGlad} ja, humörets del ${SIM.kortTal(delHelg)})`, delHelg === 0 && helgLedsen === helgGlad],
      [`skälet är humöret när det väger tyngst ("${rostar.why}")`, !rostar.ja ? rostar.delar.some(d => d.id === 'humor') : true],
      [`en ny lag om arbetsplikt kostar (${nylag}), och att ta bort den lättar bördan (${bort})`, nylag > 0 && bort === -nylag],
      [`en högre skatt kostar (${kUpp} för två steg upp, ${kNed} för två ned), och den som mår dåligt röstar emot den för humörets skull (${SIM.kortTal(humUpp)}) men inte emot en lägre (${SIM.kortTal(humNed)})`, kUpp === 2 && kNed === -2 && humUpp < 0 && humNed > 0],
      [`hirden kostar 1 som dokumentet säger (${SIM.PABUD.hird.kostnad})`, SIM.PABUD.hird.kostnad === 1],
      ['humöret i rösten om buden är samma del som i alla frågor', !('humor' in SIM.BUDROST) && !!SIM.FRAGOR.nyttBud.kostnad],
    ];
  },
};

SCENARIER.intresse = {
  text: 'Steg 15.4.16: eget intresse i rösten. Registret ROSTGRUPPER säger vilka sorters människor ett påbud gynnar eller drabbar, och raden i PABUD vilka grupper som vinner och förlorar när talet stiger. Krigaren röstar ja och föräldern till små barn nej till Mönstring Ofta, en skicklig handlare (handel 15 av 20, steg 16.1.73) nej till Handel stängd, och den som inte hör till någon grupp röstar efter sina åsikter',
  kor: () => {
    const { s, l, vuxna } = styrdBy(0.2);
    const st = SIM.styreAv(s);
    st.pabud = { ...st.pabud, monstring: 0, handel: 0 };
    s.rovarVila = s.now; // ett rövaranfall nyss: byn vill öva
    // ingen lägger fram (ett id som inte finns), så att lojaliteten och vad man tycker om den som lägger fram inte räknas
    const fraga = (k: string, v: number) => ({ f: 'pabud', d: { k, [k]: v }, fram: -999999 }) as unknown as SIM.Fraga;
    const rost = (p: Person, k: string, v: number) => SIM.rostAv(s, p, fraga(k, v));
    const intr = (r: ReturnType<typeof rost>) => r.delar.find(d => d.id === 'intresse');
    const smaBarn = SIM.living(s).filter(q => SIM.ageOf(q, s.now) < SIM.ALDER.hjalper && !q.gast);
    // personerna görs först till någon som inte hör till en grupp: ingen krigare, ingen handlare, inga små barn, ingen straffad
    const kandidater = vuxna.filter(p => p !== l && SIM.ageOf(p, s.now) < SIM.ALDER.gammal);
    for (const p of kandidater) { p.skill.narstrid = 0; p.skill.handel = 0; }
    for (const q of smaBarn) { q.mother = undefined; q.father = undefined; }
    // den vars åsikter ligger närmast mitten, helst åt det håll intresset sedan drar emot (dit: +1 för ja, −1 för nej)
    const utanGrupp = (k: string, v: number, dit: number) => kandidater.filter(p => !intr(rost(p, k, v))).sort((a, b) => Number(rost(a, k, v).v * dit >= 0) - Number(rost(b, k, v).v * dit >= 0) || Math.abs(rost(a, k, v).v) - Math.abs(rost(b, k, v).v))[0];
    const x = utanGrupp('monstring', 1, 0), y = utanGrupp('handel', -1, -1);
    if (!x || !y || smaBarn.length < 2) return [['byn har vuxna utan grupp och två små barn', false]];
    const fore = rost(x, 'monstring', 1), foreH = rost(y, 'handel', -1);
    x.skill.narstrid = 60; const krig = rost(x, 'monstring', 1); x.skill.narstrid = 0;
    smaBarn[0]!.mother = x.id; smaBarn[1]!.mother = x.id; const foralder = rost(x, 'monstring', 1);
    smaBarn[1]!.mother = undefined; const ettBarn = intr(rost(x, 'monstring', 1))?.v ?? 0; smaBarn[0]!.mother = undefined;
    y.skill.handel = 15; const handlare = rost(y, 'handel', -1); y.skill.handel = 0; // färdigheten går till 20 (steg 16.1.73)
    const asikt = fore.delar.find(d => d.id === 'asikt')?.v ?? 0;
    // den beroende röstar emot ett strängare förbud mot rusmedel, och hirdmannen för mer Ta upp i hirden (steg 16.1.134)
    st.pabud = { ...st.pabud, rus: 0, hird: 0 };
    const z = utanGrupp('rus', 1, -1), w = utanGrupp('hird', 1, 1);
    let ber: ReturnType<typeof rost> | undefined, hirdman: ReturnType<typeof rost> | undefined, beroFore: ReturnType<typeof rost> | undefined, hirdFore: ReturnType<typeof rost> | undefined;
    if (z) { beroFore = rost(z, 'rus', 1); z.ber = { bolmort: { v: 1, t: s.now } }; ber = rost(z, 'rus', 1); z.ber = undefined; }
    if (w) { hirdFore = rost(w, 'hird', 1); w.hird = { ed: l.id, t: s.now }; hirdman = rost(w, 'hird', 1); w.hird = undefined; }
    return [
      [`den beroende röstar emot förbudet mot rusmedel (${SIM.kortTal(ber?.v ?? 0)}, "${ber?.why}"; utan beroendet ${SIM.kortTal(beroFore?.v ?? 0)})`, !!ber && !ber.ja && (intr(ber)?.v ?? 0) < 0 && ber.v < beroFore!.v && ber.why === SIM.ROSTGRUPPER.beroende.text],
      [`hirdmannen röstar för mer Ta upp i hirden (${SIM.kortTal(hirdman?.v ?? 0)}, "${hirdman?.why}"; utanför hirden ${SIM.kortTal(hirdFore?.v ?? 0)})`, !!hirdman && hirdman.ja && (intr(hirdman)?.v ?? 0) > 0 && hirdman.v > hirdFore!.v && hirdman.why === SIM.ROSTGRUPPER.hird.text],
      [`den som inte hör till någon grupp har ingen del för intresset och röstar efter sina åsikter (${SIM.kortTal(fore.v)}, åsikten ${SIM.kortTal(asikt)})`, !intr(fore) && !intr(foreH) && fore.delar.every(d => d.id === 'asikt' || d.id === 'humor') && Math.abs(fore.v) < SIM.ROST.intresse],
      [`krigaren röstar ja till Mönstring Ofta (${SIM.kortTal(krig.v)}, "${krig.why}")`, krig.ja && (intr(krig)?.v ?? 0) > 0 && krig.why === SIM.ROSTGRUPPER.krigare.text],
      [`föräldern till två små barn röstar nej (${SIM.kortTal(foralder.v)}, "${foralder.why}")`, !foralder.ja && foralder.why === SIM.ROSTGRUPPER.smabarn.text],
      [`ett litet barn väger hälften så mycket som två (${SIM.kortTal(ettBarn)} mot ${SIM.kortTal(intr(foralder)?.v ?? 0)})`, Math.abs(ettBarn * 2 - (intr(foralder)?.v ?? 0)) < 1e-9 && ettBarn < 0],
      [`handlaren med handel 15 röstar nej till Handel stängd (${SIM.kortTal(handlare.v)}, "${handlare.why}"; utan handeln ${SIM.kortTal(foreH.v)})`, !handlare.ja && (intr(handlare)?.v ?? 0) < 0 && handlare.v < foreH.v && (handlare.why === SIM.ROSTGRUPPER.handlar.text || handlare.delar.some(d => d.id !== 'intresse' && d.v < intr(handlare)!.v))], // skälet är handeln när den väger tyngst
      [`handeln 15 av 20 ger del 0,75 i gruppen Handlar, och den som nått taket hör till den helt (steg 16.1.73)`, (() => { const v0 = y.skill.handel; y.skill.handel = 15; const d15 = SIM.ROSTGRUPPER.handlar.del(s, y); y.skill.handel = 20; const d20 = SIM.ROSTGRUPPER.handlar.del(s, y); y.skill.handel = v0; return Math.abs(d15 - 0.75) < 1e-9 && d20 === 1; })()],
    ];
  },
};
