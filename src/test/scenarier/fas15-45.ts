// Scenarier för fas 15, grupp 45 (system 15.5: träningen, vapenstället, hirdhuset, stridsvanan och hirden).
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, nyInvanare, byggKlart, byggare, klockan, kor, korTills, medBank, medHus, rovarGang, setMat, tandEld, tandOchFlinta } from './hjalp';

type Rum = SIM.Rum;
// ett rum på stationens rutor, för att se vad stationen räknas som i rummet
const rumPa = (t: SIM.Station): Rum => { const { w, h } = SIM.storlekAv(t), tiles: number[] = []; for (let y = t.y; y < t.y + h; y++) for (let x = t.x; x < t.x + w; x++) tiles.push(y * SIM.W + x); return { id: -1, tiles } as unknown as Rum; };
// p tränar vid stationen t i så många timmar, som i spelet: passet stegas (MEDAN) och räknas när det är slut (KLAR)
const tranaTimmar = (s: SIM.State, p: SIM.Person, t: SIM.Station, timmar: number) => {
  for (let i = 0; i < timmar * 2; i++) {
    const tk: SIM.Task = { act: 'trana', phase: 'do', tx: p.x, ty: p.y, until: s.now + 30 * SIM.MIN, carry: 0, ref: t.id };
    p.task = tk; p.rest = 1;
    SIM.tranaSteg(s, p, tk, 30 * 60); s.now += 30 * SIM.MIN; SIM.tranaKlar(s, p);
  }
  p.task = undefined;
};

SCENARIER.ovning = {
  text: 'Steg 15.5.1: träningsdockan och bågmålet är stationer under tekniken Träna strid, och att träna är ett arbete i ARBETEN. Närstrid 5 blir ungefär 7 efter 10 timmars träning (ungefär fem månader i spelet), pilarna minskar i hela pilar, och scenen och torkställningen ger samma taggar i rummet som förut',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
    const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen), p = vuxna[0]!;
    const docka = medBank(s, 'docka'), bagmal = medBank(s, 'bagmal');
    // Närstrid 5 efter 10 timmar vid dockan
    p.skill.narstrid = 5; p.upp = undefined;
    tranaTimmar(s, p, docka, 10);
    const efter10 = p.skill.narstrid;
    // med en skickligare hersir inom 5 rutor växer färdigheten fortare
    const r = vuxna[2]!, h = vuxna[3] ?? vuxna[1]!; r.skill.narstrid = 5; r.upp = undefined; h.skill.narstrid = 15;
    (s.styre ??= {} as SIM.State['styre'] & object).ministrar = { hersir: h.id }; h.x = r.x + 2; h.y = r.y;
    tranaTimmar(s, r, docka, 10);
    const medHersir = r.skill.narstrid; s.styre!.ministrar = {};
    // vid bågmålet: pilarna går förlorade i hela pilar, 0,4 per timme
    const q = vuxna[1]!, bage = SIM.addTool(s, 'bage', q); bage.hos = q.id;
    SIM.setAmount(s, 'pilar', 10);
    const traff0 = q.skill.traff;
    tranaTimmar(s, q, bagmal, 10);
    const pilar = SIM.amountOf(s, 'pilar');
    // vad stationerna räknas som i rummet: dockan är ingen arbetsbänk, scenen och torkställningen som förut
    const info = (k: string) => { const t = medBank(s, k), i = SIM.rumInfo(s, rumPa(t), true); s.stationer = s.stationer!.filter(x => x !== t); SIM.touch(s); return i; };
    const iDocka = info('docka'), iScen = info('scen'), iTork = info('tork'), iSlakt = info('slaktbank');
    s.seder.v.fejd = -1;
    const lustFred = SIM.tranaLust(s); s.seder.v.fejd = 1; const lustFejd = SIM.tranaLust(s);
    // i spelet: en by med dockan och Fejd tränar, och färdigheten växer
    const b = SIM.createState(7, START); klockan(b, 9); tandEld(b, 8); SIM.setAmount(b, 'ved', 200); tandOchFlinta(b); setMat(b, { torrkott: 400 }); medBank(b, 'docka'); b.seder.v.fejd = 1;
    // samma människor före och efter, också de som gått iväg från kartan (en resa)
    const folk = SIM.living(b), ns0 = folk.reduce((a, r) => a + r.skill.narstrid, 0);
    const tranade = new Set<number>(); let vidPlatser = 0;
    // valet frågar samma sak som passet: den som är så trött att passet skulle ta slut direkt väljer inte att träna, men den som är lite piggare gör det
    const traningsval = (rest: number) => SIM.living(b).filter(x => SIM.ageOf(x, b.now) >= SIM.ALDER.vuxen).map(x => { const c = SIM.cloneState(b), p = SIM.byId(c, x.id)!; SIM.arbetsTimme(c); p.rest = rest; return SIM.ARBETEN.find(r => r.id === 'trana')!.poang!({ s: c, p, v: { act: 'vila', why: '', dur: 0 }, a: SIM.ageOf(p, c.now), lazy: 0, light: true }); }).reduce((m, v) => Math.max(m, v), 0);
    const trottVal = traningsval(SIM.TRANA.trott), piggVal = traningsval(SIM.TRANA.trott + 0.05);
    kor(b, 8, x => { const n = SIM.living(x).filter(r => r.task?.act === 'trana' && r.task.phase === 'do'); for (const r of n) tranade.add(r.id); vidPlatser = Math.max(vidPlatser, n.length); });
    const tim = b.stat?.tranaTim ?? 0, ns1 = folk.filter(r => SIM.alive(r)).reduce((a, r) => a + r.skill.narstrid, 0);
    return [
      [`Närstrid 5 blir ungefär 7 efter 10 timmar vid dockan (${efter10.toFixed(2)})`, efter10 > 6.5 && efter10 < 7.3],
      [`med en skickligare hersir inom 5 rutor växer närstriden fortare (${efter10.toFixed(2)} → ${medHersir.toFixed(2)})`, medHersir > efter10 + 0.3],
      [`träffsäkerheten växer vid bågmålet (${traff0.toFixed(2)} → ${q.skill.traff.toFixed(2)})`, q.skill.traff > traff0 + 1],
      [`pilarna minskar i hela pilar, 4 av 10 på 10 timmar (${pilar} kvar)`, pilar === 6 && Number.isInteger(pilar)],
      [`dockan räknas som en övningsplats, inte en arbetsbänk (övning ${iDocka.ovning ?? 0}, arbete ${iDocka.arbete})`, (iDocka.ovning ?? 0) === 1 && iDocka.arbete === 0],
      [`scenen ger en scen och ingen arbetsbänk (${iScen.scen}, ${iScen.arbete})`, iScen.scen === 1 && iScen.arbete === 0],
      [`torkställningen ger en torkställning och ingen arbetsbänk (${iTork.tork}, ${iTork.arbete})`, iTork.tork === 1 && iTork.arbete === 0],
      [`slaktbänken ger ett slakteri och en arbetsbänk som förut (${iSlakt.slakt}, ${iSlakt.arbete})`, iSlakt.slakt === 1 && iSlakt.arbete === 1],
      [`lusten att träna är större med Fejd (${lustFred.toFixed(2)} → ${lustFejd.toFixed(2)})`, lustFejd > lustFred + 0.25],
      [`med Fejd och en docka tränar flera (${tranade.size}, högst ${vidPlatser} samtidigt)`, tranade.size >= 2],
      [`den som är för trött för ett pass väljer inte att träna (poängen är ${trottVal.toFixed(2)}, och ${piggVal.toFixed(2)} för den som orkar)`, trottVal === 0 && piggVal > 0],
      [`i spelet tränar byn och närstriden växer (${tim.toFixed(1)} timmar, ${ns0.toFixed(1)} → ${ns1.toFixed(1)})`, tim > 0.5 && ns1 > ns0],
    ];
  },
};

SCENARIER.hirdhus = {
  text: 'Steg 15.5.3: Övningssal och Hirdhus är rader i RUMSTYPER, och hirdhuset är en rad i husens funktioner som byggs runt en träningsdocka som står ute. En docka och ett vapenställ i samma rum, där ingen sover, ger taggen Hirdhus och inget minus för råttor, i regnet tränar man vid dockan inne, och med påbudet Bygg hirdhus byggs huset runt dockan',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
    const h = medHus(s)!; h.fn = 'hirdhus'; SIM.touch(s); SIM.changed(s);
    const r = SIM.gridOf(s).rooms.find(q => q.hus === h.id)!;
    const ledig = r.tiles.filter(i => !SIM.stationRutor(s).at.has(i));
    const satt = (k: string, i: number) => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1 }; (s.stationer ??= []).push(t); SIM.touch(s); return t; };
    const inne = satt('docka', ledig[0]!); satt('vapenstall', ledig[ledig.length - 1]!);
    const tagg = SIM.rumTaggar(s, r), minus = SIM.rumMinus(s, r).map(m => m.namn);
    const ute = medBank(s, 'docka');
    // i regnet väljer den som tränar dockan inne, fast den ute ligger närmare
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    p.x = ute.x + 0.5; p.y = ute.y + 1.5;
    const torr = (() => { for (let i = 0; i < 24 * 60 && SIM.vaderNu(s).nb > 0; i++) s.now += 3600_000; return SIM.tranaVal(s, p)?.t; })();
    for (let i = 0; i < 24 * 60 && !(SIM.vaderNu(s).nb > 0.2); i++) s.now += 3600_000;
    const regn = SIM.tranaVal(s, p)?.t;
    // med påbudet Bygg hirdhus är hirdhuset mer akut, och Byggplanen bygger det runt dockan som står ute
    const b = SIM.createState(7, START); klockan(b, 10); tandEld(b); medHus(b); const d = medBank(b, 'docka');
    const akutUtan = SIM.BYGGNADER.hirdhus.akut(b).v;
    const forr = SIM.hirdKrok.ganger; SIM.hirdKrok.ganger = () => 2;
    const akutMed = SIM.BYGGNADER.hirdhus.akut(b).v;
    let hh: SIM.Hus | undefined;
    for (let i = 0; i < 6 && !hh; i++) { byggare(b); b.byggSok = undefined; SIM.planBuild(b); hh = SIM.housesOf(b).find(q => q.fn === 'hirdhus'); if (!hh) byggKlart(b); }
    if (hh) byggKlart(b, hh);
    SIM.hirdKrok.ganger = forr;
    const runt = !!hh && SIM.roofed(b, d.x, d.y);
    return [
      [`dockan och vapenstället där ingen sover ger taggen Hirdhus (${[...tagg].join(', ')})`, tagg.has('hirdhus') && tagg.has('ovningssal')],
      [`inget minus för råttor (${minus.join(', ') || 'inga minus'})`, !minus.some(m => /Råttor/.test(m))],
      [`i torrt väder tränar man vid dockan ute, som ligger närmast (${torr?.id === ute.id ? 'ute' : 'inne'})`, torr?.id === ute.id],
      [`i regnet tränar man vid dockan inne (${regn?.id === inne.id ? 'inne' : 'ute'})`, regn?.id === inne.id],
      [`påbudet Bygg hirdhus gör hirdhuset mer akut (${akutUtan.toFixed(2)} → ${akutMed.toFixed(2)})`, akutMed > akutUtan + 0.25],
      [`med påbudet byggs hirdhuset runt dockan (${hh ? `${hh.w}×${hh.h}` : 'inget'}, dockan under tak: ${runt ? 'ja' : 'nej'})`, runt],
    ];
  },
};

type K = SIM.Uppstallning['kampar'][number];
const kampe = (id: number, sida: 0 | 1, x: number, y: number, st: Partial<K['st']> = {}): K => ({ id, namn: `K${id}`, sida, st: { styrka: 10, uthallighet: 10, mod: 10, smidighet: 10, skicklighet: 10, ...st }, vapen: 'yxa', klader: [], fart: 1, x, y });

SCENARIER.stridsvana = {
  text: 'Steg 15.5.4: stridsvanan är ett tal per person från 0 till 1, som växer efter varje strid (kolumnen vana i AVSIKTER) och med träningen upp mot 0,4, bleknar (raden stridsvanan i TAKTER) och ger mer mod i början av striden och mindre modfall. En strid till döds ger mer än ett slagsmål och en lek nästan inget, den som tränar i 40 timmar kommer inte över 0,4, efter 40 dygn utan strid (40 år i spelet) är ungefär en tredjedel kvar, i arenan flyr den vane mer sällan mot en övermakt (två), och samma pass med slag på 1 och 2 sekunder ger samma vana (allt räknas per tid)',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 10);
    const [a, b, c] = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen);
    for (const p of [a, b, c]) p!.vana = undefined;
    SIM.vanaAvStrid(a!, 'doda'); SIM.vanaAvStrid(b!, 'slagsmal'); SIM.vanaAvStrid(c!, 'lek');
    const [vd, vs, vl] = [a!.vana ?? 0, b!.vana ?? 0, c!.vana ?? 0];
    // 40 timmars träning vid dockan
    const t = SIM.createState(6, START); klockan(t, 10); const d = medBank(t, 'docka'), q = SIM.living(t).find(p => SIM.ageOf(p, t.now) >= SIM.ALDER.vuxen)!; q.vana = undefined;
    tranaTimmar(t, q, d, 40);
    const vTran = q.vana ?? 0;
    // blekningen: 40 dygn i bitar om fyra timmar
    a!.vana = 0.6;
    for (let i = 0; i < 40 * 6; i++) SIM.vanaBleknar(s, 4 * 3600);
    const kvar = (a!.vana ?? 0) / 0.6;
    // arenan: en mot två, med och utan vana. Modet håller hen kvar före första slaget (steg 16.3.184: ensam mot tre drar man sig undan)
    const flyr = (vana: number) => {
      let n = 0;
      for (let i = 0; i < 150; i++) {
        const st = SIM.stridTillSlut(SIM.nyStrid({ avsikt: 'skada', w: 20, h: 10, kampar: [kampe(1, 0, 8, 5, { vana, mod: 20 }), kampe(2, 1, 11, 4), kampe(3, 1, 11, 6)] }, i * 7919 + 3));
        const k = st.kampar.find(x => x.id === 1)!;
        if (k.lage === 'flykt' || k.lage === 'borta' || k.lage === 'ger') n++;
      }
      return n;
    };
    const flyrOvan = flyr(0), flyrVan = flyr(0.8);
    // allt räknas per tid: ett pass stegat i slag på 1 och 2 sekunder ger samma vana, och blekningen likaså
    const slag = (sek: number) => {
      const v = SIM.createState(7, START); klockan(v, 9); const dk = medBank(v, 'docka'), p = SIM.living(v).find(x => SIM.ageOf(x, v.now) >= SIM.ALDER.vuxen)!; p.vana = undefined;
      const tk: SIM.Task = { act: 'trana', phase: 'do', tx: p.x, ty: p.y, until: v.now + 2 * SIM.HOUR, carry: 0, ref: dk.id }; p.task = tk;
      for (let x = 0; x < 2 * 3600; x += sek) { p.rest = 1; SIM.tranaSteg(v, p, tk, sek); }
      SIM.tranaKlar(v, p); const efter = p.vana ?? 0;
      for (let x = 0; x < 12 * 3600; x += sek * 600) SIM.vanaBleknar(v, sek * 600);
      return [efter, p.vana ?? 0];
    };
    const [v2, b2] = slag(2), [v1, b1] = slag(1);
    return [
      [`en strid till döds ger mer än ett slagsmål, och leken nästan inget (${vd.toFixed(3)}, ${vs.toFixed(3)}, ${vl.toFixed(3)})`, vd > vs && vs > vl && vl < 0.01],
      [`40 timmars träning kommer inte över 0,4 (${vTran.toFixed(3)})`, vTran > 0.2 && vTran <= 0.4],
      [`efter 40 dygn utan strid är ungefär en tredjedel kvar (${(kvar * 100).toFixed(0)} %)`, kvar > 0.3 && kvar < 0.4],
      [`i arenan flyr eller ger den vane upp mer sällan mot två (${flyrVan} mot ${flyrOvan} av 150)`, flyrVan < flyrOvan],
      [`med slag på 1 och 2 sekunder blir vanan densamma (${v1.toFixed(4)} och ${v2.toFixed(4)}, bleknad ${b1.toFixed(4)} och ${b2.toFixed(4)})`, v2 > 0 && Math.abs(v1 - v2) < 1e-6 && Math.abs(b1 - b2) < 1e-6],
    ];
  },
};

SCENARIER.vapenstall = {
  text: 'Steg 15.5.2: ett vapen hämtas där det ligger, och valet väger skadan mot vägen (STRID.vapenGang). Två lika byar får samma rövarlarm: byborna går till vapenstället i hirdhuset och hämtar byns vapen, och den som har sitt eget vapen hemma tar det där. Ingen får ett vapen i handen utan att ha varit där det låg',
  kor: () => {
    // två lika byar: i den ena står byns vapen i vapenstället i hirdhuset, i den andra har en bybo sitt eget vapen hemma
    const by = (egetHemma: boolean) => {
      const s = SIM.createState(6, START); klockan(s, 11); tandEld(s); SIM.setAmount(s, 'ved', 100); tandOchFlinta(s); setMat(s, { torrkott: 200 });
      for (const t of SIM.tingOf(s)) if ((SIM.MANNISKOVAPEN as readonly string[]).includes(t.k)) t.helig = -1; // grundarnas egna vapen är inte med i provet
      const h = medHus(s)!; h.fn = 'hirdhus'; SIM.touch(s); SIM.changed(s);
      const r = SIM.gridOf(s).rooms.find(q => q.hus === h.id)!, ledig = r.tiles.filter(i => !SIM.stationRutor(s).at.has(i));
      const satt = (k: string, i: number) => { const t: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k, x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1 }; (s.stationer ??= []).push(t); SIM.touch(s); return t; };
      satt('docka', ledig[0]!); const st = satt('vapenstall', ledig[ledig.length - 1]!);
      const p = SIM.living(s).filter(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)[0]!;
      const v = SIM.newTing(s, 'jarnspjut', 1, egetHemma ? p.id : SIM.BYN); // ett spjut, byns i vapenstället eller hens eget hemma
      const hp = SIM.freeNear(s, st.x - 9.5, st.y + 0.5), hem = egetHemma ? { x: Math.floor(hp.x), y: Math.floor(hp.y) } : { x: st.x, y: st.y };
      v.x = hem.x; v.y = hem.y; v.hos = undefined;
      p.x = st.x + 0.5; p.y = st.y + 10.5; p.x = SIM.freeNear(s, p.x, p.y).x; p.y = SIM.freeNear(s, p.x, p.y).y; // en bit bort från båda
      // rövarlarmet: ett gäng en bit bort, och p är kämpe
      const z = SIM.zoneOf(s)!, f = rovarGang(s, 3, { x: Math.min(SIM.W - 3, z.x + z.w + 30), y: z.y + z.h / 2 }, { anfaller: true }); f.sedd = s.now; f.anfallT = s.now;
      p.pot.mod = 16; p.health = 1; p.larm = { rovare: { t: s.now, vad: 'rovare', storlek: 3, led: 0, varnat: 1 } } as SIM.Person['larm']; p.task = undefined;
      SIM.chooseTask(s, p);
      const tv = (p as { task?: SIM.Task }).task, forst = tv?.act === 'forsvar' && tv.vapenTing === v.id, iHanden = v.hos === p.id;
      let narmast = Infinity, i = 0;
      korTills(s, () => v.hos === p.id || i++ > 400, 900, () => { narmast = Math.min(narmast, Math.hypot(p.x - hem.x - 0.5, p.y - hem.y - 0.5)); });
      const fick = v.hos === p.id;
      return { forst, iHanden, narmast, fick };
    };
    const a = by(false), b = by(true);
    // valet väger skadan mot vägen: ett svärd långt bort är sämre än ett spjut nära
    const s = SIM.createState(6, START); klockan(s, 11);
    for (const t of SIM.tingOf(s)) if ((SIM.MANNISKOVAPEN as readonly string[]).includes(t.k)) t.helig = -1;
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const svard = SIM.newTing(s, 'svard', 1, SIM.BYN), spjut = SIM.newTing(s, 'flintspjut', 1, SIM.BYN);
    const skillnad = (SIM.VAPEN.svard.skada - SIM.VAPEN.flintspjut.skada) / SIM.STRID.vapenGang;
    svard.x = Math.floor(p.x) + Math.ceil(skillnad) + 6; svard.y = Math.floor(p.y); spjut.x = Math.floor(p.x) + 2; spjut.y = Math.floor(p.y); svard.hos = spjut.hos = undefined;
    const langt = SIM.bastaVapen(s, p)?.k;
    svard.x = Math.floor(p.x) + 3;
    const nara = SIM.bastaVapen(s, p)?.k;
    return [
      [`byns spjut i vapenstället: inget i handen direkt (${a.iHanden ? 'i handen' : 'inte i handen'}), hen går dit (${a.narmast.toFixed(1)} rutor som närmast) och tar det (${a.fick ? 'ja' : 'nej'})`, a.forst && !a.iHanden && a.narmast < 2.6 && a.fick],
      [`det egna spjutet hemma: hen går hem (${b.narmast.toFixed(1)} rutor) och tar det (${b.fick ? 'ja' : 'nej'})`, b.forst && !b.iHanden && b.narmast < 2.6 && b.fick],
      [`ett svärd långt bort väger mindre än ett spjut nära (${langt}), och nära tas svärdet (${nara})`, langt === 'flintspjut' && nara === 'svard'],
    ];
  },
};

SCENARIER.stallkvar = {
  text: 'Steg 16.3.494: hirdhusets vapenställ är fullt av olika vapen, och i lagret finns det plats. Den som lyfter ett av dem skulle ställa det i stället igen, så ingen väljer att bära det, vilket av dem det än är. Ett vapen på marken bredvid bärs in',
  kor: () => {
    const slag = ['skold', 'flintspjut', 'bage', 'slunga'];
    const by = (sist: string) => {
      const s = SIM.createState(6, START); klockan(s, 11); tandEld(s);
      for (const t of SIM.tingOf(s)) if (slag.includes(t.k)) t.helig = -1;
      const h = medHus(s)!; h.fn = 'hirdhus'; SIM.touch(s); SIM.changed(s);
      const r = SIM.gridOf(s).rooms.find(q => q.hus === h.id)!, ledig = r.tiles.filter(i => !SIM.stationRutor(s).at.has(i)), i = ledig[ledig.length - 1]!;
      const st: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'vapenstall', x: i % SIM.W, y: Math.floor(i / SIM.W), kvar: 0, inne: 1 };
      (s.stationer ??= []).push(st); SIM.touch(s);
      const fyll = Array.from({ length: SIM.STATION.vapenRymmer - slag.length }, () => 'flintspjut'); // stället är fullt
      const v = [...fyll, ...slag.filter(k => k !== sist), sist].map(k => { const t = SIM.newTing(s, k, 1, SIM.BYN); t.x = st.x; t.y = st.y; t.hos = undefined; return t; });
      SIM.changed(s);
      return { s, st, v };
    };
    const pa = (s: SIM.State, x: number, y: number) => { const j = SIM.haulJob(s); return !!j && Math.floor(j.x) === x && Math.floor(j.y) === y; };
    const flyttas = slag.filter(k => { const b = by(k); return pa(b.s, b.st.x, b.st.y); });
    const b = by('skold'), z = SIM.zoneOf(b.s)!, t = b.v[b.v.length - 1]!;
    const q = SIM.freeNear(b.s, z.x + z.w + 12.5, z.y + 0.5); t.x = Math.floor(q.x); t.y = Math.floor(q.y); SIM.changed(b.s);
    const j = SIM.haulJob(b.s);
    return [
      [`vapnen i stället står kvar, vilket som än ställdes dit sist (${flyttas.join(', ') || 'inget flyttas'})`, !flyttas.length],
      [`vapnet på marken bärs in (${j ? j.why : 'nej'})`, !!j && pa(b.s, t.x, t.y)],
    ];
  },
};

SCENARIER.vidbanken = {
  text: 'Steg 11.1.77: den som slaktar bär fram viltet till slaktbänken i flera vändor. Det som lagts på rutan bredvid bänkens hylla hör till arbetet, och ingen bär tillbaka det medan det pågår. När ingen arbetar där bärs det in på hyllan',
  kor: () => {
    const s = SIM.createState(6, START); klockan(s, 11); tandEld(s);
    const b = medBank(s, 'slaktbank'); b.klar = s.now; SIM.stepByggnader(s); SIM.changed(s);
    const z = SIM.zonesOf(s).find(q => q.stn === b.id);
    if (!z) return [['bänken har en hylla', false]];
    const ruta = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([x, y]) => ({ x: z.x + x!, y: z.y + y! }))
      .find(q => SIM.usable(s, q.x, q.y) && SIM.zoneAt(s, q.x, q.y) < 0 && SIM.isStored(s, q.x, q.y) && !SIM.nagotPa(s, q.x, q.y));
    if (!ruta) return [['en ruta bredvid hyllan', false]];
    SIM.stacksOf(s).push({ k: 'vilt', n: 3, c: 1, x: ruta.x, y: ruta.y }); SIM.changed(s);
    const pa = () => { const j = SIM.haulJob(s); return !!j && Math.floor(j.x) === ruta.x && Math.floor(j.y) === ruta.y; };
    const utan = pa(), p = SIM.living(s)[0]!;
    p.task = { act: 'slakta', phase: 'go', tx: z.x + 0.5, ty: z.y + 0.5, until: s.now + SIM.HOUR, carry: 0, why: '', site: { x: ruta.x + 0.5, y: ruta.y + 0.5 } } as SIM.Task;
    const med = pa();
    return [
      ['viltet bredvid hyllan bärs in när ingen arbetar där', utan],
      ['viltet ligger kvar medan slaktaren bär fram det', !med],
    ];
  },
};

SCENARIER.redskapsruta = {
  text: 'Steg 16.3.197: rutan på slaktbänken där bänkens kniv ligger är stationens. Fiskaren står där i lagret med fulla händer och får en fisk till: den läggs på en ledig ruta i närheten och är fiskarens. Är alla rutor runt om och hela lagret fulla får fisken ändå en plats',
  kor: () => {
    const s = SIM.createState(6, START), { W, H } = SIM; klockan(s, 11); tandEld(s); // W och H efter createState, som sätter kartans storlek
    const b = medBank(s, 'slaktbank'); b.klar = s.now; SIM.stepByggnader(s);
    const p = SIM.living(s).find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!;
    const kn = SIM.addTool(s, 'kniv', p); kn.agare = SIM.BYN; SIM.nyttVid(s, kn); SIM.changed(s);
    const x = kn.x!, y = kn.y!;
    const i = kn.vid === b.id && SIM.isStored(s, x, y) && !SIM.stacksOf(s).some(a => a.x === x && a.y === y);
    if (!i) return [['bänkens kniv ligger på en tom ruta i lagret', false]];
    const fisk = (q: SIM.State) => SIM.stacksOf(q).filter(a => a.k in SIM.FISKAR && a.n > 0), summa = (q: SIM.State) => fisk(q).reduce((n, a) => n + a.n, 0);
    const paKniven = (q: SIM.State) => SIM.stacksOf(q).filter(a => a.x === x && a.y === y).length;
    const fangat = () => Object.keys(SIM.FISKAR).reduce((n, k) => n + (s.stat?.['fisk_' + k] ?? 0), 0);
    // en ensam och pigg fiskare med fler stenar i händerna än hen orkar bära: hen står på knivens ruta och fiskar i byns fiskevatten tills hen fått något
    s.people = [p]; Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 });
    const sp = SIM.spotFor(s, 'fiske', p), fore = summa(s), f0 = fangat();
    for (let n = 0; n < 600 && fangat() === f0; n++) {
      p.x = x + 0.5; p.y = y + 0.5;
      p.task = { act: 'fiske', phase: 'do', tx: sp.x, ty: sp.y, until: s.now + SIM.HOUR, carry: 0, items: { sten: 99 }, prog: SIM.TRY_SEC, why: 'prov', dark: false } as SIM.Task;
      SIM.step(s, 1);
    }
    const nya = fangat() - f0, hog = fisk(s).filter(a => Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= 4);
    // samma by med något på varje ruta i lagret och runt bänken
    const full = SIM.cloneState(s), st = SIM.stacksOf(full);
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      if (!SIM.isStored(full, u, v) && Math.max(Math.abs(u - x), Math.abs(v - y)) > 4 || u === x && v === y || st.some(a => a.x === u && a.y === v)) continue;
      st.push({ k: 'sten', n: SIM.rutaOf('sten'), c: 1, x: u, y: v });
    }
    SIM.changed(full);
    let lediga = 0; // rutor inom fyra steg där inget ligger, utom knivens
    for (let v = y - 4; v <= y + 4; v++) for (let u = x - 4; u <= x + 4; u++) if (!(u === x && v === y) && !st.some(a => a.x === u && a.y === v)) lediga++;
    const f1 = summa(full), antal = (q: SIM.State) => fisk(q).length, h1 = antal(full);
    SIM.laggPaRutan(full, 'gadda', 1, x, y, { [p.id]: 1 });
    return [
      [`fiskaren fick ${nya} fisk, och lika många ligger på marken (${summa(s) - fore})`, nya > 0 && summa(s) - fore === nya],
      ['fisken ligger nära och är fiskarens', hog.some(a => (a.ag?.[p.id] ?? 0) >= 1)],
      [`inget ligger ovanpå bänkens kniv (${paKniven(s)})`, paKniven(s) === 0],
      [`ingen ruta inom fyra steg är ledig (${lediga})`, lediga === 0],
      [`när allt runt om är fullt får gäddan ändå en plats (${summa(full) - f1} fisk till, ${antal(full) - h1} hög till)`, summa(full) - f1 === 1],
      [`inte heller då ligger något ovanpå kniven (${paKniven(full)})`, paKniven(full) === 0],
    ];
  },
};

SCENARIER.deladhog = {
  lang: true,
  text: 'Steg 16.1.174 och 16.3.494: sten som flera familjer äger ligger i en familjs kista. Bara de andras sten bärs ut till byns lager, och familjens ligger kvar i kistan, så att den inte bärs ut och hem om och om igen. En hög där ingen av ägarna har sin kista på rutan och en hög med en enda ägare bärs ut hela',
  kor: () => {
    const by = (del: (p: number, r: number, q: number) => SIM.Del) => {
      const s = SIM.createState(6, START); klockan(s); tandEld(s); medHus(s); setMat(s, { torrkott: 200 });
      const p = SIM.living(s).find(x => SIM.ageOf(x, s.now) >= SIM.ALDER.vuxen)!, r = SIM.living(s).find(x => x !== p && !SIM.isFamily(p, x))!, q = nyInvanare(s, 'k', 30);
      // tre familjer under hela provet: den bästa vännen räknas som familj (isFamily) och får ta in sin sten i kistan, så ingen får någon.
      // Det här spärras för att stenen inte ska lämna sin ägare: byten, gåvor och lån mellan familjerna (de är osams, REL.osams) och rovdjur
      // (ägaren tar sten ur kistan för att kasta på dem)
      const skilda = () => { const folk = SIM.living(s); for (const x of folk) x.bast = undefined; for (const x of folk) for (const y of folk) if (x !== y && !SIM.isFamily(x, y) && !SIM.isFamily(y, x)) SIM.getRel(s, x, y).op = -40; s.vargar = []; s.bjornFalld = SIM.yearNo(s); }; skilda();
      const familjer = [[p, r], [p, q], [r, q]].every(([a, b]) => !SIM.isFamily(a!, b!) && !SIM.isFamily(b!, a!));
      const b = SIM.bedTile(s, p)!, rum = SIM.roomAt(s, b % SIM.W, Math.floor(b / SIM.W))!;
      const fri = rum.tiles.find(i => !SIM.stationAt(s, i % SIM.W, Math.floor(i / SIM.W)) && !SIM.living(s).some(x => SIM.bedTile(s, x) === i))!;
      const kista: SIM.Station = { id: s.nextStation = (s.nextStation ?? 0) + 1, k: 'kista', x: fri % SIM.W, y: Math.floor(fri / SIM.W), kvar: 0, inne: 1, ag: p.id };
      SIM.stationerOf(s).push(kista); s.byggV = (s.byggV ?? 0) + 1;
      const ag = del(p.id, r.id, q.id), n = Object.values(ag).reduce((m, v) => m + v, 0);
      SIM.stacksOf(s).push({ k: 'sten', n, c: 1, x: kista.x, y: kista.y, ag }); SIM.changed(s);
      return { s, p, r, q, skilda, familjer, kista, n };
    };
    const prov = (del: (p: number, r: number, q: number) => SIM.Del, timmar: number) => {
      const { s, p, r, q, skilda, familjer, kista, n } = by(del);
      const iKistan = (a: { k: string; x: number; y: number }) => a.k === 'sten' && a.x === kista.x && a.y === kista.y;
      const summa = (inne: boolean, vem?: number[]) => SIM.stacksOf(s).filter(a => a.k === 'sten' && (inne ? iKistan(a) : !iKistan(a) && SIM.isStored(s, a.x, a.y))).reduce((m, a) => m + (vem ? vem.reduce((d, o) => d + (a.ag?.[o] ?? 0), 0) : a.n), 0);
      // varje gång det ligger mindre sten i kistan än nyss har någon lyft ur den, och det som mest har legat i byns lager av de andras
      // (det kan bli mer än det som bars ut: de samlar egen sten också)
      let lyft = 0, ute = 0, forra = n;
      kor(s, timmar, () => { skilda(); const nu = summa(true); if (nu < forra - 1e-6) lyft++; forra = nu; ute = Math.max(ute, summa(false, [r.id, q.id])); });
      return { familjer, lyft, ute, egen: summa(true, SIM.living(s).filter(x => x === p || SIM.isFamily(p, x)).map(x => x.id)), andras: summa(true, [r.id, q.id]) };
    };
    const a = prov((p, r, q) => ({ [p]: 18, [r]: 1, [q]: 1 }), 24), b = prov((_, r, q) => ({ [r]: 2, [q]: 2 }), 12), c = prov((_, r) => ({ [r]: 4 }), 12), d = prov(p => ({ [p]: 18 }), 12);
    // slingan: en börda med bara familjens sten går hem till kistan igen (backSpot). När de andra äger en enda av stenarna lyfts bara den,
    // hur mycket den som bär än orkar, och den går till byns lager
    const bordor = [8, 9, 10].map(orkar => {
      const { s, p, r, kista } = by((p, r) => ({ [p]: 19, [r]: 1 }));
      const t = { act: 'bara', phase: 'do', tx: kista.x + 0.5, ty: kista.y + 0.5, carry: 0, until: s.now } as unknown as SIM.Task;
      SIM.pickUp(s, p, t, b => (b.sten ?? 0) <= orkar * SIM.viktOf('sten') + 1e-9, new Set(['sten']));
      const till = SIM.backSpot(s, t);
      return { orkar, n: t.items?.sten ?? 0, andras: t.ag?.sten?.[r.id] ?? 0, hem: Math.floor(till.x) === kista.x && Math.floor(till.y) === kista.y };
    });
    return [
      ['ägarna är tre personer i tre familjer', a.familjer],
      [`de andras sten bärs ut ur kistan (${a.andras} av 2 kvar) till byns lager (${a.ute} av 2)`, a.andras === 0 && a.ute >= 2],
      [`familjens sten ligger kvar i kistan (${a.egen} av 18)`, a.egen === 18],
      [`den bärs inte ut och hem om och om igen (${a.lyft} lyft på ett dygn)`, a.lyft >= 1 && a.lyft <= 2],
      [`högen där ingen av ägarna har sin kista på rutan bärs ut hel (${b.andras} av 4 kvar, ${b.ute} i byns lager, ${b.lyft} lyft)`, b.andras === 0 && b.ute >= 4 && b.lyft <= 2],
      [`högen med en enda ägare som inte har sin kista där bärs ut hel (${c.andras} av 4 kvar, ${c.ute} i byns lager, ${c.lyft} lyft)`, c.andras === 0 && c.ute >= 4 && c.lyft <= 2],
      [`när de andra äger en enda av tjugo stenar lyfts bara den, och den går inte tillbaka till kistan (${bordor.map(b => `orkar ${b.orkar}: ${b.n} sten, ${b.andras} av de andras, ${b.hem ? 'hem igen' : 'bort från kistan'}`).join('; ')})`, bordor.every(b => b.n === 1 && b.andras === 1 && !b.hem)],
      [`familjens egen hög i sin kista ligger kvar (${d.egen} av 18, ${d.lyft} lyft)`, d.egen === 18 && d.lyft === 0],
    ];
  },
};

SCENARIER.hird = {
  text: 'Steg 15.5.5: påbudet Ta upp i hirden säger hur mycket av matens överskott byn lägger på hirden, och överskottet jämfört med det hirden redan äter väger in i hersirens vilja att fråga och i hirdmannens värde, utan något tak. Med mycket mat tas några upp, och den som har små barn eller trivs med sitt arbete säger oftare nej. Med påbudet Ingen eller utan överskott tas ingen upp, när förrådet töms lämnar hirdmän och en hungrig hirdman skaffar mat, den som blir ovän med hersiren lämnar, hirdmännen tränar och vaktar mer, i en ledarstrid står de med hersiren och den som går emot får intrycket edsbrytare, och när hersiren dör stannar bara de vars värde ändå är över noll, också utan någon ny hersir (steg 16.1.82)',
  kor: () => {
    // en by med en hersir, påbudet Stor och mycket mat över målet
    const ny = (pab: number, mat: number) => {
      const s = SIM.createState(8, START); klockan(s, 21); tandEld(s); SIM.setAmount(s, 'ved', 200); tandOchFlinta(s);
      for (let i = 0; i < 5; i++) nyInvanare(s, i % 2 ? 'k' : 'm', 24 + i * 3);
      setMat(s, { torrkott: mat }); SIM.changed(s);
      const vuxna = SIM.living(s).filter(p => SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen).sort((a, b) => a.id - b.id);
      const h = vuxna[0]!, l = vuxna[1]!;
      const st = (s.styre ??= {} as NonNullable<SIM.State['styre']>);
      st.ledare = l.id; st.ministrar = { hersir: h.id }; st.pabud = { ...(st.pabud ?? {}), hird: pab } as NonNullable<SIM.State['styre']>['pabud'];
      for (const p of vuxna) { p.hunger = 0.9; p.habit = {}; }
      return { s, h, l, vuxna };
    };
    const rik = ny(1, 3000); SIM.hirdDygn(rik.s);
    const medRik = SIM.hirdmannen(rik.s).length, andel = SIM.hirdAndel(rik.s);
    const stolta = SIM.hirdmannen(rik.s).filter(p => SIM.harTanke(p, ['svorEd'], rik.s.now)).length; // eden gör hirdmannen stolt (steg 16.1.131)
    // små barn och ett arbete man trivs med ger lägre värde
    const p0 = rik.vuxna.find(p => !p.hird && p !== rik.h) ?? rik.vuxna[2]!;
    const bas = SIM.hirdVarde(rik.s, p0, rik.h, 1, false);
    p0.habit = { fiske: 10 };
    const trivs = SIM.hirdVarde(rik.s, p0, rik.h, 1, false); p0.habit = {};
    // Ingen, och utan överskott
    const ingen = ny(0, 3000); SIM.hirdDygn(ingen.s);
    const tom = ny(1, 0); SIM.hirdDygn(tom.s);
    // förrådet töms: hirdmännen lämnar
    setMat(rik.s, {}); SIM.changed(rik.s); SIM.hirdDygn(rik.s);
    const efterTomt = SIM.hirdmannen(rik.s).length;
    // ovän med hersiren: lämnar
    const ov = ny(1, 600); SIM.hirdDygn(ov.s);
    for (let m = 600; m > 0 && SIM.matVarde(ov.s, SIM.hirdmannen(ov.s).length) > -0.4; m -= 5) { setMat(ov.s, { torrkott: m }); SIM.changed(ov.s); } // maten räcker knappt: eden och relationen avgör
    const ovan = SIM.hirdmannen(ov.s)[0];
    let ovanV = 0; if (ovan) { SIM.getRel(ov.s, ovan, ov.h).op = -100; ovanV = SIM.hirdVarde(ov.s, ovan, ov.h, SIM.hirdmannen(ov.s).length, true); SIM.hirdDygn(ov.s); }
    // hirdmännen tränar och vaktar mer: plikten i valet av vakt, och i poängen för att träna
    const v = ny(1, 3000); SIM.hirdDygn(v.s); medBank(v.s, 'docka'); klockan(v.s, 10); v.s.seder.v.fejd = 1; v.s.delning = { andel: 1 }; // byn delar allt: ingen behöver egen mat
    const hm = SIM.hirdmannen(v.s), ej = v.vuxna.filter(p => !p.hird && p !== v.h);
    const valda: Record<string, number> = {}; const andelTrana = (folk: SIM.Person[]) => { let n = 0, t = 0; for (let i = 0; i < 20; i++) for (const p of folk) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; SIM.chooseTask(v.s, p); t++; const a = (p as { task?: SIM.Task }).task?.act ?? '-'; valda[a] = (valda[a] ?? 0) + 1; if (a === 'trana') n++; } return n / Math.max(1, t); };
    const tranaHird = andelTrana(hm), tranaEj = andelTrana(ej), lustV = SIM.tranaLust(v.s), stv = SIM.tranaStationer(v.s).length;
    // en hungrig hirdman skaffar mat: plikten förbjuder inget annat arbete
    const hun = hm[0]; let hungrigGor = '';
    if (hun) { setMat(v.s, {}); Object.assign(hun, { hunger: 0.1, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); hun.task = undefined; SIM.chooseTask(v.s, hun); hungrigGor = (hun as { task?: SIM.Task }).task?.act ?? ''; setMat(v.s, { torrkott: 3000 }); }
    // nattvakten är ett jobb (steg 16.3.317): plikten höjer hirdmannens poäng för vakten, så att hen tar passet oftare
    klockan(v.s, 23); let vakter = 0, hirdVakt = 0;
    for (let i = 0; i < 20; i++) {
      for (const p of v.vuxna) { Object.assign(p, { hunger: 0.9, rest: 0.9, social: 0.9, toa: 0.9, torst: 0.9, warm: 0.9, health: 1 }); p.task = undefined; }
      const ordning = [...v.vuxna.slice(i % v.vuxna.length), ...v.vuxna.slice(0, i % v.vuxna.length)]; // var och en väljer först lika ofta
      for (const p of ordning) SIM.chooseTask(v.s, p);
      for (const p of v.vuxna) if ((p as { task?: SIM.Task }).task?.act === 'vakt') { vakter++; if (p.hird) hirdVakt++; }
    }
    const hirdAndel = hm.length / Math.max(1, v.vuxna.length);
    // ledarstriden: hirdmannen står med hersiren när eden och det hen tycker om hersiren väger mer än det hen tycker om den andra
    const ls = ny(1, 3000); SIM.hirdDygn(ls.s);
    const [a, b] = SIM.hirdmannen(ls.s), andra = ls.vuxna.find(p => p !== ls.h && p !== ls.l && !p.hird)!;
    let medH = false, emot = false, edsb = false, edsKron = '';
    if (a && b) {
      SIM.getRel(ls.s, a, ls.h).op = 30; SIM.getRel(ls.s, a, andra).op = 0;
      SIM.getRel(ls.s, b, ls.h).op = -80; SIM.getRel(ls.s, b, andra).op = 90;
      medH = SIM.hirdMedHersir(ls.s, a, ls.h, andra); emot = !SIM.hirdMedHersir(ls.s, b, ls.h, andra);
      const n0 = ls.s.hist?.kronika.length ?? 0;
      SIM.brytEd(ls.s, b, ls.h); edsKron = (ls.s.hist?.kronika ?? []).slice(n0).find(x => x[2] === 'k_edsbrott' && x[1].includes(b.name))?.[1] ?? ''; edsb = !!ls.h.intryck?.some(e => e.om === b.id && e.k === 'edsbrytare') || SIM.living(ls.s).some(q => q.intryck?.some(e => e.om === b.id && e.k === 'edsbrytare'));
    }
    // hersiren dör: eden är borta, och nästa hersir har bara dem vars värde ändå är över noll
    const d = ny(1, 900); SIM.hirdDygn(d.s);
    const fore = SIM.hirdmannen(d.s);
    const nasta = d.vuxna.find(p => !p.hird && p !== d.h)!;
    d.h.health = 0; d.h.died = d.s.now; d.s.styre!.ministrar = { hersir: nasta.id };
    for (const [i, p] of fore.entries()) SIM.getRel(d.s, p, nasta).op = i === 0 ? -100 : 60;
    SIM.hirdDygn(d.s);
    const stannar = fore.filter(p => p.hird), utanEd = stannar.every(p => p.hird!.ed !== d.h.id);
    // hersiren dör och ingen ny väljs (steg 16.1.82): när överskottet tar slut lämnar hirdmännen inom några dygn, med mycket mat stannar de
    const utan = (mat: number) => {
      const u = ny(1, 3000); SIM.hirdDygn(u.s);
      const med = SIM.hirdmannen(u.s).length;
      u.h.health = 0; u.h.died = u.s.now; u.s.styre!.ministrar = {};
      setMat(u.s, mat ? { torrkott: mat } : {}); SIM.changed(u.s);
      for (let i = 0; i < 3; i++) SIM.hirdDygn(u.s);
      return { med, kvar: SIM.hirdmannen(u.s).length, hersir: SIM.hersirNu(u.s) };
    };
    const slut = utan(0), mycket = utan(3000);
    return [
      [`med påbudet Stor och mycket mat tas några upp (${medRik} av ${rik.vuxna.length - 1}, påbudet ${andel.toFixed(2)})`, medRik >= 1 && medRik < rik.vuxna.length - 1],
      [`den som svär eden blir stolt (${stolta} av ${medRik} har tanken)`, medRik > 0 && stolta === medRik],
      [`ett brutet löfte står i krönikan under Styre ("${edsKron}")`, edsKron.length > 0],
      [`den som trivs med sitt arbete har lägre värde (${bas.toFixed(2)} → ${trivs.toFixed(2)})`, trivs < bas],
      [`med påbudet Ingen tas ingen upp (${SIM.hirdmannen(ingen.s).length}), och utan överskott inte heller (${SIM.hirdmannen(tom.s).length})`, SIM.hirdmannen(ingen.s).length === 0 && SIM.hirdmannen(tom.s).length === 0],
      [`när förrådet töms lämnar hirdmän (${medRik} → ${efterTomt})`, efterTomt < medRik],
      [`den som blir ovän med hersiren lämnar (${ovan ? (ovan.hird ? 'stannade' : 'lämnade') : 'ingen med'}, värdet ${ovanV.toFixed(2)}, maten ${SIM.matVarde(ov.s, 1).toFixed(2)})`, !!ovan && !ovan.hird],
      [`hirdmännen tränar mer (${(tranaHird * 100).toFixed(0)} % mot ${(tranaEj * 100).toFixed(0)} %, lusten ${lustV.toFixed(2)}, ${stv} station)`, hm.length > 0 && tranaHird > tranaEj],
      [`en hungrig hirdman skaffar mat i stället för att träna (${hungrigGor})`, !!hungrigGor && hungrigGor !== 'trana' && hungrigGor !== 'vakt'],
      [`hirdmännen tar nattens vakt oftare än andra (${hirdVakt} av ${vakter} pass på 20 nätter, de är ${Math.round(100 * hirdAndel)} % av de vuxna)`, vakter > 0 && hirdVakt / vakter > hirdAndel],
      [`i en ledarstrid står den som tycker om hersiren med hen, och den som går emot blir edsbrytare (${medH}, ${emot}, ${edsb})`, medH && emot && edsb],
      [`hersiren dör och överskottet tar slut: hirdmännen lämnar utan att någon ny hersir väljs (${slut.med} → ${slut.kvar})`, slut.med >= 1 && slut.kvar === 0 && !slut.hersir],
      [`med mycket mat stannar de som har värde över noll (${mycket.med} → ${mycket.kvar})`, mycket.kvar >= 1 && !mycket.hersir],
      [`när hersiren dör finns ingen ed kvar, och bara de vars värde är över noll stannar hos nästa (${fore.length} → ${stannar.length})`, fore.length >= 2 && stannar.length >= 1 && stannar.length < fore.length && utanEd],
    ];
  },
};
