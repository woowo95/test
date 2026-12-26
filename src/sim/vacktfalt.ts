// ---------- fälten och djuren i den väckta byn (steg 11.13.20, Flera samhällen: Den väckta byn i tal) ----------
// Byggaren lägger det en by i samma ålder har ute på marken, efter det folket kan. Varje hushåll där någon kan odla har ett fält
// så stort som familjen behöver (faltBehov i odling.ts), där ett nytt fält skulle läggas, med marken röjd. Utanför istiden växer
// en gröda som kan sås nu (grodorNu), olika långt kommen; annars är jorden uppgrävd och väntar. Ägaren har frön till nästa sådd.
// Djuren köps i en riktig by av handlarna, så de är en del av rikedomen: en andel av radens rikedom (VACKTDJUR.andel) blir hela
// djur, med betesdjuren bara där någon kan sätta staket. De betar i en hage med staketet helt runt om, som byn skulle märka ut
// den (hageSida och faltSite). Dragdjuren finns där byn kan göra ett fordon. Djuren utan bete (hunden, hönan och grisen) väljs ur
// fältet vack på artens rad i TAMDJUR, den billigaste arten först: per hushåll eller för hela byn, och bara där någon kan tekniken som skaffar dem.
// Byggaren körs före förråden, så att djuren och fröna räknas in i rikedomen (rikedomDelar) och förråden får resten
import { balans } from './balans';
import { ALDER, ageOf, alive, byId, familjOf } from './folk';
import { faltBehov, faltFardigt, faltOf, faltRiktning, faltSite, GRODOR, grodorNu, ODLING, sammanfatta, type Falt, type Ruta } from './odling';
import { HAGE, hagarOf, hageSida, nyHage } from './hage';
import { laggIn } from './lager';
import { bynsMitt } from './omrade';
import { SAKER, SAK_LIST } from './saker';
import { rnd } from './slump';
import { knows } from './teknik';
import { iIstiden, kalender } from './tid';
import { nyttTamdjur, TamArtId, TAMDJUR, tamArt, tamVarde } from './tamdjur';
import { DAY, Person, State } from './typer';
import type { VarldRad } from './radtal';
import { radSaker } from './priser';

export const VACKTDJUR = balans('vacktdjur', {
  andel: 0.12, // så stor del av radens rikedom står i djuren
  vuxit: 0.9, // grödan på fälten har vuxit högst så långt
});

// hushållen: ett par (den med lägst id) eller en vuxen utan partner och utan föräldrar i byn
export function hushallen(b: State): Person[] {
  const ut: Person[] = [];
  for (const p of [...b.people].sort((a, c) => a.id - c.id)) {
    if (!alive(p) || p.gast) continue;
    const pa = byId(b, p.partner);
    if (pa && alive(pa)) { if (p.id < pa.id) ut.push(p); continue; }
    if (ageOf(p, b.now) >= ALDER.vuxen && !byId(b, p.mother) && !byId(b, p.father)) ut.push(p);
  }
  return ut;
}

export function byggFalt(b: State, r: VarldRad) {
  byggFalten(b);
  byggDjuren(b, r);
}

// ett fält per hushåll där någon vuxen kan odla
function byggFalten(b: State) {
  const istid = iIstiden(kalender(b).ai), grodor = istid ? [] : grodorNu(b);
  // hushållen får tillbaka sina egna fält ur minnesbilden (ägarens namn), så att samma rad ger samma fält åt samma hushåll (steg 16.3.453)
  const minne = b.vackRad?.minne?.falt ?? [], egna = new Map<Person, Falt>();
  const hush = hushallen(b).map(h => [h, ...familjOf(b, h.id).filter(q => q !== h)]);
  for (const fam of hush) {
    const m = minne.find(q => q.agare !== undefined && fam.some(p => p.name === q.agare)), f = m && faltOf(b).find(q => q.agare === 0 && q.x === m.x && q.y === m.y);
    if (f) egna.set(fam[0], f);
  }
  for (const fam of hush) {
    const odlare = fam.find(q => ageOf(q, b.now) >= ALDER.vuxen && knows(q, 'odling'));
    if (!odlare || faltOf(b).some(f => fam.some(q => q.id === f.agare))) continue;
    const n = faltBehov(b, odlare), g = grodor.length ? grodor[Math.floor(rnd(b, 'vackt') * Math.min(2, grodor.length))] : undefined;
    const v = rnd(b, 'vackt') * VACKTDJUR.vuxit, ruta = (): Ruta => (g ? { st: 'vaxer', g, v } : { st: 'sa' });
    let f = minnesFalt(b, odlare, ruta, egna.get(fam[0]), new Set(egna.values()));
    for (let m = n; !f && m >= ODLING.faltMin; m -= ODLING.sidaMin) f = faltFardigt(b, odlare, m, ruta); // så stort som familjen behöver, eller så stort som får plats, som hagen: familjen gör det större när byn lever
    if (!f) continue;
    const fro = faltFron(b, f);
    laggIn(b, fro.k, fro.n, odlare.id);
  }
}
// fröna till nästa sådd på ett fält: grödan som växer där, eller den som kan sås först när jorden är uppgrävd
export const faltFron = (b: State, f: Falt) => ({ k: GRODOR[f.r?.find(q => q.g)?.g ?? grodorNu(b)[0] ?? 'rovor'].fro, n: f.n * ODLING.froPerRuta });

// hushållets eget fält ur minnesbilden, annars ett som inget hushåll har kvar (steg 11.13.22, byggMinne i vacktsomna.ts), det närmaste lägret först
function minnesFalt(b: State, p: Person, ruta: () => Ruta, eget: Falt | undefined, andras: Set<Falt>) {
  const f = eget ?? faltOf(b).find(q => q.agare === 0 && !andras.has(q));
  if (!f) return undefined;
  f.agare = p.id; f.r = Array.from({ length: f.n }, ruta);
  sammanfatta(f);
  return f;
}
// djuren ur en andel av det raden har utöver maten, i hela djur
function byggDjuren(b: State, r: VarldRad) {
  const vuxna = b.people.filter(p => alive(p) && !p.gast && ageOf(p, b.now) >= ALDER.vuxen);
  if (!vuxna.length) return;
  const tek = new Set(r.tek), agare = () => vuxna[Math.floor(rnd(b, 'vackt') * vuxna.length)].id;
  const staket = vuxna.some(p => knows(p, 'staket')), fordon = SAK_LIST.some(k => SAKER[k]!.fordon && (!SAKER[k]!.skaffa?.tek || tek.has(SAKER[k]!.skaffa!.tek!)));
  const alla = Object.keys(TAMDJUR) as TamArtId[]; // registret läses när byn väcks, så att varje art i det kan komma med
  // betesdjuren (bete på artens rad i TAMDJUR) i hagen, och bland dem dragdjuren (styrka) där byn kan göra ett fordon (steg 16.3.143)
  const arter = staket ? alla.filter(a => tamArt(a).bete && (fordon || !tamArt(a).styrka)) : [];
  const m = bynsMitt(b), fodd = (a: TamArtId) => b.now - (tamArt(a).vuxen + rnd(b, 'vackt') * Math.max(0, tamArt(a).liv / 2 - tamArt(a).vuxen)) * DAY;
  let budget = Math.floor(radSaker(r) * VACKTDJUR.andel);
  // djuren utan bete (vack på artens rad, steg 16.3.361): de går lösa, hushållets hos ägaren och byns kring mitten
  // Byn skaffar det billigaste djuret först (tamVarde), så ett dyrt djur köps för det som är kvar när de billigare finns
  const hush = hushallen(b), losa = alla.filter(a => tamArt(a).vack).sort((a, c) => tamVarde(a) - tamVarde(c));
  for (const a of losa) {
    const { flock } = tamArt(a), v = tamArt(a).vack!, varde = tamVarde(a);
    if (v.tek && !vuxna.some(p => knows(p, v.tek!))) continue;
    for (const h of v.per === 'byn' ? [undefined] : hush) {
      if (varde > budget || rnd(b, 'vackt') >= v.chans) continue;
      const vill = v.max > v.min ? v.min + Math.floor(rnd(b, 'vackt') * (v.max - v.min + 1)) : v.min;
      const n = Math.min(vill, flock ?? Infinity, Math.floor(budget / varde)), ag = h?.id ?? agare(), at = h ?? m;
      for (let i = 0; i < n; i++) nyttTamdjur(b, a, at.x, at.y, ag, fodd(a));
      budget -= n * varde;
    }
  }
  // betesdjuren och dragdjuren, i hagen
  const nya = [];
  for (let i = 0; i < 200 && arter.length; i++) {
    const l = arter.filter(a => tamVarde(a) <= budget);
    if (!l.length) break;
    const a = l[Math.floor(rnd(b, 'vackt') * l.length)];
    nya.push(nyttTamdjur(b, a, m.x, m.y, agare(), fodd(a)));
    budget -= tamVarde(a);
  }
  if (!nya.length) return;
  const gammal = hagarOf(b)[0]; // hagen ur minnesbilden (steg 11.13.22)
  if (gammal) { for (const d of nya) { d.hage = gammal.id; d.x = gammal.x + 0.5 + Math.floor(rnd(b, 'vackt') * gammal.w); d.y = gammal.y + 0.5 + Math.floor(rnd(b, 'vackt') * gammal.h); } return; }
  // hagen så stor som djuren behöver, eller så stor som får plats (byn gör den större när den lever)
  let n = hageSida(b), at = faltSite(b, n, n * n, false, 0, 0);
  while (!at && n > HAGE.minSida) { n--; at = faltSite(b, n, n * n, false, 0, 0); }
  if (!at) return; // ingen plats: djuren går lösa, som när de nyss köpts
  const hage = nyHage(b, { x: at.x, y: faltRiktning(b, at.y) > 0 ? at.y : at.y - (n - 1), w: n, h: n }), id = hage.id;
  b.byggV = (b.byggV ?? 0) + 1;
  for (const d of nya) { d.hage = id; d.x = hage.x + 0.5 + Math.floor(rnd(b, 'vackt') * n); d.y = hage.y + 0.5 + Math.floor(rnd(b, 'vackt') * n); }
}
