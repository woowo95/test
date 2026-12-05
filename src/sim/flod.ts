import { bynsMitt } from './omrade';
import { talOrd } from './ord';
import { balans } from './balans';
import { ALDER, ageOf, count, enTillDar, living, log } from './folk';
import { motgangNu, motgangTal } from './motgang';
import { bitsOf, roofed, touch } from './byggnad';
import { avbryt, flodUndan, stacksOf, tidy } from './lager';
import { larmAvbryter } from './handlingar';
import { forvarAt } from './stationer';
import { isFood, viktOf } from './saker';
import { iVattnetNu, narmasteLand, vattenNu } from './sjo';
import { vattnetAndrat } from './torka';
import { areaOf, bynsMinne } from './minne';
import { eldPlats } from './karta';
import { larma, larmNu } from './rykten';
import { DAY, HOUR, State, T, Task, W } from './typer';
import { forlustFore, forlustEfter } from './tankelage';

// Översvämningen (steg 3.8.3, "Motgångarna i spelet" i designdokumentet). En av motgångarna i registret MOTGANGAR
// (motgang.ts), på våren och hösten: efter ett långt regn stiger sjön en ruta i taget, en till tre rutor upp på marken
// närmast stranden (djupOf.land i sjo.ts), står kvar ett par dygn och sjunker. Vattnet följer rutorna och stoppas inte av
// väggar (vattnet som det är nu i sjo.ts). På en ruta som hamnar under vatten förstörs maten, lätta saker flyter bort ute
// men stannar inne i ett hus, och tunga saker ligger kvar och slits fortare (wearMult i lager.ts); det som ligger i kistor
// och på hyllor klarar sig. Fält under vatten dör (odling.ts). Ingen lägger något på en ruta under vatten (usable i lager.ts)
// och folk går runt vattnet (blocked i byggnad.ts). Nivån räknas ur tiden, och allt som ändrar vattnet sker här, i timsteget,
// så att det levande läget och ikappräkningen får samma vatten.
// Resten (steg 3.8.7): medan vattnet stiger bär de vuxna undan maten från lagerplatserna en ruta ovanför vattnet och upp till
// det byn minns (flodUndan i lager.ts, val.ts); när vattnet börjar sjunka minns alla hur högt det nådde (lärdomen 'flod' i
// minne.ts), och där byggs inga hus, stationer, lagerplatser eller fält så länge någon säkert minns det (underMinnet i sjo.ts).
// Jordgolv under vatten blir lera och torkar till jordgolv igen; väggar i vattnet slits fortare (wearBuild i bygg.ts); ingen
// sover på en ruta där vattnet står eller nyss stod, eller på lera (bedTile i byggnader.ts); en eld i vattnet slocknar (här och
// stepBrasaEld i brasor.ts). Stationerna slits inte (det finns inget slitage för dem än), så de slits inte heller fortare i vattnet.
//
// Ur den långa kodkartan (steg 16.1.47):
// Blocket `FLOD`. Nivån är en funktion av tiden (`flodNiva`, talen ur `motgangTal` i motgang.ts): vattnet börjar stiga
// `FLOD.borjar` dygn in i tidsåldern, stiger en ruta var `FLOD.stigTim` timme upp till `FLOD.hojd` rutor på land
// (`djupOf(seed).land` i sjo.ts, inte på sten), står kvar `FLOD.staDygn` dygn och sjunker en ruta var `FLOD.sjunkTim`
// timme. `stepFlod` (timblocket i steg.ts, efter `stepTorka`) sparar nivån i `s.flod`, tömmer en kvarvarande torka och
// gör om vattnet med `vattnetAndrat(s, fore, false)` (torka.ts: folk flyttas, saker ligger kvar). Under vattnet läggs
// inget (`usable`), ingen hämtar därifrån (`fetchSpot`), folk går runt (`blocked` i byggnad.ts) och fälten dör
// (`Översvämningen` i odling.ts). Symbolen `m_oversvamning`, barnens upplevelse `oversvamning` (uppvaxt.ts) och de som
// klarade den (`mg:oversvamning`, berattelser.ts). Räknas som `flod stiger`, `flod mat`, `flod flot bort` och `drankt
// falt`. Scenariot `oversvamning`. Resten (steg 3.8.7): `stepFlod` räknar varje timme `s.flodBlot` (det högsta vattnet
// nu och för `FLOD.blotTim` timmar sedan) och `s.flodMinne` (det högsta någon minns med säkerhet minst
// `FLOD.minneSaker`, lärdomen `flod` i minne.ts), och medan vattnet stiger `s.flodHot` (en ruta ovanför vattnet,
// `FLOD.hotPlus`, och upp till minnet). Rutorna frågas med `flodHotad`, `flodBlot` och `underMinnet` i sjo.ts. När
// vattnet börjar sjunka får alla i byn lärdomen `flod` med det högsta vattnet (`bynsMinne` i minne.ts, `s.flod.hogst`,
// `flod minns`); den berättas vidare, glöms `MINNE.glomFlod` gånger så långsamt och väger som en rädsla när lärdomarna
// trängs undan. Där byn minns att vattnet nått byggs inga hus (`tileOk` i bygg.ts), stationer, fält eller ny eldplats
// (`ledig` i stationer.ts) och inga nya lagerplatser (`allUsable` i lager.ts). Jordgolv under vatten blir golvet `lera`
// (MATERIAL i byggnad.ts, `Bit.lera` = när det torkat, `FLOD.leraTim`; `flod lera`); väggar i vattnet slits
// `FLOD.vaggSlit` gånger fortare (`wearBuild`); ingen sover på en blöt ruta eller på lera (`bedTile` i byggnader.ts);
// lägerelden i vattnet slocknar och lägereldarna till i vattnet släcks och tänds inte (`brinner` i eld.ts, `flod
// brasa`). Scenariot `flodrest`

// Balanstal (regel 8)
export const FLOD = balans('flod', {
  borjar: [0.5, 2], // vattnet börjar stiga så här många dygn (år i spelet) in i tidsåldern (slumpas mellan) ...
  hojd: [1, 3], // ... och stiger så här många rutor upp på land (slumpas mellan, hela rutor) ...
  stigTim: 6, // ... en ruta var så här många timmar ...
  staDygn: 1.5, // ... står kvar högst så här många dygn ...
  sjunkTim: 12, // ... och sjunker en ruta var så här många timmar
  regn: 0.25, // från ett halvt dygn innan vattnet stiger tills det står som högst är gränsen för regn (regnFran i vader.ts) så här mycket lägre
  regnFore: 12, // ... (timmar innan)
  latt: 3.4, // saker som väger högst så här mycket (vikt per styck, saker.ts: grenar, hö, mossa, frön, skinn) flyter bort ute
  slit: 3, // tunga saker under vatten slits så här många gånger fortare
  hotPlus: 1, // medan vattnet stiger bärs maten undan från så här många rutor ovanför vattnet (och upp till det byn minns)
  blotTim: 12, // en ruta är blöt (ingen sover där) så här många timmar efter att vattnet gått undan
  leraTim: 48, // ett jordgolv som legat under vatten är lera så här många timmar efter att vattnet gått undan
  vaggSlit: 3, // en vägg i vattnet slits så här många gånger fortare
  ser: 8, // den som är vaken och högst så här många rutor från vattnet som just steg ser det och ropar (steg 12.1.142) ...
  husNara: 3, // ... när det steg så här nära ett hus
  minneSaker: 0.3, // byn bygger inte där vattnet nått så länge någon är så här säker på minnet (lärdomens c)
});

// hur översvämningen i tidsåldern som börjar vid start blir: när vattnet börjar stiga och hur högt det når
function forlopp(s: State, start: number) {
  const b = start + (FLOD.borjar[0] + motgangTal(s, start, 3811) * (FLOD.borjar[1] - FLOD.borjar[0])) * DAY;
  const topp = Math.min(FLOD.hojd[1], FLOD.hojd[0] + Math.floor(motgangTal(s, start, 3812) * (FLOD.hojd[1] - FLOD.hojd[0] + 1)));
  const hogst = (topp - 1) * FLOD.stigTim, sjunker = hogst + FLOD.staDygn * 24; // timmar efter b
  return { b, topp, hogst, sjunker };
}
// hur många rutor upp på land vattnet står vid tiden t (0 = som vanligt)
export function flodNiva(s: State, t = s.now) {
  const m = motgangNu(s, t);
  if (m?.id !== 'oversvamning') return 0;
  const f = forlopp(s, m.start), x = (t - f.b) / HOUR;
  if (x < 0) return 0;
  if (x <= f.sjunker) return Math.min(f.topp, 1 + Math.floor(x / FLOD.stigTim));
  return Math.max(0, f.topp - 1 - Math.floor((x - f.sjunker) / FLOD.sjunkTim));
}
// regnar det kraftigt inför översvämningen (vader.ts)
export function flodRegn(s: State, t = s.now) {
  const m = motgangNu(s, t);
  if (m?.id !== 'oversvamning') return false;
  const f = forlopp(s, m.start), x = (t - f.b) / HOUR;
  return x >= -FLOD.regnFore && x <= f.hogst;
}

// ---------- varje timme (steg.ts) ----------
export function stepFlod(s: State) {
  const niva = flodNiva(s), fore = s.flod?.niva ?? 0;
  // de blöta rutorna: där vattnet står nu eller stod för blotTim timmar sedan (vattnet stiger och sjunker bara en gång per
  // översvämning, så det högsta under tiden är det ena eller det andra), och det byn minns
  const blot = Math.max(niva, flodNiva(s, s.now - FLOD.blotTim * HOUR)), minne = minnet(s);
  if (blot) s.flodBlot = blot; else delete s.flodBlot;
  if (minne) s.flodMinne = minne; else delete s.flodMinne;
  if (niva !== fore) andras(s, niva, fore, minne);
  flodGolv(s);
  if (s.flodHot) serFloden(s);
}
// de vakna vuxna ser vattnet stiga: når det maten, avbryter de det de gör och väljer om (raden flod i val.ts bär undan den). Fler
// hjälps åt (steg 10.11.16): chansen att en till avbryter faller med hur många som redan bär undan (enTillDar i folk.ts), och så
// länge det finns mat kvar att bära (flodUndan) kommer fler. Det som fortsätter i en brand (strid, vård, den som bärs eller föder)
// fortsätter också nu
const barUndan = (t: Task) => t.skal === 'flod';
function serFloden(s: State) {
  if (!flodUndan(s)) return;
  for (const p of living(s)) {
    if (!p.task || p.task.act === 'sova' || p.task.act === 'badd' || p.task.act === 'bara' || ageOf(p, s.now) < ALDER.vuxen || !larmAvbryter(p.task.act, 'brand')) continue;
    if (!enTillDar(s, 'bara', p, barUndan)) continue;
    avbryt(s, p); p.task = undefined; count(s, 'flod avbryter');
  }
}
// vattnet stiger eller sjunker en ruta
function andras(s: State, niva: number, fore: number, minne: number) {
  const gammalt = vattenNu(s), hogst = Math.max(niva, s.flod?.hogst ?? 0), mindes = s.flod?.mindes; // vattnet innan något ändras här
  if (niva && s.sjoTorr) delete s.sjoTorr; // sjön är full igen efter en torka
  if (niva) s.flod = { niva, hogst, ...(mindes || niva < fore ? { mindes: 1 as const } : {}) }; else delete s.flod;
  vattnetAndrat(s, gammalt, false);
  if (niva > fore) {
    s.flodHot = Math.max(niva + FLOD.hotPlus, minne); // maten bärs undan härifrån (flodUndan i lager.ts)
    dranker(s, gammalt);
    tillLand(s);
    flodRop(s, gammalt, niva);
    const f = eldPlats(s);
    if (s.fire.lit && iVattnetNu(s, f.y * W + f.x)) s.fire.fuel = 0; // elden i vattnet slocknar (stepFire i eld.ts)
    count(s, 'flod stiger');
    if (!fore) forlustFore(s, 'flod'); // (steg 12.1.131)
    log(s, fore ? 'Vattnet fortsätter att stiga.' : 'Sjön svämmar över. Vattnet stiger upp på stranden.', 'world');

  } else {
    delete s.flodHot;
    if (!mindes) minns(s, hogst); // första gången det sjunker
    log(s, niva ? 'Vattnet sjunker undan.' : 'Vattnet har dragit sig tillbaka till stranden.', 'world');
    if (!niva) forlustEfter(s, 'flod'); // (steg 12.1.131)
  }
}
// så högt som någon i byn säkert minns att vattnet nått (lärdomen 'flod' i minne.ts)
function minnet(s: State) {
  let n = 0;
  for (const p of living(s)) for (const l of p.lardomar ?? []) if (l.k === 'flod' && l.c >= FLOD.minneSaker) n = Math.max(n, l.v);
  return n;
}
// när vattnet börjar sjunka minns alla i byn hur högt det nådde, som en egen upplevelse
function minns(s: State, n: number) {
  const f = bynsMitt(s), a = areaOf(f.x, f.y);
  for (const p of living(s)) bynsMinne(s, p, 'flod', a, n);
  count(s, 'flod minns');
  log(s, `Byn minns att vattnet nådde ${n === 1 ? 'en ruta' : `${talOrd(n)} rutor`} upp på land. Där bygger man inte igen.`, 'world');
}
// jordgolv under vatten blir lera, och leran blir jordgolv igen leraTim timmar efter att vattnet gått undan
export function flodGolv(s: State) {
  let andrat = false;
  for (const b of bitsOf(s)) {
    if (b.k !== 'golv' || b.m !== 'jord' && b.m !== 'lera') continue;
    if (s.flod && iVattnetNu(s, b.y * W + b.x)) {
      if (b.m === 'jord') { b.m = 'lera'; andrat = true; count(s, 'flod lera'); }
      b.lera = s.now + FLOD.leraTim * HOUR;
    } else if (b.m === 'lera' && s.now >= (b.lera ?? 0)) { b.m = 'jord'; delete b.lera; andrat = true; }
  }
  if (andrat) touch(s);
}
// den som ser vattnet stiga mot husen ropar (steg 12.1.142): de vakna nära rutorna som just hamnat under vatten, när någon av dem
// ligger nära ett hus. Ropet går vidare som de andra larmen, och var och en som hör väljer själv vad hen gör
export function flodRop(s: State, fore: Uint8Array, niva: number, efter: Uint8Array = vattenNu(s)) { // efter: vattnet nu (scenariot larm2 ger ett eget)
  const nya: number[] = [];
  for (let i = 0; i < efter.length; i++) if (efter[i] === T.Vatten && fore[i] !== T.Vatten) nya.push(i);
  const r = FLOD.husNara, hus = nya.some(i => { const x = i % W, y = Math.floor(i / W); for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (roofed(s, x + dx, y + dy)) return true; return false; });
  if (!hus) return;
  const ser = living(s).filter(p => p.ute === undefined && p.task?.act !== 'sova' && p.task?.act !== 'badd' && !larmNu(s, p, 'flod') && nya.some(i => Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.y) <= FLOD.ser));
  if (!ser.length) return;
  larma(s, 'flod', niva, ser);
  count(s, 'flod larm');
}
// det som vattnet nådde: maten förstörs och lätta saker flyter bort ute; tunga saker och det i kistor och på hyllor ligger kvar
// den som står där vattnet stiger kliver upp på närmaste torra ruta, och vägen söks om (som på isen när den går upp, is.ts)
function tillLand(s: State) {
  for (const p of living(s)) {
    if (p.ute !== undefined) continue;
    const i = Math.floor(p.y) * W + Math.floor(p.x);
    if (!iVattnetNu(s, i)) continue;
    const l = narmasteLand(s, Math.floor(p.x), Math.floor(p.y));
    if (!l) continue;
    p.x = l.x + 0.5; p.y = l.y + 0.5;
    if (p.task) { p.task.path = undefined; p.task.pk = undefined; }
    count(s, 'flod till land');
  }
}
function dranker(s: State, fore: Uint8Array) {
  const efter = vattenNu(s);
  let mat = 0, bort = 0;
  for (const a of stacksOf(s)) {
    const i = a.y * W + a.x;
    if (efter[i] !== T.Vatten || fore[i] === T.Vatten || forvarAt(s, a.x, a.y)) continue;
    if (isFood(a.k)) { mat += a.n; a.n = 0; a.dold = undefined; }
    else if (viktOf(a.k) <= FLOD.latt && !roofed(s, a.x, a.y)) { bort += a.n; a.n = 0; a.dold = undefined; }
  }
  if (mat) { count(s, 'flod mat', mat); log(s, `Vattnet förstörde ${mat > 12 ? 'mycket mat' : 'en del av maten'} i lagret.`, 'world'); }
  if (bort) { count(s, 'flod flot bort', bort); log(s, `${bort > 12 ? 'Många lätta saker' : bort > 1 ? 'Några lätta saker' : 'En lätt sak'} flöt bort med vattnet.`, 'world'); }
  if (mat || bort) tidy(s);
}