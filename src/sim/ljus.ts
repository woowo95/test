// Ljuset och mörkret (steg 6.3.4). Ljuskällorna är rader i registret LJUSKALLOR: hur långt de lyser och var de finns just nu
// (kallor). Spelet frågar hur ljust det är på en ruta (ljusAt) som det frågar om värmen (heatAt i eld.ts). En eld som brinner
// lyser upp sin omgivning, och en eld inne lyser upp hela rummet. Glöden lyser inte. Facklan, de uppsatta facklorna och
// talgljusen blir rader här (steg 6.3.6–6.3.8).
// Mörkret: den som är vaken i totalmörker (natt, lightLevel 0, och inget ljus på rutan) går och arbetar MORKER.fart gånger
// så fort (gången i walk och arbetet i arbetsTakt, steg.ts) och får lite sämre humör (morkT; HUMOR.morkMinus i moodOf, humor.ts). Den som
// sover eller vilar bryr sig inte. Ljus är neutralt för humöret
//
// Ur den långa kodkartan (steg 16.1.47):
// Scenarierna `uppsatt`, `talgljus` och `kubbar`.
import { balans } from './balans';
import { antal } from './ord';
import { gruppOf } from './saker';
import { BRAND, brandLjus } from './brand';
import { eldXY, eldarOf, fireHeat, nagonEld, emberOn, vidEld } from './eld';
import { kroppFart } from './gang';
import { roomAt } from './byggnad';
import { ACTS, vaken } from './handlingar';
import { lightLevel } from './tid';
import { DAY, HOUR, Person, SEC, State, TalgLjus, Task, Uppsatt, W, fragMinne } from './typer';
import { tingNas, ledigRuta } from './lager';
import { isKlar, ledig, sittAt, stationById, stationDef, stationRutor, stationerOf } from './stationer';
import { omrade } from './omrade';
import { tileOf } from './mark';
import { isWall } from './byggnad';
import { allaTing, Ting, tingOf } from './agande';
import { byId, alive, count, forstaGang, living, log } from './folk';

export const MORKER = balans('morker', {
  fart: 0.6, // den som är vaken i totalmörker går och arbetar så här fort
  skenFart: 0.8, // ... och i det svaga skenet utanför en ljuskällas räckvidd (MORKER.skenUt) så här fort (steg 12.1.177)
  // ljusets räckvidd (steg 12.1.169): cirkeln där folk kan arbeta är samma cirkel som syns i bilden (ui/terrang.ts läser talen)
  eldR: 14, // en eld som brinner för fullt lyser så här många rutor bort ...
  branningR: 2, // en kolmila eller blästerugn som brinner lyser lite, så här många rutor bort (steg 12.2.1 och 12.2.3)
  eldMin: 0.5, // ... och en liten eld så här stor del av det
  glodR: 1.5, // glöden som är kvar när elden slocknat lyser så här många rutor
  skenUt: 0.25, // skenet i bilden fortsätter svagt så här stor del av räckvidden utanför den (steg 12.1.172); där räcker ljuset inte att arbeta i
});
// facklan (steg 6.3.6)
export const FACKLA = balans('fackla', {
  brinnTim: 5, // en fackla brinner så här många timmar innan den brunnit ut
  r: 12, // ... och lyser så här många rutor bort, nästan som elden (steg 12.1.176)
  tandR: 2.5, // den tänds när man står så här nära (rutor) en eld som brinner (steg 16.3.206)
  intill: 2, // den som gör något så här nära (rutor) där hen redan står går inte ut i mörkret, och hämtar ingen fackla
  paVagen: 3, // den som springer till en fara tar facklan bara när omvägen om den och elden är högst så här många sekunder
});

// de uppsatta facklorna (steg 6.3.7)
export const UPPSATT = balans('uppsatt', {
  trosk: 1.5, // en plats där folk varit vakna i mörker så här många timmar (som avtar) blir ett behov att sätta upp en fackla
  avta: 0.99, // ... och timmarna avtar så här mycket varje timme (hälften på knappt tre dygn)
  nara: 1, // facklan tänds när någon vaken är inom dess ljus och så här många rutor till, eller ska dit
  min: 3, // minuter att sätta upp en (en liten sak, Arbetstider; steg 16.1.6)
});
// kubbarna runt elden (steg 16.1.139)
export const KUBBE = balans('kubbe', {
  vid: 3.5, // den som står så här många rutor från en brinnande lägereld står vid den
  trosk: 1.5, // en plats vid elden där folk stått utan sittplats så här många timmar (som avtar; rutan och de fyra intill) blir ett behov av en kubbe
  avta: 0.99, // ... och timmarna avtar så här mycket varje timme (hälften på knappt tre dygn), som de uppsatta facklornas
});

// en ljuskälla just nu: platsen (rutans mitt), hur långt den lyser och rummet den lyser upp (en eld inne)
// bar = den som bär ljuset (en fackla); fran = det som ger ljuset, för den som frågar hur ljust det är utan det (ljusAt, steg 16.3.56)
export interface Ljuspunkt { x: number; y: number; r: number; rum?: unknown; bar?: number; fran?: unknown }
interface Ljuskalla { namn: string; kallor(s: State): Ljuspunkt[] }
export const LJUSKALLOR = {
  eld: { namn: 'Elden', kallor: s => {
    const ut: Ljuspunkt[] = [];
    for (const f of eldarOf(s)) {
      const r = eldRackvidd(s, f);
      if (!r) continue;
      const e = eldXY(s, f);
      ut.push({ x: e.x + 0.5, y: e.y + 0.5, r, rum: roomAt(s, e.x, e.y) });
    }
    return ut;
  } },
  fackla: { namn: 'Facklan', kallor: s => {
    const ut: Ljuspunkt[] = [];
    for (const t of allaTing(s)) { if (t.tand === undefined) continue; const p = byId(s, t.tand); /* också rövarnas facklor (steg 10.1.10) */ if (p) ut.push({ x: p.x, y: p.y, r: FACKLA.r, bar: p.id, fran: p.id }); }
    return ut;
  } },
  ljus: { namn: 'Talgljusen', kallor: s => (s.ljus ?? []).filter(l => l.tand).flatMap(l => { const st = stationById(s, l.st); return st ? [{ x: st.x + 0.5, y: st.y + 0.5, r: LJUS.r, rum: roomAt(s, st.x, st.y) }] : []; }) },
  // branden lyser (steg 9.2.20): rutorna i brandens kant, som ljus för dem som släcker eller arbetar och på kartan
  brand: { namn: 'Branden', kallor: s => brandLjus(s).map(i => ({ x: i % W + 0.5, y: Math.floor(i / W) + 0.5, r: BRAND.ljusR })) },
  // kolmilan och blästerugnen som brinner (brann.ts): lite ljus mitt i stationen
  branning: { namn: 'Kolmilan och blästerugnen', kallor: s => (s.branningar ?? []).filter(b => b.slut > s.now).flatMap(b => { const t = stationById(s, b.st); return t ? [{ x: t.x + 1, y: t.y + 1, r: MORKER.branningR }] : []; }) },
  handlare: { namn: 'Handlarens fackla', kallor: s => s.handlare?.fackla ? [{ x: s.handlare.fackla.x + 0.5, y: s.handlare.fackla.y + 0.5, r: FACKLA.r }] : [] }, // uppsatt vid lägret när det är mörkt (steg 12.1.152, handel.ts)
  uppsatt: { namn: 'Uppsatta facklor', kallor: s => (s.uppsatta ?? []).filter(u => u.tand).map(u => ({ x: u.x + 0.5, y: u.y + 0.5, r: FACKLA.r, rum: roomAt(s, u.x, u.y), fran: u })) }, // inne lyser den upp rummet (steg 9.2.11)
} satisfies Record<string, Ljuskalla>;
const KALLOR = Object.values(LJUSKALLOR) as Ljuskalla[];
// allt som brinner eller glöder just nu
export const ljuspunkter = (s: State): Ljuspunkt[] => KALLOR.flatMap(k => k.kallor(s));
// hur långt en eld lyser just nu (steg 12.1.169): en som brinner efter hur het den är, glöden lite, en släckt inte alls.
// Samma tal ger arbetsljuset här och skenet i bilden (ui/terrang.ts)
export function eldRackvidd(s: State, f: Parameters<typeof fireHeat>[1]) {
  const I = fireHeat(s, f);
  return I > 0 ? MORKER.eldR * (MORKER.eldMin + (1 - MORKER.eldMin) * I) : emberOn(s, f) ? MORKER.glodR : 0;
}

// hur ljust det är på platsen från ljuskällorna (0–1; dagsljuset räknas inte). utan = ljuset som inte räknas: den vars egen
// fackla inte räknas (personens id) och en uppsatt fackla (steg 16.3.56)
export function ljusAt(s: State, x: number, y: number, ...utan: unknown[]) {
  let v = 0, rum: unknown;
  for (const k of KALLOR) for (const l of k.kallor(s)) {
    if (l.fran !== undefined && utan.includes(l.fran)) continue;
    if (l.rum) { rum ??= roomAt(s, Math.floor(x), Math.floor(y)) ?? null; if (rum === l.rum) return 1; }
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < l.r) v = Math.max(v, 1 - d / l.r);
  }
  return v;
}
// totalmörker på platsen: natt och inget ljus där
export const iMorker = (s: State, x: number, y: number) => lightLevel(s.now) <= 0 && ljusAt(s, x, y) <= 0;
// i det svaga skenet (steg 12.1.177): utanför varje ljuskällas räckvidd men inom MORKER.skenUt av den utanför, som bilden ritar
export function iSkenet(s: State, x: number, y: number, ...utan: unknown[]) {
  for (const k of KALLOR) for (const l of k.kallor(s)) {
    if (l.fran !== undefined && utan.includes(l.fran)) continue;
    if (Math.hypot(x - l.x, y - l.y) < l.r * (1 + MORKER.skenUt)) return true;
  }
  return false;
}
// gången och arbetet gånger detta: full takt i ljuset, MORKER.skenFart i det svaga skenet och MORKER.fart i totalmörker
// mörkrets fart på en plats: 1 i ljuset, MORKER.skenFart i det svaga skenet och MORKER.fart i totalmörker (steg 12.1.236: gången, arbetet och affären frågar den)
export const morkFartVid = (s: State, x: number, y: number) => !iMorker(s, x, y) ? 1 : iSkenet(s, x, y) ? MORKER.skenFart : MORKER.fart;
export const morkFart = (s: State, p: Person) => morkFartVid(s, p.x, p.y);
// en gång i timmen (steg.ts): den som är vaken i mörkret får lite sämre humör en stund
// h: timmarna sedan sist (steg 12.1.107: räknas per tid, inte per anrop)
export function morkHumor(s: State, p: Person, h: number) {
  if (p.task && ACTS[p.task.act]?.vila) return;
  if (!iMorker(s, p.x, p.y)) return;
  p.morkT = s.now;
  const m = (s.morkPlats ??= {}), i = tileOf(p.x, p.y); m[i] = (m[i] ?? 0) + h; // var folk är vakna i mörker (steg 6.3.7)
}

// ---------- facklan (steg 6.3.6) ----------
// Facklan är ett redskap (saker.ts) som görs av en gren och näver (RECEPT.fackla). Den som går ut i mörkret utanför ljuset
// (till latrinen, vakten, den som arbetar ute på natten) tänder en vid elden, om byn har en fackla och en eld brinner: när hen valt
// vad hen ska göra går hen först till facklan där den ligger, sedan till den närmaste elden som brinner, där den tänds, och
// därifrån dit hen ska (Task.fackla, steg 16.3.206). Den som gör något där hen redan står går inte ut (gorUt), och den som springer
// till en fara (Task.genast) går bara om facklan och elden när de ligger på vägen (FACKLA.paVagen). Omvägen räknas i uppgiftens tid och väger i valet (facklaOmvag, omvagVikt i
// val.ts). Hen bär den i en hand (Ting.tand) och den lyser där hen går (raden fackla i LJUSKALLOR). Den slits
// medan den brinner och är borta när den brunnit FACKLA.brinnTim timmar. Den som inte behöver ljuset längre (nästa uppgift är
// inne, i ljuset eller i sömnen, eller dagen har kommit) släcker den, och tänder den igen nästa gång
const arFackla = (t: Ting) => t.k === 'fackla';
export const facklaHos = (s: State, p: Person) => tingOf(s).find(t => arFackla(t) && t.tand === p.id);
// det som brunnit sedan förra gången räknas av, för en fackla eller ett ljus som brinner tim timmar; true = den brann ut
const brunnit = (s: State, u: { c: number; tandT?: number }, tim: number) => { u.c -= (s.now - (u.tandT ?? s.now)) / (tim * HOUR); u.tandT = s.now; return !(u.c > 1e-9); };
// en fackla som brunnit ut räknas som förbrukad, i samma glidande medel som redskapen som slitits sönder (förrådsmålet, steg 16.1.5)
function facklaBrann(s: State) { count(s, 'facklorBrunna'); const f = s.forbruk ??= {}; f['@fackla'] = (f['@fackla'] ?? 0) + 1; }
// facklan räknas av; true = den brann ut
function brinn(s: State, t: Ting) {
  if (!brunnit(s, t, FACKLA.brinnTim)) return false;
  s.ting = tingOf(s).filter(x => x !== t); facklaBrann(s);
  return true;
}
function slack(s: State, t: Ting) { if (!brinn(s, t)) { t.tand = undefined; t.tandT = undefined; } }
// p behöver ljus för det hen ska göra: natt, vaken, ute och mörkt där hen är eller dit hen går (utan sin egen fackla)
function behoverLjus(s: State, p: Person) {
  const tk = p.task;
  if (!tk || ACTS[tk.act]?.vila || lightLevel(s.now) > 0) return false;
  if (roomAt(s, Math.floor(tk.tx), Math.floor(tk.ty))) return false; // facklan används bara ute
  return ljusAt(s, tk.tx, tk.ty, p.id) <= 0 || ljusAt(s, p.x, p.y, p.id) <= 0;
}
// den som ingen fackla har får den tänd först vid elden, i ljuset (steg 16.3.206): då behövs den bara när det är mörkt dit hen ska
const morktDit = (s: State, at: { x: number; y: number }) => lightLevel(s.now) <= 0 && !roomAt(s, Math.floor(at.x), Math.floor(at.y)) && ljusAt(s, at.x, at.y) <= 0;
// ... och hen går dit: det hen gör där hen redan står (släcker elden i kläderna, trycker på sitt sår) är inte att gå ut i mörkret
const gorUt = (s: State, p: Person, till: Plats) => avst(p, till) > FACKLA.intill && morktDit(s, till);
// Task.utanFackla = när uppgiften valdes gick hen inte ut i mörkret, eller hade för bråttom till en fara (facklaVal)
const saknarLjus = (s: State, q: Person) => behoverLjus(s, q) && (!!facklaHos(s, q) || !q.task!.utanFackla && morktDit(s, { x: q.task!.tx, y: q.task!.ty }));
// kan p lysa upp mörkret där hen går: hen bär en tänd fackla, eller det finns en ledig fackla och en eld att tända den vid (steg 16.1.3)
export const kanLysa = (s: State, p: Person) => !!facklaHos(s, p) || (nagonEld(s) && !!friFackla(s, p));
// vägen till en tänd fackla (steg 16.3.206): den lediga facklan som ligger närmast (eller den p redan bär otänd) och elden som
// brinner närmast den, och hur många sekunder längre det är dit p ska den vägen än raka vägen
type Plats = { x: number; y: number };
const avst = (a: Plats, b: Plats) => Math.hypot(a.x - b.x, a.y - b.y);
const narmast = <T,>(l: T[], at: Plats, dar: (t: T) => Plats): T | undefined => {
  let b: T | undefined, bd = Infinity;
  for (const t of l) { const d = avst(dar(t), at); if (d < bd) { bd = d; b = t; } }
  return b;
};
const mitt = (q: Plats) => ({ x: q.x + 0.5, y: q.y + 0.5 });
const bars = (t: Ting, p: Person) => t.bokad === p.id && t.x === undefined; // p bär facklan, otänd
const tandEldNara = (s: State, at: Plats) => narmast(eldarOf(s).filter(f => f.lit), at, f => mitt(eldXY(s, f)));
function facklaVag(s: State, p: Person, till: Plats) {
  if (!nagonEld(s)) return undefined;
  // en ledig fackla som ingen ruta har än (nyss släckt, släppt eller gjord) hämtas på den ruta den läggs på (ledigRuta i lager.ts)
  const plats = (t: Ting): Plats => bars(t, p) ? p : mitt(ledigRuta(s, t));
  const t = narmast(tingOf(s).filter(q => arFri(s, q, p)), p, plats);
  if (!t) return undefined;
  const at = plats(t), e = mitt(eldXY(s, tandEldNara(s, at)!));
  return { t, at, sek: Math.max(0, avst(p, at) + avst(at, e) + avst(e, till) - avst(p, till)) / kroppFart(p, s.now) };
}
// sekunderna omvägen tar för den som ska till platsen till och behöver en fackla dit; 0 när hen inte behöver eller kan få någon
export const facklaOmvag = (s: State, p: Person, till: Plats) => facklaHos(s, p) || !gorUt(s, p, till) ? 0 : facklaVag(s, p, till)?.sek ?? 0;
// när p valt vad hen ska göra (chooseTask i val.ts): facklan släcks, eller p går och tänder en
export function facklaVal(s: State, p: Person) {
  if (p.task && !ACTS[p.task.act]?.vila) {
    for (const u of s.uppsatta ?? []) if (behoverUppsatt(s, u, p)) tand(s, u); // de uppsatta där det är mörkt dit hen går
    for (const l of s.ljus ?? []) if (iRummet(s, l, p.task)) tand(s, l); // och ljuset i rummet dit hen går
  }
  const t = facklaHos(s, p), tk = p.task;
  if (t) { if (!saknarLjus(s, p)) slack(s, t); return; }
  const till = tk && { x: tk.tx, y: tk.ty }, ut = !!till && gorUt(s, p, till), vag = ut && behoverLjus(s, p) ? facklaVag(s, p, till) : undefined;
  if (tk) tk.utanFackla = !ut || tk.genast && !(vag && vag.sek <= FACKLA.paVagen) ? 1 : undefined; // till en fara springer hen direkt, om inte facklan och elden ligger på vägen
  const behov = saknarLjus(s, p), v = behov ? vag : undefined;
  for (const o of tingOf(s)) if (arFackla(o) && o.bokad === p.id && o !== v?.t) o.bokad = undefined; // den hen var på väg efter förut
  if (tk) tk.fackla = undefined;
  if (!v) { if (behov && nagonEld(s)) facklaSaknas(s); return; }
  if (!bars(v.t, p)) Object.assign(v.t, ledigRuta(s, v.t)); // den ligger där hen hämtar den
  v.t.bokad = p.id; tk!.fackla = { ting: v.t.id, x: v.at.x, y: v.at.y };
  tk!.until += v.sek * SEC; // omvägen är en del av uppgiftens tid
}
// framme vid facklan eller elden (arrive och turSteg i steg.ts, steg 16.3.206). Vid facklan tas den med till den närmaste elden som
// brinner, och där tänds den. Behövs den inte längre, är den borta eller brinner ingen eld går hen vidare utan
export function facklaFramme(s: State, p: Person, tk: Task) {
  const t = tingOf(s).find(o => o.id === tk.fackla!.ting && o.bokad === p.id && arFri(s, o, p)), e = t && saknarLjus(s, p) ? tandEldNara(s, p) : undefined;
  if (!t || !e) { facklaSlut(s, p, tk); return; }
  if (!bars(t, p)) t.x = t.y = undefined;
  else if (avst(mitt(eldXY(s, e)), p) < FACKLA.tandR) {
    facklaSlut(s, p, tk);
    t.tand = p.id; t.tandT = s.now; count(s, 'facklorTanda');
    if (forstaGang(s, 'facklaForsta')) log(s, `${p.name} tände en fackla vid elden och gick ut i mörkret.`, 'world', [p.id]);
    return;
  }
  const at = vidEld(s, e, 0, 1.3);
  tk.fackla = { ting: t.id, x: at.x, y: at.y };
}
// vägen om facklan och elden är slut: hen går vidare dit hen ska, och facklan är ledig igen (den som bärs otänd läggs i förrådet, placeTools)
export function facklaSlut(s: State, p: Person, tk: Task) {
  for (const o of tingOf(s)) if (o.id === tk.fackla?.ting && o.bokad === p.id) o.bokad = undefined;
  tk.fackla = undefined;
}
// ingen ledig fackla när någon behöver en (steg 16.3.57): byn minns hur många som samtidigt behövde en fackla, de som bär en och
// de som inte fick någon, med tiden, som tälten (taltBehov). Förrådsmålet (REDSKAPMAL.fackla, forradsmal.ts) tar det största antalet
// det senaste dygnet (behovVill). Det som är äldre än ett dygn eller inte större än nu tas bort, så att listan är kort och det största blir kvar
function facklaSaknas(s: State) {
  const b = s.facklaBehov;
  if (b?.length && b[b.length - 1]![0] === s.now) return; // räknat i samma ögonblick: alla som behöver ljus är redan med
  let n = 0;
  for (const q of living(s)) if (saknarLjus(s, q)) n++;
  if (n <= 0) return;
  (s.facklaBehov = (s.facklaBehov ?? []).filter(([t, m]) => t > s.now - DAY && m > n)).push([s.now, n]);
}
// en gång i timmen (steg.ts): facklorna brinner, och den som inte längre lever, sover eller behöver ljuset släcker sin
export function facklorTimme(s: State, h = 1) {
  uppsattaTimme(s, h); ljusTimme(s); kubbTimme(s, h);
  for (const t of tingOf(s).slice()) {
    if (t.tand === undefined) continue;
    const p = byId(s, t.tand);
    if (!p || !alive(p) || !behoverLjus(s, p)) slack(s, t); else brinn(s, t);
  }
}

// ---------- de uppsatta facklorna (steg 6.3.7) ----------
// Byn räknar var folk är vakna i mörker ute (morkPlats, i morkHumor ovan), och timmarna avtar. Där det händer ofta (latrinen,
// husens dörrar, bänken på kvällen, stigen dit) blir det ett behov i projekten (raden uppsatt i PROJEKT, projekt.ts) att
// sätta upp en av byns facklor, på väggen om en vägg finns intill, annars i marken. Den tänds när någon vaken är i mörkret
// där den lyser eller ska dit (behoverUppsatt, steg 16.3.56), brinner ner som den burna facklan och släcks när ingen vaken är kvar. När den brunnit ut
// blir platsen mörk igen, och byn sätter upp en ny
const nara = (u: Uppsatt, x: number, y: number) => Math.hypot(x - u.x - 0.5, y - u.y - 0.5) <= FACKLA.r + UPPSATT.nara;
// den uppsatta facklan behövs för q (steg 16.3.56): natt, q är vaken och står eller ska där den lyser, och det är mörkt där utan
// den och utan q:s egen fackla, som facklan i handen (behoverLjus). Den som sitter i ljuset från elden tänder den inte
function behoverUppsatt(s: State, u: Uppsatt, q: Person) {
  if (lightLevel(s.now) > 0 || !vaken(q)) return false;
  const mork = (x: number, y: number) => nara(u, x, y) && ljusAt(s, x, y, u, q.id) <= 0;
  return mork(q.x, q.y) || !!q.task && mork(q.task.tx, q.task.ty);
}
function tand(s: State, u: Uppsatt | TalgLjus) {
  if (u.tand || lightLevel(s.now) > 0) return;
  u.tand = true; u.tandT = s.now; count(s, 'uppsattaTanda');
}
// den uppsatta facklan eller ljuset tänds när någon behöver det och släcks annars
function tandEfter(s: State, u: Uppsatt | TalgLjus, behov: boolean) { if (behov) tand(s, u); else if (u.tand) { u.tand = undefined; u.tandT = undefined; } }
// det som brunnit sedan förra gången; true = den brann ut och är borta
function brinnUppsatt(s: State, u: Uppsatt) {
  if (!brunnit(s, u, FACKLA.brinnTim)) return false;
  s.uppsatta = (s.uppsatta ?? []).filter(x => x !== u); facklaBrann(s);
  return true;
}
function uppsattaTimme(s: State, h: number) {
  const m = s.morkPlats, avta = UPPSATT.avta ** h; // avtar per timme sedan sist
  if (m) for (const k in m) { m[k] *= avta; if (m[k] < 0.05) delete m[k]; }
  for (const u of (s.uppsatta ?? []).slice()) {
    if (u.tand && brinnUppsatt(s, u)) continue;
    tandEfter(s, u, living(s).some(q => behoverUppsatt(s, u, q)));
  }
}
// platsen där en fackla behövs mest: där folk varit vakna i mörker flest timmar (rutan och de fyra intill), minst UPPSATT.trosk,
// och inte inom en uppsatt fackla, ute eller inne (steg 9.2.11: inne sitter den på väggen). Finns ingen sådan plats vill byn
// ändå ha ljus över hela byn: den första av de mörka platserna som ännu saknar en fackla (morkaPlatser). undefined = ingen
export function morkStalle(s: State): { x: number; y: number } | undefined {
  const m = s.morkPlats;
  let bast: { x: number; y: number } | undefined, bv = UPPSATT.trosk - 1e-9;
  if (m) for (const k in m) {
    const i = +k, x = i % W, y = Math.floor(i / W);
    const v = m[i] + (m[i - 1] ?? 0) + (m[i + 1] ?? 0) + (m[i - W] ?? 0) + (m[i + W] ?? 0);
    if (v <= bv || (roomAt(s, x, y) && !vaggIntill(s, x, y)) || (s.uppsatta ?? []).some(u => Math.hypot(u.x - x, u.y - y) < FACKLA.r)) continue;
    bv = v; bast = { x, y };
  }
  return bast ?? byMorkt(s);
}
const vaggIntill = (s: State, x: number, y: number) => [[0, -1], [-1, 0], [1, 0], [0, 1]].some(([dx, dy]) => isWall(s, x + dx, y + dy));
// de facklor byn behöver för ljus över hela sitt område (steg 9.2.11 och 16.1.142): ingen ruta i byns område ska ligga längre
// än FACKLA.r × 1,5 från en eld eller en uppsatt fackla. Facklorna läggs en i taget på den mörkaste rutan (längst från ljuset,
// där en fackla kan stå: vid en vägg inne, på en ledig ruta ute) tills ingen är kvar. Platserna i den ordningen; den första
// sätts upp först (morkStalle), och antalet är förrådets mål (forradsmal.ts). Klockan räknar dem vid timmens början (morktTimme, en rad i
// TAKTER) och när en fackla satts upp, så att den som frågar aldrig avgör när (steg 16.3.492)
const morktMinne = fragMinne<{ t: number; p: { x: number; y: number }[] }>();
export const morktTimme = (s: State) => { morktMinne.delete(s); morkaPlatser(s); };
export function morkaPlatser(s: State) {
  const t = Math.floor(s.now / HOUR), c = morktMinne.get(s);
  if (c && c.t === t) return c.p;
  const o = omrade(s), ut: { x: number; y: number }[] = [], gr = FACKLA.r * 1.5;
  const rutor: { x: number; y: number; d: number }[] = [];
  const ljus = [...(s.uppsatta ?? []).map(u => ({ x: u.x, y: u.y })), ...eldarOf(s).map(f => eldXY(s, f))];
  for (let y = o.y0; y <= o.y1; y++) for (let x = o.x0; x <= o.x1; x++) {
    if (o.inne[y * W + x] !== 1) continue;
    const d = ljus.reduce((m, l) => Math.min(m, Math.hypot(l.x - x, l.y - y)), Infinity);
    if (d > gr) rutor.push({ x, y, d });
  }
  for (;;) {
    let b: { x: number; y: number; d: number } | undefined;
    for (const r of rutor) if (r.d > gr && (!b || r.d > b.d) && (roomAt(s, r.x, r.y) ? vaggIntill(s, r.x, r.y) : ledig(s, r.x, r.y))) b = r;
    if (!b) break;
    ut.push({ x: b.x, y: b.y });
    for (const r of rutor) r.d = Math.min(r.d, Math.hypot(b.x - r.x, b.y - r.y));
  }
  morktMinne.set(s, { t, p: ut });
  return ut;
}
const byMorkt = (s: State) => morkaPlatser(s)[0];
// en ledig fackla: ingen bär den, har den i bördan eller är på väg efter den, och den är inte påbörjad. För p är också den hen själv
// är på väg efter eller bär otänd ledig. En bokning gäller bara så länge den som bokade går vägen (Task.fackla): har hen avbrutit den är
// facklan ledig genast. kanLysa, facklaVag (facklaOmvag och facklaVal) och projektet uppsatt frågar alla här
const arFri = (s: State, t: Ting, p?: Person) => arFackla(t) && t.tand === undefined && t.hos === undefined && t.lass === undefined && !t.halv && tingNas(s, t)
  && (t.bokad === undefined || t.bokad === p?.id || byId(s, t.bokad)?.task?.fackla?.ting !== t.id);
export const friFackla = (s: State, p?: Person) => tingOf(s).find(t => arFri(s, t, p));
// när arbetet är klart (KLAR.uppsatt i steg.ts): facklan sätts upp på rutan, på väggen om en vägg finns intill
export function finishUppsatt(s: State, p: Person, tk: { tx: number; ty: number }) {
  const t = friFackla(s), x = Math.floor(tk.tx), y = Math.floor(tk.ty);
  if (!t || (s.uppsatta ?? []).some(u => Math.hypot(u.x - x, u.y - y) < FACKLA.r)) return;
  s.ting = tingOf(s).filter(q => q !== t);
  const v = [[0, -1], [-1, 0], [1, 0], [0, 1]].find(([dx, dy]) => isWall(s, x + dx, y + dy));
  (s.uppsatta ??= []).push({ x, y, c: t.c, ...(v ? { vx: v[0], vy: v[1] } : {}) });
  count(s, 'facklorUppsatta'); morktTimme(s);
  if (forstaGang(s, 'uppsattForsta')) log(s, `${p.name} satte upp en fackla ${v ? 'på väggen' : 'i marken'}, där byn ofta går i mörkret.`, 'world', [p.id]);
}

// ---------- kubbarna runt elden (steg 16.1.139) ----------
// Byn räknar, som morkPlats ovan, timmarna då någon med en sittande handling (sitta i ACTS: samtalar, berättar, lyssnar, vilar)
// står ute vid en brinnande lägereld utan sittplats (staPlats), och timmarna avtar. Där det händer ofta blir det ett behov av en
// kubbe (stationen kubbe i STATIONER, med vidEld: bristen i stationBrist i forradsmal.ts och platsen här): den huggs ur virke
// med yxan och ställs på den ruta där folk brukar stå. Den är en sittplats (sittplats i raden), och den som gör något sittande
// vid elden sätter sig där (vilPlats i mobler.ts) i stället för att stå. Där står ingen längre, så timmarna där avtar, och byn
// bygger så många kubbar som det brukar stå folk vid elden utan plats
const vidLagereld = (s: State, x: number, y: number) => eldarOf(s).some(f => {
  if (!f.lit || f.hearth === 'hard') return false;
  const e = eldXY(s, f);
  return !roomAt(s, e.x, e.y) && Math.hypot(x - e.x - 0.5, y - e.y - 0.5) <= KUBBE.vid;
});
function kubbTimme(s: State, h: number) {
  const m = s.staPlats, avta = KUBBE.avta ** h;
  if (m) for (const k in m) { m[k] *= avta; if (m[k] < 0.05) delete m[k]; }
  for (const p of living(s)) {
    const t = p.task;
    if (!t || t.phase !== 'do' || !ACTS[t.act]?.sitta || sittAt(s, p.x, p.y) || roomAt(s, Math.floor(p.x), Math.floor(p.y)) || !vidLagereld(s, p.x, p.y)) continue;
    const st = (s.staPlats ??= {}), i = tileOf(p.x, p.y); st[i] = (st[i] ?? 0) + h;
  }
}
// platsen där en kubbe behövs mest: där folk stått utan sittplats vid elden flest timmar (rutan och de fyra intill som inte
// redan är sittplatser), minst KUBBE.trosk, på en ledig ruta ute vid en brinnande lägereld. undefined = ingen.
// Kubbens rad i STATIONER har den som sin plats (fältet plats, satt i mobler.ts, steg 16.3.158)
export function kubbStalle(s: State): { x: number; y: number; rot?: 1 } | undefined {
  const m = s.staPlats;
  if (!m) return undefined;
  const sitt = stationRutor(s).sitt, h = (i: number) => sitt.has(i) ? 0 : m[i] ?? 0;
  let bast: { x: number; y: number } | undefined, bv = KUBBE.trosk - 1e-9;
  for (const k in m) {
    const i = +k, x = i % W, y = Math.floor(i / W);
    const v = h(i) + h(i - 1) + h(i + 1) + h(i - W) + h(i + W);
    if (v <= bv || !ledig(s, x, y) || roomAt(s, x, y) || !vidLagereld(s, x + 0.5, y + 0.5)) continue;
    bv = v; bast = { x, y };
  }
  return bast;
}

// ---------- talgljusen (steg 6.3.8) ----------
// Ett talgljus (saker.ts) görs av två talg och ett torrgräs som veke, och står inne på ett bord eller en hylla (s.ljus).
// Byn vill ha ett på varje bord och hylla i ett rum där folk varit vakna i mörker (ljusPlatser; REDSKAPMAL i forradsmal.ts
// och raden ljus i PROJEKT, projekt.ts). Det tänds när det är mörkt och någon vaken är i rummet eller ska dit, lyser upp hela
// rummet (raden ljus i LJUSKALLOR) och släcks när ingen vaken är kvar där. Det brinner LJUS.brinnTim timmar
export const LJUS = balans('talgljus', {
  brinnTim: 8, // ett talgljus brinner så här många timmar
  vaxTim: 16, // ... och ett vaxljus (steg 10.10.24)
  r: 5, // ... och lyser så här långt utanför rummet (inne lyser det upp hela rummet; steg 12.1.169)
  min: 5, // minuter att ställa fram ett
  oljaTim: 12, // en oljelampa brinner så här många timmar på en brännolja (steg 12.4.2) ...
  fyllMin: 1, // ... och att fylla på den tar så här många minuter
});
// ljusens sorter (steg 10.10.23): en rad per sort, med hur många timmar den brinner. Sakerna hör till gruppen talgljus
// (saker.ts), och allt som frågar efter ljuset frågar gruppen. Ljuset på bordet minns sin sort (TalgLjus.k, ingen = talgljus)
// bransle = ljuset brinner på en vätska som står i det, och det blir kvar och fylls på när den är slut (oljelampan, steg 12.4.2)
export const LJUSSORTER: Record<string, { brinnTim: number; bransle?: VatskaId }> = {
  talgljus: { get brinnTim() { return LJUS.brinnTim; } },
  vaxljus: { get brinnTim() { return LJUS.vaxTim; } }, // steg 10.10.24
  oljelampa: { get brinnTim() { return LJUS.oljaTim; }, bransle: 'brannolja' }, // steg 12.4.2: en lampa av lera (saker.ts), i en egen grupp
};
export const LJUSGRUPP = 'talgljus';
export const ljusSort = (l: TalgLjus) => l.k ?? 'talgljus';
// borden och hyllorna inne, utan ett ljus, i rum där folk varit vakna i mörker minst UPPSATT.trosk timmar (som avtar)
export function ljusPlatser(s: State) {
  const m = s.morkPlats;
  if (!m) return [];
  const rum = new Map<number, number>();
  for (const k in m) { const i = +k, r = roomAt(s, i % W, Math.floor(i / W)); if (r) rum.set(r.id, (rum.get(r.id) ?? 0) + m[i]); }
  if (!rum.size) return [];
  const har = new Set((s.ljus ?? []).map(l => l.st));
  return stationerOf(s).filter(st => stationDef(st.k)?.ljus && isKlar(st) && !har.has(st.id) && (rum.get(roomAt(s, st.x, st.y)?.id ?? -1) ?? 0) >= UPPSATT.trosk);
}
// ett ljus som ingen bär, är färdigt och kan brinna: en lampa med sitt bränsle i (steg 12.4.2)
const kanBrinna = (x: Ting) => { const b = LJUSSORTER[x.k]?.bransle; return !b || x.inne?.v === b && x.inne.n > 0; };
export const friLjus = (s: State) => tingOf(s).find(x => (gruppOf(x.k) === LJUSGRUPP || !!LJUSSORTER[x.k]) && x.hos === undefined && !x.halv && x.ler === undefined && kanBrinna(x) && tingNas(s, x));
// tk (någons uppgift eller plats) är i rummet där ljuset l står
function iRummet(s: State, l: TalgLjus, tk: { tx: number; ty: number }) {
  const st = stationById(s, l.st), r = st && roomAt(s, st.x, st.y);
  return !!r && roomAt(s, Math.floor(tk.tx), Math.floor(tk.ty)) === r;
}
function ljusTimme(s: State) {
  for (const l of (s.ljus ?? []).slice()) {
    if (!stationById(s, l.st)) { s.ljus = s.ljus!.filter(x => x !== l); continue; } // bordet är borta, och ljuset med det
    if (l.tand) {
      if (brunnit(s, l, LJUSSORTER[ljusSort(l)]!.brinnTim)) {
        if (LJUSSORTER[ljusSort(l)]?.bransle) { l.c = 0; l.tand = undefined; l.tandT = undefined; count(s, 'lampaTom'); continue; } // oljelampan blir kvar, tom (steg 12.4.2)
        s.ljus = s.ljus!.filter(x => x !== l); count(s, 'ljusBrunna'); continue;
      }
    }
    if (l.c <= 1e-9) continue; // en tom lampa tänds inte
    const behov = lightLevel(s.now) <= 0 && living(s).some(q => vaken(q) && (iRummet(s, l, { tx: q.x, ty: q.y }) || !!q.task && iRummet(s, l, q.task)));
    tandEfter(s, l, behov);
  }
}
// när arbetet är klart (KLAR.ljus i steg.ts): ljuset ställs på bordet eller hyllan (task.ref)
export function finishLjus(s: State, p: Person, tk: Task) {
  const t = friLjus(s), st = tk.ref !== undefined ? stationById(s, tk.ref) : undefined;
  if (!t || !st || (s.ljus ?? []).some(l => l.st === st.id)) return;
  s.ting = tingOf(s).filter(q => q !== t);
  (s.ljus ??= []).push(t.k === 'talgljus' ? { st: st.id, c: t.c } : { st: st.id, c: LJUSSORTER[t.k]?.bransle ? 1 : t.c, k: t.k }); // lampan med sin olja (steg 12.4.2)
  count(s, 'ljusFram');
  if (forstaGang(s, 'ljusForsta')) log(s, `${p.name} ställde ${antal(1, t.k)} på ${st.k === 'hylla' ? 'hyllan' : 'bordet'} inne. Där är det ljust på kvällen.`, 'world', [p.id]);
}

// ---------- oljelampan (steg 12.4.2, Arbetsstationer och möbler: Oljelampan) ----------
// Oljelampan är en liten lampa av lera (saker.ts) som formas, torkar och bränns som krukan, och en behållare för brännoljan
// (VATSKOR i vatskor.ts), som kokas i örtköket. En lampa med olja i ställs fram som talgljuset (finishLjus) och lyser lika mycket,
// och en fyllning räcker LJUS.oljaTim timmar. När oljan är slut blir lampan kvar på bordet, och byn fyller på den med en
// brännolja (raden lampa i PROJEKT, projekt.ts; fyllLampa i vatskor.ts)
// de tomma lamporna på bord och hyllor i rum där folk varit vakna i mörker
export function tommaLampor(s: State) {
  const m = s.morkPlats;
  if (!m || !(s.ljus ?? []).some(l => l.c <= 1e-9)) return [];
  const rum = new Map<number, number>();
  for (const k in m) { const i = +k, r = roomAt(s, i % W, Math.floor(i / W)); if (r) rum.set(r.id, (rum.get(r.id) ?? 0) + m[i]); }
  return (s.ljus ?? []).filter(l => l.c <= 1e-9 && LJUSSORTER[ljusSort(l)]?.bransle).flatMap(l => { const st = stationById(s, l.st); return st && (rum.get(roomAt(s, st.x, st.y)?.id ?? -1) ?? 0) >= UPPSATT.trosk ? [st] : []; });
}
import type { VatskaId } from './vatskor';
