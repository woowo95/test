// Kör en by och räknar husen: hur ofta de planeras, byggs ut, byter funktion och rivs, och varför förrådshuset byggs eller inte
// (steg 9.9.4). Skriver måtten som JSON (används av hus.ts).
// Mätningen läser bara byn (steg 16.3.655): den drar ingen slump och skriver inget i byn, så byn blir densamma med och utan den
// (scenariot husprovet). Scenariot tar husMatare härifrån; byn körs bara när filen startas själv.
import './utc';
import { fileURLToPath } from 'node:url';
import { STEG_TIM, korBy, type Resultat } from './kor';
import { BYGGNADER, Byggnad, FN, HUS, housesOf, storeFull, DAY, State, living, familjOf, stationerOf, STATIONER, amountOf } from '../sim';
import { byggbehov, kopbart, saljBehov, saljPris, kopPris, husKostnadAv, onskadPlats } from '../sim/byggplan';
import { sovPersoner, sovRutorFor } from '../sim/byggnader';

const RUTT = 10; // så mycket mat som ruttnat bort på sistone räknas som att maten ruttnar (bara statistiken här)

// mätningen av en by: steg(s) anropas efter varje slag, ut(r) när körningen slutar
export function husMatare() {
  let steg = 0, rottMax = 0, timmar = 0; // timmar: så många timmar mätningen räknat
  // timmar då ... (en gång i timmen)
  const tim = { rutt: 0, full: 0, behov: 0, tomma: 0, forst: 0, harForrad: 0, hyllVantar: 0 }; // hyllVantar: en planerad hylla väntar på material (steg 16.1.172)
  const fore: Record<string, number> = {}; // det som gick före förrådshuset när det behövdes
  let forradDag = -1;
  // husköpen (steg 7.2.14): timmar då en familj vill ha ett eget hus, och hur långt ett köp kommer
  const kop = { billigt: 0, utanHus: 0, billigtStort: 0, billigtRad: 0, prisSum: 0, radSum: 0, vill: 0, finnsHus: 0, saljbart: 0, stort: 0, pris: 0, affar: 0, affarer: 0 };
  let affar: number | undefined;
  const stega = (s: State) => {
    if (++steg % STEG_TIM) return;
    timmar++;
    if (s.hyllPlan && !Object.entries(STATIONER.hylla.av).every(([k, n]) => amountOf(s, k) >= n)) tim.hyllVantar++;
    if (s.husAffar && s.husAffar.t !== affar) { affar = s.husAffar.t; kop.affarer++; }
    if (s.husAffar) kop.affar++;
    if (housesOf(s).some(h => kopbart(s, h) && saljBehov(s, h) === 0)) kop.billigt++;
    // en familj (ett par med barn, minst HUS.familjMin) utan eget hus
    const utan = living(s).filter(p => p.partner !== undefined && p.partner > p.id && familjOf(s, p.id).length >= HUS.familjMin && !housesOf(s).some(h => h.ag === p.id || h.ag === p.partner));
    if (utan.length) kop.utanHus++;
    const billiga = housesOf(s).filter(h => kopbart(s, h) && saljBehov(s, h) === 0);
    for (const p of utan.slice(0, 1)) {
      const st = billiga.filter(h => h.ag !== p.id && h.ag !== p.partner && sovPersoner((h.w - 2) * (h.h - 2)) >= familjOf(s, p.id).length);
      if (!st.length) continue;
      kop.billigtStort++;
      const h = st[0], pris = saljPris(s, h), rad = kopPris(s, p.id, husKostnadAv((h.w - 2) * (h.h - 2)));
      kop.prisSum += pris; kop.radSum += rad;
      if (rad >= pris) kop.billigtRad++;
    }
    for (const b of byggbehov(s)) {
      if (b.fn !== 'familjehus' || b.a.ag === undefined || b.a.hus !== undefined) continue;
      kop.vill++;
      const andra = housesOf(s).filter(h => h.ag !== b.a.ag && h.klar && !(BYGGNADER as Record<string, Byggnad>)[h.fn ?? 'sovsal']?.omkring);
      if (andra.length) kop.finnsHus++;
      const sb = andra.filter(h => kopbart(s, h));
      if (sb.length) kop.saljbart++;
      const st = sb.filter(h => sovPersoner((h.w - 2) * (h.h - 2)) >= b.a.plats);
      if (st.length) kop.stort++;
      const ny = husKostnadAv(sovRutorFor(onskadPlats(s, b)));
      if (st.some(h => kopPris(s, b.a.ag!, ny) >= saljPris(s, h))) kop.pris++;
    }
    const hs = housesOf(s), rot = s.ruttet ?? 0;
    rottMax = Math.max(rottMax, rot);
    if (forradDag < 0 && hs.some(h => h.fn === 'forrad' && h.klar)) forradDag = (s.now - s.founded) / DAY;
    if (hs.some(h => h.fn === 'forrad')) { tim.harForrad++; return; }
    if (rot >= RUTT) tim.rutt++;
    if (storeFull(s)) tim.full++;
    const tomma = hs.some(h => (h.fn ?? 'sovsal') === 'sovsal' && h.ag === undefined && h.klar && h.tom !== undefined);
    if ((rot >= RUTT || storeFull(s)) && tomma) tim.tomma++;
    const b = byggbehov(s), i = b.findIndex(q => q.fn === 'forrad');
    if (i < 0) return;
    tim.behov++;
    if (i === 0) tim.forst++; else fore[b[0].fn] = (fore[b[0].fn] ?? 0) + 1;
  };
  const ut = (r: Resultat) => {
    const s = r.s, st = s.stat ?? {}, n = (k: string) => Math.round(st[k] ?? 0);
    const planerat: Record<string, number> = {}, bytt: Record<string, number> = {};
    for (const fn of FN) { if (n('planerat_' + fn)) planerat[fn] = n('planerat_' + fn); if (n('bytt_' + fn)) bytt[fn] = n('bytt_' + fn); }
    const nu: Record<string, number> = {};
    for (const h of housesOf(s)) if (h.klar) { const k = (BYGGNADER as Record<string, Byggnad>)[h.fn ?? 'sovsal'] ? h.fn ?? 'sovsal' : 'sovsal'; nu[k] = (nu[k] ?? 0) + 1; }
    return { seed: r.seed, timmar, pop: r.n.pop, planerat, hyllor: n('planerad_hylla'), hyllorNu: stationerOf(s).filter(t => t.k === 'hylla').length, ut: n('planerat_ut'), utbyggt: n('utbyggt'), rivet: n('rivet'), rasat: n('rasat'), brand: n('brand'), brandVagg: n('brand vagg'), bytt, nu, husKopt: n('husKopt'),
      kop, ruttnat: n('ruttnat'), rottMax, tim, fore, forradDag, vakter: r.vakter.length, larm: r.vakter };
  };
  return { steg: stega, ut, tim, kop };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [seed, dagar] = process.argv.slice(2).map(Number), m = husMatare();
  console.log(JSON.stringify(m.ut(korBy(seed, dagar, m.steg))));
}
