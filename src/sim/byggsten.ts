// Byggstenen (steg 10.10.5, Byggsystemet: det som ska byggas, Byggstenen): en tung sten (40 vikt) som bryts och huggs till på en
// ruta intill berget, 5 minuter per sten, och blir liggande i en hög där (högst BYGGSTEN.perRuta per ruta), eftersom ingen orkar
// bära den. Den körs hem på kälken eller släden som annat tungt (bärandet i lager.ts och valjFordon i fordon.ts). Stenen bryts
// när Byggplanen planerat något av sten: förrådsmålet (MATERIALMAL i forradsmal.ts) räknar det planerade, som virket klyvs för ett
// planerat hus, och det som planeras av sten är rader i registret STENBEHOV (stenbron och stenväggen, steg 10.10.6 och 10.10.7).
// Frakten (stenFrakt) är stenens vikt gånger avståndet till berget, delat med det största lasset byn har; utan kälke eller
// släde går stenen inte att frakta, och då planeras inget av sten
import { balans } from './balans';
import { count, forstaGang, log } from './folk';
import { tingNas, dropLoad } from './lager';
import { groundOf } from './mark';
import { bynsMitt, omrade } from './omrade';
import { viktOf } from './saker';
import { GRANNAR4, H, HOUR_S, Person, State, T, Task, W, inMap } from './typer';
import { iPlatsMinne } from './stationer';
import { FORDON, lassAv, type FordonRad } from './fordon';
import { tingOf } from './agande';
import { tamdjurOf, tamArt } from './tamdjur';
import { GANG } from './gang';
import { ARBETE } from './varde';
import { MATERIAL, bitsOf } from './byggnad';

export const BYGGSTEN = balans('byggsten', {
  min: 5, // en sten bryts och huggs till på så här många minuter (efter arbetstiderna: en stor sak)
  perRuta: 4, // högst så här många stenar ligger i högen på en ruta vid berget
  sokR: 60, // berget söks så här många rutor från byns mitt
});

// det byn planerat av sten: hur många byggstenar varje plan behöver (stenbron och stenväggen lägger till sina rader)
export const STENBEHOV: Record<string, (s: State) => number> = {};
export const stenTillPlan = (s: State) => Object.values(STENBEHOV).reduce((a, f) => a + f(s), 0);

const stenhogar = (s: State) => (s.stackar ?? []).filter(q => q.k === 'byggsten');
const stenarPa = (s: State, x: number, y: number) => stenhogar(s).filter(q => q.x === x && q.y === y).reduce((a, q) => a + q.n, 0);
// rutan närmast byns mitt som är land intill berget och har plats för en sten till i högen (en gång i projektvalet)
export const bergPlats = (s: State) => iPlatsMinne(s, 'byggsten', () => narmastBerg(s));
// svaret sparas tills det som avgör det ändras: marken (tiles är en ny lista när vattnet ändras), byns mitt och storlek och
// byggstenarna som ligger framme. Byggplanen frågar om varje vägg i varje ritning, och utan minnet letades berget igenom varje gång
const bergMinne = new WeakMap<State, { t: ArrayLike<number>; key: string; ut: { x: number; y: number } | undefined }>();
function narmastBerg(s: State) {
  const m = bynsMitt(s), t = groundOf(s).tiles, R = BYGGSTEN.sokR + Math.ceil(Math.sqrt(omrade(s).n / Math.PI));
  let key = `${m.x},${m.y},${R}`;
  for (const q of stenhogar(s)) key += `;${q.x},${q.y},${q.n}`;
  const fore = bergMinne.get(s);
  if (fore && fore.t === t && fore.key === key) return fore.ut;
  const ut = sokBerg(s, m, t, R);
  bergMinne.set(s, { t, key, ut });
  return ut;
}
function sokBerg(s: State, m: { x: number; y: number }, t: ArrayLike<number>, R: number) {
  let bast: { x: number; y: number } | undefined, bd = Infinity;
  for (let y = Math.max(0, Math.floor(m.y - R)); y < Math.min(H, m.y + R + 1); y++) for (let x = Math.max(0, Math.floor(m.x - R)); x < Math.min(W, m.x + R + 1); x++) {
    const d = Math.hypot(x + 0.5 - m.x, y + 0.5 - m.y);
    if (d >= bd || !inMap(x, y)) continue;
    const i = y * W + x;
    if (t[i] === T.Sten || t[i] === T.Vatten) continue;
    if (!GRANNAR4.some(([dx, dy]) => inMap(x + dx, y + dy) && t[(y + dy) * W + x + dx] === T.Sten)) continue;
    if (stenarPa(s, x, y) >= BYGGSTEN.perRuta) continue;
    bd = d; bast = { x: x + 0.5, y: y + 0.5 };
  }
  return bast;
}
// det största lasset byn kan dra på fordonet f, om den har ett: för ett som dras av ett djur med byns starkaste dragdjur
const lassMed = (s: State, f: FordonRad) => f.drar === 'djur' ? tamdjurOf(s).reduce((l, d) => tamArt(d.art).styrka ? Math.max(l, lassAv(f, d)) : l, 0) : lassAv(f);
// det största lasset byn kan köra: kälken, och släden med det starkaste dragdjuret
export function storstaLass(s: State) {
  let l = tanktLass;
  for (const f of Object.values(FORDON)) if (f.tar && tingOf(s).some(g => g.k === f.sak && tingNas(s, g))) l = Math.max(l, lassMed(s, f));
  return l;
}
// medan f körs räknas frakten som om byn också kunde köra lasset (steg 16.3.457): vad stenen vore värd med ett fordon byn inte har
let tanktLass = 0;
export function medTanktLass<V>(lass: number, f: () => V): V {
  const fore = tanktLass;
  tanktLass = lass;
  try { return f(); } finally { tanktLass = fore; }
}
// fordonen som skulle kunna köra en byggsten i byn, med lasset; tomt när byn redan har något att köra den på
export const stenFordon = (s: State) => storstaLass(s) >= viktOf('byggsten') ? [] : Object.values(FORDON).flatMap(f => { const lass = f.tar ? lassMed(s, f) : 0; return lass >= viktOf('byggsten') ? [{ sak: f.sak, lass }] : []; });
// frakten av en byggsten från berget till byn, i vikt gånger rutor per lass: Infinity när byn inget har att köra den på
export function stenFrakt(s: State) {
  const b = bergPlats(s), lass = storstaLass(s);
  if (!b || lass < viktOf('byggsten')) return Infinity;
  const m = bynsMitt(s);
  return viktOf('byggsten') * Math.hypot(b.x - m.x, b.y - m.y) / lass;
}
// frakten som arbete (värdet i varde.ts): turerna fram och tillbaka till berget, i gångfart, för en sten
export const stenFraktKostnad = (s: State) => { const f = stenFrakt(s); return f === Infinity ? Infinity : 2 * f / (GANG.fart * HOUR_S) * ARBETE; };
// det Byggplanen planerat av sten och inte byggt än: vägrutorna och väggarna (stenbron och stenväggen, steg 10.10.6 och 10.10.7)
STENBEHOV.bygg = s => bitsOf(s).filter(b => b.b < 1).reduce((a, b) => { const M = MATERIAL[b.m]; if (!M) return a; return a + (M.item === 'byggsten' ? Math.max(0, M.n - (b.mat ?? 0)) : 0); }, 0); // stenfoten är vanliga stenar, i förrådsmålet för sten (steg 16.3.404)
// stenen är bruten: den läggs i högen där den bröts
export function stenBruten(s: State, p: Person, t: Task) {
  t.items = { ...(t.items ?? {}), byggsten: (t.items?.byggsten ?? 0) + 1 };
  dropLoad(s, t, p.x, p.y);
  if (s.arbBehov) s.arbBehov.bv = undefined; // projektens brist räknas om av klockan i nästa slag (bristEfterBygge i projekt.ts): en sten är mycket av det som planerats
  count(s, 'byggstenBruten');
  if (forstaGang(s, 'byggstenForsta')) log(s, `${p.name} bröt byns första byggsten vid berget.`, 'world', [p.id]);
}
