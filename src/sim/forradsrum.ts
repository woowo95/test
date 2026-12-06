// Förrådsrummet (steg 16.3.26, Sorteringen i förrådet: Förrådsrummet i fliken Bygga, odla och äta): en affär, ett familjehus
// eller en verkstad kan få ett eget förrådsrum i samma hus, där det som hör till huset ligger. Ett rum med funktionen förråd
// (rumFn 'forrad') i ett hus som inte är ett förrådshus får en lagerplats över rummets golv, med husets id (Zone.hus, Zone.rum) och
// en lista (Zone.bara) med det som hör till huset (husetsSaker): för en affär varorna företaget säljer, för ett familjehus det
// familjen äger helt (Zone.ag, och bara familjens saker läggs där: hemSpot i lager.ts), och för en verkstad det stationerna
// använder (stationAnv, som hyllorna i 16.1.171). Listan räknas om varje timme (TAKTER, forradsRummen). Byggplanen föreslår
// rummet (forradRumA i byggplan.ts) när vägen det sparar under väggens livslängd är större än vad rummet kostar (forradSparat)
import { balans } from './balans';
import { MATERIAL, Hus, gridOf, housesOf, husById, type Rum } from './byggnad';
import { HUS, fnId, fnOf, harArbete, rumFnId, stationAnv } from './byggnader';
import { foretagAvHus, VERKSAMHETER } from './foretag';
import { alive, byId, living } from './folk';
import { isFamily } from './behov';
import { agarFamilj, changed, enPerRuta, pilesOf, zonesOf, type Zone } from './lager';
import { isKlar, stationRum, stationerOf } from './stationer';
import { SAKER } from './saker';
import { GANG } from './gang';
import { ARBETE } from './varde';
import { FORRAD } from './forradsmal';
import { husIMening } from './ord';
import { Person, State, W } from './typer';

export const FORRADSRUM = balans('forradsrum', {
  hamt: 1, // så många gånger per dygn en hög som hör till huset minst hämtas därifrån eller bärs dit (oftare när slaget förbrukas mer)
  varde: 0.35, // förslagets vikt i byggplanen, som vägens (PLAN.forbVag): rummet som sparar dubbla kostnaden får hela vikten
});

// det som hör till huset h: för en affär varorna företaget säljer, för ett familjehus det familjen äger (fam: bara det familjen
// äger helt), för en verkstad det stationerna i huset använder. Ett förrådshus och ett hus som inte står klart har inget eget
export function husetsSaker(s: State, h: Hus): { bara: string[]; fam?: Person[]; ikon: string } | undefined {
  if (!h.klar || fnOf(h).lager) return undefined;
  const f = foretagAvHus(s, h.id);
  if (f) {
    const v = new Set<string>();
    for (const k of f.verk) { const d = VERKSAMHETER[k]; if (d && !d.egen) for (const q of d.varor(s, f.ag)) if (SAKER[q]) v.add(q); }
    return { bara: [...v].sort(), ikon: f.verk.map(k => VERKSAMHETER[k]?.sym).find(Boolean) ?? fnOf(h).ikon };
  }
  if (fnId(h) === 'familjehus' && h.ag !== undefined) {
    const ag = byId(s, h.ag);
    if (!ag || !alive(ag)) return undefined;
    const fam = living(s).filter(p => p === ag || isFamily(ag, p)), ids = new Set(fam.map(p => p.id));
    // det familjen äger helt, i någon hög (agarFamilj: en person och hens familj)
    const k = new Set<string>();
    for (const a of pilesOf(s)) { const af = agarFamilj(s, a.ag, a.n); if (af?.some(p => ids.has(p.id))) k.add(a.k); }
    return { bara: [...k].sort(), fam, ikon: fnOf(h).ikon };
  }
  if (harArbete(s, h)) {
    const k = new Set<string>();
    for (const t of stationerOf(s)) if (isKlar(t) && stationRum(s, t)?.hus === h.id) for (const m of stationAnv(s, t.k)) k.add(m);
    return { bara: [...k].sort(), ikon: fnOf(h).ikon };
  }
  return undefined;
}
// högarna i byns lager (lagerplatserna utan hus, station eller ägare) som hör till huset h
export function husetsHogar(s: State, h: Hus, l = husetsSaker(s, h)) {
  if (!l?.bara.length) return [];
  const zs = zonesOf(s), bara = new Set(l.bara), ids = l.fam ? new Set(l.fam.map(p => p.id)) : undefined;
  return pilesOf(s).filter(a => {
    const z = a.zone >= 0 ? zs[a.zone] : undefined;
    if (!z || z.hus !== undefined || z.stn !== undefined || z.ag !== undefined || !bara.has(a.k)) return false;
    return !ids || !!agarFamilj(s, a.ag, a.n)?.some(p => ids.has(p.id));
  });
}
// vägen rummet sparar under väggens livslängd, i silver: för varje slag bland högarna i byns lager som hör till huset vägen dit och
// tillbaka (medlet över högarna, med gångfarten GANG.fart) så många gånger per dygn som slaget hämtas ur förrådet (förbrukningen,
// s.forbruk, som räknas över FORRAD.forbrukDygn dygn), minst FORRADSRUM.hamt gånger per hög, i timmar gånger ARBETE, gånger
// timmerväggens livslängd i dygn
export function forradSparat(s: State, h: Hus, l = husetsSaker(s, h)) {
  const mx = h.x + h.w / 2, my = h.y + h.h / 2, per = new Map<string, { n: number; d: number }>();
  for (const a of husetsHogar(s, h, l)) { const q = per.get(a.k) ?? { n: 0, d: 0 }; q.n++; q.d += 2 * Math.hypot(a.x + 0.5 - mx, a.y + 0.5 - my); per.set(a.k, q); }
  let rutor = 0;
  for (const [k, q] of per) rutor += q.d / q.n * Math.max(FORRADSRUM.hamt * q.n, (s.forbruk?.[k] ?? 0) / FORRAD.forbrukDygn);
  return rutor / GANG.fart / 3600 * ARBETE / (MATERIAL.timmer.slit * 24);
}
// husets förrådsrum, om det har något
export const forradRum = (s: State, h: Hus): Rum[] => fnOf(h).lager ? [] : gridOf(s).rooms.filter(r => r.hus === h.id && r.tiles.length && rumFnId(s, r) === 'forrad');

// varje timme (TAKTER): ett förrådsrum har en lagerplats över sitt golv med listan över det som hör till huset; en lagerplats vars
// rum är borta tas bort
export function forradsRummen(s: State) {
  const zs = zonesOf(s);
  const rumMed = new Set<string>();
  for (const h of housesOf(s)) {
    if (!h.klar || h.ut) continue;
    const rum = forradRum(s, h);
    if (!rum.length) continue;
    const l = husetsSaker(s, h);
    for (const r of rum) {
      const xs = r.tiles.map(i => i % W), ys = r.tiles.map(i => Math.floor(i / W));
      const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x + 1, hh = Math.max(...ys) - y + 1;
      rumMed.add(`${h.id}:${x}:${y}`);
      const bara = l?.bara ?? [], ag = l?.fam ? h.ag : undefined;
      const z = zs.find(q => q.rum && q.hus === h.id && q.x === x && q.y === y);
      if (z) {
        if (z.bara?.join() !== bara.join() || z.ag !== ag || z.w !== w || z.h !== hh) { z.bara = bara; z.ag = ag; z.w = w; z.h = hh; changed(s); }
        if (l) z.ikon = l.ikon;
        continue;
      }
      const ny: Zone = { x, y, w, h: hh, namn: `Förrådet i ${husIMening(h.namn)}`, bara, prio: HUS.hyllaPrio, hus: h.id, rum: 1, ikon: l?.ikon ?? fnOf(h).ikon, ...(ag !== undefined ? { ag } : {}) };
      zs.push(ny); changed(s); enPerRuta(s);
    }
  }
  for (let j = zs.length - 1; j >= 0; j--) { const z = zs[j]; if (z.rum && !rumMed.has(`${z.hus}:${z.x}:${z.y}`)) { zs.splice(j, 1); changed(s); } }
}
// för skylten (lagerSkylt): husets namn
export const forradRumHus = (s: State, z: Zone) => z.rum ? husById(s, z.hus) : undefined;
