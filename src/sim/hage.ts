import { inneIHage } from './hagruta';
import { gen } from './ord';
// ---------- hagen (steg 9.8.4–9.8.6, Djuren i detalj: Hagen) ----------
// En egen fil för hagen och betet, så att tamdjur.ts (som varg.ts och arv.ts läser tidigt) inte drar in marken och odlingen.
//
// Ur den långa kodkartan (steg 16.1.47):
// Hagen och betet (steg 9.8.4–9.8.6): byn med betesdjur märker ut en hage (`malHage`, `HAGE`) och sätter staket runt den
// (`hageVal`, `hageKlar`); djuren betar gräset, buskarna och ungträden ur marken (`stepHagar`, `hageBete`, `hageDygn`),
// och när hagen betats ner (`nedbetad`) läggs en ny ut och djuren leds dit i handlingen `valla` (`vallaVal`,
// `vallaKlar`), med rep eller en lojal hund (`vallaHund`). Ängen och hagen byter plats (steg 16.3.115): den slagna ängen
// prövas som ny hage (`angSomHage`), och hela flocken leds ut ur hagen som vilar (`lamnas`, `Hage.vilar`), som blir äng
// (`hageSomAng` i slatter.ts). Ett rymt djur strövar bort från byn in i skogen (`loståg`), och att hämta det är ett arbete tills det
// är tillbaka (steg 16.3.116: `vallaTill`, `vallaLed`, `ledMed`, `vallaFram`). Scenarierna `hage`, `hagflytt`, `hagvaxling`, `djurrymt`.
// Den som klipper, mjölkar eller slaktar ett djur håller det på plats (steg 16.3.449: `halls`, `djuretKvar`). Scenariot `djurethalls`.
import { kunnaFart, ovaArbete } from './kunna';
import { balans } from './balans';
import { spand } from './agande';
import { ALDER, ageOf, byId, count, forstaGang, gjort, living, log, upptagen } from './folk';
import { ACTS } from './handlingar';
import { getable, takeMaterial } from './behov';
import { chansPer, hash3, rnd } from './slump';
import { H, HOUR, Person, SEC, State, T, Task, W, inMap } from './typer';
import { groundOf } from './mark';
import { BAR, FOREST } from './vag';
import { tabortBuske } from './buskar';
import { knows } from './teknik';
import { isLight } from './tid';
import { GANG } from './gang';
import { STAKET, faltOf, faltRiktning, faltSite, harStaket, staketRutor } from './odling';
import { getMap } from './karta';
import { blocked, freeNear } from './byggnad';
import { bynsMitt } from './omrade';
import { TAM, Tamdjur, tamArt, tamdjurOf, tillVattnet } from './tamdjur';
import type { Ang } from './slatter';
import { tjarFaktor } from './tjarlatt';

// en timme för hagarna och betesdjuren (efter stepTamdjur): djuren betar, staketet slits
// dt: sekunderna sedan sist, och slitaget och rymningen är chanser per timme (steg 12.1.107)
export function stepHagar(s: State, dt = 3600) {
  for (const d of betesdjurOf(s)) stepBete(s, d, dt);
  for (const h of hagarOf(s)) slitStaket(s, hageKant(s, h), HAGE.slit * (1 + djurIHagen(s, h).length * HAGE.slitDjur), dt);
  for (const f of faltOf(s)) slitStaket(s, staketRutor(s, f), HAGE.slit, dt); // fältets staket slits av vädret som hagens (steg 10.10.10)
}
// En inhägnad av staketet (steg 9.7.10) på gräs nära byn, en kvadrat med staket runt om, så stor som djuren behöver (hageSida).
// Hagen är ett projekt (raden hage i PROJEKT, projekt.ts, steg 10.2.36): någon märker ut den och sätter staketet.
// Djuren äter det som redan finns i marken (mark.ts, buskar.ts): getterna helst buskar och ungträd, fåren gräset. Är hagen för
// liten äts betet upp fortare än det växer, marken blir bar och djuren svälter. Staketet slits av vädret och djuren; ett hål
// släpper ut djuren, som strövar bort från byn in i skogen tills någon lagat hålet, hämtat dem och lett dem tillbaka med ett rep
// (handlingen valla, steg 16.3.116)
export interface Hage { id: number; x: number; y: number; w: number; h: number; vilar?: number } // vilar: när djuren började ledas ut ur den nedbetade hagen, som får vila (steg 16.3.115)
// nästa lediga id bland hagarna eller ängarna, som kan tas bort när de byter plats (steg 16.3.115)
export const nyttId = (l: { id: number }[]) => l.reduce((m, q) => Math.max(m, q.id), 0) + 1;
export const HAGE = balans('hage', {
  perDjur: 9, // en ny hage får så här många rutor bete per betesdjur i byn ...
  minSida: 4, maxSida: 10, // ... med sidan mellan så här många rutor
  matMin: 3, // minuter för att märka ut en hage
  slit: 0.002, // chansen i timmen att en ruta av hagens staket går sönder ...
  slitDjur: 0.3, // ... gånger 1 + slitDjur för varje djur i hagen
  rymma: 0.08, // chansen i timmen att ett djur hittar hålet i staketet
  bettMin: 0.25, // djuret äter när hungern är minst så här stor
  bett: 0.15, // ett bett tar så mycket av gräset på rutan (täcket 0–1) ...
  grasMat: 0.25, // ... och stillar så mycket hunger
  buskMat: 0.5, // en buske stillar så mycket hunger (geten äter upp den)
  tradMat: 0.3, // ett ungträd stillar så mycket hunger (geten äter upp det)
  vallaMin: 5, // minuter för att leda ett djur med rep in i hagen (en stor sak)
  flyttDygn: 1, // en hage vars bete räcker kortare än så här många dygn för djuren i den är nedbetad: djuren flyttas (steg 9.8.6)
  hundLojal: 0.6, // en hund som är minst så här lojal hjälper ägaren att valla hela flocken på en gång
  vattenVikt: 0.5, // platsen för en ny hage kostar 1 + vattenVikt × avståndet till vattnet / hagens sida gånger mer (steg 15.1.144)
});
// byn vill ha betesdjur (boskap.ts sätter den, steg 15.1.143), och hur många dygn vattnet i hagen räcker för djur som dricker så mycket (vattenho.ts)
export const hageKrok: { vill: (s: State) => boolean; vattenDygn: (s: State, h: Hage, dricker: number) => number } = { vill: () => false, vattenDygn: () => Infinity }; // vattnet sätts i vattenho.ts
export const hagarOf = (s: State) => s.hagar ?? [];
export const hageById = (s: State, id?: number) => id === undefined ? undefined : hagarOf(s).find(h => h.id === id);
export const hageAt = (s: State, x: number, y: number) => hagarOf(s).find(h => inneIHage(h, x, y)); // samma test som lagret (hagruta.ts, steg 16.1.54)
export function hageRutor(h: Hage) { const r: number[] = []; for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) r.push(y * W + x); return r; }
// rutorna runt hagen som ska ha staket (inte i vattnet)
// en ny hage på rutorna q med staketet runt om (den väckta byn och minnesbilden, vacktfalt.ts och vacktsomna.ts)
export function nyHage(s: State, q: { x: number; y: number; w: number; h: number }): Hage {
  const h = { id: nyttId(hagarOf(s)), ...q };
  (s.hagar ??= []).push(h);
  for (const i of hageKant(s, h)) if (!(s.staket ?? []).includes(i)) (s.staket ??= []).push(i);
  return h;
}
export function hageKant(s: State, h: Hage) {
  const t = getMap(s.seed).tiles, r: number[] = [];
  for (let y = h.y - 1; y <= h.y + h.h; y++) for (let x = h.x - 1; x <= h.x + h.w; x++) {
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) continue;
    if (inMap(x, y) && t[y * W + x] !== T.Vatten) r.push(y * W + x);
  }
  return r;
}
export const hageHel = (s: State, h: Hage) => hageKant(s, h).every(i => harStaket(s, i));
export const betesdjurOf = (s: State) => tamdjurOf(s).filter(d => tamArt(d.art).bete);
// hur många får betesdjuren äter som (steg 10.10.1): kon räknas som två
export const atarSom = (ds: Tamdjur[]) => ds.reduce((n, d) => n + tamArt(d.art).ater, 0);
export const betesTal = (s: State) => atarSom(betesdjurOf(s));
export const djurIHagen = (s: State, h: Hage) => tamdjurOf(s).filter(d => d.hage === h.id && d.fahus === undefined); // de som står i fähuset betar inte (steg 9.9.3)
// betet som är kvar i hagen: gräs (summan av täcket över bar jord), buskar och ungträd
export function hageBete(s: State, h: Hage) {
  const g = groundOf(s); let gras = 0, buskar = 0, unga = 0;
  for (const i of hageRutor(h)) { gras += Math.max(0, g.cover[i] - BAR); if (g.buske?.[i]) buskar++; if (g.trees[i] > 0 && g.trees[i] < FOREST) unga++; }
  return { gras, buskar, unga };
}
// hur många dygn betet räcker för djuren som går där (utan återväxt)
// och vattnet (steg 15.1.144): räcker vattnet kortare än betet är det vattnet som avgör
// baraBete: bara betet, utan vattnet (nedbetad och nyHageBehov: vattnet hör till hon, som fylls, steg 15.1.198)
export function hageDygn(s: State, h: Hage, extra = 0, baraBete = false) {
  const ds = djurIHagen(s, h), n = atarSom(ds) + extra;
  if (!n) return Infinity;
  const bete = hageMat(s, h) / (n * TAM.hungerTim * 24);
  return baraBete ? bete : Math.min(bete, hageKrok.vattenDygn(s, h, ds.reduce((a, d) => a + (tamArt(d.art).dricker ?? 0), 0) + extra));
}
// hur mycket hunger betet i hagen stillar
export function hageMat(s: State, h: Hage) { const b = hageBete(s, h); return b.gras / HAGE.bett * HAGE.grasMat + b.buskar * HAGE.buskMat + b.unga * HAGE.tradMat; }
// en hage med djur vars bete snart är slut (steg 9.8.6)
export const nedbetad = (s: State, h: Hage) => djurIHagen(s, h).length > 0 && hageDygn(s, h, 0, true) < HAGE.flyttDygn;
// en hage som djuren leds ut ur: den är nedbetad, eller djuren har börjat ledas ut ur den och den får vila (Hage.vilar, steg
// 16.3.115), så att hela flocken flyttas fast betet räcker för de sista som är kvar
export const lamnas = (s: State, h: Hage) => nedbetad(s, h) || h.vilar !== undefined && djurIHagen(s, h).length > 0;
// den hela hagen (inte fran) där n djur till har bete längst, om betet där räcker minst dubbelt så länge som flyttDygn
export function malHage(s: State, n: number, fran?: Hage, baraBete = false) {
  let b: Hage | undefined, bd = HAGE.flyttDygn * 2;
  for (const h of hagarOf(s)) {
    if (h === fran || !hageHel(s, h)) continue;
    const d = hageDygn(s, h, n, baraBete);
    if (d > bd) { b = h; bd = d; }
  }
  return b;
}

// hagens sida för byns betesdjur (steg 10.2.36)
export const hageSida = (s: State) => Math.min(HAGE.maxSida, Math.max(HAGE.minSida, Math.ceil(Math.sqrt(Math.max(1, betesTal(s)) * HAGE.perDjur))));
// behöver djuren en ny hage? När det inte finns någon, eller en hage är nedbetad och ingen annan har bete (steg 9.8.6); en
// nedbetad hage står kvar och växer igen. En hage som inte har staket runt om än blir färdig först
const villBetesdjur = (s: State) => hageKrok.vill(s);
export function nyHageBehov(s: State) {
  if (!betesdjurOf(s).length && !villBetesdjur(s)) return false; // hagen märks ut för de djur byn vill ha, innan de kommer (steg 15.1.143)
  const hs = hagarOf(s);
  if (hs.some(h => !hageHel(s, h))) return false;
  return !hs.length || hs.some(h => nedbetad(s, h) && !malHage(s, djurIHagen(s, h).length, h, true)); // bara betet (steg 15.1.198)
}
// det som fattas av hagen, vem som än kan göra den (steg 16.3.552): staket att sätta, eller djur som behöver en ny hage
export const hageFattas = (s: State) => (betesdjurOf(s).length || villBetesdjur(s)) && (hagarOf(s).some(h => !hageHel(s, h)) || nyHageBehov(s)) ? 1 : 0;
// projektets brist (raden hage i PROJEKT): det som fattas när någon kan sätta staket
export const hageBrist = (s: State) => living(s).some(p => knows(p, 'staket')) ? hageFattas(s) : 0;
// projektets arbete för p: nästa staketruta, eller att märka ut en ny hage där ett fält skulle kunna ligga (ref −1)
export function hageUppgift(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !knows(p, 'staket')) return undefined;
  const v = hageVal(s, p);
  if (v) return { act: 'hage' as const, text: 'Sätter staket runt hagen, så att djuren inte rymmer.', min: STAKET.min / kunnaFart(s, p, 'hage'), spot: { x: v.i % W + 0.5, y: Math.floor(v.i / W) + 0.5 }, ref: v.i };
  if (!nyHageBehov(s) || upptagen(s, p, 'hage', -1)) return undefined;
  const a = angSomHage(s);
  if (a) return { act: 'hage' as const, text: 'Gör den slagna ängen till hage åt djuren.', min: HAGE.matMin / kunnaFart(s, p, 'hage'), spot: { x: a.x + a.w / 2, y: a.y + a.h / 2 }, ref: -1 };
  const n = hageSida(s), at = faltSite(s, n, n * n, false, HAGE.vattenVikt, 0);
  return at && { act: 'hage' as const, text: 'Märker ut en hage åt djuren.', min: HAGE.matMin / kunnaFart(s, p, 'hage'), spot: { x: at.x + 0.5, y: at.y + 0.5 }, ref: -1 };
}
// Ängen och hagen byter plats mellan åren (steg 16.3.115, Djuren i detalj: Vintern): ängen som slagits betas. En äng som har
// slagits (Ang.slagen) prövas som ny hage innan ny mark tas, när betet där räcker för djuren som ska flytta lika länge
// som malHage kräver av en hage med bete; av flera den med mest bete. Djuren som ska flytta är de i de nedbetade hagarna, och
// finns ingen sådan alla betesdjuren
export function angSomHage(s: State): Ang | undefined {
  const ned = betesdjurOf(s).filter(d => { const h = hageById(s, d.hage); return h && nedbetad(s, h); });
  const n = atarSom(ned.length ? ned : betesdjurOf(s)) || 1;
  let b: Ang | undefined, bd = HAGE.flyttDygn * 2;
  for (const a of s.angar ?? []) {
    if (a.slagen === undefined) continue;
    const d = hageMat(s, a) / (n * TAM.hungerTim * 24);
    if (d > bd) { b = a; bd = d; }
  }
  return b;
}
// hagen märks ut (hageKlar med ref −1): på den slagna ängen (angSomHage), annars på samma sorts plats som ett fält
function laggUtHage(s: State, p: Person) {
  if (!nyHageBehov(s)) return;
  const hs = hagarOf(s), a = angSomHage(s);
  if (a) {
    s.angar = (s.angar ?? []).filter(q => q !== a);
    (s.hagar ??= []).push({ id: nyttId(hs), x: a.x, y: a.y, w: a.w, h: a.h });
    s.byggV = (s.byggV ?? 0) + 1; count(s, 'hagar'); count(s, 'angTillHage');
    log(s, hs.length ? `Djuren hade betat ner hagen, och ${p.name} gjorde den slagna ängen till ny hage åt dem.` : `${p.name} gjorde den slagna ängen till hage åt djuren.`, 'world', [p.id]);
    return;
  }
  const n = hageSida(s), at = faltSite(s, n, n * n, false, HAGE.vattenVikt, 0);
  if (!at) return;
  const y = faltRiktning(s, at.y) > 0 ? at.y : at.y - (n - 1);
  (s.hagar ??= []).push({ id: nyttId(hs), x: at.x, y, w: n, h: n });
  s.byggV = (s.byggV ?? 0) + 1; count(s, 'hagar');
  log(s, hs.length ? `Djuren hade betat ner hagen, och ${p.name} märkte ut en ny hage åt dem.` : `${p.name} märkte ut en plats för en hage åt djuren.`, 'world', [p.id]);
}
// nästa staketruta p sätter runt en hage (också där staketet gått sönder)
export function hageVal(s: State, p: Person) {
  if (!knows(p, 'staket') || getable(s, p, 'grenar') < STAKET.grenar || !isLight(s.now)) return undefined;
  for (const h of hagarOf(s)) {
    const i = hageKant(s, h).find(j => !harStaket(s, j) && !upptagen(s, p, 'hage', j));
    if (i !== undefined) return { h, i };
  }
  return undefined;
}
export function hageKlar(s: State, p: Person, i?: number) {
  if (i === -1) { laggUtHage(s, p); return; }
  if (i === undefined || harStaket(s, i) || getable(s, p, 'grenar') < STAKET.grenar) return;
  const h = hagarOf(s).find(q => hageKant(s, q).includes(i));
  if (!h) return;
  takeMaterial(s, p, 'grenar', STAKET.grenar);
  (s.staket ??= []).push(i); count(s, 'hageStaket');
  if (hageHel(s, h) && forstaGang(s, 'hageKlar')) log(s, `${p.name} satte den sista pinnen i byns första hage.`, 'world', [p.id]);
}
// staketet slits av vädret (och djuren i hagen): ibland går en ruta av rutorna rs sönder, med chansen c i timmen (stepHagar
// räknas en gång i timmen i registret TAKTER, så slitaget är detsamma med korta som med långa slag)
// Den tjärade rutan slits hälften så mycket (steg 13.5.1): chansen gånger rutornas medel, och rutan väljs efter sin del
// staketet på rutan i är borta, med sin tjära (steg 13.5.1)
export function rivStaket(s: State, i: number) { s.staket = (s.staket ?? []).filter(j => j !== i); if (s.tjarat) delete s.tjarat[i]; }
function slitStaket(s: State, rs: number[], c: number, dt: number) {
  const k = rs.filter(i => harStaket(s, i));
  if (!k.length) return;
  const f = k.map(i => tjarFaktor(s, s.tjarat?.[i])), sum = f.reduce((a, b) => a + b, 0);
  if (!chansPer(s, c * sum / k.length, 3600, dt, 'tamdjur')) return;
  let r = rnd(s, 'tamdjur') * sum, j = 0;
  while (j < k.length - 1 && (r -= f[j]) >= 0) j++;
  const i = k[j];
  rivStaket(s, i); count(s, 'staketSonder');
}
// rutan djuret helst äter på av rutorna rs (geten buskar och ungträd först), eller undefined
function betesRuta(s: State, d: Tamdjur, rs: number[]) {
  const g = groundOf(s), t = getMap(s.seed).tiles, bete = tamArt(d.art).bete;
  const fri = (i: number) => !blocked(s, i % W + 0.5, Math.floor(i / W) + 0.5); // inte i en vägg, som strövandet (steg 15.1.149)
  if (bete === 'buskar') {
    const b = rs.find(i => g.buske?.[i] && fri(i)); if (b !== undefined) return { i: b, slag: 'buske' as const };
    const u = rs.find(i => g.trees[i] > 0 && g.trees[i] < FOREST && fri(i)); if (u !== undefined) return { i: u, slag: 'trad' as const };
  }
  let bi = -1, bc = BAR + HAGE.bett / 2;
  for (const i of rs) if (t[i] !== T.Vatten && g.cover[i] > bc && fri(i)) { bc = g.cover[i]; bi = i; }
  return bi >= 0 ? { i: bi, slag: 'gras' as const } : undefined;
}
// en timme för ett betesdjur: rymmer genom ett hål, äter i hagen (eller där det strövar) och flyttar sig
function stepBete(s: State, d: Tamdjur, dt: number) {
  if (d.fahus !== undefined) return; // i fähuset i istiden betar djuret inte utan äter hö (steg 9.8.9, slatter.ts)
  if (spand(s, d.id)) return; // dragdjuret drar släden (steg 10.10.3)
  if (leds(s, d)) return; // djuret leds i repet och går bredvid den som leder (steg 16.3.116)
  if (halls(s, d)) return; // någon arbetar med djuret och håller det på plats (steg 16.3.449)
  let h = hageById(s, d.hage);
  if (h && !(d.x >= h.x && d.x < h.x + h.w && d.y >= h.y && d.y < h.y + h.h)) { d.x = h.x + h.w / 2; d.y = h.y + h.h / 2; d.mal = undefined; } // efter turen går dragdjuret tillbaka in i sin hage
  if (h && !hageHel(s, h) && chansPer(s, HAGE.rymma, 3600, dt, 'tamdjur')) {
    const hal = hageKant(s, h).find(i => !harStaket(s, i))!, hx = hal % W, hy = Math.floor(hal / W);
    const ux = Math.sign(hx - (h.x + h.w / 2)), uy = Math.sign(hy - (h.y + h.h / 2));
    d.hage = undefined; d.x = hx + 0.5 + ux * 2; d.y = hy + 0.5 + uy * 2; d.mal = undefined; h = undefined;
    count(s, 'tamRymde');
    const q = d.agare !== undefined ? byId(s, d.agare) : undefined;
    log(s, `${q ? `${gen(q.name)}` : 'Byns'} ${tamArt(d.art).ord[1]} rymde genom ett hål i hagens staket.`, 'world', q ? [q.id] : []);
  }
  if (!isLight(s.now)) return; // på natten ligger djuret still (steg 16.1.163)
  if (d.mal?.until !== undefined && s.now >= d.mal.until) d.mal = undefined; // stunden djuret stod där är slut (steg 16.3.49)
  if (tillVattnet(d)) return; // det lösa djuret är törstigt och går till vattnet (djurTorstSteg) innan det betar
  if (d.mal) return; // djuret är på väg till sitt mål, eller står kvar där en stund (steg 16.3.49)
  if (d.hunger < HAGE.bettMin) { d.mal = stroval(s, d, h); return; } // ett mätt djur strövar
  let rs: number[];
  if (h) rs = hageRutor(h);
  else {
    rs = [];
    const cx = Math.floor(d.x), cy = Math.floor(d.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inMap(cx + dx, cy + dy) && cy + dy < H) rs.push((cy + dy) * W + cx + dx);
  }
  const b = betesRuta(s, d, rs);
  if (!b) {
    if (!h) { const m = loståg(s, d, 1); if (m) d.mal = m; } // inget att äta här: djuret strövar vidare en ruta, bort från byn
    return;
  }
  d.mal = { x: b.i % W + 0.5, y: Math.floor(b.i / W) + 0.5, i: b.i, slag: b.slag }; // djuret går dit och äter när det kommit fram (betesdjurSteg)
}
// rutan ett mätt djur strövar till: i hagen inom TAM.strovR rutor, helst med gräs (det bästa av några); ett löst djur bland rutorna
// omkring sig på sidan bort från byn (loståg)
function stroval(s: State, d: Tamdjur, h: Hage | undefined) {
  if (!h) return loståg(s, d, TAM.strovR);
  const g = groundOf(s), t = getMap(s.seed).tiles, r = TAM.strovR;
  let bi = -1, bc = -1;
  for (let k = 0; k < 4; k++) {
    const x = Math.floor(d.x) + Math.round((rnd(s, 'tamdjur') * 2 - 1) * r), y = Math.floor(d.y) + Math.round((rnd(s, 'tamdjur') * 2 - 1) * r);
    if (x < h.x || x >= h.x + h.w || y < h.y || y >= h.y + h.h) continue;
    const i = y * W + x;
    if (t[i] === T.Vatten || blocked(s, x + 0.5, y + 0.5)) continue;
    if (g.cover[i] > bc) { bc = g.cover[i]; bi = i; }
  }
  return bi >= 0 ? { x: bi % W + 0.5, y: Math.floor(bi / W) + 0.5 } : undefined;
}
// Ett djur utan hage och utan någon som leder det strövar bort från byn in i skogen (steg 16.3.116): varje sträcka går åt något håll
// på den halva av cirkeln som vetter bort från byns mitt, så att det kommer längre ut ju längre det går löst
function loståg(s: State, d: Tamdjur, r: number) {
  const m = bynsMitt(s), bort = Math.atan2(d.y - m.y, d.x - m.x);
  const v = bort + (rnd(s, 'tamdjur') - 0.5) * Math.PI, n = 1 + Math.floor(rnd(s, 'tamdjur') * r);
  const nx = d.x + Math.round(Math.cos(v) * n), ny = d.y + Math.round(Math.sin(v) * n);
  return naRakt(s, d.x, d.y, nx, ny) ? { x: nx, y: ny } : undefined; // ett mål som inte nås väljs inte (steg 16.3.47)
}
// Djuret går rakt till sitt mål (betesdjurSteg), så målet nås bara om varje ruta på sträckan dit går att gå på (steg 16.3.47):
// inte vatten eller en vägg (blocked) och inget staket (harStaket), och inte snett förbi en hörna, som vägsökningen (findPath).
// Rutan djuret står på räknas inte, så att det kan gå bort från en ruta det hamnat på
export function naRakt(s: State, x0: number, y0: number, x1: number, y1: number) {
  if (!inMap(Math.floor(x1), Math.floor(y1)) || Math.floor(y1) >= H) return false;
  const stopp = (x: number, y: number) => blocked(s, x + 0.5, y + 0.5) || harStaket(s, y * W + x);
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.1));
  let px = Math.floor(x0), py = Math.floor(y0);
  for (let k = 1; k <= n; k++) {
    const x = Math.floor(x0 + (x1 - x0) * k / n), y = Math.floor(y0 + (y1 - y0) * k / n);
    if (x === px && y === py) continue;
    if (!inMap(x, y) || stopp(x, y)) return false;
    if (x !== px && y !== py && (stopp(x, py) || stopp(px, y))) return false; // snett förbi en hörna
    px = x; py = y;
  }
  return true;
}
// djuret äter på betesrutan b: ett större djur blir hungrigt fortare och tar större tuggor av gräset (ater, steg 10.10.1)
function bet(s: State, d: Tamdjur, b: { i: number; slag: 'buske' | 'trad' | 'gras' }) {
  const at = tamArt(d.art).ater, g = groundOf(s);
  if (b.slag === 'buske') { if (!g.buske?.[b.i]) return; tabortBuske(g, b.i); d.hunger = Math.max(0, d.hunger - HAGE.buskMat); count(s, 'betadeBuskar'); }
  else if (b.slag === 'trad') { if (!(g.trees[b.i] > 0 && g.trees[b.i] < FOREST)) return; g.trees[b.i] = 0; d.hunger = Math.max(0, d.hunger - HAGE.tradMat); count(s, 'betadeTrad'); }
  else { if (g.cover[b.i] <= BAR) return; g.cover[b.i] = Math.max(0, g.cover[b.i] - HAGE.bett * at); d.hunger = Math.max(0, d.hunger - HAGE.grasMat * at); count(s, 'betadeGras'); } // en annan hann före: djuret väljer en ny ruta nästa timme
}
// hur länge djuret står och betar eller vilar där det kom fram (steg 16.3.49): i snitt 1 / TAM.strova timmar, olika för varje
// gång, ur en blandning av djuret och tiden det kom fram (hash3), så att ingen slumpföljd dras när det kommer fram
function standTid(d: Tamdjur, nu: number) {
  return -Math.log(1 - hash3(d.id, Math.floor(nu / SEC), 0x5747)) / TAM.strova * HOUR;
}
// varje slag (TAKTER betesdjuren): djuren som är på väg går mot sitt mål i TAM.betesFart av gångfarten, och äter när de kommit fram.
// I fähuset, framför släden och på natten står djuret still; målet ligger i djurets hage, eller för det lösa djuret bredvid (loståg)
// eller vid vattnet det går till för att dricka (djurTorstSteg, steg 16.3.117), så det går rakt dit
export function betesdjurSteg(s: State, dt: number) {
  if (!isLight(s.now)) return;
  for (const d of tamdjurOf(s)) {
    const m = d.mal;
    if (!m) continue;
    if (leds(s, d)) { d.mal = undefined; continue; } // i repet går djuret bredvid den som leder (ledMed)
    if (halls(s, d)) continue; // den som arbetar med djuret håller det: det står still, och går vidare mot sitt mål efteråt (steg 16.3.449)
    const h = hageById(s, d.hage);
    if (d.fahus !== undefined || spand(s, d.id) || (h && !(m.x >= h.x && m.x < h.x + h.w && m.y >= h.y && m.y < h.y + h.h))) { d.mal = undefined; continue; }
    const dx = m.x - d.x, dy = m.y - d.y, dd = Math.hypot(dx, dy), steg = TAM.betesFart * GANG.fart * dt;
    if (m.until !== undefined) { if (s.now >= m.until) d.mal = undefined; continue; } // djuret står kvar där det kom fram (steg 16.3.49)
    if (dd > steg) { d.x += dx / dd * steg; d.y += dy / dd * steg; continue; }
    d.x = m.x; d.y = m.y; d.mal = { x: m.x, y: m.y, until: s.now + standTid(d, s.now) };
    if (m.slag && m.i !== undefined) bet(s, d, { i: m.i, slag: m.slag });
  }
}

// ---------- valla: leda djuren med rep till en hage ----------
// Den vuxne som har ett rep leder ett betesdjur som går utanför hagen (nyköpt eller rymt) in i en hel hage, eller från en
// nedbetad hage till en hage med bete (steg 9.8.6). Har hen en hund som är lojal nog vallar hen hela flocken på en gång.
// Att hämta är ett arbete tills djuret är tillbaka (steg 16.3.116): hen går till djuret, där det är nu (vallaTill), sätter repet på
// det (arbetet, HAGE.vallaMin), och leder det till hagen (vallaLed); djuret går bredvid (ledMed), och framme släpps det in (vallaKlar)
// djuret leds i repet just nu (Task.leder)
export const leds = (s: State, d: Tamdjur) => living(s).some(p => p.task?.leder?.includes(d.id));
// den som arbetar med djuret just nu (hallerDjur i ACTS, i fasen do) håller det på plats (steg 16.3.449)
export const djurHallare = (s: State, d: Tamdjur) => living(s).filter(p => p.task?.ref === d.id && p.task.phase === 'do' && ACTS[p.task.act].hallerDjur);
export const halls = (s: State, d: Tamdjur) => djurHallare(s, d).length > 0;
// platsen man går till för att nå djuret: där det står, eller den lediga rutan intill om det står i något man inte kan gå in i
const djurPlats = (s: State, d: Tamdjur) => freeNear(s, d.x, d.y);
const sammaRuta = (a: { x: number; y: number }, x: number, y: number) => Math.floor(a.x) === Math.floor(x) && Math.floor(a.y) === Math.floor(y);
// djuret uppgiften gäller finns kvar på rutan där arbetet görs
export function djuretKvar(s: State, tk: Task) {
  const d = tamdjurOf(s).find(q => q.id === tk.ref);
  return !!d && sammaRuta(djurPlats(s, d), tk.tx, tk.ty) ? d : undefined;
}
// det trogna djuret som vallar (fältet vallar på artens rad, steg 16.3.141)
export const vallaHund = (s: State, p: Person) => tamdjurOf(s).find(d => !!tamArt(d.art).vallar && d.agare === p.id && (d.lojal ?? 0) >= HAGE.hundLojal);
// djuren som vallas tillsammans med d: med en hund alla i samma hage (eller alla lösa), annars bara d
function flocken(s: State, p: Person, d: Tamdjur) {
  if (!vallaHund(s, p)) return [d];
  return betesdjurOf(s).filter(q => q.hage === d.hage && !leds(s, q) && !halls(s, q) && (d.hage !== undefined || Math.hypot(q.x - d.x, q.y - d.y) <= TAM.mataR));
}
// hagen djuret d leds till med n djur: den med längst bete, och för ett löst djur annars den närmaste hela hage där djuren har både
// bete och vatten en tid (hageDygn, steg 15.1.144)
function vallaMal(s: State, d: Tamdjur, n: number, fran?: Hage) {
  if (fran) return malHage(s, n, fran);
  return malHage(s, n) ?? hagarOf(s).filter(q => hageHel(s, q) && hageDygn(s, q, n) > 0).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
}
export function vallaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || getable(s, p, 'rep') < 1 || !isLight(s.now)) return undefined;
  if (!hagarOf(s).some(h => hageHel(s, h))) return undefined;
  let b: Tamdjur | undefined, bd = Infinity; // ett rymt djur hämtas hur långt in i skogen det än gått (steg 16.3.116)
  for (const d of betesdjurOf(s)) {
    if (d.fahus !== undefined || upptagen(s, p, 'valla', d.id) || leds(s, d) || halls(s, d)) continue; // djuren i fähuset och de någon arbetar med står kvar
    const h = hageById(s, d.hage);
    if (h ? !(lamnas(s, h) && malHage(s, flocken(s, p, d).length, h)) : !vallaMal(s, d, flocken(s, p, d).length)) continue; // ingen hage att leda det till
    const dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dd < bd) { b = d; bd = dd; }
  }
  return b;
}
// på väg till djuret (gången i taskStep, foljer 'djur' i ACTS): målet följer djuret, som kan ha strövat vidare till en annan ruta
export function vallaTill(s: State, _p: Person, tk: Task) {
  const d = tamdjurOf(s).find(q => q.id === tk.ref), q = d && djurPlats(s, d);
  if (q && !sammaRuta(q, tk.tx, tk.ty)) { tk.tx = q.x; tk.ty = q.y; }
}
// repet sitter (KLAR för valla): p leder djuret, eller flocken med hunden, till hagen. Djuret har strövat ifrån hen medan hen arbetade:
// det är inte fångat, och valet tar det igen
export function vallaLed(s: State, p: Person, t: Task) {
  const d = tamdjurOf(s).find(q => q.id === t.ref);
  if (!d || Math.hypot(d.x - p.x, d.y - p.y) > TAM.strovR + 1.5) return;
  const fran = hageById(s, d.hage);
  if (fran && !lamnas(s, fran)) return;
  const fl = flocken(s, p, d), h = vallaMal(s, d, fl.length, fran);
  if (!h) return;
  const rs = hageRutor(h), fria = rs.filter(i => !blocked(s, i % W + 0.5, Math.floor(i / W) + 0.5)), plats = fria.length ? fria : rs;
  const i = plats.reduce((a, b) => Math.hypot(b % W + 0.5 - p.x, Math.floor(b / W) + 0.5 - p.y) < Math.hypot(a % W + 0.5 - p.x, Math.floor(a / W) + 0.5 - p.y) ? b : a); // in genom närmaste kanten
  t.phase = 'back'; t.leder = fl.map(q => q.id); t.tx = i % W + 0.5; t.ty = Math.floor(i / W) + 0.5;
  t.why = fl.length > 1 ? 'Leder djuren till hagen' : `Leder ${tamArt(d.art).ord[3]} till hagen i ett rep`;
  for (const q of fl) q.mal = undefined;
}
// djuren i repet går bredvid den som leder. false: inget djur är kvar att leda (vargen tog det), och arbetet är slut
export function ledMed(s: State, p: Person, t: Task) {
  const fl = tamdjurOf(s).filter(q => t.leder!.includes(q.id));
  if (!fl.length) { t.leder = undefined; p.task = undefined; return false; }
  for (const q of fl) { q.x = p.x; q.y = p.y; q.mal = undefined; }
  return true;
}
// framme vid hagen med djuren (LAMNA för valla)
export function vallaFram(s: State, p: Person, t: Task) {
  const fl = tamdjurOf(s).filter(q => t.leder?.includes(q.id));
  t.leder = undefined; p.task = undefined;
  if (fl.length) vallaKlar(s, p, fl[0].id, fl);
}
// djuret ref (och flocken fl som leddes med det) släpps in i hagen
export function vallaKlar(s: State, p: Person, ref?: number, led?: Tamdjur[]) {
  const d = tamdjurOf(s).find(q => q.id === ref);
  if (!d) return;
  const fran = hageById(s, d.hage);
  if (fran && !lamnas(s, fran)) return;
  const fl = led ?? flocken(s, p, d);
  const h = vallaMal(s, d, fl.length, fran);
  if (!h) return;
  const rs = hageRutor(h);
  const fria = rs.filter(i => !blocked(s, i % W + 0.5, Math.floor(i / W) + 0.5)), plats = fria.length ? fria : rs; // inte i ett träd eller en vägg
  for (const q of fl) { const i = plats[Math.floor(rnd(s, 'tamdjur') * plats.length)]; q.hage = h.id; q.x = i % W + 0.5; q.y = Math.floor(i / W) + 0.5; q.mal = undefined; }
  h.vilar = undefined;
  if (fran) fran.vilar ??= s.now; // den nedbetade hagen får vila (steg 16.3.115)
  ovaArbete(s, p, 'valla', HAGE.vallaMin); gjort(s, p, 'vallat'); count(s, 'vallat', fl.length);
  if (fl.length > 1) count(s, 'vallatMedHund');
  const hj = fl.length > 1 ? vallaHund(s, p) : undefined; // djuret som hjälpte till att valla
  if (fran && forstaGang(s, 'hageFlytt')) log(s, `${p.name} flyttade ${fl.length > 1 ? `djuren${hj ? ` med ${gen(tamArt(hj.art).ord[3])} hjälp` : ''}` : tamArt(d.art).ord[3]} till en ny hage, och den gamla fick växa igen.`, 'world', [p.id]);
  else if (forstaGang(s, 'vallatDjur')) log(s, `${p.name} ledde ${tamArt(d.art).ord[3]} in i hagen med ett rep.`, 'world', [p.id]);
}
