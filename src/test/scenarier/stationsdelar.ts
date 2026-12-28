// Stationer i flera delar (steg 9.4.1–9.4.2): en provstation i tre delar som bara finns under scenariot
import { createState, W, inMap, gridOf, type StationDef, type Station } from '../../sim';
import * as SIM from '../../sim';
import { START } from '../kor';
import { SCENARIER, annanSlump, flyttaKlart, iRing, testBy, klockan, kor, medBank, medHus, medVatska, medVatten, setFood, tandEld } from './hjalp';

// den första platsen i ring runt byns mitt där rutorna är fria (ingen station, inget rum, brukbar mark)
type Fri = (x: number, y: number, w: number, h: number) => boolean;
const friPlats = (s: SIM.State, duger: (fri: Fri, x: number, y: number) => boolean) => {
  const fri: Fri = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!inMap(x + i, y + j) || !SIM.usable(s, x + i, y + j, true) || SIM.stationAt(s, x + i, y + j) || SIM.roomAt(s, x + i, y + j)) return false; return true; };
  return iRing(SIM.bynsMitt(s), 4, 30, 24, (x, y) => duger(fri, x, y) && { x, y });
};

SCENARIER.stationsdelar = {
  text: 'Steg 9.4.1–9.4.2: en station kan bestå av delar som står och vrids var för sig. Den byggs i en rad, varje del tar sina rutor, man arbetar vid delen med arbete, hela stationen flyttas med alla delar, och den går att arbeta vid bara när alla delar står i samma rum',
  kor: () => {
    const REG = SIM.STATIONER as Record<string, StationDef>;
    REG.provdelar = { ...REG.flatarbank, namn: 'Provbänk', delar: [{ namn: 'Bänken', w: 2, h: 1, arbete: true }, { namn: 'Stället', w: 1, h: 1 }, { namn: 'Baljan', w: 1, h: 1 }] };
    try {
      const s = createState(1, START);
      medHus(s);
      const at = friPlats(s, (fri, x, y) => fri(x, y, 4, 1) && fri(x, y + 3, 8, 3));
      if (!at) return [['en fri plats för provstationen', false]];
      const t: Station = { id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'provdelar', x: at.x, y: at.y, kvar: 0, delar: SIM.delarIRad('provdelar', at.x, at.y) };
      (s.stationer ??= []).push(t); s.byggV = (s.byggV ?? 0) + 1;
      const rad = SIM.delarAv(t).map(q => `${q.x - at!.x},${q.y - at!.y} ${q.w}×${q.h}`).join(' | ');
      const iRad = rad === '0,0 2×1 | 2,0 1×1 | 3,0 1×1' && SIM.storlekAv(t).w === 4 && [0, 1, 2, 3].every(i => SIM.stationAt(s, at!.x + i, at!.y) === t);
      const vid = SIM.vidStation(t), vidBank = Math.abs(vid.x - (at.x + 1)) < 1e-9 && Math.abs(vid.y - (at.y + 1.1)) < 1e-9;
      // baljan flyttas för sig, och bänken vrids där den står
      const flytt = SIM.flyttaDel(s, t, 2, at.x + 5, at.y + 4);
      const gammal = SIM.stationAt(s, at.x + 3, at.y) === undefined, ny = SIM.stationAt(s, at.x + 5, at.y + 4) === t, bbox = SIM.storlekAv(t);
      const vrid = SIM.flyttaDel(s, t, 0, at.x, at.y, true), vriden = SIM.delarAv(t)[0].w === 1 && SIM.delarAv(t)[0].h === 2 && SIM.stationAt(s, at.x, at.y + 1) === t;
      const krock = !SIM.flyttaDel(s, t, 1, at.x, at.y); // på bänken: får inte plats
      const helUte = SIM.helStation(s, t) && SIM.stationFor(s, 'tvinna') === t;
      // hela stationen flyttas: alla delar lika långt
      const fore = SIM.delarAv(t).map(q => [q.x - t.x, q.y - t.y]), helFlytt = SIM.flyttaStation(s, t, t.x + 1, t.y + 1), efter = SIM.delarAv(t).map(q => [q.x - t.x, q.y - t.y]);
      const sammaForm = helFlytt && JSON.stringify(fore) === JSON.stringify(efter);
      // en del inne i huset och resten ute: inte hel, och ingen kan arbeta vid den
      const golv = gridOf(s).rooms.flatMap(r => r.tiles).find(i => !SIM.stationAt(s, i % W, Math.floor(i / W)) && !SIM.sittAt(s, i % W, Math.floor(i / W)));
      const inne = golv !== undefined && SIM.flyttaDel(s, t, 1, golv % W, Math.floor(golv / W));
      const delad = inne && !SIM.helStation(s, t) && SIM.stationFor(s, 'tvinna') === undefined;
      // delarna utan egen tid delar stationens tid (steg 12.1.230): smedjan tar sina 20 minuter, inte en minut per del
      const sm = REG.smedja, smMin = [0, 1].map(i => SIM.delMin(sm, i)), ok = REG.ortkok;
      const tid230 = smMin.every(m => m === sm.min / 2) && SIM.stationMin(sm) === sm.min && SIM.stationMin(ok) === ok.delar!.reduce((a, q) => a + (q.min ?? 0), 0);
      return [
        [`delarna utan egen tid delar stationens tid: smedjans ässja och städ ${smMin.join(' + ')} min av ${sm.min} (steg 12.1.230)`, tid230],
        [`stationen byggs med delarna i en rad och varje del tar sina rutor (${rad})`, iRad],
        ['man arbetar framför delen med arbete (bänken)', vidBank],
        [`en del flyttas för sig och tar sina nya rutor (rutan runt delarna ${bbox.w} × ${bbox.h})`, flytt && gammal && ny && bbox.w === 6 && bbox.h === 5],
        ['en del vrids ett kvarts varv där den står', vrid && vriden],
        ['en del får inte ställas på en annan del', krock],
        ['med alla delar ute är stationen hel och går att arbeta vid', helUte],
        ['hela stationen flyttas med alla delar lika långt', sammaForm],
        [`med en del inne i huset och resten ute är den inte hel, och ingen arbetar vid den (${golv === undefined ? 'inget golv' : inne ? 'delen står inne' : 'fick inte plats inne'})`, delad],
      ];
    } finally { delete REG.provdelar; }
  },
};

SCENARIER.ortkokdelar = {
  text: 'Steg 9.4.3: örtköket står i tre delar, härden med krukan, torkstället med örterna och bänken med morteln, och går att arbeta vid först när alla delar står i samma rum',
  kor: () => {
    const s = createState(1, START);
    medHus(s);
    const at = friPlats(s, (fri, x, y) => fri(x, y, 3, 3));
    if (!at) return [['en fri plats för örtköket', false]];
    const t: Station = { id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'ortkok', x: at.x, y: at.y, kvar: 0, delar: SIM.delarIRad('ortkok', at.x, at.y) };
    (s.stationer ??= []).push(t); s.byggV = (s.byggV ?? 0) + 1;
    const namn = SIM.delarAv(t).map(q => q.del?.namn).join(', '), arbete = SIM.arbetsDel(t).del?.namn;
    const ute = SIM.helStation(s, t) && SIM.stationFor(s, 'koka_salva') === t;
    // härden in i huset: delarna står i olika rum, och ingen kokar där
    const golv = gridOf(s).rooms.flatMap(r => r.tiles).find(i => [0, 1].every(j => { const x = i % W, y = Math.floor(i / W) + j; return !SIM.stationAt(s, x, y) && !SIM.sittAt(s, x, y) && SIM.roomAt(s, x, y); }));
    const inne = golv !== undefined && SIM.flyttaDel(s, t, 0, golv % W, Math.floor(golv / W));
    const delad = inne && !SIM.helStation(s, t) && SIM.stationFor(s, 'koka_salva') === undefined;
    // och ut igen bredvid de andra: hel igen
    const ater = SIM.flyttaDel(s, t, 0, at.x, at.y) && SIM.helStation(s, t) && SIM.stationFor(s, 'koka_salva') === t;
    // en sparad by med ett örtkök i ett stycke får delarna i en rad där det stod
    const g: Station = { id: t.id + 1, k: 'ortkok', x: 0, y: 0, kvar: 0 };
    const sp = { ...s, v: 28, stationer: [g] } as typeof s;
    SIM.migrate(sp);
    return [
      [`örtköket har tre delar (${namn}) och man arbetar vid bänken (${arbete})`, namn === 'Härden, Torkstället, Bänken' && arbete === 'Bänken'],
      ['med alla delar ute går det att koka salva där', ute],
      [`med härden inne i huset och resten ute går det inte (${golv === undefined ? 'inget golv' : inne ? 'härden står inne' : 'fick inte plats inne'})`, delad],
      ['med härden tillbaka bredvid de andra går det igen', ater],
      [`ett sparat örtkök i ett stycke får delarna i en rad (${g.delar?.length ?? 0} delar)`, g.delar?.length === 3],
      ...delbyggen(),
    ];
  },
};

// steg 12.1.17: örtkökets delar är tre byggen med eget material och egen arbetstid, som rivs var för sig
function delbyggen(): [string, boolean][] {
  const dl = SIM.STATIONER.ortkok.delar!, rad = dl.map(q => `${q.namn} ${Object.entries(q.av ?? {}).map(([k, n]) => `${n} ${k}`).join(', ')} ${q.min} min`).join(' | ');
  const summa = dl.reduce((n, q) => n + (q.min ?? 0), 0) === SIM.RECEPT.ortkok.min && dl.reduce((n, q) => n + (q.av?.sten ?? 0), 0) === SIM.RECEPT.ortkok.av!.sten && dl.reduce((n, q) => n + (q.av?.virke ?? 0), 0) === SIM.RECEPT.ortkok.av!.virke;
  const s = createState(1, START);
  medHus(s);
  const p = s.people[0]; p.skill[SIM.kunnaSkill('station')] = SIM.KUNTAL.mitt; // den vanliga skickligheten: farten 1 (steg 13.9.8)
  const tk = (): SIM.Task => ({ act: 'station', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool: 'ortkok' });
  for (const k of ['sten', 'virke']) SIM.setAmount(s, k, 0);
  SIM.setAmount(s, 'sten', 4);
  // ett påbörjat örtkök där ingen del har tagit sitt material än (platsen väljs i byggplanen, här står det på en fri plats ute)
  const fri = (x: number, y: number) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (!inMap(x + i, y + j) || !SIM.usable(s, x + i, y + j, true) || SIM.stationAt(s, x + i, y + j) || SIM.roomAt(s, x + i, y + j)) return false; return true; };
  const c = SIM.bynsMitt(s);
  let at: { x: number; y: number } | undefined;
  for (let r = 4; r < 30 && !at; r++) for (let k = 0; k < 24 && !at; k++) { const x = Math.round(c.x + Math.cos(k / 24 * 6.283) * r), y = Math.round(c.y + Math.sin(k / 24 * 6.283) * r); if (fri(x, y)) at = { x, y }; }
  if (!at) return [['en fri plats för örtköket', false]];
  const t: Station = { id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'ortkok', x: at.x, y: at.y, kvar: 20 * SIM.MIN, delar: SIM.delarIRad('ortkok', at.x, at.y)!.map((q, i) => ({ ...q, kvar: dl[i].min! * SIM.MIN })) };
  (s.stationer ??= []).push(t); s.byggV = (s.byggV ?? 0) + 1;
  const t1 = tk(); SIM.startStation(s, p, t1);
  const forsta = t1.ref === t.id && t.delar![0].mat === 1 && !t.delar![1].mat && SIM.amountOf(s, 'sten') === 0 && Math.abs(t.kvar - 20 * SIM.MIN) < 1e-6 && Math.abs(t1.until - s.now - 8 * SIM.MIN) < 1e-6;
  // härden byggs klar: stationen är inte klar, och nästa del vill ha virke
  SIM.workStation(s, p, t1, 8 * 60); SIM.finishStation(s, p, t1);
  const hard = !t.delar![0].kvar && !SIM.isKlar(t) && Math.abs(t.kvar - 12 * SIM.MIN) < 1e-6 && SIM.nastaAv('ortkok', t).virke === 1 && !SIM.nastaAv('ortkok', t).sten;
  const t2 = tk(); SIM.startStation(s, p, t2);
  const utanVirke = t2.ref === undefined && !t.delar![1].mat;
  SIM.setAmount(s, 'virke', 2);
  for (let i = 0; i < 2; i++) { const q = tk(); SIM.startStation(s, p, q); SIM.workStation(s, p, q, 6 * 60); SIM.finishStation(s, p, q); }
  const klar = SIM.isKlar(t) && SIM.amountOf(s, 'virke') === 0 && SIM.helStation(s, t) && SIM.stationFor(s, 'koka_salva') === t;
  // torkstället rivs: örtköket är inte klart, och torkstället byggs igen med ett nytt virke
  t.eld = { ved: 1, lit: 1 };
  const riv = SIM.rivDel(s, t, 1) && !SIM.isKlar(t) && SIM.stationFor(s, 'koka_salva') === undefined && SIM.nastaAv('ortkok', t).virke === 1 && !!t.eld;
  const rivHard = SIM.rivDel(s, t, 0) && !t.eld; // elden hör till härden
  // ett halvbyggt örtkök från förr har tagit allt material: arbetet kvar ligger på de sista delarna
  const g: Station = { id: 99, k: 'ortkok', x: 0, y: 0, kvar: 10 * SIM.MIN, delar: SIM.delarIRad('ortkok', 0, 0) };
  const sp = { ...createState(1, START), v: 59, stationer: [g] } as SIM.State;
  SIM.migrate(sp);
  const mig = !g.delar![0].kvar && Math.abs((g.delar![1].kvar ?? 0) - 4 * SIM.MIN) < 1e-6 && Math.abs((g.delar![2].kvar ?? 0) - 6 * SIM.MIN) < 1e-6 && g.delar!.slice(1).every(q => q.mat === 1);
  return [
    [`varje del är ett eget bygge (${rad}), tillsammans som örtkökets recept`, rad === 'Härden 4 sten 8 min | Torkstället 1 virke 6 min | Bänken 1 virke 6 min' && summa],
    ['örtköket börjar med härden: stenarna tas, virket inte, och arbetet är härdens 8 minuter', forsta],
    ['när härden är klar är örtköket inte klart, och nästa del vill ha ett virke', hard],
    ['utan virke blir det inget arbete på torkstället', utanVirke],
    ['med virke byggs torkstället och bänken, och sedan går det att koka där', klar],
    ['en del rivs för sig: örtköket är inte klart, och delen byggs igen med sitt material', riv],
    ['elden hör till härden och släcks när den rivs', rivHard],
    ['ett halvbyggt örtkök från förr får arbetet kvar på de sista delarna', mig],
  ];
}

SCENARIER.brannolja = {
  text: 'Steg 12.1.16: brännoljan och rökelsen kokas bara i örtköket, med elden tänd, som salvan och tjäran',
  kor: () => {
    const s = createState(1, START);
    medHus(s);
    const acts = ['koka_olja', 'koka_rokelse'] as const;
    const iBara = acts.every(a => SIM.STATIONER.ortkok.bara!.includes(a));
    const utan = acts.every(a => !SIM.kanGoras(s, a));
    const fri = (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!inMap(x + i, y + j) || !SIM.usable(s, x + i, y + j, true) || SIM.stationAt(s, x + i, y + j) || SIM.roomAt(s, x + i, y + j)) return false; return true; };
    const c = SIM.bynsMitt(s);
    let at: { x: number; y: number } | undefined;
    for (let r = 4; r < 30 && !at; r++) for (let k = 0; k < 24 && !at; k++) { const x = Math.round(c.x + Math.cos(k / 24 * 6.283) * r), y = Math.round(c.y + Math.sin(k / 24 * 6.283) * r); if (fri(x, y, 3, 3)) at = { x, y }; }
    if (!at) return [['en fri plats för örtköket', false]];
    const t: Station = { id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'ortkok', x: at.x, y: at.y, kvar: 0, delar: SIM.delarIRad('ortkok', at.x, at.y) };
    (s.stationer ??= []).push(t); s.byggV = (s.byggV ?? 0) + 1;
    const med = acts.every(a => SIM.kanGoras(s, a) && SIM.stationFor(s, a) === t);
    const p = s.people[0], v = SIM.vidStation(t);
    p.x = v.x; p.y = v.y;
    const tk = (a: string): SIM.Task => ({ act: a as SIM.Act, phase: 'do', tx: p.x, ty: p.y, until: s.now + 5 * SIM.MIN, carry: 0, why: '' });
    // utan ved och med kall eld blir det inget arbete; med ved tänds elden först
    SIM.setAmount(s, 'ved', 0);
    const kall = acts.every(a => SIM.eldaForst(s, p, tk(a)) === false) && !SIM.stationBrinner(t);
    SIM.setAmount(s, 'ved', 10);
    const tand = SIM.eldaForst(s, p, tk('koka_olja')), brinner = SIM.stationBrinner(t);
    const igen = SIM.eldaForst(s, p, tk('koka_rokelse'));
    return [
      ['brännoljan och rökelsen görs bara i örtköket, som salvan och tjäran', iBara && SIM.STATIONER.ortkok.bara!.includes('koka_salva') && SIM.STATIONER.ortkok.bara!.includes('koka_tjara')],
      ['utan örtkök går de inte att koka', utan],
      ['med ett helt örtkök kokas de där', med],
      ['med kall eld och ingen ved blir det inget arbete', kall],
      [`med ved tänds elden först (${tand} min) och brinner sedan, så nästa kokning börjar direkt (${igen} min)`, typeof tand === 'number' && tand > 0 && brinner && igen === 0],
    ];
  },
};

SCENARIER.slojdbankar = {
  text: 'Slöjdbänkarna (steg 12.1.150): behovet räknas ur arbetet som väntar vid bänken (det antal som saknas av det som görs där gånger receptets minuter, steg 12.1.212) i stället för en per tolv vuxna; en bänk till byggs när mer väntar än bänkarna hinner',
  kor: () => {
    const s = createState(1, START);
    medHus(s);
    const bank = (n: number) => { s.stationer = (s.stationer ?? []).filter(t => t.k !== 'flatarbank'); for (let i = 0; i < n; i++) (s.stationer ??= []).push({ id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'flatarbank', x: 1 + 3 * i, y: 1, kvar: 0 } as Station); s.byggV = (s.byggV ?? 0) + 1; };
    // det som väntar i byn: bristen i projekten gånger minuterna, för det som görs vid bänken
    bank(1);
    // (steg 12.1.212) omgångarna som saknas gånger minuterna, och recepten hittas genom projektets handling (repet tvinnas)
    const gor = SIM.STATIONER.flatarbank.gor as readonly string[];
    let vantat = 0; const nan: string[] = [], med1: string[] = [];
    for (const g of SIM.PROJEKT_LIST) { const ko = SIM.PROJEKT[g].ko; if (!ko || !gor.includes(ko.act)) continue; med1.push(ko.act); const b = SIM.bristNu(s, g); if (Number.isNaN(b)) nan.push(g); if (b > 0) vantat += ko.saknas(s) * ko.min; }
    const vid = SIM.koKrok.vid(s, 'flatarbank');
    const utanKo = gor.filter(a => !med1.includes(a));
    s.projektSaknar = { ...s.projektSaknar, rep: { beh: 3, n: 3, b: 1 } }; // repet görs när ett projekt behöver det (steg 13.8.4): här tre
    const rep = SIM.PROJEKT.rep.ko!, repSaknas = Math.ceil(SIM.villHaAv(s, 'rep') - SIM.amountOf(s, 'rep') - 1e-9);
    const hinner = SIM.STATION.hinner; // det gemensamma talet för alla arbetsstationer (steg 16.3.159)
    // med ett bestämt arbete som väntar
    const med = (min: number, n: number) => { const f = SIM.koKrok.vid; SIM.koKrok.vid = () => min; try { bank(n); return SIM.stationBrist(s, 'flatarbank'); } finally { SIM.koKrok.vid = f; } };
    return [
      [`arbetet som väntar vid bänken räknas ur projekten (${vid.toFixed(1)} minuter, väntat ${vantat.toFixed(1)}${nan.length ? `; brist som inte går att räkna hoppas över: ${nan.join(', ')}` : ''})`, Math.abs(vid - vantat) < 1e-9 && Number.isFinite(vid)],
      [`allt som görs vid bänken finns i kön genom projektens handling${utanKo.length ? ` (saknas: ${utanKo.join(', ')})` : ''}`, utanKo.length === 0],
      [`repet räknas i antal: ${repSaknas} rep saknas gånger ${rep.min} minuter`, rep.act === 'tvinna' && rep.saknas(s) === Math.max(0, repSaknas) && repSaknas > 1],
      // utan bänk gäller samma regel som för varje station byn saknar (steg 16.1.157, 16.3.159): den är värd arbetet som väntar vid den
      ['utan slöjdbänk och utan arbete som väntar vill byn ingen', med(0, 0) === 0],
      ['utan slöjdbänk vill byn ha en när en timme arbete väntar', med(SIM.STATION.forstaHinner, 0) === 1],
      ['en bänk räcker när mindre väntar än den hinner', med(hinner * 0.8, 1) === 0],
      [`mer än en bänk hinner: byn vill ha en till (${med(hinner * 1.5, 1)})`, med(hinner * 1.5, 1) > 0],
      ['med två bänkar är det nog', med(hinner * 1.5, 2) === 0],
      ['antalet vuxna avgör inte längre', !('perVuxna' in SIM.STATIONER.flatarbank)],
    ];
  },
};
SCENARIER.kladmaterial = {
  text: 'Steg 12.1.20: materialet till kläderna. Ett plagg som väntar på läder, lintyg eller ylle ärver genom projektet som gör materialet (garvningen, vävningen), och skinnet det i sin tur väntar på hämtas genom jakten (KALLA i projekt.ts). Tygets plagg vill byn ha när någon kan väva, också innan tyget finns, och det projekten saknar gör linet mer värt att så (grodaPoang i odling.ts)',
  kor: () => {
    const s = createState(1, START);
    medHus(s);
    const p = s.people.find(q => SIM.ageOf(q, s.now) >= SIM.ALDER.vuxen)!, f = SIM.dangers(s);
    for (const id of ['skinnklader', 'garvning', 'kniv', 'flatarbank']) (p.tek ??= {})[id] = 1;
    SIM.setAmount(s, 'skinn', 0); SIM.setAmount(s, 'talg', 5);
    (s.stationer ??= []).push({ id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'garvning', x: 1, y: 5, kvar: 0, delar: SIM.delarIRad('garvning', 1, 5) } as Station); s.byggV = (s.byggV ?? 0) + 1;
    const jakt = SIM.hamtas('skinn')?.act === 'jakt' && SIM.hamtas('radjursskinn')?.act === 'jakt';
    const viaGarvning = SIM.fattas(s, p, 'garva', f), lader = SIM.arv(s, p, 'lader', f);
    // jakten efter skinn räknar hur många som fattas (steg 12.1.220): tre skinn fattas, en jägare är ute: en till går; tre ute: ingen
    const andra = s.people.filter(q => q !== p && SIM.alive(q)).slice(0, 3);
    s.projektSaknar = { skinn: { beh: 3, n: 3, b: 0.8 } };
    andra[0].task = { act: 'jakt', phase: 'go', tx: 0, ty: 0, until: s.now + 1e6, carry: 0, why: '', hamtar: 'skinn' } as unknown as SIM.Task;
    const enUte = SIM.arv(s, p, 'skinn', f)?.sak;
    for (const q of andra) q.task = { act: 'jakt', phase: 'go', tx: 0, ty: 0, until: s.now + 1e6, carry: 0, why: '', hamtar: 'skinn' } as unknown as SIM.Task;
    const treUte = SIM.arv(s, p, 'skinn', f)?.sak;
    for (const q of andra) q.task = undefined; s.projektSaknar = undefined;
    // hur många slöjdbänkar byn vill ha prövas i scenariot slojdbankar (steg 12.1.150)
    // linet: utan tyg och utan vävare vill byn inga tunikor; med en vävare vill den en var, och bristen följer kedjan bakåt
    const tunikor = () => SIM.REDSKAPMAL.tunika(s);
    const utanVavare = tunikor();
    for (const q of SIM.living(s)) (q.tek ??= {}).vavstol = 0.5; // halvvägs lärd: ingen kan väva än (steg 12.1.205)
    const halvLard = tunikor();
    for (const q of SIM.living(s)) for (const id of ['vavstol', 'slanda', 'lin', 'odling']) (q.tek ??= {})[id] = 1;
    const medVavare = tunikor();
    SIM.setAmount(s, 'lintyg', 0); SIM.setAmount(s, 'trad', 0); SIM.setAmount(s, 'lin', 0); SIM.setAmount(s, 'ratlin', 0);
    s.projektSaknar = { lintyg: { beh: 3, n: 3, b: 0.8 } };
    const lin = SIM.projektenSaknar(s, 'ratlin'), med = SIM.grodaPoang(s, 'lin');
    s.projektSaknar = undefined;
    const utan = SIM.grodaPoang(s, 'lin'), korn = SIM.projektenSaknar(s, 'ratlin');
    // tråden i förrådet räcker till tyget: då saknas inget rått lin (steg 12.1.206); en tråd för lite och linet behövs igen
    s.projektSaknar = { lintyg: { beh: 3, n: 3, b: 0.8 } };
    SIM.setAmount(s, 'trad', 9); const medTrad = SIM.projektenSaknar(s, 'ratlin');
    SIM.setAmount(s, 'trad', 8); const nastanTrad = SIM.projektenSaknar(s, 'ratlin');
    s.projektSaknar = undefined; SIM.setAmount(s, 'trad', 0);
    return [
      ['skinnen hämtas genom jakten', jakt],
      [`tre skinn fattas: med en jägare ute går en till (${enUte}), med tre ute ingen (${treUte})`, enUte === 'skinn' && treUte === undefined && andra.length === 3],
      [`garvningen väntar på skinn (${viaGarvning}), och lädret ärver genom garvningen till jakten efter skinn (${lader?.sak})`, viaGarvning === 'skinn' && lader?.sak === 'skinn'],
      [`utan tyg och vävare vill byn inga tunikor (${utanVavare}), inte heller när vävningen är halvvägs lärd (${halvLard}), med en vävare en var (${medVavare})`, utanVavare === 0 && halvLard === 0 && medVavare === SIM.living(s).length],
      [`lintyget projekten saknar ger det råa linet värde genom kedjan (${lin}, utan brist ${korn})`, lin === 0.8 && korn === 0],
      [`med tråd nog till tyget i förrådet saknas inget rått lin (${medTrad}), med en tråd för lite saknas det igen (${nastanTrad})`, medTrad === 0 && nastanTrad === 0.8],
      [`linet är mer värt att så när projekten saknar tyg (${med.toFixed(2)} mot ${utan.toFixed(2)})`, med > utan * 1.5],
    ];
  },
};

// steg 16.1.162: fångstbänken står inne i tre delar, bänken, stubben och korgen, och fällorna görs först när alla tre står i samma rum
SCENARIER.fangstdelar = {
  text: 'Steg 16.1.162: fångstbänken står inne och är tre delar som byggs var för sig, bänken med kniven och senan, stubben och korgen med vidjorna, med samma material och tid som förut. En mjärde går att göra först när alla tre står i samma rum, och en fångstbänk ute i en sparad by får sina delar och plockas isär för att byggas inne',
  kor: () => {
    const dl = SIM.STATIONER.fangstbank.delar!, rad = dl.map(q => `${q.namn} ${Object.entries(q.av ?? {}).map(([k, n]) => `${n} ${k}`).join(', ')} ${q.min} min`).join(' | ');
    const sum = (k: string) => dl.reduce((n, q) => n + (q.av?.[k] ?? 0), 0);
    const samma = dl.reduce((n, q) => n + (q.min ?? 0), 0) === SIM.RECEPT.fangstbank.min && sum('virke') === SIM.RECEPT.fangstbank.av!.virke && sum('grenar') === SIM.RECEPT.fangstbank.av!.grenar;
    const s = createState(1, START);
    medHus(s);
    const p = s.people[0]; p.skill[SIM.kunnaSkill('station')] = SIM.KUNTAL.mitt;
    // delarna på lediga golvrutor i husets rum, var för sig (bänken med golv framför sig, där man arbetar)
    const r = gridOf(s).rooms[0], rum = new Set(r?.tiles ?? []), tagna = new Set<number>();
    const ledig = (x: number, y: number, w: number, h: number, fram: boolean) => { for (let j = 0; j < h + (fram ? 1 : 0); j++) for (let i = 0; i < w; i++) { const k = (y + j) * W + x + i; if (!rum.has(k) || tagna.has(k) || SIM.stationAt(s, x + i, y + j) || (s.stackar ?? []).some(a => a.x === x + i && a.y === y + j)) return false; } return true; };
    const i0 = r?.tiles.find(k => ledig(k % W, Math.floor(k / W), 3, 2, true)), delar = i0 === undefined ? [undefined] : SIM.delarIRad('fangstbank', i0 % W, Math.floor(i0 / W))!; // i en rad, som byggplanen ställer dem
    if (!r || delar.some(q => !q)) return [['plats i huset för fångstbänkens delar', false]];
    const t: Station = { id: (s.nextStation = (s.nextStation ?? 0) + 1), k: 'fangstbank', x: delar[0]!.x, y: delar[0]!.y, inne: 1, kvar: SIM.RECEPT.fangstbank.min * SIM.MIN, delar: delar.map((q, i) => ({ ...q!, kvar: dl[i].min! * SIM.MIN })) };
    (s.stationer ??= []).push(t); s.byggV = (s.byggV ?? 0) + 1;
    SIM.setAmount(s, 'virke', 2); SIM.setAmount(s, 'grenar', 2);
    const tk = (): SIM.Task => ({ act: 'station', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool: 'fangstbank' });
    const bygg = () => { const q = tk(); SIM.startStation(s, p, q); if (q.ref !== t.id) return false; SIM.workStation(s, p, q, (q.until - s.now) / 1000 + 1); SIM.finishStation(s, p, q); return true; };
    const tva = bygg() && bygg();
    const inteAn = !SIM.isKlar(t) && SIM.stationFor(s, 'mjarde') === undefined;
    const tre = bygg() && SIM.isKlar(t) && SIM.helStation(s, t);
    const iRum = new Set(SIM.delarAv(t).map(q => SIM.roomAt(s, q.x, q.y)?.id ?? -1));
    const kan = tre && SIM.stationFor(s, 'mjarde') === t && iRum.size === 1 && !iRum.has(-1);
    // en fångstbänk i ett stycke ute i en sparad by
    const s2 = createState(1, START); const hus2 = medHus(s2); if (hus2) { hus2.fn = 'verkstad'; SIM.touch(s2); } // ett hus där ingen sover, så att fångstbänken får plats inne
    const fri = (x: number, y: number) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) if (!inMap(x + i, y + j) || !SIM.usable(s2, x + i, y + j, true) || SIM.stationAt(s2, x + i, y + j) || SIM.roomAt(s2, x + i, y + j)) return false; return true; };
    const ute = iRing(SIM.bynsMitt(s2), 4, 30, 24, (x, y) => fri(x, y) && { x, y });
    if (!ute) return [['en plats ute för den sparade fångstbänken', false]];
    const g: Station = { id: (s2.nextStation = (s2.nextStation ?? 0) + 1), k: 'fangstbank', x: ute.x, y: ute.y, kvar: 0 };
    (s2.stationer ??= []).push(g); s2.byggV = (s2.byggV ?? 0) + 1; s2.v = 73;
    SIM.migrate(s2);
    SIM.stepStationer(s2);
    return [
      [`varje del är ett eget bygge (${rad}), tillsammans som receptet`, rad === 'Bänken 1 virke 10 min | Stubben 1 virke 5 min | Korgen 2 grenar 5 min' && samma],
      ['med två delar byggda går det inte att göra en mjärde', tva && inteAn],
      [`när alla tre står i samma rum går det (${iRum.size} rum)`, kan],
      [`en sparad fångstbänk ute får tre delar (${g.delar?.length ?? 0}) och plockas isär för att byggas inne (${g.isar ?? (g.flytt ? 'bärs' : 'inget mål')})`, g.delar?.length === 3 && (g.isar !== undefined || !!g.flytt)],
    ];
  },
};

// steg 16.1.166: delarna i en station står fristående i rummet, med golv emellan, när det finns plats
SCENARIER.delarisar = {
  text: 'Steg 16.1.166: ett örtkök och en smedja byggs i ett hus med plats. Ingen del rör en annan, alla delar står i samma rum, stationen är hel och går att arbeta vid. I ett hus där det bara finns plats tätt intill står delarna kant i kant och stationen går att använda',
  kor: () => {
    const rader: [string, boolean][] = [];
    const rors = (t: Station) => { const r = SIM.delarAv(t); return r.some((a, i) => r.some((b, j) => j > i && a.x - 1 < b.x + b.w && b.x < a.x + a.w + 1 && a.y - 1 < b.y + b.h && b.y < a.y + a.h + 1)); };
    const bygg = (s: SIM.State, k: SIM.StationSlag, act: SIM.Act) => {
      const p = s.people[0]; p.skill[SIM.kunnaSkill('station')] = SIM.KUNTAL.mitt;
      for (const [m, n] of Object.entries((SIM.STATIONER[k] as StationDef).av ?? {})) SIM.setAmount(s, m, SIM.amountOf(s, m) + n);
      const tk = (): SIM.Task => ({ act: 'station', phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, why: '', tool: k });
      let t: Station | undefined;
      for (let n = 0; n < 4; n++) { const q = tk(); SIM.startStation(s, p, q); t = SIM.stationById(s, q.ref); if (!t) break; SIM.workStation(s, p, q, (q.until - s.now) / 1000 + 1); SIM.finishStation(s, p, q); if (SIM.isKlar(t)) break; }
      if (!t || !SIM.isKlar(t)) return { t, ok: false, rum: 0, rors: true, kan: false };
      const rum = new Set(SIM.delarAv(t).map(q => SIM.roomAt(s, q.x, q.y)?.id ?? -1));
      return { t, ok: true, rum: rum.has(-1) ? 0 : rum.size, rors: rors(t), kan: SIM.helStation(s, t) && SIM.stationFor(s, act) === t && SIM.framFri(s, t) };
    };
    // ett hus med plats: en verkstad där ingen sover
    const s = createState(1, START); const hus = medHus(s); if (hus) { hus.fn = 'verkstad'; SIM.touch(s); }
    const ok = bygg(s, 'ortkok', 'koka_salva');
    rader.push([`örtkökets delar står med golv emellan i ett och samma rum (${ok.t ? SIM.delarAv(ok.t).map(q => `${q.x},${q.y}`).join(' | ') : 'inget örtkök'})`, ok.ok && !ok.rors && ok.rum === 1]);
    rader.push(['örtköket är helt och där går att koka salva och örtte', ok.kan && SIM.kanGoras(s, 'koka_salva') && SIM.kanGoras(s, 'koka_te')]);
    const s3 = createState(1, START); const hus3 = medHus(s3); if (hus3) { hus3.fn = 'verkstad'; SIM.touch(s3); } // ett eget hus åt smedjan
    const sm = bygg(s3, 'smedja', 'smida');
    rader.push([`smedjans ässja och städ står med golv emellan i samma rum (${sm.t ? SIM.delarAv(sm.t).map(q => `${q.x},${q.y}`).join(' | ') : 'ingen smedja'})`, sm.ok && !sm.rors && sm.rum === 1]);
    rader.push(['vid smedjan går det att smida', sm.kan]);
    // ett hus där det bara finns plats tätt intill: golvet fylls så att bara örtkökets rad (3 × 2 och raden framför) är kvar
    const s2 = createState(1, START); const hus2 = medHus(s2); if (hus2) { hus2.fn = 'verkstad'; SIM.touch(s2); }
    const at = SIM.siteInne(s2, 'ortkok');
    if (at) {
      const r = SIM.roomAt(s2, at.x, at.y)!, w = at.rot ? 2 : 3, h = at.rot ? 3 : 2, kvar = new Set<number>();
      for (let j = 0; j <= h; j++) for (let i = 0; i < w; i++) kvar.add((at.y + j) * W + at.x + i);
      // en hög på varje annan golvruta som inte ligger vid dörren (golvet nås ändå inte längre: högarna är bara i vägen här)
      const fyll = r.tiles.filter(k => !kvar.has(k) && !SIM.stationAt(s2, k % W, Math.floor(k / W)));
      const delar = SIM.delarIRum({ ...s2, stackar: [...(s2.stackar ?? []), ...fyll.map(k => ({ x: k % W, y: Math.floor(k / W) } as never))] }, 'ortkok', at);
      const rad = SIM.delarIRad('ortkok', at.x, at.y, at.rot);
      rader.push([`utan plats emellan står delarna kant i kant (${delar?.map(q => `${q.x},${q.y}`).join(' | ')})`, JSON.stringify(delar) === JSON.stringify(rad)]);
    } else rader.push(['en plats inne för örtköket i det andra huset', false]);
    return rader;
  },
};

// ---------- en station är värd det som bara går att göra vid den (steg 16.3.456, stationsvarde.ts) ----------
const GRUND = ['kniv', 'yxa', 'rep', 'kruka', 'korg', 'flatarbank', 'slaktbank'];
// byn: ett hus, elden, mat och material, och de vuxna kan bara GRUND och tek
const by = (...tek: string[]) => byPa(6, ...tek);
const byPa = (fro: number, ...tek: string[]) => {
  const s = createState(fro, START); klockan(s, 8); medHus(s); tandEld(s);
  for (const p of SIM.living(s)) p.tek = Object.fromEntries([...GRUND, ...tek].map(t => [t, 1]));
  medBank(s, 'slaktbank'); medBank(s, 'flatarbank'); SIM.addTool(s, 'yxa', SIM.living(s)[0]!); SIM.addTool(s, 'kniv', SIM.living(s)[0]!);
  for (let i = 0; i < 3; i++) { SIM.addTool(s, 'lerkruka_liten', SIM.living(s)[0]!).hos = undefined; medVatten(s); }
  s.arbTim = { jakt: 4 }; // byn jagar, så att pilbågen sparar tid (redskapVikt)
  fyll(s); rakna(s);
  return s;
};
const fyll = (s: SIM.State) => { setFood(s, 400); for (const [k, n] of Object.entries({ ved: 60, grenar: 60, torrgras: 40, sten: 20, virke: 12, ben: 20, talg: 10, rep: 6, skinn: 10, flinta: 6 })) if (SIM.amountOf(s, k) < n / 2) SIM.setAmount(s, k, n); };
const rakna = (s: SIM.State) => { s.arbBehov = undefined; SIM.stationsVardenRakna(s); };
SCENARIER.stationsvarde = {
  lang: true,
  text: 'Steg 16.3.456: medan byn inte har någon färdig station av en sort väger den minst summan av vikten × bristen för de projekt som bara går att göra där och som någon vuxen kan, och de som behöver något byn bara kan få därifrån (s.stationsVikt, räknat en gång i timmen med projektens brist). En by som kan salvan, benlimmet och tjäran men saknar örtkök värderar örtköket högre än samma by där ingen kan något av dem, bygger det klart och kokar limmet där, och när det står är vikten den vanliga. Två lika byar där bara den ena kan kälken, pilbågen och skölden värderar snickarbänken olika. Örtköket byggs klart tidigare än i samma by där det som väntar inte räknas. Det vars material, redskap eller behållare byn varken har eller kan skaffa ger ingen vikt. Ett projekt räknas en gång per station också när flera led leder till det, och en kedja som leder tillbaka till stationen räknas en gång och tar slut',
  kor: () => {
    const vikt = (s: SIM.State, k: string) => SIM.viktNu(s, SIM.PROJEKT[k]!);
    const egen = (k: string) => SIM.PROJEKT[k]!.vikt;
    const rad = (s: SIM.State, k: string) => SIM.stationsVantar(s)[k] ?? [];
    const visa = (r: SIM.StationsVantar[]) => r.map(q => `${q.k} ${q.v.toFixed(2)}`).join(', ') || 'inget';
    const antal = (r: SIM.StationsVantar[], k: string) => r.filter(q => q.k === k).length;
    const summa = (r: SIM.StationsVantar[]) => r.reduce((a, q) => a + q.v, 0);

    // 1. örtköket i en by som kan det som kokas där, och i samma by där ingen kan något av det
    const kan = by('ortkok', 'lakesalva'), utan = by(), rKan = rad(kan, 'ortkok');
    const vKan = SIM.projektVarde(kan, 'ortkok'), vUtan = SIM.projektVarde(utan, 'ortkok');
    // en halvbyggd är inte färdig: det som väntar räknas ändå, och bara det som är kvar kostar
    const halv = SIM.cloneState(kan), ht = medBank(halv, 'ortkok'); ht.kvar = 5 * SIM.MIN; rakna(halv);
    const vHalv = vikt(halv, 'ortkok');
    // två led: pilbågen och skölden görs vid snickarbänken men behöver benlimmet, som byn bara kan få från örtköket
    const led = by('ortkok', 'lakesalva', 'snickarbank', 'skold', 'bage'), rLed = rad(led, 'ortkok');
    const lim = SIM.cloneState(led); for (let i = 0; i < 2; i++) medVatska(lim, SIM.living(lim)[0]!, 'lerkruka_liten', 'benlim', 1); rakna(lim);

    // 2. byn lever: en testby där örtköket står påbörjat eller har en plats, med material, vatten och kläder (det som fattas av dem går
    // annars före). Samma by levs två gånger: som den är, och utan det som väntar på stationerna (s.stationsVikt töms innan någon
    // hinner välja efter den). Örtköket ska stå färdigt tidigare i den första, och limmet kokas där
    const lev = testBy(25, b => !SIM.harStation(b, 'ortkok') && (SIM.stationerOf(b).some(t => t.k === 'ortkok') || !!SIM.stationSite(b, 'ortkok')));
    const vux = SIM.living(lev).filter(p => !p.gast && SIM.ageOf(p, lev.now) >= SIM.ALDER.vuxen);
    for (const p of vux) p.tek = { ...p.tek, ortkok: 1, lakesalva: 1 };
    for (const k of Object.keys(SIM.PLAGG)) if (SIM.GORS[k]) for (const p of vux) SIM.newTing(lev, SIM.GORS[k]![0]!, 1, p.id);
    for (let i = 0; i < 3; i++) SIM.addTool(lev, 'lerkruka_liten', vux[0]!).hos = undefined;
    const levNed = (s: SIM.State, vantar: boolean, limma: boolean) => {
      let tim = 0, stod = -1, kokt = -1, raknad = false;
      const limNu = () => SIM.vatskaAv(s, 'benlim'), limFore = limNu();
      while (tim < 96 && (stod < 0 || limma && kokt < 0)) {
        fyll(s); if (!SIM.harReceptVatten(s)) medVatten(s);
        kor(s, 1, vantar ? undefined : b => { b.stationsVikt = undefined; }); tim++; raknad ||= (s.stationsVikt?.ortkok ?? 0) > egen('ortkok');
        if (stod < 0 && SIM.harStation(s, 'ortkok')) stod = tim;
        if (limNu() > limFore) kokt = tim;
      }
      return { stod, kokt, raknad, vikt: vikt(s, 'ortkok'), kvar: rad(s, 'ortkok').length };
    };
    const jamfor = SIM.cloneState(lev), medV = levNed(lev, true, true), utanV = levNed(jamfor, false, false);

    // 3. två lika byar där bara den ena kan kälken, pilbågen och skölden
    const med = by('snickarbank', 'ortkok', 'slade', 'bage', 'skold'), bara = by('snickarbank', 'ortkok'), rMed = rad(med, 'snickarbank');
    const vMed = SIM.projektVarde(med, 'snickarbank'), vBara = SIM.projektVarde(bara, 'snickarbank');

    // 4. materialet: linet till vävstolen kommer bara från handlarens frön
    const vav = by('vavstol', 'slanda', 'lin', 'tork', 'odling'), rVav = rad(vav, 'vavstol'), viktVav = vikt(vav, 'vavstol');
    SIM.setAmount(vav, 'linfron', 6); rakna(vav);
    const rFro = rad(vav, 'vavstol'), viktFro = vikt(vav, 'vavstol');

    // behållarna: limmet kokas i vatten och hälls i en egen behållare. Byn har ingen, och bara den som kan krukan kan göra en
    const karlby = (lera: number, ...tek: string[]) => {
      const s = by('ortkok', ...tek); s.ting = SIM.tingOf(s).filter(t => !SIM.arBehallare(t.k));
      if (!tek.includes('kruka')) for (const p of SIM.living(s)) delete p.tek!.kruka;
      SIM.setAmount(s, 'lera', lera); rakna(s); return s;
    };
    const kokas = ['koka_lim', 'koka_tjara'], utanKarl = karlby(4), medKruka = karlby(4, 'kruka'), etKarl = karlby(4), tvaKarl = karlby(4);
    medVatska(etKarl, SIM.living(etKarl)[0]!, 'lerkruka_liten', 'vatten', 1);
    for (const v of ['vatten', 'salva']) medVatska(tvaKarl, SIM.living(tvaKarl)[0]!, 'lerkruka_liten', v, 1); // båda upptagna just nu
    const [rUtanK, rMedK, rEtt, rTva] = [utanKarl, medKruka, etKarl, tvaKarl].map(s => { rakna(s); return rad(s, 'ortkok'); }) as SIM.StationsVantar[][];
    // redskapet: vattensäcken sys vid slöjdbänken med bensylen, som ligger där. Byn hämtar vatten, så att säcken sparar tid. Ingen kan göra en, tills någon kan det
    const sybank = (...tek: string[]) => { const s = SIM.cloneState(by('vattensack', ...tek)); s.arbTim = { vatten: 4 }; s.stationer = SIM.stationerOf(s).filter(t => t.k !== 'flatarbank'); s.ting = SIM.tingOf(s).filter(t => t.k !== 'bensyl'); rakna(s); return s; };
    const rUtanS = rad(sybank(), 'flatarbank'), rMedS = rad(sybank('bensyl'), 'flatarbank');

    // 5. kedjorna: recepten ändras bara här. Tvålen vill ha både lim och tjära (två led till samma projekt, och själv kokad i örtköket),
    // och skölden både lim och tvål (två vägar till ett projekt i nästa led)
    const T = SIM.TILLVERKA as Record<string, { av: Record<string, number> }>, R = SIM.SAKER as Record<string, { skaffa?: { av?: Record<string, number> } }>;
    const byt = <V>(andra: () => () => void, f: () => V) => { const ater = andra(); try { return f(); } finally { ater(); } };
    const tAv = (k: string, av: Record<string, number>) => { const g = T[k]!.av; T[k]!.av = av; return () => { T[k]!.av = g; }; };
    const vagar = byt(() => { const a = tAv('koka_tval', { benlim: 1, tjara: 1 }), g = R.skold!.skaffa!.av; R.skold!.skaffa!.av = { ved: 3, benlim: 1, tval: 1 }; return () => { a(); R.skold!.skaffa!.av = g; }; }, () => { rakna(led); return rad(led, 'ortkok'); });
    // limmet vill ha tvål och tvålen lim: ingen av dem går att göra, och det andra räknas som förut
    const rund = byt(() => { const a = tAv('koka_tval', { benlim: 1 }), b = tAv('koka_lim', { tval: 1 }); return () => { a(); b(); }; }, () => { rakna(led); return rad(led, 'ortkok'); });
    // plankorna från klyvplatsen öppnar snickarbänken, och klyvplatsen byggs här själv av plankor: den räknas inte i sin egen summa
    const S = SIM.STATIONER as unknown as Record<string, { av: Record<string, number> }>;
    const klyv = by('klyvplats', 'snickarbank', 'skold', 'ortkok', 'bord');
    const egenKedja = byt(() => { const g = S.klyvplats!.av; S.klyvplats!.av = { ...g, plankor: 2 }; return () => { S.klyvplats!.av = g; }; }, () => rad(klyv, 'klyvplats'));
    rakna(led);

    return [
      [`örtköket väger det som väntar på det (${visa(rKan)}; vikten ${vikt(kan, 'ortkok').toFixed(2)} mot den egna ${egen('ortkok')})`, ['koka_salva', 'koka_lim', 'koka_tjara'].every(k => antal(rKan, k) === 1) && Math.abs(vikt(kan, 'ortkok') - summa(rKan)) < 0.01 && vikt(kan, 'ortkok') > egen('ortkok')],
      [`och är värt mer än i samma by där ingen kan något av dem (${vKan.toFixed(3)} mot ${vUtan.toFixed(3)})`, vKan > vUtan && vikt(utan, 'ortkok') === egen('ortkok')],
      [`ett halvbyggt örtkök väger lika mycket (${vHalv.toFixed(2)}) och är värt mer, eftersom bara det som är kvar kostar`, Math.abs(vHalv - vikt(kan, 'ortkok')) < 0.01 && SIM.projektVarde(halv, 'ortkok') > vKan],
      [`pilbågen och skölden väntar på limmet och räknas i nästa led (${visa(rLed)}), men inte när byn har lim (${visa(rad(lim, 'ortkok'))})`, ['bage', 'skold'].every(k => rLed.some(q => q.k === k && q.led === 2)) && !rad(lim, 'ortkok').some(q => q.led === 2)],
      [`timmen räknar summan i byn som lever: örtköket står klart efter ${medV.stod} timmar, och i samma by utan det som väntar efter ${utanV.stod < 0 ? 'mer än 96' : utanV.stod}`, medV.raknad && !utanV.raknad && medV.stod > 0 && (utanV.stod < 0 || medV.stod < utanV.stod)],
      [`limmet kokas där när örtköket står (efter ${medV.kokt} timmar)`, medV.kokt >= medV.stod && medV.stod > 0],
      [`när örtköket står är vikten den vanliga (${medV.vikt})`, medV.vikt === egen('ortkok') && medV.kvar === 0],
      [`den by som kan kälken, pilbågen och skölden värderar snickarbänken högre (${vMed.toFixed(3)} mot ${vBara.toFixed(3)}: ${visa(rMed)})`, vMed > vBara && ['kalke', 'bage', 'skold'].every(k => antal(rMed, k) === 1)],
      [`utan lin och linfrön ger lintyget ingen vikt åt vävstolen (${visa(rVav)}, ${viktVav}), och med frön gör det det (${visa(rFro)}, ${viktFro})`, !rVav.some(q => q.k === 'vava') && viktVav === egen('vavstol') && antal(rFro, 'vava') === 1 && viktFro > viktVav],
      [`utan behållare, och utan någon som kan göra en, ger det som kokas till en vätska ingen vikt (${visa(rUtanK!)}), men när någon kan krukan och leran finns gör det det (${visa(rMedK!)})`, !rUtanK!.some(q => kokas.includes(q.k)) && kokas.every(k => antal(rMedK!, k) === 1) && vikt(medKruka, 'ortkok') > vikt(utanKarl, 'ortkok')],
      [`limmet behöver en behållare till vattnet och en egen: med en enda räknas bara tjäran (${visa(rEtt!)}), med två räknas båda fast de är upptagna (${visa(rTva!)})`, !rEtt!.some(q => q.k === 'koka_lim') && antal(rEtt!, 'koka_tjara') === 1 && kokas.every(k => antal(rTva!, k) === 1)],
      [`vattensäcken ger slöjdbänken vikt bara när bensylen den sys med går att göra (${visa(rUtanS)}; ${visa(rMedS)})`, !rUtanS.some(q => q.k === 'vattensack') && antal(rMedS, 'vattensack') === 1],
      [`ett projekt som flera led leder till räknas en gång (${visa(vagar)})`, antal(vagar, 'koka_tval') === 1 && antal(vagar, 'skold') === 1 && new Set(vagar.map(q => q.k)).size === vagar.length && Math.abs(summa(vagar) - summa(rLed) - vagar.find(q => q.k === 'koka_tval')!.v) < 0.01],
      [`två saker som behöver varandra ger ingen vikt, och räkningen tar slut (${visa(rund)})`, !rund.some(q => ['koka_lim', 'koka_tval', 'skold', 'bage'].includes(q.k)) && antal(rund, 'koka_salva') === 1],
      [`stationen räknas inte i sin egen summa när den själv behöver det den ger (${visa(egenKedja)})`, antal(egenKedja, 'klyva_plank') === 1 && antal(egenKedja, 'snickarbank') === 1 && !egenKedja.some(q => q.k === 'klyvplats')],
    ];
  },
};

// ---------- en station är också värd teknikerna som kan prövas fram vid den (steg 16.3.486, forsokUtanPlats i teknik.ts) ----------
SCENARIER.stationsforsok = {
  lang: true,
  text: 'Steg 16.3.486: en station byn saknar är också värd de tekniker som någon kunde pröva fram om den stod där, var och en med stationens egen vikt, till hälften när tekniken kan läras på annat sätt. Två lika byar där bara den ena har någon som kunde pröva bågen värderar snickarbänken olika. En teknik som någon redan kan, som kan prövas vid en annan station i byn, vars material inte går att skaffa eller som byn inte har överskott till ger inget. Väntan räknas en gång: bänkens vikt gånger bristen är summan, eller dess egen vikt gånger dess egen brist när den är större. När bänken står väger den som vanligt. I byar som lever, och som inte saknar något som är mer värt än bänken, byggs den tidigare än i samma by där inget går att pröva fram vid den, och där prövar någon sig fram till en av teknikerna. En hungrig by samlar mat före bänken',
  kor: () => {
    const BANK = 'snickarbank', d = SIM.PROJEKT[BANK]!;
    const rad = (s: SIM.State, k = BANK) => (SIM.stationsVantar(s)[k] ?? []).filter(q => q.led === 3);
    const har = (s: SIM.State, tek: string, k = BANK) => rad(s, k).find(q => q.k === tek)?.v ?? 0;
    const varde = (s: SIM.State, k = BANK) => SIM.viktNu(s, SIM.PROJEKT[k]!) * SIM.PROJEKT[k]!.brist(s);
    const visa = (r: SIM.StationsVantar[]) => r.map(q => `${q.k} ${q.v.toFixed(2)}`).join(', ') || 'inget';
    // alla kan bänken, är medelnyfikna och skickliga, men bara en kan det som bågen kräver: skicklig (hant 6) kunde hen pröva den
    const med = (hant: number, andra?: (s: SIM.State) => void) => {
      const s = by(BANK), [a, ...rest] = SIM.living(s);
      for (const p of [a!, ...rest]) { p.skill.hantverk = 6; p.pot.nyfikenhet = 16; }
      if (s.seder) s.seder.v.nyfikenhet = 0;
      a!.tek!.ortkok = 1; a!.skill.hantverk = hant;
      andra?.(s); rakna(s); return s;
    };
    const kan = med(6), utan = med(0), summa = (s: SIM.State) => (SIM.stationsVantar(s)[BANK] ?? []).reduce((x, q) => x + q.v, 0);
    // hela värdet när försöket är enda sättet: raden ändras bara här
    const bage = SIM.TEK.bage!, satt = bage.upptack; let hel = 0;
    bage.upptack = []; try { hel = har(kan, 'bage'); } finally { bage.upptack = satt; }
    const redan = med(6, s => { SIM.living(s)[1]!.tek!.bage = 1; });
    const utanMtrl = med(6, s => { for (const p of SIM.living(s)) { delete p.tek!.rep; } SIM.setAmount(s, 'rep', 0); }), hungrig = med(6, s => setFood(s, 0));
    // teet kan prövas vid örtköket och vid slöjdbänken: med slöjdbänken i byn väntar det inte på örtköket
    const medSlojd = med(6), utanSlojd = med(6, s => { s.stationer = SIM.stationerOf(s).filter(t => t.k !== 'flatarbank'); });
    // väntan räknas en gång: bänkens egen brist (kön) ändras, men inte summan
    const medKo = (min: number, f: () => number) => { const v = SIM.koKrok.vid; SIM.koKrok.vid = () => min; try { return f(); } finally { SIM.koKrok.vid = v; } };
    const kort = medKo(1, () => varde(kan)), lang = medKo(1000, () => varde(kan)), oskicklig = med(0, s => { for (const p of SIM.living(s)) p.skill.hantverk = 0; }), egen = medKo(1000, () => varde(oskicklig)), egenKort = medKo(6, () => varde(oskicklig));
    const enda = med(6); enda.stationsVikt = { [BANK]: d.vikt / 2 };
    const storreEgen = medKo(1000, () => varde(enda)), mindreEgen = medKo(1, () => varde(enda));
    const star = SIM.cloneState(kan); medBank(star, BANK); rakna(star);

    // byn lever: byar med plats för bänken, en i taget, tills bänken byggts tidigare i tre av dem (högst tio). Var och en lever två gånger från samma
    // ögonblick och med samma slump: som den är, och utan att teknikerna vid bänken går att pröva fram (raden forsok i registret är borta medan den byn
    // lever). Alla är skickliga och nyfikna och har kläder, och materialet finns. Det som från början är mer värt än bänken saknar ingen av de två
    // byarna (bristen är 0): bänken vägs mot allt som är värt lika mycket eller mindre, och mycket av det är värt mer än en bänk där inget går att pröva
    const BYAR = 3, MEST = 24, PROVA = 96, tek = SIM.TEKNIK.filter(t => t.forsok?.vid.includes(BANK)), provat = (s: SIM.State) => tek.reduce((n, t) => n + (s.stat?.['forsok_' + t.id] ?? 0), 0);
    const mata: readonly string[] = ['samla', 'jakt', 'fiske'];
    const levande = (fro: number) => {
      const s = byPa(fro, BANK, 'ortkok');
      if (!SIM.stationSite(s, BANK)) return undefined;
      for (const p of SIM.living(s)) { p.skill.hantverk = 6; p.pot.nyfikenhet = 16; }
      if (s.seder) s.seder.v.nyfikenhet = 0;
      for (const k of Object.keys(SIM.PLAGG)) if (SIM.GORS[k]) for (const p of SIM.living(s)) if (!p.gast && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen) SIM.newTing(s, SIM.GORS[k]![0]!, 1, p.id);
      rakna(s); return s;
    };
    // byn lever tills bänken står, högst tim timmar. prova: och vidare tills någon har prövat sig fram vid den, högst PROVA timmar. hungrig: maten
    // tar slut varje timme. Svarar med timmarna tills bänken påbörjats, tills den står, tills försöket är gjort och tills någon skaffar mat
    const levNed = (fran: SIM.State, tim: number, { forsok = true, prova = false, hungrig = false } = {}) => {
      const s = SIM.cloneState(fran), t0 = s.now, fore = provat(s), ut = { borjad: -1, stod: -1, provad: -1, mat: -1 };
      const varde = SIM.projektVarde(fran, BANK), over = SIM.PROJEKT_LIST.filter(k => k !== BANK && SIM.projektVarde(fran, k) > varde).map(k => SIM.PROJEKT[k]!);
      const brist = over.map(q => q.brist), rader = tek.map(t => t.forsok);
      for (const q of over) q.brist = () => 0;
      if (!forsok) for (const t of tek) t.forsok = undefined;
      try {
        for (let h = 0; ut.stod < 0 ? h < tim : prova && ut.provad < 0 && h < PROVA; h++) {
          fyll(s); for (const [k, n] of [['plankor', 12], ['lader', 6]] as const) if (SIM.amountOf(s, k) < n / 2) SIM.setAmount(s, k, n);
          if (hungrig) setFood(s, 0);
          if (!h) rakna(s);
          kor(s, 1, b => {
            const nu = (b.now - t0) / SIM.HOUR, satt = (k: keyof typeof ut, f: () => boolean) => { if (ut[k] < 0 && f()) ut[k] = nu; };
            satt('mat', () => SIM.living(b).some(p => !!p.task && mata.includes(p.task.act)));
            satt('borjad', () => SIM.stationerOf(b).some(t => t.k === BANK));
            satt('stod', () => SIM.harStation(b, BANK));
            if (ut.stod >= 0) satt('provad', () => provat(b) > fore);
          });
        }
      } finally { over.forEach((q, i) => { q.brist = brist[i]!; }); tek.forEach((t, i) => { t.forsok = rader[i]; }); }
      return ut;
    };
    type Ut = ReturnType<typeof levNed>;
    const fore = (a: number, b: number) => a >= 0 && (b < 0 || a < b), par: { med: Ut; utan: Ut; hungrig?: Ut }[] = [];
    const tidigare = () => par.filter(q => fore(q.med.stod, q.utan.stod));
    for (let fro = 1, n = 0; n < 10 && tidigare().length < BYAR && fro <= 60; fro++) {
      const s = levande(fro); if (!s) continue;
      n++;
      const med = levNed(s, MEST, { prova: true }), utan = levNed(s, med.stod < 0 ? MEST : Math.ceil(med.stod), { forsok: false });
      par.push({ med, utan, hungrig: med.stod < 0 ? undefined : levNed(s, Math.max(6, Math.ceil(med.borjad)), { hungrig: true }) });
    }
    const tidig = tidigare(), senare = par.filter(q => fore(q.utan.stod, q.med.stod)).length, hungriga = par.flatMap(q => q.hungrig ? [{ ...q.hungrig, matt: q.med.borjad }] : []);
    const visaT = (v: number[]) => v.map(h => h < 0 ? 'inte än' : h.toFixed(1)).join(', ');

    return [
      [`byn med någon som kunde pröva bågen räknar den (${visa(rad(kan))}) och den andra inte (${visa(rad(utan))})`, har(kan, 'bage') > 0 && har(utan, 'bage') === 0 && har(utan, 'slade') > 0],
      [`och värderar bänken högre (${varde(kan).toFixed(2)} mot ${varde(utan).toFixed(2)})`, SIM.projektVarde(kan, BANK) > SIM.projektVarde(utan, BANK)],
      [`bågen kan också läras av jakt och väger hälften (${har(kan, 'bage').toFixed(2)}); med försöket som enda sätt väger den som bänken (${hel.toFixed(2)} av ${d.vikt})`, Math.abs(hel - d.vikt) < 1e-6 && Math.abs(har(kan, 'bage') - hel / 2) < 1e-6],
      [`en teknik som någon redan kan ger inget (${visa(rad(redan))})`, har(redan, 'bage') === 0],
      [`utan rep, och utan någon som kan göra ett, ger bågen inget (${visa(rad(utanMtrl))})`, har(utanMtrl, 'bage') === 0 && har(utanMtrl, 'slade') === 0],
      [`utan överskott av mat ger försöken inget (${visa(rad(hungrig))})`, rad(hungrig).length === 0],
      [`teet som kan prövas vid slöjdbänken ger inget åt örtköket medan den står (${visa(rad(medSlojd, 'ortkok'))}), men utan den gör det det (${visa(rad(utanSlojd, 'ortkok'))})`, har(medSlojd, 'orte', 'ortkok') === 0 && har(utanSlojd, 'orte', 'ortkok') > 0 && har(utanSlojd, 'orte', 'flatarbank') > 0],
      [`väntan räknas en gång: summan ${summa(kan).toFixed(2)} gäller med kort kö (${kort.toFixed(2)}) och lång (${lang.toFixed(2)})`, Math.abs(kort - summa(kan)) < 0.01 && Math.abs(lang - summa(kan)) < 0.01],
      [`är bänkens egen vikt gånger bristen större gäller den (${storreEgen.toFixed(2)} mot ${mindreEgen.toFixed(2)} med kort kö)`, Math.abs(storreEgen - d.vikt) < 1e-6 && Math.abs(mindreEgen - d.vikt / 2) < 1e-6],
      [`utan något som väntar är värdet som förut, vikten gånger bristen (${egen.toFixed(2)} och ${egenKort.toFixed(2)})`, summa(oskicklig) === 0 && Math.abs(egen - d.vikt) < 1e-6 && Math.abs(egenKort - d.vikt * 6 / SIM.STATION.forstaHinner) < 1e-6],
      [`när bänken står gäller kön (${varde(star).toFixed(2)})`, SIM.viktNu(star, d) === d.vikt && !SIM.stationsVantar(star)[BANK] && Math.abs(d.brist(star) - SIM.stationBrist(star, BANK, true)) < 1e-9],
      [`i byar som lever står bänken efter ${visaT(par.map(q => q.med.stod))} timmar, och i samma byar där inget går att pröva fram vid den efter ${visaT(par.map(q => q.utan.stod))}: tidigare i ${tidig.length} av ${par.length}, senare i ${senare}`, tidig.length === BYAR && senare === 0],
      [`och i de flesta av byarna där den står prövar någon sig fram till en av teknikerna där inom ${PROVA} timmar (efter ${visaT(tidig.map(q => q.med.provad))})`, tidig.filter(q => q.med.provad >= 0).length * 2 > BYAR],
      [`en by som är hungrig samlar mat (efter ${visaT(hungriga.map(q => q.mat))} timmar) före bänken (påbörjad efter ${visaT(hungriga.map(q => q.borjad))}, mot ${visaT(hungriga.map(q => q.matt))} i samma by när den är mätt)`, hungriga.length > 0 && hungriga.every(q => fore(q.mat, q.borjad) && fore(q.matt, q.borjad))],
    ];
  },
};

// ---------- en station är också värd den tid den sparar (steg 16.3.548, stationsTid i projekt.ts) ----------
SCENARIER.tidsvarde = {
  lang: true,
  text: 'Steg 16.3.548: en station byn saknar är också värd tiden den sparar: timmarna om dygnet byn lägger på det som går fortare där (s.arbTim), gånger andelen av tiden den sparar mot händerna eller en annan station byn har, räknat som för redskapen. Av två lika byar är slöjdbänken värd mest i den som har mycket sådant arbete, och tiden ger inget i den som inte har något. En handling som väntar på bänken i ett annat led, eller som inte går att göra alls utan den, räknas inte en gång till. Med en färdig bänk är vikten densamma som före steget. I en by som lever och tvinnar mycket räknas timmarna medan bänken står, och medan den är borta är den värd mer än om tiden inte räknades. Från samma ögonblick står bänken igen tidigare i den byn än i samma by utan timmarna, i fem slumpföljder',
  kor: () => {
    const BANK = 'flatarbank', d = SIM.PROJEKT[BANK]!, fart = SIM.stationDef(BANK)!.fart!, TAL = SIM.PROJEKT_TAL.tidVarde;
    const allt = (s: SIM.State) => SIM.stationsVantar(s)[BANK] ?? [], tid = (s: SIM.State) => allt(s).filter(q => q.led === 4), summa = (r: SIM.StationsVantar[]) => r.reduce((a, q) => a + q.v, 0);
    const visa = (r: SIM.StationsVantar[]) => r.map(q => `${q.k} ${q.v.toFixed(2)}`).join(', ') || 'inget';
    const vikt = (s: SIM.State) => SIM.viktNu(s, d);
    const plats = (s: SIM.State) => { const v = SIM.projektVarde(s, BANK); return { v, nr: 1 + SIM.PROJEKT_LIST.filter(k => SIM.projektVarde(s, k) > v).length }; };
    const grund = by(); grund.stationer = SIM.stationerOf(grund).filter(t => t.k !== BANK); SIM.touch(grund);
    const med = (tim: Record<string, number>, andra?: (s: SIM.State) => void) => { const s = SIM.cloneState(grund); s.arbTim = tim; andra?.(s); rakna(s); return s; };

    // 1. två lika byar: den ena tvinnar rep fyra timmar om dygnet, den andra jagar lika länge
    const mycket = med({ tvinna: 4 }), lite = med({ tvinna: 0.5 }), inget = med({ jakt: 4 });
    const vantat = 4 * (1 - 1 / fart.tvinna!) * TAL;
    // 2. samma arbete en gång: korgen flätas bara vid bänken (led 1 när någon saknar en), så timmarna från när den stod sparar ingen tid
    const korg = med({ tvinna: 4, korg: 4 });
    // en annan station byn har, där repet går lika fort, tar bort tiden bänken sparar (raden i registret ändras bara här)
    const SLAKT = SIM.stationDef('slaktbank')!, fore = SLAKT.fart;
    let annan: SIM.StationsVantar[]; SLAKT.fart = { ...fore, tvinna: fart.tvinna! }; try { annan = tid(mycket); } finally { SLAKT.fart = fore; }
    // 3. med en färdig bänk
    const star = med({ tvinna: 4 }, s => { medBank(s, BANK); }), starUtan = med({}, s => { medBank(s, BANK); });
    const varde = (s: SIM.State) => vikt(s) * d.brist(s);

    // 4. byn lever: en by där de vuxna kan grunderna, och allt rep den tvinnar går åt, så att den tvinnar mycket. Efter ett dygn eller
    // mer plockas bänken isär. Från det ögonblicket lever samma by två gånger i varje slumpföljd: som den är, och utan timmarna i det som går
    // fortare vid bänken (de töms efter varje slag, innan timmen räknar stationens värde), tills bänken står igen
    const lev = testBy(35, b => SIM.stationerOf(b).filter(t => t.k === BANK && SIM.isKlar(t)).length === 1);
    for (const p of SIM.living(lev)) p.tek = Object.fromEntries(GRUND.map(t => [t, 1]));
    const FORT = Object.keys(fart).filter(a => !SIM.ACTS[a as SIM.Act].redskap); // redskapens egna timmar rörs inte
    const timme = (s: SIM.State, varje?: (b: SIM.State) => void) => { fyll(s); if (!SIM.harReceptVatten(s)) medVatten(s); SIM.setAmount(s, 'rep', 0); kor(s, 1, varje); };
    const utanTimmar = (b: SIM.State) => { for (const k of FORT) { delete b.arbTim?.[k]; delete b.arbTimNy?.[k]; } };
    // ett dygn, och längre (högst fyra dygn) tills bänken, om den vore borta, skulle vara värd en femtedel mer för tidens skull: sjukdom, en fest
    // eller kyla kan ta ett helt dygn, och då finns inga timmar att jämföra med, och ibland väntar något annat på bänken som väger mer än tiden
    const utanBank = (b: SIM.State) => { b.stationer = SIM.stationerOf(b).filter(t => t.k !== BANK); SIM.touch(b); return b; };
    const vardTid = (b: SIM.State) => { const s = utanBank(SIM.cloneState(b)); rakna(s); return summa(allt(s)) >= 1.2 * Math.max(d.vikt, summa(allt(s)) - summa(tid(s))); };
    for (let h = 0; h < 24 || h < 96 && !vardTid(lev); h++) timme(lev);
    const timmar = lev.arbTim?.tvinna ?? 0;
    SIM.stationerOf(lev).find(t => t.k === BANK)!.isar = 'rum'; flyttaKlart(lev); utanBank(lev); // och en till som byn hunnit göra eller börja på
    const borta = !SIM.harStation(lev, BANK), rakt = SIM.cloneState(lev), tomt = SIM.cloneState(lev);
    utanTimmar(tomt); rakna(rakt); rakna(tomt);
    const sparar = summa(tid(rakt)) - summa(tid(tomt));
    const MEST = 48, FOLJDER = 5;
    const tills = (s0: SIM.State, n: number, varje?: (b: SIM.State) => void) => {
      const s = annanSlump(SIM.cloneState(s0), n), t0 = s.now; let stod = MEST; const v = [varde(s)]; // v = värdet (vikten × bristen) när bänken är borta och vid slutet av varje timme den saknas
      for (let h = 0; h < MEST && stod === MEST; h++) {
        timme(s, b => { varje?.(b); if (stod === MEST && SIM.harStation(b, BANK)) stod = (b.now - t0) / SIM.HOUR; });
        if (stod === MEST) v.push(varde(s));
      }
      return { stod, v };
    };
    const par = Array.from({ length: FOLJDER }, (_, n) => ({ med: tills(rakt, n), utan: tills(tomt, n, utanTimmar) }));
    // värdet i den sista timmen då bänken saknas i båda byarna: där skiljer sig valet att bygga den
    const sista = par.map(q => Math.min(q.med.v.length, q.utan.v.length) - 1), medV = par.map((q, n) => q.med.v[sista[n]!]!), utanV = par.map((q, n) => q.utan.v[sista[n]!]!);
    const medT = par.map(q => q.med.stod), utanT = par.map(q => q.utan.stod), medel = (v: number[]) => v.reduce((x, q) => x + q, 0) / v.length;
    const visaTim = (v: number[]) => v.map(q => q >= MEST ? `mer än ${MEST}` : q.toFixed(1)).join(', '), visaV = (v: number[]) => v.map(q => q.toFixed(2)).join(', ');

    return [
      [`byn som tvinnar rep räknar tiden bänken sparar (${visa(tid(mycket))}), mindre när den tvinnar lite (${visa(tid(lite))}), och den som bara jagar ingen (${visa(tid(inget))})`, Math.abs(summa(tid(mycket)) - vantat) < 1e-6 && Math.abs(summa(tid(lite)) - vantat / 8) < 1e-6 && tid(inget).length === 0],
      [`och bänken är värd mer där (${plats(mycket).v.toFixed(2)} mot ${plats(inget).v.toFixed(2)}) och kommer högre upp bland byns projekt (plats ${plats(mycket).nr} mot ${plats(inget).nr})`, plats(mycket).v > plats(inget).v && plats(mycket).nr < plats(inget).nr && Math.abs(vikt(mycket) - Math.max(d.vikt, summa(allt(mycket)))) < 1e-3],
      [`det som bara görs vid bänken sparar ingen tid (${visa(allt(korg))})`, !tid(korg).some(q => q.k === 'korg') && Math.abs(summa(tid(korg)) - vantat) < 1e-6 && new Set(allt(korg).map(q => q.k)).size === allt(korg).length],
      [`när en annan station i byn gör repet lika fort sparar bänken ingen tid (${visa(annan)})`, annan.length === 0],
      [`med en färdig bänk är vikten densamma som före steget (${vikt(star).toFixed(2)}, värdet ${varde(star).toFixed(3)} mot ${varde(starUtan).toFixed(3)})`, vikt(star) === d.vikt && !allt(star).length && varde(star) === varde(starUtan)],
      [`byn räknar timmarna medan bänken står (${timmar.toFixed(2)} timmar om dygnet på repen)`, timmar > 0],
      [`medan bänken är borta är den värd mer (tiden den sparar är ${sparar.toFixed(2)} när den plockas isär; värdet i sista timmen utan den ${visaV(medV)}) än i samma by utan timmarna (${visaV(utanV)})`, borta && sparar > 0 && medel(medV) > medel(utanV) && medV.every((v, i) => v >= utanV[i]!)],
      [`den byggs upp igen i alla ${FOLJDER} slumpföljderna (efter ${visaTim(medT)} timmar)`, medT.every(q => q < MEST)],
      [`och tidigare än i samma by utan timmarna (efter ${visaTim(utanT)} timmar): i medel ${medel(medT).toFixed(1)} mot ${medel(utanT).toFixed(1)}, och i ingen senare`, medel(medT) < medel(utanT) && medT.every((q, i) => q <= utanT[i]!)],
    ];
  },
};

// ---------- ett redskap är värt arbetet som inte går att göra utan det (steg 16.3.458, arbetsvantan.ts) ----------
SCENARIER.kravsredskap = {
  lang: true,
  text: 'Steg 16.3.458: ett arbete som kräver ett redskap byn saknar får inga timmar, så redskapet väger det som väntar på arbetet i stället för tiden det sparar: summan av vikten × bristen för projekten som går att göra om redskapet fanns men inte utan det (arbetsVantan). I en by som vill gräva en fångstgrop men saknar spade är spaden värd mer än noll, högre upp bland byns projekt än om det som väntar inte räknades, och den görs och gropen grävs. Vill ingen något som kräver spaden är vikten bara tiden den sparar, och med en spade i byn är vikten densamma som före steget. Kolmilan som byggs med spaden, och malmen som bara hämtas med den, räknas, var och en en gång också när flera krav leder dit. Det som ändå inte går att göra räknas inte, och inte heller det som går att göra med något annat byn har eller kan få',
  kor: () => {
    const SPADE = 'benspade', vikt = (s: SIM.State, k = SPADE) => SIM.viktNu(s, SIM.PROJEKT[k]!), tid = (s: SIM.State, k = SPADE) => SIM.redskapVikt(s, k);
    const rader = (s: SIM.State, k = SPADE) => SIM.redskapVantar(s).filter(r => r.redskap.includes(k));
    const visa = (r: SIM.Vantar[]) => r.map(q => `${q.k} ${q.v.toFixed(2)}`).join(', ') || 'inget';
    const vantar = (r: SIM.Vantar[], k: string) => r.some(q => q.k === k);
    // timmens räkning, som i TAKTER
    const timme = (s: SIM.State) => { SIM.arbTimTimme(s, 0); SIM.redskapVikter(s); return s; };
    const med = (s: SIM.State, andra: (s: SIM.State) => void) => { const b = SIM.cloneState(s); andra(b); return timme(b); };

    // 1. byn vill ha fångstgropar och kan både dem och spaden, men har ingen spade
    const vill = timme(by('fangstbank', 'grop', SPADE)), rVill = rader(vill);
    const summa = (r: SIM.Vantar[]) => { const per = new Map<string, number>(); for (const q of r) per.set(q.k, q.v); return [...per.values()].reduce((a, v) => a + v, 0); };
    // spadens plats bland byns projekt, som det är och om det som väntar inte räknades
    const plats = (s: SIM.State, raknas: boolean) => {
      const pa = SIM.vantanKrok.pa; if (!raknas) SIM.vantanKrok.pa = () => new Map();
      try { const b = SIM.cloneState(s), v = SIM.projektVarde(b, SPADE); return 1 + SIM.PROJEKT_LIST.filter(k => SIM.projektVarde(b, k) > v).length; } finally { SIM.vantanKrok.pa = pa; }
    };
    const pMed = plats(vill, true), pUtan = plats(vill, false);
    // byn lever tills gropen är grävd
    const lev = SIM.cloneState(vill); let tim = 0, gjord = -1, gravd = -1;
    while (tim < 96 && gravd < 0) {
      fyll(lev); if (!SIM.harReceptVatten(lev)) medVatten(lev);
      kor(lev, 1); tim++;
      if (gjord < 0 && SIM.nTools(lev, SPADE) > 0) gjord = tim;
      if (SIM.mjardarOf(lev).some(m => m.k === 'grop')) gravd = tim;
    }
    const nar = (n: number) => n < 0 ? 'inte på 96 timmar' : `efter ${n} timmar`;

    // 2. ingen kan något som kräver spaden: bara tiden den sparar, noll utan grävande och mer när byn grävt torv det senaste dygnet
    const ingen = timme(by(SPADE)), graver = med(ingen, s => { s.arbTim = { ...s.arbTim, torv: 4 }; });
    const lite = med(vill, s => { s.arbTim = { ...s.arbTim, torv: 0.5 }; }), mycket = med(vill, s => { s.arbTim = { ...s.arbTim, torv: 4 }; }); // det största av tiden och det som väntar, inte summan

    // 3. med en spade i byn är vikten bara tiden, som före steget
    const har = med(vill, s => { s.arbTim = { ...s.arbTim, torv: 4, falla: 4 }; SIM.addTool(s, SPADE, SIM.living(s)[0]!); });
    const REDSK = SIM.PROJEKT_LIST.filter(k => SIM.PROJEKT[k]!.sparar), stam = SIM.cloneState(har), pa = SIM.vantanKrok.pa;
    let fore: number[]; try { SIM.vantanKrok.pa = () => new Map(); timme(stam); fore = REDSK.map(k => vikt(stam, k)); } finally { SIM.vantanKrok.pa = pa; }
    const allaLika = REDSK.every((k, i) => vikt(har, k) === fore[i]);

    // 4. kolmilan byggs med spaden, och malmen till järnet hämtas bara med den: det som smids väntar på båda men räknas en gång. Kartan
    // har en myr med malm nära byn
    const smed = byPa(1, 'kolmila', 'blasterugn', 'smedja', SPADE); smed.arbTim = { ...smed.arbTim, falla: 4 }; medBank(smed, 'smedja'); SIM.setAmount(smed, 'lera', 20); timme(smed);
    const rSmed = rader(smed), jarn = rSmed.filter(q => SIM.GORS[q.k]?.some(k => SIM.SAKER[k]?.skaffa?.av?.jarn));
    const medJarn = med(smed, s => { SIM.setAmount(s, 'jarn', 40); SIM.setAmount(s, 'kol', 60); }), rJarn = rader(medJarn);

    // 5. det som ändå inte går att göra: samma smedja, men ingen kan blästerugnen, så inget järn fås av malmen
    const utanUgn = med(smed, s => { for (const p of SIM.living(s)) delete p.tek!.blasterugn; }), rUtanB = rader(utanUgn);
    // kniven: slakten kräver den, och nävern täljs med kniven eller yxan. Skinnet finns slut, så rocken väntar på kniven men inte på yxan
    const knivlos = med(by('bensyl', 'skinnklader'), s => { s.ting = SIM.tingOf(s).filter(t => SIM.gruppOf(t.k) !== 'kniv'); for (const k of Object.keys(SIM.SAKER)) if (k.includes('skinn')) SIM.setAmount(s, k, 0); });
    const rKniv = rader(knivlos, 'kniv'), rYxa = rader(knivlos, 'yxa');
    // flintspjutet och de andra som görs med kniven eller en flinta väntar inte på kniven när flinta finns
    const medFlinta = SIM.PROJEKT_LIST.filter(k => SIM.GORS[k]?.every(j => { const v = SIM.SAKER[j]?.skaffa?.verktyg; return v && 'kniv' in v && 'flinta' in v; }));

    return [
      [`spaden väger gropen som väntar på den (${visa(rVill)}; vikten ${vikt(vill).toFixed(2)}, tiden ${tid(vill).toFixed(2)})`, vantar(rVill, 'grop') && vikt(vill) > 0 && Math.abs(vikt(vill) - summa(rVill)) < 0.01 && tid(vill) === 0 && SIM.projektVarde(vill, SPADE) > 0],
      [`byn gör spaden (${nar(gjord)}) och gräver gropen (${nar(gravd)})`, gjord > 0 && gravd >= gjord],
      [`spaden kommer på plats ${pMed} bland projekten, och på plats ${pUtan} om det som väntar inte räknades`, pMed < pUtan],
      [`när ingen vill något som kräver spaden är vikten bara tiden (${vikt(ingen).toFixed(2)} utan grävande, ${vikt(graver).toFixed(2)} när byn grävt torv; ${visa(rader(ingen))})`, !rader(ingen).length && vikt(ingen) === tid(ingen) && vikt(graver) === tid(graver) && vikt(graver) > vikt(ingen)],
      [`vikten är det största av tiden och det som väntar (${vikt(lite).toFixed(2)} av ${tid(lite).toFixed(2)} och ${summa(rader(lite)).toFixed(2)}; ${vikt(mycket).toFixed(2)} av ${tid(mycket).toFixed(2)} och ${summa(rader(mycket)).toFixed(2)})`, tid(lite) > 0 && Math.abs(vikt(lite) - summa(rader(lite))) < 0.01 && tid(mycket) > summa(rader(mycket)) && vikt(mycket) === tid(mycket)],
      [`med en spade i byn väntar inget på den, och alla redskapens vikter är desamma som före steget (${REDSK.map((k, i) => `${k} ${vikt(har, k).toFixed(2)}/${fore[i]!.toFixed(2)}`).filter(t => !t.includes('0.00/0.00')).join(', ')})`, !rader(har).length && allaLika && fore.some(v => v > 0)],
      [`kolmilan, som byggs med spaden, och det som görs av järn väntar på den, var sak en gång (${visa(rSmed)})`, vantar(rSmed, 'kolmila') && jarn.length > 0 && new Set(rSmed.map(q => q.k)).size === rSmed.length && Math.abs(vikt(smed) - summa(rSmed)) < 0.01],
      [`men inte när byn har järn och kol (${visa(rJarn)}), och inte när ingen kan blästerugnen (${visa(rUtanB)})`, !jarn.some(q => vantar(rJarn, q.k)) && !jarn.some(q => vantar(rUtanB, q.k)) && vantar(rUtanB, 'kolmila')],
      [`rocken väntar på kniven som viltet slaktas med (${visa(rKniv)}) men inte på yxan (${visa(rYxa)})`, vantar(rKniv, 'rock') && !vantar(rYxa, 'rock')],
      [`det som också görs med en flinta väntar inte på kniven (${medFlinta.join(', ')})`, medFlinta.length > 0 && !medFlinta.some(k => vantar(rKniv, k))],
    ];
  },
};
