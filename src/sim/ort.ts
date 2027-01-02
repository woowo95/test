import { artikel, spelTid, tal } from './ord';
// ---------- platsen i minnet (fas 11.4, Flera samhällen: Platsen i minnet) ----------
// Det en person vet om en plats i världen är en lärdom av slaget ort (LARDOMAR i minne.ts): platsens nummer (a), nivån (v, en
// rad i ORTNIVA: rykte, känt eller besökt), säkerheten (c), tiden då uppgifterna senast hördes (t) och för ett rykte den som
// först berättade (fr), som ryktets förskjutning räknas ur. En person minns högst ORT.max platser, och det minst säkra trängs
// undan. Att höra om en plats igen, på samma eller en högre nivå, stärker minnet.
//
// Ur den långa kodkartan (steg 16.1.47):
// `larOrt(s, p, nr, niva, c, o)` lär och stärker; en högre nivå ersätter en lägre. Blocket `ORT`; taket `ORT.max` är
// slagets eget (`tak` i LARDOMAR, som priserna). `describeOrt` ger texten. Scenariot `ort`. En ny by känner inga byar;
// `horOmGast` (handlarens småprat och affär i handel.ts, främlingen hos ledaren i liv.ts) ger gästens hemby
// (`gastHemOrt`) som känd, och `rovareSedda` (seSteg i rovare.ts) ett rykte om rövarnas by. Scenariot `naromrade`.
// Scenariot `ortblekna`. Samtalen (steg 11.4.4): `share` i minne.ts väljer en plats med vikten `ORT.dela` gånger
// säkerheten, och `berattaOrt` tar bort en nivå per led (besökt blir känt, känt blir rykte), med `fr` för ett nytt
// rykte; ämnet `fjarran` (Fjärran platser) i AMNEN, mallen `p_fjarran` och symbolen `karta` (platshållare). Scenariot
// `fjarran`. Scenariot `ryktlage`. Byns karta (11.4.7): bynsKarta ger världskartans lager (nivån, närområdet och
// ryktenas områden), syns döljer en hemlig plats (LANDMARKEN.hemlig, gömman) tills byn har ett rykte; ritaVarld och
// rutaText i ui/varldbild.ts tar den. Byns ruta (11.4.12): platsRuta ger Byn tror (året och källan) bredvid Sant nu,
// vilka som vet och Bara en vet; ui/varldskarta.ts visar den när man trycker på en plats.
import { balans } from './balans';
import { findL, MINNE, nyhet, stark, tillit, trimLardomar } from './minne';
import { delade } from './berattelser';
import { alive, byId, count, gjort, living } from './folk';
import { gastTillbaka } from './gast';
import { kronikaBer } from './historik';
import { notis } from './notiser';
import { varldHandelseText, VarldHandelse, VARLDSHANDELSER } from './varldkronika';
import { sparadVag } from './vagval';
import { synPaByn } from './byrel';
import { hash3 } from './slump';
import { byPlats, kandPlats, LANDMARKEN, LandmarkDef, varldPlatsNr, type VarldPlats } from './landmarken';
import { VARLD } from './varldmark';
import { varldMark, type Varlden } from './varlden';
import { hemmaI, instText, kandaHemma, KLAN_ROLLER, klanById } from './klaner';
import { arHuvudby, DAY, hemRad, Lardom, Person, Rel, State } from './typer';
import { Ting, tingOf } from './agande';
import type { KartPlats, Skrift } from './skrift';
import { SKRIFT } from './skriftTal';
import { yearNo } from './tid';
import { BYSORTER, radNr, RadtalId, VarldRad } from './radtal';
import { KOHANDELSER } from './varldslag';

export const ORT = balans('ort', {
  max: 10, // så många platser i världen minns en person högst (utöver de andra lärdomarna); det minst säkra trängs undan
  narDygn: 1, // närområdet: platserna utan folk inom så många dygns gång (fågelvägen i obanad slätt) från byn är kända för alla som bor där (steg 11.4.2)
  prat: 0.6, // en gäst som berättar om sin hemby i småpratet ger platsen som känd så här säkert; i en affär eller med ledaren helt säkert
  anfall: 0.5, // den som ser rövare från en grannby får ett rykte om byn de kom ifrån så här säkert
  // platserna bleknar (steg 11.4.3): så här många gånger personens vanliga tid för en lärdom, per nivå
  glomRykte: 4, glomKant: 10, glomBesokt: 25,
  ryktRadie: 0.5, // ett rykte är ett område med den här radien i dygns gång (steg 11.4.5) ...
  ryktFran: 0.3, ryktTill: 0.85, // ... och mitten ligger så här långt från platsen, i andelar av radien
  dela: 1, // hur gärna man berättar om en plats i världen i ett samtal, gånger säkerheten (som en plats med värdet 1, steg 11.4.4)
  nyStor: 0.3, nyVikt: 2, // en nyhet om en by (steg 11.4.9): invånarna ändrade med mer än så här stor andel; så mycket hellre berättas den
  gastKant: 0.75, gastRykte: 0.5, // så säkert en gäst känner det hens by känner och har rykten om (hembyn och det byn besökt: helt säkert, steg 11.4.11)
  histDygn: 5, histMax: 16, // byarnas historik (steg 11.4.8): en bild var femte dygn, högst så många per by
  nedC: 0.5, // en plats vars säkerhet sjunkit under MINNE.glomGrans sjunker en nivå och får den här säkerheten; ett rykte glöms
});

// nivåerna: vad personen vet om platsen. Ett led i berättandet tar bort en nivå (steg 11.4.4)
// glom: hur långsamt nivån bleknar, ett balanstal i ORT
export interface OrtNivaDef { namn: string; text: string; glom: 'glomRykte' | 'glomKant' | 'glomBesokt' }
export const ORTNIVA = [
  { namn: 'Rykte', text: 'har hört talas om', glom: 'glomRykte' }, // ungefär var, och bara sorten och namnet
  { namn: 'Känt', text: 'vet var den ligger', glom: 'glomKant' },
  { namn: 'Besökt', text: 'har varit där', glom: 'glomBesokt' },
] as const satisfies readonly OrtNivaDef[];
export const O_RYKTE = 0, O_KANT = 1, O_BESOKT = 2;

// p lär sig om platsen nr på nivån niva med säkerheten c; uppgifterna är från tiden t (nu om inget anges), av src (den som
// berättade) eller själv. Den som varit där själv behåller det som källa när hen hör mindre om platsen av någon annan
// ny: uppgiften är en nyhet sedan den tiden (den som berättar en nyhet för den vidare, steg 11.4.9)
export function larOrt(s: State, p: Person, nr: number, niva: number, c: number, o: { t?: number; src?: number; led?: number; ny?: number } = {}): Lardom {
  const t = o.t ?? s.now, led = o.led ?? (o.src === undefined ? 0 : 1), e = findL(p, 'ort', nr);
  const borta = p.ortBorta?.[nr];
  if (borta !== undefined) { // den som vet att platsen är borta tror inte på äldre uppgifter om den (steg 12.1.245)
    if (t <= borta) return { k: 'ort', a: nr, v: niva, c: 0, t };
    delete p.ortBorta![nr]; if (!Object.keys(p.ortBorta!).length) p.ortBorta = undefined; // aldrig delete på en person (MALL i folk.ts)
  }
  if (e) {
    const egen = e.src === undefined && niva < e.v; // det man själv sett skrivs inte över av mindre uppgifter (steg 12.1.83)
    if (niva > e.v) { e.v = niva; e.c = Math.max(e.c, c); }
    else e.c = niva === e.v ? Math.max(c, stark(e.c)) : stark(e.c); // att höra om det igen stärker minnet
    if (t > e.t) {
      const ny = o.ny ?? (storForandring(s, nr, e.t, t) ? s.now : undefined); // nyare uppgifter där något stort ändrats
      if (ny !== undefined && (e.ny === undefined || ny > e.ny)) { e.ny = ny; nyhetNarByn(s, p, nr, e.t, t, o.src); }
      e.t = t; if (!egen) { e.src = o.src; e.led = led; if (o.src === undefined) delete e.src; }
    }
    return e;
  }
  const l: Lardom = { k: 'ort', a: nr, v: niva, c, t, led, ...(o.src !== undefined ? { src: o.src } : {}), ...(o.ny !== undefined ? { ny: o.ny } : {}) };
  (p.lardomar ??= []).push(l);
  trimLardomar(s, p);
  return l;
}
// ---------- platserna bleknar (steg 11.4.3) ----------
// Säkerheten sjunker per tid som andra lärdomar (forget i minne.ts, en gång i timmen), långsammare ju högre nivån är. När den
// sjunkit under MINNE.glomGrans sjunker platsen en nivå, en i taget, och ett rykte glöms. Platserna dör med personen.
// tau är personens vanliga tid i timmar; true: lärdomen finns kvar
export function ortBleknar(l: Lardom, timmar: number, tau: number): boolean {
  l.c *= Math.exp(-timmar / (tau * ORT[ORTNIVA[l.v]?.glom ?? 'glomRykte']));
  if (l.c >= MINNE.glomGrans) return true;
  if (l.v <= O_RYKTE) return false;
  l.v--; l.c = ORT.nedC;
  return true;
}
// ---------- platserna i samtalen (steg 11.4.4) ----------
// a berättar för b om platsen i lärdomen l: ett led i berättandet tar bort en nivå (besökt blir känt, känt blir rykte), och
// säkerheten är den hos den som berättar gånger hur mycket b tror på a, som för andra lärdomar. Att berätta stärker det egna
// minnet. Samtalets ämne blir Fjärran platser
export function berattaOrt(s: State, a: Person, b: Person, l: Lardom, r: Rel) {
  l.c = stark(l.c);
  delade('fjarran', 'karta', platsText(s, l.a, l.v === O_RYKTE ? 'rykte' : 'namn'));
  const trust = tillit(a, b, r);
  const niva = Math.max(O_RYKTE, l.v - 1), fore = findL(b, 'ort', l.a);
  larOrt(s, b, l.a, niva, l.c * trust * MINNE.troDel, { t: l.t, src: a.id, led: (l.led ?? 0) + 1, ...(nyhet(s, l) ? { ny: l.ny } : {}) });
  if (!fore) { count(s, 'ortBerattad'); gjort(s, a, 'berattat'); }
}
// ---------- ryktets läge (steg 11.4.5) ----------
// Ett rykte är ett område i världen (i världsrutor): radien ORT.ryktRadie dygns gång, och mitten förskjuten från platsen åt ett
// håll och ett avstånd som räknas ur världens frö och platsens nummer, så att platsen alltid ligger inom området men inte i
// mitten. Samma rykte ligger på samma ställe hos alla (steg 12.1.83)
export function ryktesLage(s: State, l: Partial<Lardom> & Pick<Lardom, 'a'>): { x: number; y: number; r: number } | undefined {
  const vl = s.varld, q = vl && kandPlats(vl, l.a); // också en plats som tagits bort men som byn tror finns (steg 12.1.146)
  if (!q) return undefined;
  const r = ORT.ryktRadie * VARLD.gangPerDygn;
  const vinkel = hash3(vl.fro, l.a, 0x4f52) * 2 * Math.PI, d = r * (ORT.ryktFran + (ORT.ryktTill - ORT.ryktFran) * hash3(vl.fro, l.a, 0x5259));
  return { x: q.x + 0.5 + Math.cos(vinkel) * d, y: q.y + 0.5 + Math.sin(vinkel) * d, r };
}
// platsen nr i text (kodgenomgången, fynd 174): namnet, sorten och namnet ("gravhög Ulvsö") eller som ett rykte ("gravhög som
// heter Ulvsö"); en plats som tagits bort ur världen har en egen text
export function platsText(s: State, nr: number, hur: 'namn' | 'sort' | 'rykte' = 'namn'): string {
  const q = s.varld && kandPlats(s.varld, nr); // en plats som tagits bort heter det den hette så länge byn minns den (steg 12.1.146)
  if (!q) return 'en plats som inte finns längre';
  const sort = LANDMARKEN[q.k].namn.toLowerCase();
  return hur === 'namn' ? q.namn : hur === 'sort' ? `${sort} ${q.namn}` : `${artikel(LANDMARKEN[q.k].namn)} ${sort} som heter ${q.namn}`;
}
// nivån p har i minnet för platsen nr (undefined: okänd)
export const ortNiva = (p: Person, nr: number): number | undefined => findL(p, 'ort', nr)?.v;

// ---------- närområdet (steg 11.4.2) ----------
// Marken och naturen inom ORT.narDygn dygns gång från byn är känd för var och en som bor där, utan att sparas hos personen.
// Platser med folk (folk i LANDMARKEN) hör inte dit: en ny by känner inga byar eller läger och får veta om dem genom en
// besökare, en handlare, ett anfall eller en upphittad karta. Byns egen plats är besökt
// byns egen plats i världen, ur hemRad i typer.ts (steg 12.1.64): huvudbyns, eller den väckta byns egen (steg 11.13.10 och 11.13.15)
export function hemPlats(s: State): VarldPlats | undefined {
  const vl = s.varld, hem = hemRad(s);
  if (!vl) return undefined;
  return s.vacktPlats !== undefined ? varldPlatsNr(vl, s.vacktPlats) : hem !== undefined ? byPlats(vl, hem) : undefined;
}
export function iNaromradet(s: State, nr: number): boolean {
  const vl = s.varld, q = vl && varldPlatsNr(vl, nr), h = hemPlats(s);
  if (!q || !h || (LANDMARKEN[q.k] as LandmarkDef).folk) return false;
  return Math.hypot(q.x - h.x, q.y - h.y) <= ORT.narDygn * VARLD.gangPerDygn;
}
// det en bybo vet om platsen nr: minnet, närområdet (känt) och byns egen plats (besökt); undefined: okänd
export function kannerOrt(s: State, p: Person, nr: number): number | undefined {
  const egen = !p.gast && hemPlats(s)?.nr === nr;
  if (egen) return O_BESOKT;
  const m = ortNiva(p, nr), n = !p.gast && iNaromradet(s, nr) ? O_KANT : undefined;
  return m === undefined ? n : n === undefined ? m : Math.max(m, n);
}
// platsen gästen g kommer ifrån: klanens by eller byn i världen hen flyttade ifrån
export const gastHemRad = (s: State, g: Person) => klanById(s, g.gast?.klan)?.rad ?? g.gast?.hemRad; // gästens hemby (fynd 252)
export function gastHemOrt(s: State, g: Person): number | undefined {
  const vl = s.varld, rad = gastHemRad(s, g);
  return vl && rad !== undefined ? byPlats(vl, rad)?.nr : undefined;
}
// den som flyttat hit från byn med raden rad har bott där och minns var den ligger (steg 16.3.268)
export function minnsHembyn(s: State, p: Person, rad: number | undefined) {
  const nr = s.varld && rad !== undefined ? byPlats(s.varld, rad)?.nr : undefined;
  if (nr !== undefined) larOrt(s, p, nr, O_BESOKT, 1);
}
// gästen g berättar för bybon p var hen bor: p känner platsen med säkerheten c
export function horOmGast(s: State, p: Person, g: Person, c: number) {
  const nr = p.gast ? undefined : gastHemOrt(s, g);
  if (nr !== undefined) larOrt(s, p, nr, O_KANT, c, { src: g.id });
}
// bybon p ser rövare från klanen och får ett rykte om byn de kom ifrån
export function rovareSedda(s: State, p: Person, klan: number | undefined) {
  const vl = s.varld, rad = klanById(s, klan)?.rad, nr = vl && rad !== undefined ? byPlats(vl, rad)?.nr : undefined;
  if (nr !== undefined && !p.gast) larOrt(s, p, nr, O_RYKTE, ORT.anfall);
}

// lärdomen i ord (describe i minne.ts)
export function describeOrt(s: State, l: Lardom) {
  const vl = s.varld, q = vl && varldPlatsNr(vl, l.a), m = vl && kandPlats(vl, l.a), niva = ORTNIVA[l.v] ?? ORTNIVA[0];
  const what = `${cap(niva.text)} ${platsText(s, l.a, l.v === O_RYKTE ? 'rykte' : 'sort')}`;
  const src = l.src === undefined ? (l.led ? 'fick höra om det' : l.v === O_BESOKT ? 'egen resa' : 'egen erfarenhet') : `hört av ${byId(s, l.src)?.name ?? 'någon'}${(l.led ?? 1) > 1 ? `, ${l.led} led från den som var där` : ''}`;
  const sure = l.c >= 0.75 ? 'säker' : l.c >= 0.4 ? 'ganska säker' : 'osäker';
  return { text: what, what, place: m?.namn ?? 'okänd plats', src, sure, wrong: q ? '' : 'platsen finns inte längre' };
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

// ---------- det byn vet (steg 11.4.6, Flera samhällen: Det byn vet) ----------
// Byns kunskap är en sammanställning och inget eget förråd: för varje plats den högsta nivån bland minnena hos dem som är
// hemma (inte den som är ute på resa), den senaste tiden för uppgifterna och vilka som vet. Den räknas en gång i timmen
// (TAKTER) och genast vid ett dödsfall, en hemkomst och en avfärd. Kartorna och böckerna i byn räknas med (steg 11.7.4): ett
// blad eller en bok hos den som är ute på resa är med på resan, och när en karta brinner, säljs eller stjäls räknas det om genast. Närområdet och byns egen plats står inte i den, eftersom
// de alltid är kända (bynKanner frågar dem). När en plats försvinner ur byns kunskap och ingen bybo längre minns den, inte
// heller den som är ute, skrivs en rad i krönikan, som när en teknik dör
export interface VetOrt { v: number; t: number; vem: number[]; kartor?: number[] } // kartor = tingen (blad och böcker) som bär platsen (steg 11.7.4)
export interface BynVet { t: number; p: Record<number, VetOrt> }
export function raknaBynVet(s: State) {
  if (!s.varld) return;
  const ny: Record<number, VetOrt> = {};
  for (const p of living(s)) for (const l of p.lardomar ?? []) {
    if (l.k !== 'ort') continue;
    const e = ny[l.a];
    if (!e) ny[l.a] = { v: l.v, t: l.t, vem: [p.id] };
    else { e.v = Math.max(e.v, l.v); e.t = Math.max(e.t, l.t); e.vem.push(p.id); }
  }
  for (const { t, k } of kartSkrifter(s)) {
    const hos = t.hos !== undefined ? byId(s, t.hos) : undefined;
    if (hos?.ute !== undefined || hos?.gast) continue; // kartan i packningen är med på resan
    for (const x of k.platser ?? []) {
      const e = ny[x.nr];
      if (!e) ny[x.nr] = { v: x.v, t: x.t, vem: [], kartor: [t.id] };
      else { e.v = Math.max(e.v, x.v); e.t = Math.max(e.t, x.t); if (!(e.kartor ??= []).includes(t.id)) e.kartor.push(t.id); }
    }
  }
  const fore = s.bynVet?.p;
  if (fore) for (const k in fore) {
    const nr = Number(k);
    if (ny[nr] || iNaromradet(s, nr)) continue;
    if (s.people.some(q => alive(q) && !q.gast && findL(q, 'ort', nr))) continue; // den som är ute minns den ännu
    if (kartSkrifter(s).some(x => x.k.platser?.some(y => y.nr === nr))) continue; // eller har kartan med sig
    const om = fore[nr]!.vem.map(id => byId(s, id)).find(x => x && x.died !== undefined);
    kronikaBer(s, 'k_ortGlomd', nr, { plats: platsText(s, nr, 'sort'), sist: om ? `; ${om.name} var den sista som visste om platsen` : '', karta: !fore[nr]!.vem.length && !!fore[nr]!.kartor?.length });
    count(s, 'ortGlomdIByn');
  }
  s.bynVet = { t: s.now, p: ny };
  // en minnesplats som ingen längre minns, inte heller den som är ute eller en karta, glöms också av världen (steg 12.1.146);
  // bara huvudbyn rensar dem, eftersom det är dess minne (steg 12.1.245)
  const vl = s.varld;
  if (arHuvudby(s) && vl?.minnesplatser?.length) { vl.minnesplatser = vl.minnesplatser.filter(q => minns(s, q.nr)); if (!vl.minnesplatser.length) delete vl.minnesplatser; }
}
// ---------- platser som tas bort ur världen (steg 12.1.146, Flera samhällen: Raden i tal) ----------
// När en plats tas bort ur världen (ett handelsläger som brutits upp, en utpost som övergetts) vet byn inget om det förrän någon
// sett platsen eller fått höra det. Så länge någon i byn minns platsen, eller en karta har den, ligger en kopia kvar som
// minnesplats: den heter det den hette, ryktet ligger där det låg och den går att resa till. Den som kommer fram ser att den är
// borta och glömmer den, och när sällskapet kommer hem berättar de det för byn. Ingen som minns den: minnesplatsen tas bort.
const minns = (s: State, nr: number) => s.people.some(q => alive(q) && !q.gast && !!findL(q, 'ort', nr)) || kartSkrifter(s).some(x => x.k.platser?.some(y => y.nr === nr));
export function taBortPlats(s: State, vl: Varlden, p: VarldPlats) {
  vl.platser = (vl.platser ?? []).filter(q => q !== p);
  if (!minns(s, p.nr)) return;
  const { by: _by, grannar: _g, inne: _i, ...kopia } = p;
  (vl.minnesplatser ??= []).push(kopia);
}
// en tillfällig plats (en gömma) tas bort när dess tid är slut (steg 12.1.164); en rads egen plats (handelslägret) tas bort när
// raden upplöses, av radens egen regel
KOHANDELSER.platsUpphor = (s, vl, k) => {
  const p = k.sak !== undefined ? varldPlatsNr(vl, k.sak) : undefined;
  if (!p || (p.by !== undefined && byPlats(vl, p.by) === p)) return;
  taBortPlats(s, vl, p);
  count(s, 'platsUpphorde');
};
// folk ser eller hör att platsen nr är borta: de glömmer den.
// Att platsen är borta är en uppgift med sin tid (t, nu om inget anges): en karta eller ett rykte med äldre uppgifter lär inte ut den igen (steg 12.1.245)
export function vetBorta(s: State, folk: Person[], nr: number, t = s.now) {
  for (const p of folk) {
    if (findL(p, 'ort', nr)) p.lardomar = p.lardomar!.filter(l => !(l.k === 'ort' && l.a === nr));
    (p.ortBorta ??= {})[nr] = Math.max(p.ortBorta[nr] ?? -Infinity, t);
  }
  count(s, 'ortSagBorta');
}
// kartorna (steg 11.7.4): varje skrift med platser på ett blad eller i en bok, med tinget den står i
export function kartSkrifter(s: State): { t: Ting; k: Skrift }[] {
  const a: { t: Ting; k: Skrift }[] = [];
  for (const t of tingOf(s)) { if (t.skrift?.platser) a.push({ t, k: t.skrift }); else for (const k of t.delar ?? []) if (k.platser) a.push({ t, k }); }
  return a;
}
const barPlatser = (t: Ting) => !!t.skrift?.platser || !!t.delar?.some(k => k.platser);
// en karta har brunnit, sålts eller stulits: det byn vet räknas om genast
export function kartaBorta(s: State, t: Ting | undefined) { if (t && barPlatser(t)) { raknaBynVet(s); count(s, 'kartaBorta'); } }
// en plats på en karta som en lärdom (för ryktets läge)
const kartLardom = (s: State, nr: number): Lardom | undefined => {
  const e = s.bynVet?.p[nr], t = e?.kartor?.map(id => tingOf(s).find(x => x.id === id)).find(x => x);
  const k = t && (t.skrift?.platser ? t.skrift : t.delar?.find(d => d.platser?.some(x => x.nr === nr))), x = k?.platser?.find(y => y.nr === nr);
  return k && x && { k: 'ort', a: nr, v: x.v, c: 1, t: x.t, led: 1, src: k.av.id };
};
// det byn vet om platsen nr: sammanställningen, närområdet (känt) och byns egen plats (besökt); undefined: okänd
export function bynKanner(s: State, nr: number): VetOrt | undefined {
  if (hemPlats(s)?.nr === nr) return { v: O_BESOKT, t: s.now, vem: [] };
  const e = s.bynVet?.p[nr];
  if (!iNaromradet(s, nr)) return e;
  return e && e.v >= O_KANT ? e : { v: O_KANT, t: s.now, vem: e?.vem ?? [] };
}

// ---------- byns karta (steg 11.4.7, Flera samhällen: Vad spelaren ser och vad byn vet) ----------
// Det världskartan behöver för sina två lager: nivån byn har för en plats (bynKanner), om en ruta ligger i närområdet och
// ryktenas områden (ett per plats byn bara har ett rykte om, läget ur minnet hos den första som vet). Det byn känner ritas
// tydligt, ryktena som grå områden och resten blekt; en hemlig plats (LANDMARKEN) syns först när byn har ett rykte om den
export interface BynsKarta { niva: (nr: number) => number | undefined; nara: (x: number, y: number) => boolean; rykten: { nr: number; x: number; y: number; r: number }[] }
export function bynsKarta(s: State): BynsKarta | undefined {
  const vl = s.varld, h = hemPlats(s);
  if (!vl) return undefined;
  const R = ORT.narDygn * VARLD.gangPerDygn, rykten: BynsKarta['rykten'] = [];
  for (const k in s.bynVet?.p ?? {}) {
    const nr = Number(k), e = s.bynVet!.p[nr]!;
    if (bynKanner(s, nr)?.v !== O_RYKTE) continue;
    const l = e.vem.map(id => byId(s, id)).map(q => q && findL(q, 'ort', nr)).find(x => x && x.v === O_RYKTE) ?? kartLardom(s, nr), o = l && ryktesLage(s, l);
    if (o) rykten.push({ nr, ...o });
  }
  return { niva: nr => bynKanner(s, nr)?.v, nara: (x, y) => !!h && Math.hypot(x - h.x, y - h.y) <= R, rykten };
}
// syns platsen på världskartan: allt utom en hemlig plats som byn inte har ett rykte om
export const syns = (k: BynsKarta | undefined, q: { nr: number; k: keyof typeof LANDMARKEN }) => !k || !(LANDMARKEN[q.k] as LandmarkDef).hemlig || k.niva(q.nr) !== undefined;

// ---------- byarnas historik (steg 11.4.8, Flera samhällen: Uppgifterna om en by och nyheterna) ----------
// Varje by sparar sina uppgifter glest, så att det en person tror om en by är byns tal vid tiden för uppgiften: en gammal
// uppgift men aldrig en påhittad. En bild sparas var ORT.histDygn:e dygn (vid radens tid, när den räknats fram dit), och när de
// blir fler än ORT.histMax tas den bild bort vars lucka blir minst i förhållande till hur gammal den är, så att de senaste
// ligger tätt och de äldre glesare. Den första och den senaste bilden tas aldrig bort.
export interface RadBild { t: number; tal: Record<RadtalId, number>; led?: string; tro?: string; lyder?: number; inst?: number; borta?: true }
export function radBild(r: VarldRad): RadBild {
  const b: RadBild = { t: r.t, tal: { ...r.tal } }, led = r.ledare !== undefined ? r.fasta[r.ledare]?.namn : undefined;
  if (led) b.led = led;
  if (r.tro) b.tro = r.tro.namn;
  if (r.lyder !== undefined) b.lyder = r.lyder;
  if (r.syn) b.inst = Math.round(r.syn.inst);
  if (!BYSORTER[r.sort].folk || r.tal.folk <= 0) b.borta = true;
  return b;
}
export function sparaHistorik(s: State) {
  const vl = s.varld, steg = ORT.histDygn * DAY;
  for (const r of vl?.rader ?? []) {
    const h = r.hist ??= [], sist = h[h.length - 1];
    if (sist?.borta) continue; // en by som gått under ändras inte mer
    if (sist && Math.floor(r.t / steg) <= Math.floor(sist.t / steg)) continue;
    const b = radBild(r);
    if (!sist && b.borta) { if (!h.length) delete r.hist; continue; } // ett läger som kom och gick mellan två bilder finns inte i någon
    h.push(b);
    while (h.length > ORT.histMax) {
      let bast = 1, min = Infinity;
      for (let i = 1; i < h.length - 1; i++) { const v = (h[i + 1]!.t - h[i - 1]!.t) / Math.max(1, r.t - h[i]!.t); if (v < min) { min = v; bast = i; } }
      h.splice(bast, 1);
    }
  }
}
// det man tror om byn med uppgifter från tiden t: den senaste bilden som inte är nyare än t (den första om t är äldre än alla)
export function radVid(r: VarldRad, t: number): RadBild | undefined {
  const h = r.hist;
  if (!h?.length) return undefined;
  let b = h[0]!;
  for (const x of h) if (x.t <= t) b = x; else break;
  return b;
}

// ---------- nyheterna (steg 11.4.9, Flera samhällen: Uppgifterna om en by och nyheterna) ----------
// Det en person tror om en by är byns bild vid tiden för uppgiften (radVid), och ett rykte ger bara sorten och namnet. Hör
// någon nyare uppgifter där något stort ändrats blir det en nyhet i MINNE.nyhetDygn dygn, som berättas ORT.nyVikt gånger hellre
// (share i minne.ts) och förs vidare som en nyhet: byn har gått under eller delats, fått en ny ledare eller börjat lyda under en
// annan, svultit, eller invånarna har ändrats med mer än ORT.nyStor. Krig och fred kommer med krigen mellan byarna
export const ortensRad = (s: State, nr: number): VarldRad | undefined => { const vl = s.varld, q = vl && varldPlatsNr(vl, nr); return q?.by !== undefined ? radNr(vl!, q.by) : undefined; };
export function storForandring(s: State, nr: number, t0: number, t1: number): boolean {
  const r = ortensRad(s, nr), a = r && radVid(r, t0), b = r && radVid(r, t1);
  if (!r || !a || !b) return false;
  if (r.svalt !== undefined && r.svalt > t0 && r.svalt <= t1) return true;
  if ((s.varld!.rader ?? []).some(x => x.fran === r.nr && x.grundad > t0 && x.grundad <= t1)) return true; // byn har delats
  if (a === b) return false;
  return !!a.borta !== !!b.borta || a.led !== b.led || a.lyder !== b.lyder || Math.abs(b.tal.folk - a.tal.folk) > ORT.nyStor * Math.max(1, a.tal.folk);
}

// ---------- radens kunskap om platser (steg 11.4.10, Flera samhällen: Uppgifterna om en by och nyheterna) ----------
// En by i världen har ingen kunskap per person. Den känner byarna i sitt grannät, har rykten om grannarnas grannar och har
// besökt sin egen plats och det dess sällskap och handlare besökt (VarldRad.besokt, radBesoker). Det räknas när det frågas
export function radBesoker(vl: Varlden, radNr_: number | undefined, nr: number) {
  const r = radNr(vl, radNr_);
  if (!r) return;
  const b = r.besokt ??= [];
  if (!b.includes(nr)) b.push(nr);
}
// den resande byn r hör om platserna utan folk som målbyn mot känner (steg 16.1.113): när en färd kommer fram och när en
// handlare når huvudbyn. Ryktena ligger i r.hort, högst ORT.max, där de äldsta går först
export function radHor(vl: Varlden, r: VarldRad, mot: VarldRad) {
  for (const q of vl.platser ?? []) {
    if ((LANDMARKEN[q.k] as LandmarkDef).folk || radKanner(vl, r, q.nr) !== undefined || radKanner(vl, mot, q.nr) === undefined) continue;
    const h = r.hort ??= [];
    h.push(q.nr); if (h.length > ORT.max) h.shift();
  }
}
export function radKanner(vl: Varlden, r: VarldRad, nr: number): number | undefined {
  const egen = byPlats(vl, r.nr);
  if (!egen) return undefined;
  if (egen.nr === nr || r.besokt?.includes(nr)) return O_BESOKT;
  const g = egen.grannar ?? [];
  if (g.some(x => x.nr === nr)) return O_KANT;
  for (const x of g) if (varldPlatsNr(vl, x.nr)?.grannar?.some(y => y.nr === nr)) return O_RYKTE;
  // närområdet, som i huvudbyn (steg 15.1.28): en plats utan folk inom ORT.narDygn dygns gång är känd, och en som en granne
  // känner så är ett rykte
  const q = varldPlatsNr(vl, nr);
  if (!q || (LANDMARKEN[q.k] as LandmarkDef).folk) return undefined;
  const nara = (h: { x: number; y: number } | undefined) => !!h && Math.hypot(q.x - h.x, q.y - h.y) <= ORT.narDygn * VARLD.gangPerDygn;
  if (nara(egen)) return O_KANT;
  if (g.some(x => nara(varldPlatsNr(vl, x.nr)))) return O_RYKTE;
  if (r.hort?.includes(nr)) return O_RYKTE; // det byns färder hört (steg 16.1.113)
  return undefined;
}

// ---------- gästernas platser (steg 11.4.11, Flera samhällen: Platsen i minnet) ----------
// En gäst har sin hemby som besökt och känner det hens by känner (radKanner), med uppgifter från
// i dag: så får byn i samtalen veta hur det står till i världen och höra om platser den inte sett. Det mest säkra går först
// när minnet är fullt (ORT.max)
// de platser raden r kan känna (kodgenomgången, fynd 269): den egna, de besökta, grannarna och grannarnas grannar, i den
// ordningen; radKanner ger nivån för var och en. Säkerheten är en gästs: besökt säkert, känt och rykte efter ORT.
// Huvudbyn har sitt folk, och det byn känner är folkets egna minnen: raden ger bara byns egen plats (steg 16.3.245)
export function radensPlatser(vl: Varlden, r: VarldRad): Set<number> {
  const egen = byPlats(vl, r.nr);
  if (egen && r.nr === vl.huvud) return new Set([egen.nr]);
  const nr = new Set<number>(egen ? [egen.nr, ...(r.besokt ?? []), ...(r.hort ?? [])] : []);
  for (const x of egen?.grannar ?? []) { nr.add(x.nr); for (const y of varldPlatsNr(vl, x.nr)?.grannar ?? []) nr.add(y.nr); }
  return nr;
}
// platserna på en karta ritad i byn r vid tiden t (steg 16.3.600): de byn känner utom platsen utom, högst SKRIFT.kartMax, de säkraste
// först, och ett besök ritas som känt (som i kartLust i skrift.ts)
export function radKartPlatser(vl: Varlden, r: VarldRad, utom: number | undefined, t: number): KartPlats[] {
  return [...radensPlatser(vl, r)].filter(nr => nr !== utom && varldPlatsNr(vl, nr)).map(nr => ({ nr, v: radKanner(vl, r, nr) }))
    .filter((x): x is { nr: number; v: number } => x.v !== undefined).sort((a, b) => b.v - a.v).slice(0, SKRIFT.kartMax).map(x => ({ nr: x.nr, v: Math.min(O_KANT, x.v), t }));
}
export const gastSakerhet = (v: number) => v === O_BESOKT ? 1 : v === O_KANT ? ORT.gastKant : ORT.gastRykte;
function gastensPlatser(s: State, g: Person) {
  const vl = s.varld, r = vl && radNr(vl, gastHemRad(s, g));
  if (!vl || !r) return;
  for (const n of radensPlatser(vl, r)) {
    const v = radKanner(vl, r, n);
    if (v !== undefined && varldPlatsNr(vl, n)) larOrt(s, g, n, v, gastSakerhet(v));
  }
}
// en gäst från en by i världen kommer in på kartan, av vilken sort hen än är (steg 16.3.245): har hen varit här förut är hen samma
// person som då (gastTillbaka), hen har sin hemby som besökt och känner det hens by känner i dag, och hen finns bland folket.
// Huvudbyns resenärer i en väckt by (vacktgast.ts) har det byn känner med sig i sina egna minnen, och får hembyn till dem
export function gastKommer(s: State, g: Person) {
  gastTillbaka(s, g);
  gastensPlatser(s, g);
  s.people.push(g);
}
// personen p är hemma i sin by igen efter att ha varit gäst: den egna byn är känd för var och en som bor där utan att sparas
// (kannerOrt), så minnet av den som gästen hade ligger inte kvar bland platserna
export function gastHemma(s: State, p: Person) {
  const nr = hemPlats(s)?.nr;
  if (nr !== undefined && findL(p, 'ort', nr)) p.lardomar = p.lardomar!.filter(l => !(l.k === 'ort' && l.a === nr));
}

// ---------- byns ruta på världskartan (steg 11.4.12, Flera samhällen: Det byn vet) ----------
// Rutan för en plats: spalten Byn tror (med året uppgifterna är från och varifrån de kom) bredvid Sant nu, vilka som känner
// platsen och varningen Bara en vet. Kartorna och böckerna som också kan bära byns kunskap kommer med kartorna
export interface RutaRad { id: string; namn: string; tror?: string; sant: string }
// visshet (steg 12.1.30): byn vet det den själv sett (en egen resa eller den egna byn) och tror det den hört eller läst
export type Visshet = 'vet' | 'tror';
export interface PlatsRuta { nr: number; namn: string; sort: string; niva?: string; ar?: number; kalla?: string; visshet?: Visshet; rader: RutaRad[]; vem: string[]; kartor: string[]; baraEn: boolean; egen: boolean }
// raderna i platsens ruta (kodgenomgången, fynd 253): rubriken och värdet ur byns bild; en by som gått under har bara Finns kvar
const RUTARADER: { id: string; namn: string; v: (s: State, b: RadBild) => string }[] = [
  { id: 'kvar', namn: 'Finns kvar', v: (_s, b) => b.borta ? 'Nej' : 'Ja' },
  { id: 'folk', namn: 'Invånare', v: (_s, b) => String(b.tal.folk) },
  { id: 'mat', namn: 'Mat', v: (_s, b) => String(b.tal.mat) },
  { id: 'rikedom', namn: 'Rikedom', v: (_s, b) => String(b.tal.rikedom) },
  { id: 'styrka', namn: 'Styrka', v: (_s, b) => String(b.tal.styrka) },
  { id: 'led', namn: 'Ledare', v: (_s, b) => b.led ?? 'Ingen' },
  { id: 'tro', namn: 'Tro', v: (_s, b) => b.tro ?? 'Ingen' },
  { id: 'lyder', namn: 'Lyder under', v: (s, b) => b.lyder !== undefined ? radNr(s.varld!, b.lyder)?.namn ?? 'en annan by' : 'Ingen' },
];
function bildRader(s: State, b: RadBild | undefined): Record<string, string> {
  if (!b) return {};
  return Object.fromEntries(RUTARADER.filter(x => !b.borta || x.id === 'kvar').map(x => [x.id, x.v(s, b)]));
}
export function platsRuta(s: State, nr: number): PlatsRuta | undefined {
  const vl = s.varld, q = vl && varldPlatsNr(vl, nr);
  if (!vl || !q) return undefined;
  const k = bynKanner(s, nr), hemR = hemRad(s), egen = q.by !== undefined && q.by === hemR;
  const vem = (k?.vem ?? []).map(id => byId(s, id)).filter((p): p is Person => !!p);
  // den senaste uppgiften bland dem som vet
  let bast: Lardom | undefined;
  for (const p of vem) { const l = findL(p, 'ort', nr); if (l && (!bast || l.t > bast.t)) bast = l; }
  const kt = (k?.kartor ?? []).map(id => tingOf(s).find(x => x.id === id)).filter((t): t is Ting => !!t), kl = kt.length ? kartLardom(s, nr) : undefined;
  let kalla = bast && describeOrt(s, bast).src;
  if (kl && (!bast || kl.t > bast.t)) { bast = kl; kalla = 'en karta'; }
  const r = ortensRad(s, nr), sant = r ? bildRader(s, radBild(r)) : {};
  const tror = egen ? sant : r && k && k.v > O_RYKTE ? bildRader(s, radVid(r, bast?.t ?? s.now)) : {};
  const rader = r ? RUTARADER.map(({ id, namn }) => ({ id, namn, sant: sant[id] ?? '', ...(tror[id] !== undefined ? { tror: tror[id] } : {}) })) : [];
  const visshet: Visshet | undefined = egen ? 'vet' : !bast || !k || k.v === O_RYKTE ? undefined : bast.src === undefined && !bast.led && bast.v === O_BESOKT && kalla !== 'en karta' ? 'vet' : 'tror';
  return {
    nr, namn: egen ? `Er by ${q.namn}` : q.namn, sort: LANDMARKEN[q.k].namn, egen, rader, ...(visshet ? { visshet } : {}),
    ...(egen ? { ar: yearNo(s, s.now), kalla: 'den egna byn' } : {}),
    ...(k ? { niva: ORTNIVA[k.v]!.namn } : {}), ...(bast && !egen ? { ar: yearNo(s, bast.t), kalla: kalla! } : {}),
    vem: vem.map(p => p.name), kartor: kt.map(t => t.skrift?.titel ?? 'En bok'), baraEn: !egen && !iNaromradet(s, nr) && vem.length + kt.length === 1,
  };
}

// ---------- byns ruta med flikar (steg 12.1.30, Tydligare gränssnitt: Omvärlden, Byns ruta) ----------
// Det byn vet eller tror om en by, ordnat som flikarna i rutan: folket den känner till, trons namn och andel, teknikerna,
// byns rader i världens krönika som byn hört och ursprunget, och förbindelsen med den egna byn: hållningen, räderna, krig
// eller fred och den kända vägen dit. Utan uppgifter (bara ett rykte) står allt som okänt
export interface ByFolk { namn: string; roll: string; id?: number }
export interface ByFlikar {
  ruta: PlatsRuta; folket?: ByFolk[]; tek?: string[]; tro?: { namn: string; andel: number }; ursprung?: string; grundad?: number;
  historia: { ar: number; text: string }[];
  forb?: { inst?: number; hallning?: string; rader: number; lage?: string; dygn?: number };
}
const FOLKROLL: Record<string, string> = { ledare: 'Ledare', handlare: 'Handlare', mott: 'Mött', fard: 'Har varit på färd' };
export function byFlikar(s: State, nr: number, tekNamn: (id: string) => string = id => id): ByFlikar | undefined {
  const vl = s.varld, ruta = platsRuta(s, nr), r = ortensRad(s, nr), q = vl && varldPlatsNr(vl, nr);
  if (!vl || !ruta || !q) return undefined;
  const kand = !!ruta.visshet && !!r;
  const historia = r ? (vl.kronika ?? []).filter(h => (h.by === r.nr || h.mot === r.nr) && hortHandelse(s, h)).map(h => ({ ar: yearNo(s, h.t), text: varldHandelseText(vl, h) })) : [];
  const ut: ByFlikar = { ruta, historia };
  if (!kand) return ut;
  const folk: ByFolk[] = [], sedda = new Set<string>();
  const med = (namn: string, roll: string, id?: number) => { if (sedda.has(namn)) return; sedda.add(namn); folk.push({ namn, roll, ...(id !== undefined && byId(s, id) ? { id } : {}) }); };
  const hemma = hemmaI(s, r.nr, r.syn); // de som lever och är hemma, också den som varit gäst och gått hem (steg 16.3.427)
  r.fasta.forEach((f, i) => { if (hemma({ namn: f.namn, sex: f.kon })) med(f.namn, i === r.ledare ? 'Ledare' : FOLKROLL[f.roll] ?? f.roll, f.id); });
  for (const p of ruta.egen || !r.syn ? [] : kandaHemma(s, r.syn)) med(p.namn, KLAN_ROLLER[p.roll]?.namn ?? p.roll, p.id);
  ut.folket = folk;
  ut.tek = r.tek.map(tekNamn);
  if (r.tro) ut.tro = { namn: r.tro.namn, andel: Math.round(r.tro.andel * 100) };
  if (r.fran !== undefined) ut.ursprung = radNr(vl, r.fran)?.namn ?? 'en by som inte finns längre';
  ut.grundad = yearNo(s, r.grundad);
  const hemR = hemRad(s);
  if (!ruta.egen && hemR !== undefined) {
    const mellan = (vl.kronika ?? []).filter(h => ((h.by === r.nr && h.mot === hemR) || (h.by === hemR && h.mot === r.nr)) && hortHandelse(s, h));
    const lage = [...mellan].reverse().find(h => h.k === 'krig' || h.k === 'fred');
    const hem = hemPlats(s), v = varldMark(s);
    const vag = hem && v ? sparadVag(vl, 'fots', hem.y * v.w + hem.x, q.y * v.w + q.x) ?? sparadVag(vl, 'fots', q.y * v.w + q.x, hem.y * v.w + hem.x) : undefined;
    const inst = synPaByn(s, r);
    ut.forb = {
      ...(inst !== undefined ? { inst, hallning: instText(inst) } : {}),
      rader: mellan.filter(h => h.k === 'rad').length, ...(lage ? { lage: VARLDSHANDELSER[lage.k].namn } : {}),
      ...(vag ? { dygn: Math.round(vag.kostnad / VARLD.gangPerDygn * 10) / 10 } : {}),
    };
  }
  return ut;
}

// ---------- det byn hört i världens krönika (steg 11.4.13, Flera samhällen: Världens krönika) ----------
// Byn har hört en händelse när dess uppgifter om platsen är nyare än händelsen (minst känd; ett rykte ger bara namnet). Det
// som händer i byn själv har den alltid hört. En nyhet som når byn (den första i byn som får nyare uppgifter med en stor
// ändring) skrivs i byns krönika med vem som kom med den och ger en notis; händelserna däremellan i världens krönika är nyheten
// ---------- byns tecken på världskartan (steg 15.1.80, Tydligare gränssnitt: Omvärlden, Byns ruta) ----------
// Det den egna byn tror om en by, så som kartan ritar den: storleken ur det byn tror om invånarna (BYSTORLEK, tre tecken),
// hållningen mot den egna byn (förbindelsens inställning, som i Förbindelsen) och om byn är i krig enligt det byn hört
// (den senaste raden krig eller fred om byn i världens krönika). Utan uppgifter (bara ett rykte) ritas den minsta och inga märken
export const BYSTORLEK = [
  { tecken: 'hus', upp: 15 }, // högst så många invånare
  { tecken: 'hus2', upp: 40 },
  { tecken: 'hus3', upp: Infinity },
] as const;
export type ByHallning = 'van' | 'ovan';
export interface ByTecken { tecken: string; hallning?: ByHallning; krig: boolean }
export function byTecken(s: State, nr: number): ByTecken {
  const vl = s.varld, ruta = platsRuta(s, nr), r = ortensRad(s, nr);
  const tror = ruta?.rader.find(x => x.id === 'folk')?.tror, folk = tror !== undefined ? Number(tror) : undefined;
  const tecken = folk === undefined || !Number.isFinite(folk) ? BYSTORLEK[0].tecken : BYSTORLEK.find(b => folk <= b.upp)!.tecken;
  if (!vl || !r || !ruta?.visshet || ruta.egen) return { tecken, krig: false };
  const inst = synPaByn(s, r), h = inst === undefined ? undefined : instText(inst);
  const hallning: ByHallning | undefined = h === 'vänner' || h === 'vänliga' ? 'van' : h === 'misstänksamma' || h === 'fientliga' ? 'ovan' : undefined;
  const sista = [...vl.kronika ?? []].reverse().find(x => (x.k === 'krig' || x.k === 'fred') && (x.by === r.nr || x.mot === r.nr) && hortHandelse(s, x));
  return { tecken, ...hallning ? { hallning } : {}, krig: sista?.k === 'krig' };
}

export function hortHandelse(s: State, h: VarldHandelse): boolean {
  const vl = s.varld;
  if (!vl) return false;
  const hem = hemRad(s);
  if (h.by === hem || h.mot === hem) return true;
  const nr = h.plats ?? (h.by !== undefined ? byPlats(vl, h.by)?.nr : undefined);
  const k = nr === undefined ? undefined : bynKanner(s, nr);
  return !!k && k.v >= O_KANT && k.t >= h.t;
}
function nyhetNarByn(s: State, p: Person, nr: number, t0: number, t1: number, src: number | undefined) {
  const vl = s.varld, e = s.bynVet?.p[nr];
  if (!vl || p.gast || (e && e.t >= t1)) return; // byn har redan hört det
  const visste = e?.t; // hur gammalt det byn visste var, för krönikans rad
  if (e && e.t > t0) t0 = e.t; // det byn redan hört genom någon annan skrivs inte igen (steg 12.1.64)
  if (e) { e.t = t1; if (!e.vem.includes(p.id)) e.vem.push(p.id); }
  else (s.bynVet ??= { t: s.now, p: {} }).p[nr] = { v: findL(p, 'ort', nr)?.v ?? O_KANT, t: t1, vem: [p.id] }; // tills det räknas om
  const r = ortensRad(s, nr), q = varldPlatsNr(vl, nr);
  const vad = (vl.kronika ?? []).filter(h => h.t > t0 && h.t <= t1 && (h.by === r?.nr || h.mot === r?.nr || h.plats === nr)).map(h => varldHandelseText(vl, h));
  const fore = r && radVid(r, t0), nu = r && radVid(r, t1);
  if (!vad.length && fore && nu) {
    if (nu.borta && !fore.borta) vad.push(`${q?.namn ?? 'Byn'} har gått under`);
    else if (nu.led !== fore.led) vad.push(`${q?.namn ?? 'Byn'} har fått en ny ledare${nu.led ? `, ${nu.led}` : ''}`);
    else { const d = Math.round(nu.tal.folk - fore.tal.folk), b = q?.namn ?? 'Byn'; if (d !== 0) vad.push(d > 0 ? `${b} har vuxit: ${d === 1 ? 'en person till' : `${tal(d)} fler`} bor där nu` : `${b} har krympt: ${d === -1 ? 'en person' : `${tal(-d)}`} färre bor där nu`); } // utan siffror (steg 12.1.120)
  }
  if (!vad.length) return; // inget har ändrats i spannet: ingen nyhet (steg 12.1.64)
  const kom = src !== undefined ? byId(s, src) : p, text = `Nyheter från ${platsText(s, nr)}: ${vad.join('. ')}. ${kom?.name ?? 'Någon'} kom med nyheten.`;
  kronikaBer(s, 'k_nyhet', nr, { plats: platsText(s, nr), vad: vad.join('. '), kom: kom?.name ?? 'någon', tid: visste === undefined ? undefined : spelTid(s.now - visste) });
  notis(s, 'nyhet', text, [p.id, ...(kom && kom !== p && !kom.gast ? [kom.id] : [])]);
  count(s, 'nyhetNarByn');
}

