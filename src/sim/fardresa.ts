// ---------- packningen och behoven för världens byars färder (steg 15.1.86, Flera samhällen: Packningen i tal, Orken och tälten) ----------
// En färd från en by i världen packar som huvudbyns sällskap (packbehov i resa.ts): maten är det resenärerna äter per dygn
// enligt kroppen gånger dygnen dit och hem gånger ledarens marginal, vattnet de säckar (åtta klunkar var, högst två per resenär)
// som rymmer det de dricker på den längsta torra sträckan,
// tälten ett per fyra när resan har en natt och fodret två hö per djur och dygn där det inte går att beta, i hela saker, med
// bärförmågan som tak. Maten och fodret tas ur byns förråd; vattensäckarna och tälten har byn när den kan göra dem (tekniken).
// På vägen äter, dricker och rastar färden som sällskapet (behovSteg), och utan mat eller vatten tär det på hälsan som i byn,
// för hela färden (steg 15.1.89); när maten tar slut väger ledaren MATSLUT med samma poäng. Det som inte gått åt kommer hem
// till byns förråd, och de som flyttar har det med sig till byn de flyttar till.
import type { RadFard } from './byhandling';
import { BYHANDLING, fardDit, fardSort } from './byhandling';
import { fardAntal, fardDoda } from './fardfolk';
import { BYSORTER, radNr, VarldRad } from './radtal';
import { ledEg } from './vacktfasta';
import { radDoda, svaltHemma } from './rad';
import { gruppAv, radGruppPaslag, radHar, radLaggTill, radTaUr, radTar, sakerIGrupp, enhet, iPortioner } from './priser';
import { DJUR } from './redskap';
import { isFood, KLAD_SLAG, SAKER, viktOf } from './saker';
import { grundvarde } from './varde';
import { arHallbar } from './matlagning';
import type { VarugruppId } from './priser';
import { tamArt, tamEg, tamVarde } from './tamdjur';
import { FORDON, lassAv } from './fordon';
import { lastFartAv, orkFart, resFart, resSnoFart, vagnFartPa, behovSteg, halsaPaVagen, karlFor, vagForlustLangs, type vagSkada, vantadOrkFart, FARDVAG, fullaKlunkar, hemVagen, klunkarAv, vattenSakFor, packaMat, vagHandelser, harNatt, letaFartAv, letaHelTill, letaNu, letaTaktVid, letaText, letaValAv, letaVet, margAv, matPerResenar, matUtfall, resNod, resRnd, saljbar, frammeBas, seddVag, traktLista, type LetaLage, MATSLUT, MATSLUT_IDS, RESA, vagDygn, type MatLage, type Sallskap, vagBas } from './resa';
import { varldMark, Varlden } from './varlden';
import { byPlats, varldPlatsNr } from './landmarken';
import { VARLD, type Fardsatt } from './varldmark';
import { kostnader, vagRutor } from './vagval';
import { radensPlatser, radKanner } from './ort';
import { FOOD, pengarSlag } from './saker';
import { KROPP, count } from './folk';
import { TORST } from './torst';
import { isLight } from './tid';
import { fardSlut, resStat } from './resstat';
import { clamp } from './slump';
import { DAY, HOUR, State } from './typer';
import { antal, tal } from './ord';
import { bytaTillMat, matRad, matByte, packVara, radGer, radVantan, resMatSlag, type Betalvara } from './frammemat';
import { varldHandelse } from './varldkronika';

const platsFor = (vl: Varlden, nr: number) => byPlats(vl, nr) ?? varldPlatsNr(vl, nr);
const fardLedEg = (vl: Varlden, f: RadFard) => f.folk?.[0] !== undefined ? ledEg(radNr(vl, f.fran), f.t0, f.folk[0]) : undefined;
const djurAv = (f: RadFard) => f.last?.djur && !f.last.vagnar ? 1 : 0;
// dygnen dit och hem i gången (vagDygn), hem räknat från när de väntas vända, så att marken som tinat på vägen räknas (steg 15.2.14)
function ditOchHem(s: State, v: { w: number }, a: { x: number; y: number }, b: { x: number; y: number }, dit: number, t0: number, fart: number, nere: number, hem: boolean, fs: Fardsatt = 'fots') {
  if (!hem) return dit;
  const d = vagDygn(s, b.y * v.w + b.x, a.y * v.w + a.x, fs, t0 + (dit / Math.max(0.05, fart) + nere) * DAY);
  return dit + (d?.dygn ?? dit);
}
// ---------- färdens fart (steg 16.3.310, Alla resor i ett system och Farten i tal) ----------
// En färd går som huvudbyns sällskap (resFart i resa.ts): den långsammaste av dem som går, packdjuret och vagnen, gånger lastens,
// snöns och orkens fart. Färdfolket är friska vuxna (1); i en flyttfärd går barn och gamla, och den långsammaste av dem sätter
// farten (f.gang, flyttGang). Packdjuret går i sin arts snabbhet och vagnen i sin fart på rutans underlag (vagnFartPa).
// Lasten är packningen, handlarens varor och silver och det de som flyttar bär, mot bärförmågan: händerna och ryggsäckarna
// (när byn kan göra dem), packsadeln och vagnarnas lass (lastFartAv). Färdsättet (fots, packdjur eller vagn) väljer vägen och
// rutornas kostnad, som för sällskapet (fardsatt i resa.ts)
const fardFordon = (f: RadFard) => f.last?.vagnar && f.last.djur ? FORDON[f.last.fordon ?? 'vagn'] : undefined;
export const fardsattAv = (f: RadFard): Fardsatt => { const fr = fardFordon(f); return fr ? fr.fardsatt ?? 'vagn' : djurAv(f) ? 'packdjur' : 'fots'; };
// den långsammaste gångfarten bland dem som flyttar ur byn r: en by flyttar med barn och gamla (BYSORTER.barn); de som
// lämnar huvudbyn är kända personer, och deras fart räknas med personFart (byflytt.ts)
export const flyttGang = (r: VarldRad) => BYSORTER[r.sort].barn ? Math.min(RESA.fartBarn, RESA.fartGammal) : 1;
// en enhet i varugruppen g i kilo: en portion av maten väger som det ätbara i snitt, och ett grundvärde i de andra grupperna
// som gruppens saker (sakerIGrupp) i snitt, kilona (viktOf) delat med grundvärdet; så blir en bys förråd hela saker (byggForrad)
const gruppKgMinne = new Map<VarugruppId, number>();
export function gruppKg(g: VarugruppId) {
  let x = gruppKgMinne.get(g);
  if (x === undefined) {
    const l = sakerIGrupp(g).filter(k => !iPortioner(g) || isFood(k)), v = iPortioner(g) ? l.length : l.reduce((a, k) => a + grundvarde(k), 0);
    gruppKgMinne.set(g, x = v > 0 ? l.reduce((a, k) => a + viktOf(k), 0) / v : 0);
  }
  return x;
}
// det färden bär, i kilo (viktOf): packningen, handlarens varor och silver, det som bärs hem eller till den nya byn, och
// handelsfärdens last i varugrupper (gruppKg): varorna dit (g, n), det osålda och betalningen hem (osald, h och hn) och bytet
function fardVikt(f: RadFard) {
  const kg = (k: string, n: number) => n * viktOf(k), gkg = (g: VarugruppId | undefined, n: number | undefined) => g && n ? n * gruppKg(g) : 0;
  const grupper = gkg(f.g, f.n + (f.osald ?? 0)) + gkg(f.h, f.hn) + Object.entries(f.byte ?? {}).reduce((a, [g, n]) => a + gkg(g as VarugruppId, n), 0);
  return Object.entries(f.pack ?? {}).reduce((a, [k, n]) => a + kg(k, n), 0) + lastKg(f) + kg('silver', (f.last?.silver ?? 0) + (f.silver ?? 0)) + (f.hem ?? []).reduce((a, w) => a + kg(w.k, w.n), 0) + grupper;
}
// färdens bärförmåga i kilo: händerna och ryggsäckarna (RESA.hander och rygg), packsadeln och vagnarnas lass (lassAv)
function fardBar(vl: Varlden, f: RadFard) {
  const r = radNr(vl, f.fran), art = f.last?.djur, fr = fardFordon(f);
  const djur = art && djurAv(f) ? lassAv(FORDON.packsadel!, { art }) : 0, vagnar = fr && art ? (f.last!.vagnar ?? 0) * lassAv(fr, { art }) : 0;
  return fardAntal(f, BYHANDLING.barare) * (RESA.hander + (r?.tek.includes('ryggsack') ? RESA.rygg : 0)) + djur + vagnar;
}
// snöns fart för folk från en by med teknikerna tek (steg 16.3.272): kan byn göra ett plagg som tar bort snöns broms (snoTar i
// klader.ts, snöskorna) går de med det på sig, annars bromsar snön dem som huvudbyns resenärer utan
const snoTarFor = (tek: readonly string[]) => KLAD_SLAG.reduce((a, k) => { const t = SAKER[k]!.skaffa?.tek; return !t || tek.includes(t) ? Math.max(a, SAKER[k]!.klad?.snoTar ?? 0) : a; }, 0);
export const fardSnoFart = (s: State, tek: readonly string[]) => resSnoFart(s, () => [snoTarFor(tek)]);
// färdens fart nu; utanLast: när färden packar, före lasten och orken (som sällskapets i packbehov)
export function fardFart(s: State, vl: Varlden, f: RadFard, o: { utanLast?: true } = {}) {
  const art = f.last?.djur, fr = fardFordon(f), farter = [f.gang ?? 1];
  if (art && djurAv(f)) farter.push(tamEg({ art }).snabbhet);
  if (fr && art && f.vg?.ruta !== undefined) farter.push(vagnFartPa(s, fr, { art }, f.vg.ruta));
  const sno = fardSnoFart(s, radNr(vl, f.fran)?.tek ?? []);
  return o.utanLast ? resFart(farter, 1, 1, sno, {}) : resFart(farter, 1, lastFartAv(fardBar(vl, f), fardVikt(f)), sno, f);
}
// det en färd från byn r packar och väntas behöva (steg 16.1.61, ett ställe för packaFard och fardRisk): n personer går från a
// till mal och ger sig av t0 i farten fart. Dygnen dit (och hem, när hem; de som flyttar går bara dit) och tiden nere i
// gruvan, i farten med den väntade orken och tälten när byn kan sy dem (vantadOrkFart); vattensäckarna så att resan inte ger
// någon skada av törst, i klocktid med nätterna och färdens fart delad med ledarens marginal marg (karlFor i resa.ts);
// bärförmågan, där last (handlarens varor, i kilo) tar plats; och maten (steg 15.1.95): det som håller av radens mat är torkat
// kött, resten färskt kött, och varje portion ska hålla till dagen den äts (packaMat, steg 15.1.93) och ta sina kilo av
// bärförmågan (viktOf, steg 16.3.295)
export function fardPlan(s: State, v: { w: number }, r: VarldRad, a: { x: number; y: number }, mal: { x: number; y: number }, o: { n: number; t0: number; fart: number; fs?: Fardsatt; last?: number; nere?: number; marg: number; hem: boolean }) {
  const vd = vagDygn(s, a.y * v.w + a.x, mal.y * v.w + mal.x, o.fs ?? 'fots', o.t0);
  if (!vd) return undefined;
  const { n, t0, marg, hem } = o, nere = o.nere ?? 0, kan = (k: string) => r.tek.includes(k), utanTak = kan('talt') ? 0 : 1;
  // behållaren för vattnet: en av sakerna med klunkar som byn kan göra (tekniken i dess recept, steg 16.3.140)
  const vs = vattenSakFor(r.tek), vV = vs ? viktOf(vs) : 0;
  const vag = ditOchHem(s, v, a, mal, vd.dygn, t0, o.fart, nere, hem, o.fs);
  const fart = o.fart * vantadOrkFart(s, t0, vag / o.fart, utanTak), dygn = vag / fart + nere; // farten utan orken: orken räknas i vattenLangsVagen
  const fl = vagForlustLangs(s, vd.rutor, n), vill = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9);
  const vo = { rutor: vd.rutor, t0, fart: o.fart / marg, n, stanna: nere * 24, hem, utan: utanTak, forlust: fl.tim, matForlust: fl.mat };
  const vb = vagBas(s, vo); // vattnet på vägen, lika för alla prov av färden (steg 16.3.415)
  let bar = n * (RESA.hander + (kan('ryggsack') ? RESA.rygg : 0)) - (o.last ?? 0);
  const sackar = vs ? karlFor(s, { ...vo, mat: vill }, [[vs, Math.floor(Math.max(0, bar) / vV + 1e-9)]], vb)[vs] ?? 0 : 0;
  bar -= sackar * vV;
  const pm = packaMat(s, n, vill, radMatHar(r), t0, Math.max(0, bar));
  return { vd, fart, dygn, fl, vill, vo: { ...vo, fart: o.fart }, vb, sackar, vs, bar, pm }; // vo: vägen som de väntas gå den, utan marginalen, som hör till packningen (steg 16.3.557)
}
// maten byn r har att packa (fardPlan och silverPlan i byhandling.ts): det som håller av radens mat är torkat kött, resten färskt
export function radMatHar(r: VarldRad): (k: string) => number {
  const h = Math.min(Math.floor(r.hallbar ?? 0), Math.floor(r.tal.mat)), farsk = Math.floor(r.tal.mat) - h;
  return k => k === 'torrkott' ? h : k === 'kott' ? farsk : 0;
}
// handlarens varor i kilo (viktOf, steg 16.3.295)
const lastKg = (f: RadFard) => (f.last?.varor ?? []).reduce((x, w) => x + w.n * viktOf(w.k), 0);
// färden packar ur byns förråd när den ger sig av (byhandling.ts, skicka). Svarar false när maten och vattnet den fått ihop inte räcker
// utan att någon väntas dö på vägen: då ställs den in, som huvudbyns resor (redoAttGa i resa.ts, steg 16.3.557). De som väntas dö
// räknas mot dem som skulle svälta ihjäl hemma under samma tid (svaltHemma): den som går från en by i svält har mindre att förlora
export function packaFard(s: State, vl: Varlden, f: RadFard): boolean {
  if (!packaResa(s, vl, f)) return false;
  if (f.pack) FARDMATT.ut?.(s, vl, f);
  return true;
}
function packaResa(s: State, vl: Varlden, f: RadFard): boolean {
  const r = radNr(vl, f.fran), v = varldMark(s), a = platsFor(vl, f.fran), b = fardDit(vl, f); // gruvfärdens mål är gruvans plats
  if (!r || r.nr === vl.huvud || !v || !a || !b) return true;
  const n = fardAntal(f, BYHANDLING.barare), e = fardLedEg(vl, f), marg = e ? margAv(e.flit, e.mod) : RESA.margMitt;
  const kan = (k: string) => r.tek.includes(k), vT = viktOf('talt');
  // dygnen, vattensäckarna, bärförmågan och maten räknas som i prognosen (fardPlan, steg 16.1.61); handlarens varor tar plats
  const plan = fardPlan(s, v, r, a, b, { n, t0: f.t0, fart: fardFart(s, vl, f, { utanLast: true }), fs: fardsattAv(f), last: lastKg(f), nere: f.gruva ? f.nere ?? 0 : 0, marg, hem: !f.flytt });
  if (!plan) return true;
  const { vd, dygn, sackar: vatten, vs, pm } = plan, svalt = svaltHemma(s, r, r.tal.folk + (f.flytt ?? 0), dygn); // innan packningen tas ur byns mat
  let bar = plan.bar;
  const mat = (pm.tar.torrkott ?? 0) + (pm.tar.kott ?? 0); bar -= pm.kg;
  if (pm.saknas > 0 && !pm.fullt) (r.resMat ??= []).push([f.t0, pm.saknas]);
  const talt = kan('talt') && harNatt(f.t0, dygn) ? Math.max(0, Math.min(Math.ceil(n / RESA.talt), Math.floor(Math.max(0, bar) / vT + 1e-9))) : 0;
  // fodret ur byns förråd, i hela saker och högst det hö byn har; räcker det inte går djuren utan foder på vägen (steg 16.1.60)
  const hoG = gruppAv('torrgras'), hoHar = hoG ? Math.floor(radHar(r, hoG) / grundvarde('torrgras') + 1e-9) : 0;
  const foder = djurAv(f) ? Math.min(hoHar, Math.ceil(RESA.foderPerDygn * 2 * vd.utanBete - 1e-9)) : 0;
  radTaUr(r, 'mat', mat); if (pm.tar.torrkott) { r.hallbar = Math.max(0, (r.hallbar ?? 0) - pm.tar.torrkott); if (!r.hallbar) delete r.hallbar; }
  if (foder) radTar(r, 'torrgras', -foder);
  f.pack = { ...pm.tar }; if (vatten && vs) f.pack[vs] = vatten; if (talt) f.pack.talt = talt; if (foder) f.pack.torrgras = foder;
  f.behov = { matt: 1, vatska: 1, ork: 1, fulla: fullaKlunkar(f.pack), foder: 0 };
  const nod = resNod(s, { n, dygn, behov: plan.vill, pack: f.pack, vo: { ...plan.vo, utan: Math.max(0, n - RESA.talt * talt) / n }, fl: plan.fl, vb: plan.vb, vet: fardVet(s, vl, r, vd.rutor, n) });
  if (nod.doda && Math.round(n * (nod.skada - svalt)) >= 1) return false; // i hela personer
  count(s, 'fard packade mat', mat);
  return true;
}
// gästen som går ensam hit från byn r och hem igen (foretagsgast.ts och sandebud i liv.ts, steg 16.3.590) packar som en färd med en person: samma räkning,
// samma förråd och samma skäl att ställa in. Svarar med portionerna som är kvar när hen är framme (gastDygn in i byn är ätna, det
// färska först) och hur många av dem som är torkade; 'ej' när resan ställs in, och undefined utan väg i världen att räkna på
export function gastPackar(s: State, r: VarldRad | undefined, namn: string, gastDygn: number): { mat: number; torr: number } | 'ej' | undefined {
  const vl = s.varld;
  if (!r || vl?.huvud === undefined) return undefined;
  const f: RadFard = { id: 0, fran: r.nr, till: vl.huvud, g: 'mat', n: 0, t0: s.now, t1: s.now, folk: [namn] };
  if (!packaResa(s, vl, f)) { packaUr(r, f); count(s, 'fard inställd'); return 'ej'; }
  if (!f.pack) return undefined;
  const mat = Math.max(0, matI(f.pack) - atet(gastDygn));
  return { mat, torr: Math.min(mat, f.pack.torrkott ?? 0) };
}
// gästen är hemma igen: det som är kvar efter vägen hem går tillbaka till byn, som det en färd har kvar (packaUr)
export function gastPackarUr(r: VarldRad, g: { mat?: number; torr?: number }, gastDygn: number) {
  if (g.torr === undefined) return; // maten kom inte ur byns förråd
  const n = Math.max(0, Math.floor(g.mat ?? 0) - atet(gastDygn)), torrkott = Math.min(n, g.torr);
  packaUr(r, { pack: { torrkott, kott: n - torrkott } });
}
const atet = (dygn: number) => Math.ceil(matPerResenar() * dygn - 1e-9);
// portionerna i en packning
export const matI = (pack: Record<string, number>) => FOOD.reduce((a, k) => a + Math.floor(pack[k] ?? 0), 0);
// mätningen av världens färder (npm run fardrisk, steg 15.2.14): färden ger sig av och färdfolket dör. Sätts bara av mätningen
export const FARDMATT: { risk?: (s: State, o: Parameters<typeof vagSkada>[1], fl: Parameters<typeof vagSkada>[2]) => void; steg?: (s: State, vl: Varlden, f: RadFard, t: number) => void; ut?: (s: State, vl: Varlden, f: RadFard) => void; dor?: (s: State, vl: Varlden, f: RadFard, n: number, orsak: string, t: number) => void } = {};
// ---------- vad en färd väntas kosta i törst och hunger (Alla resor i ett system: som huvudbyns sällskap i letaVal och 15.1.93) ----------
// Byn r väger en färd med n personer till platsen mal: den längsta sträckan utan vatten (dit och, när målet saknar vatten, den
// sista biten tillbaka med tiden nere) räknas i den fart de väntas gå (marginalen hör till packningen), mot det vattnet räcker: vätskan när de går och klunkarna
// i säckarna byn kan packa (inga utan tekniken). Timmarna utan vatten kostar resenärerna som i letaVal: efter TORST.tomTim timmar
// törstar de ihjäl, och en död kostar RESA.lamnaKost. Den mat som håller till dagen den äts (packaMat) mot det de äter på
// dygnen dit och hem: dagarna utan mat kostar RESA.hungerKost per resenär och dygn, och svälten ihjäl lika mycket som törsten.
// Svarar med kostnaden i grundvärde, andelen av dem som väntas dö och hur mycket större den är än svälten hemma (mer).
// vägarna en färd skulle gå, som fardPlan frågar efter dem: dit och, när den går hem, tillbaka när den väntas vända
export function fardVagar(s: State, vl: Varlden, r: VarldRad, mal: { x: number; y: number }, o: { nere?: number; hem?: boolean; gang?: number; fs?: Fardsatt } = {}) {
  const v = varldMark(s), a = byPlats(vl, r.nr), vd = v && a && vagDygn(s, a.y * v.w + a.x, mal.y * v.w + mal.x, o.fs ?? 'fots', s.now);
  if (v && a && vd) ditOchHem(s, v, a, mal, vd.dygn, s.now, resFart([o.gang ?? 1], 1, 1, fardSnoFart(s, r.tek), {}), o.nere ?? 0, o.hem ?? true, o.fs);
}
export function fardRisk(s: State, vl: Varlden, r: VarldRad, mal: { x: number; y: number }, n: number, o: { nere?: number; hem?: boolean; marg?: number; mat?: false; gang?: number; fs?: Fardsatt } = {}): { kost: number; dod: number; mer: number } {
  const v = varldMark(s), a = byPlats(vl, r.nr);
  if (!v || !a || n <= 0) return { kost: 0, dod: 0, mer: 0 };
  // färden går i sin fart som när den packar (fardFart utan lasten, steg 16.3.310): den långsammaste gången (gang: barn och gamla
  // i en flyttfärd, flyttGang) i snöns fart, på färdsättets väg (fs); dygnen, säckarna, bärförmågan och maten som när färden packar
  // (fardPlan, steg 16.1.61)
  const hem = o.hem ?? true, marg = o.marg ?? RESA.margMitt;
  const plan = fardPlan(s, v, r, a, mal, { n, t0: s.now, fart: resFart([o.gang ?? 1], 1, 1, fardSnoFart(s, r.tek), {}), fs: o.fs, nere: o.nere, marg, hem });
  if (!plan) return { kost: 0, dod: 0, mer: 0 };
  const { sackar, fl } = plan, pm = o.mat === false ? undefined : plan.pm;
  // törsten och svälten i klocktid med nätterna, orken, vägens väntade förluster, säckarna, maten som ruttnar på vägen och letandet,
  // som för huvudbyns resor (resNod, steg 16.3.557); mat: false räknar bara vattnet
  const nod = resNod(s, { n, dygn: plan.dygn, behov: pm ? plan.vill : 0, pack: { ...pm?.tar, ...plan.vs ? { [plan.vs]: sackar } : {} }, vo: plan.vo, fl, vb: plan.vb, vet: fardVet(s, vl, r, plan.vo.rutor, n) });
  FARDMATT.risk?.(s, nod.vo, fl);
  // den del som väntas svälta ihjäl hemma under samma tid är inget färden kostar (svaltHemma)
  const mer = Math.max(0, nod.skada - svaltHemma(s, r, r.tal.folk, plan.dygn));
  return { kost: n * (nod.kost - RESA.lamnaKost * (nod.skada - mer)), dod: nod.skada, mer };
}
// det färdfolket vet om marken längs vägen och vad letandet ger där (letaVet, som sällskapets i sallskapNod); sedda: rutorna de gått
// över, från början den de går från. Ingen i färden är en egen person, så de vet det byn de kommer från vet (radKanner)
const fardVet = (s: State, vl: Varlden, r: VarldRad | undefined, rutor: readonly number[], n: number, sedda: readonly number[] = rutor.slice(0, 1), t = s.now) => () =>
  letaVet(s, { rutor, sedda, kanda: r ? traktLista(s, byPlats(vl, r.nr), [...radensPlatser(vl, r)].map((nr): [number, number | undefined] => [nr, radKanner(vl, r, nr)])) : [], n, samla: FARD_SAMLA, t });
// det som inte gått åt kommer hem (eller med de som flyttar): maten och höet, inte säckarna och tälten
export function packaUr(r: VarldRad | undefined, f: Pick<RadFard, 'pack'>) {
  if (!r || !f.pack) return;
  for (const [k, n] of Object.entries(f.pack)) if (!klunkarAv(k) && k !== 'talt' && n >= 1) { radTar(r, k, Math.floor(n)); if (arHallbar(k)) r.hallbar = (r.hallbar ?? 0) + Math.floor(n); } // det torkade håller också hemma (steg 15.1.95)
  f.pack = {};
}
// en bit av vägen (dt ms): behoven, kroppen och letandet när maten tagit slut. Svarar false när ingen i färden lever
export function fardBehov(s: State, vl: Varlden, f: RadFard, t: number, dt: number, framme = false): boolean {
  if (!f.pack) return true;
  const n = fardAntal(f, BYHANDLING.barare);
  if (n <= 0) return true;
  FARDMATT.steg?.(s, vl, f, t);
  if (!framme && f.vg) { // vägens händelser som för sällskapet (steg 15.1.87); de kan döda hela färden
    vagHandelser(s, fardSom(f), t, dt);
    if (!vl.farder?.includes(f) || fardAntal(f, BYHANDLING.barare) <= 0) return false;
  }
  if (!framme && f.vg && t >= (f.letaNasta ?? 0)) fardLetaVag(s, vl, f, t); // hur stor del av dagen färden letar mat, som sällskapet (steg 16.3.311)
  behovSteg(s, f as RadFard & { pack: Record<string, number> }, { n: fardAntal(f, BYHANDLING.barare), ruta: f.vg?.ruta, framme, djur: djurAv(f), matslut: () => fardMatslut(s, vl, f, t) }, t, dt);
  fardLeta(s, f, fardAntal(f, BYHANDLING.barare), t, dt, framme);
  return fardKropp(s, vl, f, fardAntal(f, BYHANDLING.barare), t, dt);
}
// ---------- vägens händelser för världens färder (steg 15.1.87, Flera samhällen: Vägens händelser i tal) ----------
// Färden går genom samma register som huvudbyns sällskap (VAGHANDELSER, rånen och vargarna i vagran.ts) som ett sällskap utan
// personer: packningen, behoven, rutan och vägen är färdens, färdfolkets färdigheter är i mitten och de är så många som går.
// Raderna som rör en person (sjukdom, olycka, striden) räknas i hela personer med samma tal; de som dör dras ur byns folk och
// färdens namn. Det som händer skrivs i färdens dagbok, och döden och rånet i världens krönika.
const somMinne = new WeakMap<RadFard, Sallskap>();
export function fardSom(f: RadFard): Sallskap {
  let sl = somMinne.get(f);
  if (!sl) {
    const g = f.vg!;
    sl = { id: -f.id, by: f.fran, ledare: -1, medl: [], djur: [], fordon: [], mal: f.till, skal: `by:${fardSort(f)}` as Sallskap['skal'], skede: 'ute', borjan: f.t0, t: f.t0, pack: f.pack ??= {}, insatser: [], dagbok: f.dagbok ??= [], fardAv: { id: f.id, n: 0 } };
    Object.defineProperty(sl, 'forlorat', { get: () => g.forlorat, set: (x: number) => { g.forlorat = x; }, enumerable: true }); // det som går förlorat är färdens gång
    somMinne.set(f, sl);
  }
  sl.pack = f.pack ??= {}; sl.behov = f.behov; sl.ruta = f.vg?.ruta; sl.vag = f.vg?.vag; sl.pos = f.vg?.pos; sl.skede = f.gar === 'hem' ? 'hemat' : 'ute';
  sl.fardAv!.n = fardAntal(f, BYHANDLING.barare); sl.fordon = f.last?.vagnar ? ['vagn'] : []; sl.djur = djurAv(f) ? [-1] : [];
  return sl;
}
const fardAvSom = (vl: Varlden, sl: Sallskap) => (vl.farder ?? []).find(x => x.id === sl.fardAv?.id);
// n av färdfolket dör: byn förlorar dem, färden deras namn, och världens krönika minns det; dör alla är färden slut
export function fardDor(s: State, vl: Varlden, f: RadFard, n: number, orsak: string, t: number) {
  n = Math.min(n, fardAntal(f, BYHANDLING.barare));
  if (n <= 0) return;
  FARDMATT.dor?.(s, vl, f, n, orsak, t);
  const sort = fardSort(f); // innan antalet räknas ner: det sista dödsfallet i en flyttfärd står kvar som flytt (steg 16.1.59)
  const r = radNr(vl, f.fran);
  if (r) radDoda(r, n);
  fardDoda(vl, f, n, t);
  if (f.flytt) f.flytt -= n; else if (f.anfall) f.anfall -= n;
  count(s, `fard dog ${orsak}`, n); resStat(s, `by:${sort}`, 'döda', n);
  (f.dagbok ??= []).push([t, n === 1 ? 'En av dem dog på vägen.' : `${tal(n)} av dem dog på vägen.`, 'dod']);
  varldHandelse(vl, 'fardDod', t, { by: f.fran });
  if (fardAntal(f, BYHANDLING.barare) > 0 && (f.folk?.length ?? 1) > 0) return;
  vl.farder = (vl.farder ?? []).filter(x => x !== f); f.gar = undefined;
  fardSlut(s, sort, (t - f.t0) / DAY);
}
FARDVAG.dor = (s, sl, n, orsak, t) => { const vl = s.varld, f = vl && fardAvSom(vl, sl); if (vl && f) fardDor(s, vl, f, n, orsak, t); };
FARDVAG.skadad = (s, sl, n) => resStat(s, sl.skal, 'skadade', n);
// kroppen bär resan (steg 15.1.89) för hela färden: svält och törst tar hälsa som i byn, och läker med mat och vatten nog
function fardKropp(s: State, vl: Varlden, f: RadFard, n: number, t: number, dt: number) {
  const b = f.behov!, h = dt / HOUR;
  const lage = halsaPaVagen(b.matt, b.vatska);
  if (lage === 'laker') f.halsa = clamp((f.halsa ?? 1) + h / KROPP.lakerTim, 0, 1);
  else if (lage) f.halsa = (f.halsa ?? 1) - h / (lage === 'svalt' ? KROPP.svaltTim : TORST.tomTim);
  if ((f.halsa ?? 1) > 0) return true;
  // alla dör på vägen, i hela personer
  count(s, lage === 'torst' ? 'fard törstade ihjäl' : 'fard svalt ihjäl', n);
  fardDor(s, vl, f, n, lage!, t);
  return false;
}
// ---------- letandet längs vägen (steg 16.3.311, Alla resor i ett system och Letandet längs vägen) ----------
// Färden letar mat en vald del av dagen som huvudbyns sällskap (letaVal i resa.ts): ledaren väger var RESA.letaOmTim:e timme med
// samma poäng (letaValAv) det väntade fyndet mot de dygn resan blir längre och törsten och svälten på resten av vägen, och den del
// av dagen färden letar går den i halv fart (letaFartAv). När maten tagit slut letar den hela dagen (MATSLUT, f.letaHel). Det
// som hittas är samma takt som sällskapets (letaTaktVid) med färdfolkets samlare i mitten, och läggs i packningen i hela portioner
const FARD_SAMLA = 10; // färdfolkets bästa samlare är i mitten (färdigheterna är fasta)
const fardLetaTakt = (s: State, f: RadFard, n: number, t: number) => letaTaktVid(s, f.vg?.ruta, n, FARD_SAMLA, t);
export const fardLetaFart = (f: RadFard, t: number) => letaFartAv(letaNu(f, t));
// poängen för varje del av dagen färden kan leta, som sällskapets
export const fardLetaVal = (s: State, vl: Varlden, f: RadFard, t = s.now) => letaValAv(s, fardLetaLage(s, vl, f, t));
// det färden faktiskt bär, i grundvärde (steg 16.1.119)
function fardVarde(vl: Varlden, f: RadFard) {
  const hemby = radNr(vl, f.fran) ?? { tek: [] }, enh = (g: VarugruppId) => enhet(g, hemby);
  const bar = (f.n + (f.osald ?? 0)) * enh(f.g) + (f.silver ?? 0) + (f.h && f.hn ? f.hn * enh(f.h) : 0) + Object.entries(f.byte ?? {}).reduce((a, [g, n]) => a + (n ?? 0) * enh(g as VarugruppId), 0);
  return bar > 0 ? bar : RESA.seVarde;
}
// läget den väger letandet i (som letaLage i resa.ts): dygnen kvar i färdens fart (dygnKvar), tiden nere i gruvan, maten i packningen,
// det de vet om marken och resten av vägen med mättnaden, vattnet, orken och tälten
function fardLetaLage(s: State, vl: Varlden, f: RadFard, t: number): LetaLage {
  const n = fardAntal(f, BYHANDLING.barare), v = varldMark(s), d = dygnKvar(s, vl, f), ut = f.gar === 'ut', hem = fardTillbaka(f), fs = fardsattAv(f);
  if (!f.gar) return frammeLetaLage(s, vl, f, t, n, d.gatt);
  const nere = ut && f.gruva ? f.nere ?? 0 : 0, kvar = d.fram + nere + (hem ? d.fram + d.gatt : 0), pos = f.vg?.pos ?? 0;
  const vag = v && f.vg?.vag ? vagRutor(f.vg.vag as Parameters<typeof vagRutor>[0], v.w) : [], rutor = vag.slice(pos);
  const pack = f.pack ?? {}, b = f.behov, har = FOOD.reduce((x, k) => x + Math.floor(pack[k] ?? 0), 0);
  const fl = vagForlustLangs(s, rutor, n), utan = n ? Math.max(0, n - RESA.talt * Math.floor(pack.talt ?? 0)) / n : 0;
  const vo = { rutor, t0: t, n, klunkar: b?.fulla ?? fullaKlunkar(pack), vatska: b?.vatska ?? 1, matt: b?.matt, halsa: f.halsa ?? 1, stanna: nere * 24, hem, fs, ork: b?.ork ?? 1, utan, forlust: fl.tim, matForlust: fl.mat };
  const vet = fardVet(s, vl, radNr(vl, f.fran), rutor, n, seddVag(s, vag, pos, ut, byPlats(vl, f.fran), fardDit(vl, f), fs), t)();
  return { n, kvar, varde: fardVarde(vl, f), gang: kvar - nere, vet, har, fart: Math.max(0.05, fardFart(s, vl, f)) / orkFart(f), vo, arb: f.letaArb };
}
// framme: tiden som är kvar i gruvan och sedan vägen hem, med vattnet där och längs den (som sällskapets, frammeBas i resa.ts)
const nereKvar = (f: RadFard, t: number) => f.gruva ? Math.max(0, (f.nere ?? 0) - (t - f.t1) / DAY) : 0;
const vagenHem = (s: State, vl: Varlden, f: RadFard) => { const v = varldMark(s), h = byPlats(vl, f.fran); return v && h ? hemVagen(s, f.vg?.ruta, h.y * v.w + h.x, fardsattAv(f)) ?? [] : []; };
function frammeLetaLage(s: State, vl: Varlden, f: RadFard, t: number, n: number, hem: number): LetaLage {
  const rutor = vagenHem(s, vl, f), pack = f.pack ?? {}, b = f.behov, stay = nereKvar(f, t), fl = vagForlustLangs(s, rutor, n), utan = n ? Math.max(0, n - RESA.talt * Math.floor(pack.talt ?? 0)) / n : 0;
  const vo = { rutor: rutor.slice(0, 1), t0: t, n, klunkar: b?.fulla ?? fullaKlunkar(pack), vatska: b?.vatska ?? 1, matt: b?.matt, halsa: f.halsa ?? 1, stanna: stay * 24, hem: true, fs: fardsattAv(f), ork: b?.ork ?? 1, utan, forlust: fl.tim, matForlust: fl.mat };
  return { n, kvar: stay + hem, varde: fardVarde(vl, f), gang: hem, vet: fardVet(s, vl, radNr(vl, f.fran), rutor, n, rutor, t)(), har: matI(pack), fart: Math.max(0.05, fardFart(s, vl, f)) / orkFart(f), vo, arb: f.letaArb, vb: frammeBas(s, rutor) };
}
function fardLetaVag(s: State, vl: Varlden, f: RadFard, t: number) {
  const a = fardAntal(f, BYHANDLING.barare) > 0 ? fardLetaVal(s, vl, f, t)[0]?.a ?? 0 : 0, fore = f.leta ?? 0;
  f.leta = a || undefined; f.letaNasta = t + RESA.letaOmTim * HOUR;
  if (a > 0 && !fore) { (f.dagbok ??= []).push([t, letaText(a), 'mat']); count(s, 'fard letar längs vägen'); }
}
function fardLeta(s: State, f: RadFard, n: number, t: number, dt: number, framme: boolean) {
  const a = letaNu(f, t);
  if (a <= 0 || !isLight(t) || (framme && !((f.letaHel ?? 0) > t))) return;
  f.letaArb = (f.letaArb ?? 0) + a * dt / HOUR * fardLetaTakt(s, f, n, t);
  const m = Math.floor(f.letaArb + 1e-9);
  if (m < 1) return;
  f.letaArb -= m; f.pack!.bar = (f.pack!.bar ?? 0) + m;
  count(s, 'fard letade fram', m);
}
// färden går tillbaka samma väg när den kommit fram: alla utom de som flyttar
const fardTillbaka = (f: RadFard) => f.gar === 'ut' && !f.flytt;
// dygnen kvar längs vägen i färdens fart (fardFart), och dygnen hem härifrån
function dygnKvar(s: State, vl: Varlden, f: RadFard) {
  const v = varldMark(s), rutor = v && f.vg?.vag ? vagRutor(f.vg.vag as Parameters<typeof vagRutor>[0], v.w) : [];
  if (!v || !rutor.length) return { fram: 0, gatt: 0 };
  const k = kostnader(vl, v, fardsattAv(f)), pos = f.vg!.pos ?? 0, kost = (i: number) => isFinite(k[i]!) ? k[i]! : 1;
  let fram = -(f.vg!.gang ?? 0), gatt = 0;
  for (let i = 1; i < rutor.length; i++) (i <= pos ? (gatt += kost(rutor[i]!)) : (fram += kost(rutor[i]!)));
  const fart = VARLD.gangPerDygn * Math.max(0.05, fardFart(s, vl, f));
  return { fram: Math.max(0, fram) / fart, gatt: gatt / fart };
}
// maten är slut och färden hungrig: ledaren väger MATSLUT med samma poäng som sällskapets ledare (matLage i resa.ts)
export function fardMatLage(s: State, vl: Varlden, f: RadFard, t: number): MatLage {
  const n = Math.max(1, fardAntal(f, BYHANDLING.barare)), e = fardLedEg(vl, f), d = dygnKvar(s, vl, f), ut = f.gar === 'ut';
  const inne = !f.gar, kvar = inne ? nereKvar(f, t) + d.gatt : d.fram + (ut ? d.fram + d.gatt : 0), hem = ut || inne ? d.gatt : d.fram;
  const hk = RESA.hungerKost * (e ? Math.max(0, 1 + RESA.matEmpati * (e.empati - 10) / 10) : 1);
  const r = inne && f.hos !== undefined ? matRad(vl, f.hos) : undefined;
  let djur: MatLage['djur'];
  const art = djurAv(f) ? f.last!.djur! : undefined, x = art && Object.values(DJUR).find(y => 'kott' in y && y.sak === tamArt(art).slaktas) as { kott: string; slakt: Record<string, number> } | undefined;
  if (art && x && (x.slakt[x.kott] ?? 0) > 0) djur = { id: -1, kott: x.kott, m: x.slakt[x.kott]!, varde: tamVarde(art) };
  return { n, kvar: Math.round(kvar * 100) / 100, hem: Math.round(hem * 100) / 100, hk, varde: fardVarde(vl, f), djur, ...r ? { gjort: 1, framme: { stay: 0, dygn: d.gatt, saknas: fardSaknas(s, vl, f), byte: matByte(s, r, fardVaror(s, r, f), fardSaknas(s, vl, f), f.matKopt ?? 0).m, vantan: radVantan(s, vl, r, f.fran, n) } } : {} };
}
export function fardMatslutVal(s: State, vl: Varlden, f: RadFard, t: number) {
  const l = fardMatLage(s, vl, f, t), som = { skede: f.gar === 'ut' ? 'ute' : f.gar ? 'hemat' : 'framme' } as Sallskap;
  const v = varldMark(s), hem = byPlats(vl, f.fran);
  l.ut = matUtfall(s, l, fardLetaLage(s, vl, f, t), f.gar === 'ut' && v && hem ? hemVagen(s, f.vg?.ruta, hem.y * v.w + hem.x, fardsattAv(f)) : undefined);
  return { l, val: MATSLUT_IDS.filter(id => MATSLUT[id]!.kan?.(l, som) ?? true).map(id => ({ id, sc: MATSLUT[id]!.sc(l) })).sort((a, b) => b.sc - a.sc) };
}
export const FARDKROK: { vand?: (s: State, vl: Varlden, f: RadFard, t: number) => void } = {}; // byhandling.ts: färden vänder hem härifrån
function fardMatslut(s: State, vl: Varlden, f: RadFard, t: number) {
  const { l, val } = fardMatslutVal(s, vl, f, t), id = val[0]?.id;
  if (!id) return;
  if (MATSLUT[id]!.vantar) { if (f.vantaMat === undefined) count(s, 'fard stannar för mat'); f.vantaMat = t + RESA.matOmTim * HOUR; }
  else if (f.hos !== undefined && !MATSLUT[id]!.kvar) f.vantaMat = undefined; // de går hem
  if (id === 'leta') f.letaHel = letaHelTill(t);
  else if (id === 'vanda') FARDKROK.vand?.(s, vl, f, t);
  else if (id === 'slakta' && l.djur && f.last) { delete f.last.djur; f.pack![l.djur.kott] = (f.pack![l.djur.kott] ?? 0) + l.djur.m; }
  count(s, `fard matslut ${id}`);
}
// ---------- färden framme i en by utan mat för vägen hem (steg 16.3.558, frammemat.ts) ----------
// Som huvudbyns sällskap (frammeMat i resa.ts): färden byter det den bär mot mat, ber om mat av nöd, och stannar så länge det lönar sig.
// Det den bär är det en färd har med sig hem: silvret, betalningen i varugruppen h, det osålda i g, varugrupperna i byte och varorna i hem
export const fardSaknas = (s: State, vl: Varlden, f: RadFard) => Math.max(0, Math.ceil(fardAntal(f, BYHANDLING.barare) * matPerResenar() * dygnKvar(s, vl, f).gatt - matI(f.pack ?? {}) - 1e-9));
function fardVaror(s: State, r: VarldRad, f: RadFard): Betalvara[] {
  const grupp = (g: VarugruppId | undefined, n: number | undefined, ta: (m: number) => void): Betalvara[] => !g || !n || g === gruppAv(resMatSlag()) ? [] : [{ k: g, har: n, per: enhet(g, r) * radGruppPaslag(s, r, g), hem: enhet(g, r), ta: m => { ta(m); radLaggTill(r, g, m); } }];
  return [...pengarSlag().map(k => packVara(s, r, k, f.silver ?? 0, m => { f.silver! -= m; })), ...grupp(f.h, f.hn, m => { f.hn! -= m; }), ...grupp(f.g, f.osald, m => { f.osald! -= m; }),
    ...Object.entries(f.byte ?? {}).flatMap(([g, n]) => grupp(g as VarugruppId, n, m => { f.byte![g as VarugruppId]! -= m; })),
    ...(f.hem ?? []).filter(w => saljbar(w.k)).map(w => packVara(s, r, w.k, w.n, m => { w.n -= m; }))];
}
// maten bland det färden bär hem är mat för vägen, när den behövs
export function egenLast(s: State, vl: Varlden, f: RadFard) {
  const k = resMatSlag();
  for (const [g, falt] of [[f.h, 'hn'], [f.g, 'osald']] as const) {
    const m = g === gruppAv(k) ? Math.min(Math.floor(f[falt] ?? 0), fardSaknas(s, vl, f)) : 0;
    if (m > 0) { f[falt]! -= m; f.pack![k] = (f.pack![k] ?? 0) + m; }
  }
  const mg = gruppAv(k), m = mg ? Math.min(Math.floor(f.byte?.[mg] ?? 0), fardSaknas(s, vl, f)) : 0;
  if (mg && m > 0) { f.byte![mg]! -= m; f.pack![k] = (f.pack![k] ?? 0) + m; }
}
// en bit av tiden (dt ms) framme: stannar färden kvar? dt 0 när den kommer fram
export function fardStannar(s: State, vl: Varlden, f: RadFard, t: number, dt: number): boolean {
  const r = f.hos === undefined ? undefined : matRad(vl, f.hos), n = fardAntal(f, BYHANDLING.barare);
  const ga = () => { delete f.hos; delete f.vantaMat; delete f.bytNasta; delete f.matKopt; return false; };
  if (!r || !f.pack || n <= 0) return ga();
  egenLast(s, vl, f);
  let saknas = fardSaknas(s, vl, f);
  const far = (m: number, stat: string) => { const k = resMatSlag(); f.pack![k] = (f.pack![k] ?? 0) + m; saknas = Math.max(0, saknas - m); count(s, stat, m); };
  if (saknas > 0 && t >= (f.bytNasta ?? 0)) {
    f.bytNasta = t + RESA.matOmTim * HOUR;
    const e = fardLedEg(vl, f), marg = e ? margAv(e.flit, e.mod) : RESA.margMitt; // med ledarens marginal, som när sällskapet köper
    const { m } = bytaTillMat(s, r, fardVaror(s, r, f), Math.ceil((saknas + matI(f.pack)) * marg - matI(f.pack) - 1e-9), f.matKopt ?? 0);
    if (m > 0) { f.matKopt = (f.matKopt ?? 0) + m; far(m, 'fard köpte mat'); (f.dagbok ??= []).push([t, `Bytte till sig ${antal(m, resMatSlag())} till vägen hem.`, 'handel']); }
  }
  if (saknas > 0 && dt > 0 && isLight(t)) { const m = radGer(s, vl, r, f.fran, n, saknas, dt, () => resRnd(s, fardSom(f))); if (m > 0) far(m, 'fard fick mat'); }
  if (saknas <= 0) return ga();
  if (t < (f.vantaMat ?? 0)) return true;
  const bast = fardMatslutVal(s, vl, f, t).val[0];
  if (!bast || !MATSLUT[bast.id]!.vantar) return ga();
  if (f.vantaMat === undefined) { count(s, 'fard stannar för mat'); (f.dagbok ??= []).push([t, 'Maten räcker inte hem; de stannar och ber om mat.', 'mat']); }
  f.vantaMat = t + RESA.matOmTim * HOUR;
  return true;
}
