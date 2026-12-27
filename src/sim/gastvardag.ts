// Gästernas vardag (steg 9.2.113, "Ekonomi och handel: Gästerna är personer" i designdokumentet): det som gäller byborna gäller
// gästen. Hen blir hungrig, trött, törstig och kall, äter ur sin egen packning (gast.mat, portioner hen kom med), dricker ur sin
// vattensäck, sover när hen väntar och ingen handlar, kan bli sjuk och dö, och vårdas av byborna (vardVal i halsa.ts). Gästens
// egna handlingar (gå till byn, vänta, handla vid filten, plundra, fly, gå hem) är rader i handlingsregistret med sorten som
// krav (ACTS[act].gast); gastAkt sätter den som passar det sorten gör just nu. Allt dras ur gästens egna slumpföljder (p.rngs),
// aldrig byns, så att byn utvecklas likadant vare sig en gäst kommer eller inte, så länge gästen inte behöver något av byn
//
// Ur den långa kodkartan (steg 16.1.47):
// Byborna vårdar gästerna utom rövarna (`vardVal` i halsa.ts).
import { SAKER } from './saker';
import { rovarFlockar } from './rovare';
import type { Act, Person, State } from './typer';
import { H, HOUR, HOUR_S, MIN, T, W, inMap } from './typer';
import { vattenNu } from './sjo';
import { balans } from './balans';
import { chance, clamp, rnd } from './slump';
import { MARKNAD, paMarknaden, type Marknad } from './marknad';
import { gaMot } from './rovare';
import { blocked, freeNear } from './byggnad';
import { platsIByn } from './omrade';
import { tileOf } from './mark';
import { vilPlats } from './mobler';
import { eldPlats } from './karta';
import { converse, gaFram, horHar, kanPrata, SAMTAL, type TalkEvent } from './samtal';
import { FRITID } from './val';
import { SPORT_AV } from './sport';
import { framOppen } from './framtradande';
import { festNu } from './kultlatt';
import { byId } from './folk';
import { ACTS } from './handlingar';
import { ALDER, KROPP, ageOf, count, living, log } from './folk';
import { kartStridAv } from './kartstrid';
import { ata, naringSjunker } from './naring';
import { TORST, gastSackKrok, torstSteg } from './torst';
import { halsaLage, naringVillkor } from './steg';
import { forkylning, insjukna, sjukSteg } from './sjukdom';
import { ageIndex } from './tid';
import { nyKvarleva } from './kvarlevor';
import { paKroppen } from './agande';
import { notis } from './notiser';
import { handlarenDog } from './handel';
import { gastTingBort, gasterNu, type GastSort, gastMatKrok } from './gast';
import { tanke } from './tankar';
import { gastKrok } from './efterstrid';
import { byHandelse } from './byrel';
import { gastHemRad } from './ort';
import { hemRad } from './typer';
import { dodHemma } from './klaner';

export const GASTVARD = balans('gastvard', {
  matsack: 6, // portionerna i packningen när gästen kommer (gastMat)
  atUnder: 0.45, // gästen äter när mättnaden är under detta
  portion: 0.4, // så mycket en portion höjer mättnaden
  drickUnder: 0.4, // och dricker ur vattensäcken under detta; säcken rymmer klunkarna i SAKER.vattensack och fylls när gästen går förbi vattnet (steg 10.2.35)
  sackNara: 1.5, // så nära vattnet (rutor) fyller gästen säcken
  sovUnder: 0.35, // somnar när vilan är under detta, om ingen handlar
  vaken: 0.95, // och vaknar när den är så här hög
  somnTim: 6, // timmar sömn från tom till full vila
  vakenTim: 18, // timmar vaken från full till tom vila
  klad: 0.85, // så mycket av kylan gästens reskläder tar (gästen är klädd för vägen)
  // marknadsgästens fritid (steg 16.1.165, GASTFRITID): vikterna och hur länge ett val varar
  friMarknad: 2, // att stå vid marknaden medan den är öppen ...
  friFolk: 0.3, // ... och så mycket mer för varje bybo som står där ...
  friKvar: 0.2, // ... gånger det hen har kvar att byta (0–1) plus detta
  friVanta: 0.3, // att stå vid marknaden innan den öppnat
  friSamtal: 1.5, // att samtala, gånger det saknade umgänget
  friPromenad: 0.6, // att gå omkring
  friVila: 0.6, // att vila, gånger tröttheten, plus en tiondel
  friTitta: 1.2, // att se på en match, ett framträdande eller en fest som pågår
  friMin: 3, friSpann: 6, // ett val varar så här många minuter och upp till så här många till
  friVilaTim: 8, // timmar vila från tom till full för den som sitter och vilar (vilan tömmer sig inte då)
  pratSek: 60, // ungefär ett samtal på så här många sekunder med den hen står hos
  friNara: 1.4, // så nära (rutor) står de som samtalar
  friStand: 3, // vid marknaden står gästen högst så här långt från sin plats
  friSokR: 15, // innan marknaden öppnat söker gästen sällskap så här långt bort (rutor)
});

// klunkarna i gästens vattensäck: samma säck som byns
export const gastSack = () => SAKER.vattensack!.klunkar ?? 1;
gastSackKrok.fyll = q => { if (q.gast) q.gast.vatten = gastSack(); }; // vattnet som byborna bär till gästen (torst.ts, steg 12.1.228)

// får p göra handlingen? Gästernas handlingar kräver sorten, och byborna gör dem aldrig
export function kanGora(p: Person, act: Act) {
  const g = (ACTS[act] as { gast?: readonly GastSort[] }).gast;
  return g ? !!p.gast && g.includes(p.gast.sort) : true;
}

// det gästen gör just nu, ur det sorten gör (handel.ts och rovare.ts styr dem): handlingen och platsen
function gastAkt(s: State, p: Person): Act {
  const g = p.gast!;
  if (g.sover) return 'sova';
  if (g.vantaMat !== undefined && kanGora(p, 'gastVantar')) return 'gastVantar'; // stannar tills maten räcker hem (gastStannar, steg 16.3.558)
  if (g.sort === 'handlare') {
    const h = s.handlare;
    if (!h || h.id !== p.id) return 'gaHem';
    return h.fas === 'kommer' ? 'gastKommer' : h.fas === 'vantar' ? 'gastVantar' : h.fas === 'handlar' ? 'gastHandla' : 'gaHem';
  }
  if (g.sort === 'rovare') {
    const f = rovarFlockar(s).find(f => f?.folk.includes(p.id));
    if (!f) return 'gaHem';
    return f.gor === 'kommer' ? 'gastKommer' : f.gor === 'vantar' ? 'gastVantar' : f.gor === 'flyr' ? 'gastFly' : 'plundra';
  }
  if (g.sort === 'folje') { // karavanens följe går när ledaren går (steg 11.11.6)
    const h = s.handlare;
    if (!h?.folj?.includes(p.id)) return 'gaHem';
    return h.fas === 'kommer' ? 'gastKommer' : h.fas === 'gar' ? 'gaHem' : 'gastLager';
  }
  if (g.fas === 'pratar' && g.akt) return g.akt; // besökaren som hjälper byn gör det hen valt (HJALPARBETEN i vackthjalp.ts, steg 16.3.359)
  if (g.sort === 'kund' && g.fas === 'pratar') return g.gor === 'ko' ? 'koaDisk' : g.gor === 'ater' ? 'maltid' : 'gastVantar'; // vid disken och bordet (steg 14.1.11)
  if (g.sort === 'torg') return g.fas === 'gar' ? 'gaHem' : g.fas === 'kommer' ? 'gastKommer' : g.fri ? GASTFRITID.find(r => r.id === g.fri!.k)?.akt ?? 'gastMarknad' : 'gastMarknad'; // framme: det hen valt på fritiden (steg 16.1.165) // marknaden (steg 15.2.15)
  if (g.sort === 'framling' || g.sort === 'besok' || g.sort === 'kund') return g.fas === 'pratar' ? 'gastVantar' : g.fas === 'gar' ? 'gaHem' : 'gastKommer';
  return 'gastKommer';
}
// detsamma för dem som gastVardag styr; fången har sin egen uppgift (fangeSteg i rovare.ts, steg 11.12.6), och den som slåss för
// byn styrs av striden. Bilden frågar den här
// (gastUppgift i ui/stalle.ts, steg 16.3.394), för p.task sätts bara i gästernas takt
export const gastHandling = (s: State, p: Person): Act | undefined => p.gast!.sort === 'fange' || p.gast!.akt && kartStridAv(s, p) ? undefined : gastAkt(s, p);
function satt(s: State, p: Person, act: Act) {
  if (!kanGora(p, act)) return;
  if (p.task?.act === act) { p.task.tx = p.x; p.task.ty = p.y; return; }
  p.task = { act, phase: 'do', tx: p.x, ty: p.y, until: s.now + HOUR, carry: 0, why: ACTS[act].namn };
}

// sover handlaren? När hen väntar eller sitter vid filten och ingen handlar eller står i kö
function kanSova(s: State, p: Person) {
  const h = s.handlare;
  if (p.gast!.sort === 'folje') return !!h?.folj?.includes(p.id) && (h.fas === 'vantar' || h.fas === 'handlar'); // följet sover i lägret
  if (p.gast!.sort === 'kund') return p.gast!.gor === 'sover'; // i bädden hen köpt (steg 14.1.12)
  if (p.gast!.sort === 'fange') return !!p.fange && p.task?.act === 'fangen' && p.task.phase === 'do'; // fången sover i fängelset
  if (p.gast!.sort === 'besok') return p.gast!.fas === 'pratar'; // besökaren sover i byn hen besöker (steg 11.13.10)
  if (p.gast!.sort !== 'handlare') return false;
  return !!h && h.id === p.id && (h.fas === 'vantar' || (h.fas === 'handlar' && !h.affar && !h.ko?.length));
}

// står gästen vid vattnet (en vattenruta inom GASTVARD.sackNara)?
function vidVattnet(s: State, p: Person) {
  const v = vattenNu(s), r = Math.ceil(GASTVARD.sackNara);
  for (let y = Math.floor(p.y) - r; y <= Math.floor(p.y) + r; y++) for (let x = Math.floor(p.x) - r; x <= Math.floor(p.x) + r; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H || Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) > GASTVARD.sackNara) continue;
    if (v[y * W + x] === T.Vatten) return true;
  }
  return false;
}
// portionerna i gästens matsäck. Den som kommit utan att någon räknat hens mat har GASTVARD.matsack; den som kom med en färd äter ur
// dess packning och börjar på 0 (gastMatKrok.med). Alla som frågar vad gästen har med sig frågar här (steg 16.3.558)
export const gastMat = (p: Person) => p.gast!.mat ?? GASTVARD.matsack;
// ett slag för varje gäst (steg.ts, efter byborna). varme = gästens värme efter slaget, räknad som en bybos i steg.ts
export function gastVardag(s: State, dtSec: number, varme: (p: Person) => number) {
  const h = dtSec / HOUR_S, now = s.now;
  for (const p of gasterNu(s)) {
    const g = p.gast!, a = ageOf(p, now);
    g.mat = gastMat(p);
    // behoven
    naringSjunker(p, h, KROPP.hungerTim, naringVillkor(p, now)); // som byborna (steg 15.1.209)
    if (p.hunger < GASTVARD.atUnder && g.mat >= 1) { g.mat--; ata(p, { torrmort: GASTVARD.portion / 2, rotter: GASTVARD.portion / 2 }); count(s, 'gast at'); }
    gastMatKrok.steg(s, p, dtSec); // den som saknar mat byter till sig eller ber om den (steg 16.3.558)
    torstSteg(s, p, a, dtSec);
    g.vatten ??= gastSack();
    if (g.vatten < gastSack() && vidVattnet(s, p)) g.vatten = gastSack(); // säcken fylls när gästen går förbi vattnet
    if (p.torst < GASTVARD.drickUnder && g.vatten >= 1) { g.vatten--; p.torst = 1; count(s, 'gast drack'); }
    p.warm = varme(p);
    p.social = clamp(p.social - dtSec / (KROPP.socialTim * HOUR_S), 0, 1);
    // sömnen
    if (g.sover && (p.rest >= GASTVARD.vaken || !kanSova(s, p))) { g.sover = undefined; if (p.rest >= GASTVARD.vaken) count(s, 'gast sov'); }
    else if (!g.sover && p.rest < GASTVARD.sovUnder && kanSova(s, p)) g.sover = 1;
    const vilar = g.fri?.k === 'vila' && Math.hypot(g.fri.x - p.x, g.fri.y - p.y) < 0.5; // marknadsgästen som sitter och vilar (steg 16.1.165)
    p.rest = clamp(p.rest + h * (g.sover ? 1 / GASTVARD.somnTim : vilar ? 1 / GASTVARD.friVilaTim : -1 / GASTVARD.vakenTim), 0, 1);
    if (p.warm < KROPP.fryser) tanke(p, 'fryser', now);
    // hälsan, som en bybos (healthStep i steg.ts), utan ålderdom och olyckor
    const hl = halsaLage(p, now);
    if (hl === 'svalt') p.health -= dtSec / (KROPP.svaltTim * HOUR_S);
    else if (hl === 'frys') p.health -= dtSec / (KROPP.frysTim * HOUR_S);
    else if (hl === 'torst') p.health -= dtSec / (TORST.tomTim * HOUR_S); // som en bybo (steg 12.1.64)
    else if (hl === 'laker') p.health = clamp(p.health + dtSec / (KROPP.lakerTim * HOUR_S), 0, 1);
    const sjukDod = sjukSteg(s, p, dtSec, !!g.sover, false);
    if (!p.sjuk && chance(s, forkylning(ageIndex(s)), dtSec, 'halsa', p)) insjukna(s, p, 'forkylning');
    if (sjukDod || p.health <= 0) { gastDor(s, p, sjukDod ? 'av sjukdom' : p.hunger <= 0 ? 'av svält' : p.torst <= 0 && p.warm >= KROPP.frysdod ? 'av törst' : 'av kyla'); continue; }
    const akt = gastHandling(s, p); if (akt) satt(s, p, akt);
  }
}

// gästen dör: kroppen ligger kvar så att byborna kan begrava den (kvarlevor.ts), handlarens besök tar slut och rövaren
// lämnar flocken. av = den som dödade hen i en strid (kartstrid.ts): är det en bybo ser gästens hemby det som att byn dödade
// en av dem (raden dodade i BYHANDELSER, steg 16.3.244)
export function gastDor(s: State, p: Person, orsak: string, av?: Person) {
  p.died = s.now; p.cause = orsak; p.task = undefined;
  const klader = paKroppen(s, p);
  gastTingBort(s, p, true); // det hen ägde ligger kvar där hen dog och blir byns
  count(s, 'gaster doda');
  dodHemma(s, p, av && !av.gast ? av.id : undefined); // hen är död också för sin hemby (steg 16.3.426)
  if (p.gast!.fard !== undefined) gastMatKrok.ut(s, p); // och för färden hen kom med (steg 16.3.558)
  nyKvarleva(s, 'framling', p, p.name).klader = klader; // en egen rad i KVARLEVOR (steg 10.4.13)
  if (p.gast!.sort === 'handlare' && s.handlare?.id === p.id) handlarenDog(s, s.handlare);
  for (const f of rovarFlockar(s)) if (f) f.folk = f.folk.filter(id => id !== p.id);
  const vl = s.varld, byn = hemRad(s), hemby = gastHemRad(s, p);
  if (av && !av.gast && vl && byn !== undefined && hemby !== undefined) byHandelse(vl, 'dodade', byn, hemby);
  const t = `${p.name}${p.gast!.hem ? ' från ' + p.gast!.hem : ''} dog ${orsak}.`;
  log(s, t, 'death', [p.id]); notis(s, 'gast', t, [p.id], { x: Math.floor(p.x), y: Math.floor(p.y) });
}

gastKrok.dor = gastDor; // en strid på kartan (kartstrid.ts, som inte importerar den här filen: cirkeln)

// ---------- marknadsgästens fritid (steg 16.1.165): registret GASTFRITID ----------
// Medan gästen väntar på att marknaden öppnar och när ingen byter med hen lever hen som folk gör: samtalar, går omkring, vilar,
// ser på det som händer eller står vid marknaden. Varje val är en sträcka med en tid, som en bybos fritid, och ett nytt val görs
// när den är slut eller något nytt syns (marknaden öppnar, den hen pratar med går). Medan marknaden är öppen väljs bara platser
// inom MARKNAD.radie från mitten, så att byborna hittar gästen (paMarknaden). Allt dras ur gästens egna slumpföljder
export interface GastFriC { s: State; p: Person; m: Marknad; oppen: boolean; kvar: number; bybor: number; med: Person[] }
export interface GastFriRad { id: string; akt: Act; vikt: (c: GastFriC) => number; val: (c: GastFriC) => { x: number; y: number; med?: number } | undefined }
const naraMitt = (c: GastFriC, q: { x: number; y: number }) => !c.oppen || Math.hypot(q.x - c.m.x, q.y - c.m.y) <= MARKNAD.radie;
// en ledig plats inom radien runt marknadens mitt, ur gästens följd
const runtMarknaden = (c: GastFriC, r = MARKNAD.radie - 1) => { const a = rnd(c.s, 'val', c.p) * Math.PI * 2, d = rnd(c.s, 'val', c.p) * r; return freeNear(c.s, c.m.x + Math.cos(a) * d, c.m.y + Math.sin(a) * d); };
// en annan ledig ruta än den gästen står på, högst GASTVARD.friStand rutor från hens egen plats, ur gästens följd (steg 16.3.584): inget
// vatten, ingen vägg och ingen annan som står där eller är på väg dit på sin fritid. Finns ingen står hen kvar. Rutans mitt, så att hen
// alltid går in i den (gastFritidSteg går inte till det som ligger närmare än 0,3 rutor)
function platsVidStanden(c: GastFriC) {
  const { s, p } = c, vx = p.gast!.vx ?? c.m.x, vy = p.gast!.vy ?? c.m.y, r = GASTVARD.friStand, tagna = new Set([tileOf(p.x, p.y)]), fria: { x: number; y: number }[] = [];
  for (const q of s.people) if (q !== p && q.died === undefined && q.left === undefined && q.ute === undefined) { tagna.add(tileOf(q.x, q.y)); if (q.gast?.fri) tagna.add(tileOf(q.gast.fri.x, q.gast.fri.y)); }
  for (let y = Math.floor(vy - r) + 0.5; y <= vy + r; y++) for (let x = Math.floor(vx - r) + 0.5; x <= vx + r; x++)
    if (Math.hypot(x - vx, y - vy) <= r && inMap(x, y) && !tagna.has(tileOf(x, y)) && !blocked(s, x, y)) fria.push({ x, y });
  return fria[Math.floor(rnd(s, 'val', p) * fria.length)] ?? { x: p.x, y: p.y };
}
// det som pågår att se på: en match, ett framträdande eller festen
function pagar(s: State) {
  const sp = s.sport;
  if (sp && s.now < sp.slut) return { x: sp.x, y: sp.y, r: SPORT_AV[sp.k].yta + 1 };
  const f = framOppen(s), q = f && byId(s, f.p);
  if (q) return { x: q.x, y: q.y, r: 2 };
  if (festNu(s) && s.fest) return { x: s.fest.x, y: s.fest.y, r: 2 };
  return undefined;
}
export const GASTFRITID: readonly GastFriRad[] = [
  { id: 'marknaden', akt: 'gastMarknad', vikt: c => c.oppen ? GASTVARD.friMarknad * (1 + GASTVARD.friFolk * c.bybor) * (GASTVARD.friKvar + c.kvar) : GASTVARD.friVanta,
    val: c => platsVidStanden(c) }, // bland stånden, på en ny ruta varje gång (steg 16.3.584)
  { id: 'samtal', akt: 'gastSamtal', vikt: c => c.med.length ? GASTVARD.friSamtal * (1 - c.p.social) : 0,
    val: c => { const q = c.med[Math.floor(rnd(c.s, 'val', c.p) * c.med.length)]; return q && { x: q.x, y: q.y, med: q.id }; } },
  { id: 'promenad', akt: 'gastPromenad', vikt: () => GASTVARD.friPromenad,
    val: c => { const q = platsIByn(c.s, c.p, 'val'); return naraMitt(c, q) ? q : runtMarknaden(c); } },
  { id: 'vila', akt: 'gastVila', vikt: c => GASTVARD.friVila * (1.1 - c.p.rest),
    val: c => { const e = eldPlats(c.s), ref = c.oppen ? c.m : { x: e.x + 0.5, y: e.y + 0.5 }, q = vilPlats(c.s, c.p, ref); return q && naraMitt(c, q) ? q : naraMitt(c, ref) ? freeNear(c.s, ref.x + 1, ref.y + 1) : runtMarknaden(c); } }, // en ledig sittplats, annars vid elden
  { id: 'titta', akt: 'gastTitta', vikt: c => { const q = pagar(c.s); return q && naraMitt(c, q) ? GASTVARD.friTitta : 0; },
    val: c => { const q = pagar(c.s); if (!q) return undefined; const a = rnd(c.s, 'val', c.p) * Math.PI * 2; return freeNear(c.s, q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r); } },
];
// de gästen kan samtala med: bybor och andra gäster inom r rutor från ref (på marknaden medan den är öppen, annars nära gästen)
// som inte arbetar eller sover
let friAkter: Set<string> | undefined;
function ledigaNara(s: State, p: Person, ref: { x: number; y: number }, r: number) {
  friAkter ??= new Set<string>([...FRITID.flatMap(f => f.akt), 'marknad', 'gastMarknad', 'gastSamtal', 'gastPromenad', 'gastVila', 'gastTitta', 'gastVantar']);
  return s.people.filter(q => q !== p && q.died === undefined && q.left === undefined && Math.hypot(q.x - ref.x, q.y - ref.y) <= r
    && (q.gast ? q.gast.sort === 'torg' && (q.gast.fas === 'pratar' || q.gast.fas === 'vantar') && !q.gast.sover : !!q.task && friAkter!.has(q.task.act) && q.task.act !== 'sova'));
}
// gästen p samtalar med q, som står hos hen, ungefär en gång på GASTVARD.pratSek sekunder: samma samtal som byborna har
function gastSamtalar(s: State, p: Person, q: () => Person | undefined, dtSec: number, events?: TalkEvent[]) {
  if (rnd(s, 'samtal', p) >= dtSec / GASTVARD.pratSek) return;
  const med = q();
  if (med) { converse(s, p, [med], events); count(s, 'gastSamtal'); }
}
// gästen som gör något där man pratar (social i ACTS: väntar vid disken, sitter vid bordet) samtalar med någon ledig som hör hen,
// som byborna gör där (samtalen i steg.ts, steg 16.3.241)
export function gastSallskap(s: State, p: Person, dtSec: number, events?: TalkEvent[]) {
  if (!kanPrata(s, p)) return;
  gastSamtalar(s, p, () => { const v = ledigaNara(s, p, p, SAMTAL.radie).filter(q => horHar(s, p, q)); return v[Math.floor(rnd(s, 'samtal', p) * v.length)]; }, dtSec, events);
}
// mötet (steg 16.3.451): gästen som kommit för att tala med byn (efter i GASTSORTER, framlingSteg i liv.ts) samtalar med mott, den som tar
// emot hen, så länge mott kan prata och hör hen, som i alla samtal. Saknas mott talar gästen med den vuxna som står närmast av dem
// som kan prata och hör hen. Gästen själv gör inget annat än att tala. nu: samtalet när hen kommer fram, annars i takten ovan
export function gastMote(s: State, p: Person, mott: Person | undefined, dtSec: number, events?: TalkEvent[], nu = false) {
  const hor = (q: Person) => kanPrata(s, q) && horHar(s, p, q), bort = (q: Person) => Math.hypot(q.x - p.x, q.y - p.y);
  gastSamtalar(s, p, () => mott ? hor(mott) ? mott : undefined
    : living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen && hor(q)).reduce<Person | undefined>((a, q) => a && bort(a) <= bort(q) ? a : q, undefined), nu ? GASTVARD.pratSek : dtSec, events);
}
// det gästen har kvar att byta (0–1): varorna, silvret bland dem (steg 16.3.121), mot det hen kan bära
const kvarAtt = (g: NonNullable<Person['gast']>) => Math.min(1, Object.values(g.varor ?? {}).reduce((a, n) => a + n, 0) / 10);
// ett slag för en marknadsgäst som är framme (marknadsgastSteg): välj när valet är slut eller något nytt syns, gå dit och samtala
export function gastFritidSteg(s: State, p: Person, m: Marknad, oppen: boolean, dtSec: number, t0: number, events?: TalkEvent[]) {
  const g = p.gast!;
  if (g.sover) return;
  const med = g.fri?.med !== undefined ? s.people.find(q => q.id === g.fri!.med) : undefined;
  if (!g.fri || s.now >= g.fri.till || g.fri.fas !== g.fas || (g.fri.med !== undefined && (!med || med.died !== undefined || med.left !== undefined))) {
    const bybor = paMarknaden(s, m).filter(q => !q.gast).length;
    const c: GastFriC = { s, p, m, oppen, kvar: kvarAtt(g), bybor, med: oppen ? ledigaNara(s, p, m, MARKNAD.radie) : ledigaNara(s, p, p, GASTVARD.friSokR) };
    const w = GASTFRITID.map(r => Math.max(0, r.vikt(c)));
    let val: { x: number; y: number; med?: number } | undefined, rad: GastFriRad | undefined;
    for (let k = 0; k < GASTFRITID.length && !val; k++) {
      const sum = w.reduce((a, b) => a + b, 0);
      if (sum <= 0) break;
      let u = rnd(s, 'val', p) * sum, i = 0;
      while (i < w.length - 1 && (u -= w[i]) > 0) i++;
      rad = GASTFRITID[i]; val = rad.val(c); w[i] = 0; // blir den dragna inte av dras igen bland de andra
    }
    if (!val || !rad) { val = { x: p.x, y: p.y }; rad = GASTFRITID[0]; }
    g.fri = { k: rad.id, x: val.x, y: val.y, till: s.now + (GASTVARD.friMin + rnd(s, 'val', p) * GASTVARD.friSpann) * MIN, fas: g.fas, ...(val.med !== undefined ? { med: val.med } : {}) };
    g.path = undefined; g.pk = undefined;
  }
  const f = g.fri, q = f.med !== undefined ? s.people.find(x => x.id === f.med) : undefined;
  if (q) { // den hen samtalar med kan gå: gästen följer, och pratar när de står nära och hör varandra (steg 16.3.583)
    const fram = gaFram(s, p, q, GASTVARD.friNara, at => gaMot(s, p, at.x, at.y, dtSec, t0));
    if (fram === 'valjOm') f.till = s.now; // ingen väg dit, eller en vägg emellan: hen väljer om
    if (fram === 'hor') gastSamtalar(s, p, () => q, dtSec, events);
    return;
  }
  if (Math.hypot(f.x - p.x, f.y - p.y) > 0.3 && gaMot(s, p, f.x, f.y, dtSec, t0) < 0) f.till = s.now; // ingen väg dit: hen väljer om
}
