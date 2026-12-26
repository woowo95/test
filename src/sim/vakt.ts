// Vakten patrullerar (steg 3.7.4, beslut Björn efter v158): nattens vakt går runt byn hela tiden och stannar bara kort vid
// elden ibland för att värma sig, lägga på ved eller för ett kort samtal. Den som fryser på passet gör vid nästa stopp det
// värmen erbjuder (VARMA i varme.ts: tänder elden, lägger på ved eller går in en stund) och går sedan vakt igen (steg 15.1.42). Vakten tar sitt eget bästa vapen eller ett som
// byn äger, aldrig någon annans, och har det i handen hela natten (striden räknar med det, strid.ts: personKampe)
//
// Ur den långa kodkartan (steg 16.1.47):
// Uppgiftens fält `runda`, `varv`, `stopp` och `vidEld` (Task i typer.ts). Vakten tar sitt eget bästa vapen eller ett
// som byn äger, aldrig någon annans (`taVapen`), och har det i handen hela natten (handlingens flagga `vapen` i ACTS:
// `tidyTools` i agande.ts låter det vara; `personKampe` i strid.ts räknar med det). Balanstalen i blocket `VAKT`.
// Scenariot `patrull`
import { glesPlats } from './trangsel';
import { kanGaTill, nabarNara } from './nabar';
import { tingOf, type Ting } from './agande';
import { balans } from './balans';
import { freeNear, friUteNear } from './byggnad';
import { BYN } from './egendom';
import { ACTS } from './handlingar';
import { getMap, eldPlats } from './karta';
import { bynsMitt, utanforByn } from './omrade';
import { rnd } from './slump';
import { MANNISKOVAPEN, PILSLAG, STRID, VAPEN, bastaBurna, bastaIForradet, burna, taBordan, vapnetsAmmo } from './strid';
import { MIN, Person, State, T, Task, W, inMap } from './typer';
import { tingNas, LAGER, amountOf, iRackhall, laggPaRutan, put } from './lager';
import { count } from './folk';
import { kartStridAv } from './kartstrid';
// att ta ur förrådet (behov.ts) sätts i steg.ts: en direkt import ger en importcirkel
export const stenKrok: { ta: typeof import('./behov').takeMaterial } = { ta: () => ({}) };

export const VAKT = balans('vakt', {
  utom: 1, // vakten går runt byn så här många rutor utanför dess område (omrade.ts, steg 6.2.4)
  punkter: 10, // stopp längs rundan
  stoppMin: [0.3, 1.5], // minuter vakten stannar och ser sig om vid varje stopp
  eldVar: 5, // efter så här många stopp går vakten till elden ...
  eldMin: [2, 5], // ... och stannar så här många minuter (värmer sig, lägger på ved, pratar)
});

// fryser vakten, som valet räknar det (val.ts sätter kroken: raden fryser i ARBETEN)
// räcker vaktens ork och värme för passet, som valet räknar det (val.ts sätter kroken: raderna fryser och trott i ARBETEN)
export const vaktKrok = { orkar: (_s: State, _p: Person) => true };
const mellan = (s: State, p: Person, [a, b]: readonly number[]) => (a + rnd(s, 'vakt', p) * (b - a)) * MIN;
// stoppet nummer i längs rundan: en punkt på land strax utanför byns område, i riktningen från områdets mitt (närmare
// om det är vatten där)
export function punkt(s: State, i: number) {
  const m = bynsMitt(s), tl = getMap(s.seed).tiles, v = i / VAKT.punkter * Math.PI * 2;
  let land: { x: number; y: number } | undefined;
  for (let r = 1; r < W; r++) {
    const x = Math.floor(m.x + 0.5 + Math.cos(v) * r), y = Math.floor(m.y + 0.5 + Math.sin(v) * r);
    if (!inMap(x, y)) break;
    const ute = utanforByn(s, x, y) >= VAKT.utom;
    if (tl[y * W + x] === T.Vatten) { if (ute) break; continue; }
    land = { x, y };
    if (ute) break;
  }
  if (land) return friUteNear(s, land.x + 0.5, land.y + 0.5);
  const e = eldPlats(s);
  return friUteNear(s, e.x + 0.5, e.y + 1.5);
}
// vakten (och den som försvarar byn mot vargarna, varg.ts) tar sitt eget bästa vapen eller byns, som ingen annan har i handen eller bär
// var vapnet t ligger för p: i handen eller i bältet är det redan hos hen (0 rutor), på marken eller i ett ställ så långt bort,
// och i en kista eller ett lass går det inte att nå
const iHandAv = (t: Ting, p: Person) => t.hos === p.id || t.krok === p.id;
export const vapenAvst = (t: Ting, p: Person) => iHandAv(t, p) ? 0 : t.x !== undefined && t.y !== undefined ? Math.hypot(t.x + 0.5 - p.x, t.y + 0.5 - p.y) : Infinity;
// finns det en väg till vapnet? (steg 16.3.530) Annars avbröts hämtningen direkt och valdes om
function narVapnet(s: State, p: Person, t: Ting) { const at = vidVapnet(s, t); return kanGaTill(s, p, at.x, at.y); }
const vidVapnet = (s: State, t: Ting) => freeNear(s, t.x! + 0.5, t.y! + 0.5); // bredvid stället eller där det ligger, på mark man kan gå på
// det vapen som är bäst för p (steg 15.5.2): sitt eget eller byns, där skadan vägs mot vägen dit (STRID.vapenGang per ruta). inom =
// bara det som ligger så här nära (vid en överraskning). Ett vapen som någon annan är på väg att hämta (bokad) är hens
export function bastaVapen(s: State, p: Person, utom?: Set<number>, inom = Infinity) {
  const ok = (MANNISKOVAPEN as readonly string[]).filter(v => v !== 'hand'), skada = (t: Ting) => (VAPEN as Record<string, { skada: number }>)[t.k].skada;
  let bast: Ting | undefined, bv = -Infinity;
  for (const t of tingOf(s)) {
    if (utom?.has(t.id) || !ok.includes(t.k) || !tingNas(s, t) || t.halv || t.helig !== undefined || !(t.agare === p.id || t.agare === BYN) || !(t.hos === undefined || t.hos === p.id) || !(t.krok === undefined || t.krok === p.id) || t.lass !== undefined || !(t.bar === undefined || t.bar === p.id) || !(t.bokad === undefined || t.bokad === p.id)) continue;
    const d = vapenAvst(t, p);
    if (d > inom) continue;
    const v = skada(t) - STRID.vapenGang * d;
    if ((v > bv || v === bv && bast && t.c > bast.c) && (d <= LAGER.rackvidd + 0.5 || narVapnet(s, p, t))) { bv = v; bast = t; }
  }
  return bast;
}
// det man har i handen att kasta och skjuta (steg 15.1.69, Person.ammo): när larmet går tar den som får en båge eller en slunga
// så många skott som vapnet rymmer (kast.skott) av det bästa slaget, och den som inget vapen får tar stenar att kasta. Hämtningen
// (HAMTAS i hamtning.ts) går till stacken med dem, som för allt annat arbete
export const ammoVidLarm = (s: State, p: Person) => ammoTill(s, p, bastaVapen(s, p)?.k ?? 'sten');
// det p saknar av det vapnet v skjuter eller kastar (stenen kastas själv): upp till så många skott som vapnet rymmer, av det bästa
// slaget hen har eller förrådet har. Också jägaren med båge eller slunga (HAMTAS.jakt)
export function ammoTill(s: State, p: Person, v: string): Record<string, number> | undefined {
  const am = v === 'sten' ? 'sten' : vapnetsAmmo(v), kast = (VAPEN as Record<string, { kast?: { skott: number } }>)[v]?.kast;
  if (!am || !kast) return undefined;
  const k = bastaBurna(p, am) ?? bastaIForradet(s, p, am);
  const n = k ? kast.skott - burna(p, k) : 0;
  return k && n >= 1 ? { [k]: n } : undefined;
}
const AMMO = new Set(['sten', ...Object.keys(PILSLAG)]);
// det som ligger inom räckhåll av det p vill ha i handen tas, av byns först, och bara hela saker (anroparen säger var, iRackhall).
// Svarar om hen har något i handen
export function taAmmo(s: State, p: Person) {
  for (const [k, n] of Object.entries(ammoVidLarm(s, p) ?? {})) {
    const ag = stenKrok.ta(s, p, k, Math.min(n, Math.floor(amountOf(s, k) + 1e-9)), true), hela: Record<number, number> = {};
    for (const [o, v] of Object.entries(ag)) { const h = Math.floor(v + 1e-9); if (h >= 1) hela[+o] = h; if (v - h > 1e-9) put(s, k, v - h, { [+o]: v - h }); } // bara hela saker
    iHanden(p, k, hela);
  }
  return !!p.ammo && Object.values(p.ammo).some(h => h.n >= 1);
}
function iHanden(p: Person, k: string, ag: Record<number, number>) {
  const g = Object.values(ag).reduce((a, b) => a + b, 0);
  if (g < 1 - 1e-9) return;
  const h = (p.ammo ??= {})[k] ??= { n: 0, ag: {} };
  h.n += g; for (const [o, v] of Object.entries(ag)) if (v > 1e-9) h.ag[+o] = (h.ag[+o] ?? 0) + v;
}
// den som inte längre väntar på faran eller slåss (också hjälparen, som är med i striden utan att gå fram, steg 16.3.436) lägger det hen har i handen där hen står, med ägarna, och det bärs in som allt
// annat som ligger utanför förrådet (steg 15.1.69); också den som dött eller flytt
// det som hämtats till platsen (HAMTAS i hamtning.ts) tas i handen, och det som ligger inom räckhåll (MEDAN i steg.ts)
export function ammoIHanden(s: State, p: Person, tk: Task) {
  skottIHanden(p, tk);
  taAmmo(s, p);
}
// den som går in i en strid släpper bördan (avbryt), men stenarna och pilarna i den har kämpen räknat som skott (personKampe): de tas i
// handen, bara hela, så att det som skjuts och slungas är det hen bär (steg 16.3.436)
export function skottIHanden(p: Person, tk = p.task) {
  for (const k of Object.keys(tk?.items ?? {})) if (AMMO.has(k)) iHanden(p, k, taBordan(tk!, k, Infinity));
}
export function slappAmmo(s: State) {
  for (const p of s.people) if (p.ammo && (p.died !== undefined || !kartStridAv(s, p) && (!p.task || !(ACTS[p.task.act].vapen || p.task.act === 'strid')))) {
    if (p.died === undefined || p.x !== undefined) for (const [k, h] of Object.entries(p.ammo)) for (const [o, v] of Object.entries(h.ag)) laggPaRutan(s, k, v, p.x, p.y, { [+o]: v });
    p.ammo = undefined;
  }
}
// p tar det vapen som är bäst för hen (steg 15.5.2). Inget får ett vapen i handen utan att ha varit där det låg: ligger det inom
// räckhåll tas det nu, annars blir det bokat åt hen (Person.vapenHamta) och hen går dit först (vapenForst, när uppgiften är vald).
// inom = vid en överraskning och i striden bara det som ligger så nära, och direkt = i striden plockas det upp genast som förut.
// Svarar om hen har eller får ett vapen
export function taVapen(s: State, p: Person, inom = Infinity, direkt = false) {
  const t = bastaVapen(s, p, undefined, inom);
  if (!t) { iRackhall(p.x, p.y, () => taAmmo(s, p)); return false; } // stenarna inom räckhåll; annars hämtas de när hen är framme (HAMTAS)
  if (t.hos === p.id) return true;
  if (!direkt && vapenAvst(t, p) > LAGER.rackvidd + 0.5) { // det ligger längre bort: hen går dit först
    for (const o of tingOf(s)) if (o.bokad === p.id && o !== t) o.bokad = undefined;
    t.bokad = p.id; p.vapenHamta = t.id;
    return true;
  }
  taIHanden(s, p, t);
  iRackhall(p.x, p.y, () => taAmmo(s, p)); // pilarna och slungans stenar inom räckhåll, som stenarna
  return true;
}
const taIHanden = (s: State, p: Person, t: Ting) => {
  for (const o of tingOf(s)) if (o.hos === p.id) o.hos = undefined;
  t.hos = p.id; t.x = t.y = t.krok = t.bokad = undefined;
  if (p.vapenHamta === t.id) p.vapenHamta = undefined;
};
// när uppgiften är vald: har p ett vapen att hämta går hen dit först, och sedan till platsen (steg 15.5.2). Vägen dit är en sträcka
// i aktiviteten, som hämtningen av material (hamtning.ts)
export function vapenForst(s: State, p: Person, tk: Task) {
  const id = p.vapenHamta;
  if (id === undefined) return;
  p.vapenHamta = undefined;
  const t = tingOf(s).find(o => o.id === id);
  if (!t || t.bokad !== p.id || t.x === undefined || t.y === undefined || tk.site || !ACTS[tk.act].vapen) { if (t?.bokad === p.id) t.bokad = undefined; return; }
  const at = vidVapnet(s, t);
  tk.site = { x: tk.tx, y: tk.ty }; tk.tx = at.x; tk.ty = at.y; tk.phase = 'go'; tk.hamta = {}; tk.vapenTing = t.id;
}
// framme där vapnet ligger (hamtat i hamtning.ts): det tas i handen om det ligger kvar och är bokat åt hen
export function vapenHamtat(s: State, p: Person, tk: Task) {
  const t = tingOf(s).find(o => o.id === tk.vapenTing);
  if (t && t.bokad === p.id && t.x !== undefined && t.y !== undefined && vapenAvst(t, p) > LAGER.rackvidd + 0.5 && (tk.vapenVarv = (tk.vapenVarv ?? 0) + 1) <= 3) { // inte framme än (vägen vek av): vidare dit
    const at = vidVapnet(s, t); tk.tx = at.x; tk.ty = at.y; tk.phase = 'go';
    return false;
  }
  tk.vapenTing = tk.vapenVarv = undefined;
  if (t && t.bokad === p.id && vapenAvst(t, p) <= LAGER.rackvidd + 0.5) { taIHanden(s, p, t); count(s, 'vapenHamtat'); }
  else if (t?.bokad === p.id) t.bokad = undefined;
  return true;
}
// ett bokat vapen, eller en bokad fackla (steg 16.3.206), som ingen längre är på väg till blir ledigt (raden redskapen i TAKTER)
export function bokadeVapen(s: State) {
  for (const q of s.people) q.vapenHamta = undefined; // (vapenForst tar det direkt när uppgiften väljs)
  for (const t of tingOf(s)) if (t.bokad !== undefined) { const q = s.people.find(o => o.id === t.bokad); if (!q || q.task?.vapenTing !== t.id && q.task?.fackla?.ting !== t.id) t.bokad = undefined; }
}
// medan vakten står vid elden eller vid ett stopp (MEDAN i steg.ts): när stoppet är slut går hen vidare
export function vaktSteg(s: State, p: Person, tk: Task) {
  p.vaktT = s.now; // på post (steg 16.3.329)
  if (tk.runda === undefined) { tk.runda = Math.floor(rnd(s, 'vakt', p) * VAKT.punkter); tk.vidEld = true; taVapen(s, p); vapenForst(s, p, tk); } // vakten hämtar vapnet där det ligger (steg 15.5.2)
  if (tk.stopp === undefined) { tk.stopp = s.now + mellan(s, p, tk.vidEld ? VAKT.eldMin : VAKT.stoppMin); return; }
  if (s.now < tk.stopp) return;
  tk.stopp = undefined;
  // fryser vakten eller räcker inte orken lämnar hen passet här (steg 16.3.317), och valet väljer som för vem som helst: värmen
  // och sömnen (raderna fryser och trott i ARBETEN, val.ts) går före vakten. Behovet hen lämnar tar någon annan som väljer vakten.
  // Inom passet går bara Fara och Nöd före det
  if (!vaktKrok.orkar(s, p)) { p.task = undefined; return; }
  if (!tk.vidEld && ++tk.varv! % VAKT.eldVar === 0) {
    const e = eldPlats(s), at = glesPlats(s, p, () => { const v = rnd(s, 'vakt', p) * Math.PI * 2; const u = friUteNear(s, e.x + 0.5 + Math.cos(v) * ACTS.vakt.radie!, e.y + 0.5 + Math.sin(v) * ACTS.vakt.radie!); return kanGaTill(s, p, u.x, u.y) ? u : undefined; }) ?? nabarNara(s, p, e.x + 0.5, e.y + 1.5); // som första platsen (spotFor), men inte bland dem som vilar där (trängseln, steg B.21)
    tk.vidEld = true; tk.tx = at.x; tk.ty = at.y;
  } else {
    tk.vidEld = false; tk.runda = (tk.runda + 1) % VAKT.punkter; tk.varv ??= 0;
    const st = punkt(s, tk.runda), at = nabarNara(s, p, st.x, st.y); tk.tx = at.x; tk.ty = at.y;
  }
  tk.phase = 'go'; tk.pk = undefined; tk.path = undefined;
}
