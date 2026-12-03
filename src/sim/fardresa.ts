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
import { radNr, VarldRad } from './radtal';
import { fastEgenskaper } from './radperson';
import { fastaI } from './vacktfasta';
import { radDoda } from './rad';
import { gruppAv, radHar, radTaUr, radTar } from './priser';
import { DJUR } from './redskap';
import { viktOf } from './saker';
import { grundvarde } from './varde';
import { arHallbar } from './matlagning';
import { enhet } from './radanfall';
import { SLAKTAD } from './boskap';
import { tamArt } from './tamdjur';
import { behovSteg, sackarFor, vagForlustLangs, vagSkada, vantadOrkFart, FARDVAG, fullaKlunkar, hallerDygn, klunkarPerSack, packaMat, vagHandelser, harNatt, letaFartAv, letaTaktVid, margAv, matPerResenar, MATSLUT, MATSLUT_IDS, RESA, vagDygn, type MatLage, type Sallskap } from './resa';
import { varldMark, Varlden } from './varlden';
import { byPlats, varldPlatsNr } from './landmarken';
import { VARLD } from './varldmark';
import { kostnader, vagRutor } from './vagval';
import { KROPP, count } from './folk';
import { TORST } from './torst';
import { isLight } from './tid';
import { fardSlut, resStat } from './resstat';
import { clamp } from './slump';
import { DAY, HOUR, State } from './typer';
import { tal } from './ord';
import { snoPaMarken } from './vader';
import { varldHandelse } from './varldkronika';

const platsFor = (vl: Varlden, nr: number) => byPlats(vl, nr) ?? varldPlatsNr(vl, nr);
// färdens ledare: den första i färdfolket, och hens egenskaper (1–20)
function ledEg(vl: Varlden, f: RadFard) {
  const r = radNr(vl, f.fran), namn = f.folk?.[0], l = r && namn !== undefined ? fastaI(r, f.t0).find(p => p.namn === namn) : undefined;
  return l?.fp ? fastEgenskaper(l.fp) : undefined;
}
const djurAv = (f: RadFard) => f.last?.djur && !f.last.vagnar ? 1 : 0;
// dygnen dit och hem i gången (vagDygn), hem räknat från när de väntas vända, så att marken som tinat på vägen räknas (steg 15.2.14)
function ditOchHem(s: State, v: { w: number }, a: { x: number; y: number }, b: { x: number; y: number }, dit: number, t0: number, fart: number, nere: number, hem: boolean) {
  if (!hem) return dit;
  const d = vagDygn(s, b.y * v.w + b.x, a.y * v.w + a.x, 'fots', t0 + (dit / Math.max(0.05, fart) + nere) * DAY);
  return dit + (d?.dygn ?? dit);
}
// färden packar ur byns förråd när den ger sig av (byhandling.ts, skicka)
export function packaFard(s: State, vl: Varlden, f: RadFard, fart: number) {
  const r = radNr(vl, f.fran), v = varldMark(s), a = platsFor(vl, f.fran), b = fardDit(vl, f); // gruvfärdens mål är gruvans plats
  if (!r || r.nr === vl.huvud || !v || !a || !b) return;
  const vd = vagDygn(s, a.y * v.w + a.x, b.y * v.w + b.x, 'fots', f.t0);
  if (!vd) return;
  const n = fardAntal(f, BYHANDLING.barare), e = ledEg(vl, f), marg = e ? margAv(e.flit, e.mod) : RESA.margMitt;
  // dygnen dit och hem (de som flyttar går bara dit) och tiden nere i gruvan; den längsta torra sträckan som i packbehov
  // farten är också den väntade orken på vägen, med tälten när byn kan sy dem (vantadOrkFart)
  const kan = (k: string) => r.tek.includes(k), vV = viktOf('vattensack'), vT = viktOf('talt'), hem = !f.flytt;
  const fart0 = fart, utanTak = kan('talt') ? 0 : 1, nere = f.gruva ? f.nere ?? 0 : 0; // farten utan orken: orken räknas i vattenLangsVagen
  const vag = ditOchHem(s, v, a, b, vd.dygn, f.t0, fart, nere, hem);
  fart *= vantadOrkFart(s, f.t0, vag / fart, utanTak);
  const dygn = vag / fart + nere, torr = Math.max(vd.torr, hem && vd.slut > 0 ? 2 * vd.slut + nere * fart : 0) / fart;
  let bar = n * (RESA.hander + (kan('ryggsack') ? RESA.rygg : 0)) - (f.last?.varor ?? []).reduce((x, w) => x + w.n, 0); // handlarens varor tar plats
  // vattensäckarna: så många att resan inte ger någon skada av törst, i klocktid med nätterna (sackarFor i resa.ts), i färdens
  // fart delad med ledarens marginal; void torr: den längsta torra sträckan räknas inte längre för sig
  void torr;
  const fl = vagForlustLangs(s, vd.rutor, n), matPlan = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9);
  const vatten = kan('vattensack') ? sackarFor(s, { rutor: vd.rutor, t0: f.t0, fart: fart0 / marg, n, stanna: nere * 24, hem, mat: matPlan, utan: utanTak, forlust: fl.tim, matForlust: fl.mat }, Math.floor(Math.max(0, bar) / vV + 1e-9)) : 0; bar -= vatten * vV;
  // maten (steg 15.1.95): det som håller av radens mat är torkat kött, resten färskt kött; varje portion ska hålla till dagen den
  // äts (packaMat, steg 15.1.93), och det som saknas av mat som håller är radens behov
  const h = Math.min(Math.floor(r.hallbar ?? 0), Math.floor(r.tal.mat)), farsk = Math.floor(r.tal.mat) - h, vill = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9);
  const pm = packaMat(s, n, Math.max(0, Math.min(vill, Math.floor(Math.max(0, bar)))), k => k === 'torrkott' ? h : k === 'kott' ? farsk : 0, f.t0);
  const mat = (pm.tar.torrkott ?? 0) + (pm.tar.kott ?? 0); bar -= mat;
  if (pm.saknas > 0 && vill <= Math.floor(Math.max(0, bar + mat))) (r.resMat ??= []).push([f.t0, pm.saknas]);
  const talt = kan('talt') && harNatt(f.t0, dygn) ? Math.max(0, Math.min(Math.ceil(n / RESA.talt), Math.floor(Math.max(0, bar) / vT + 1e-9))) : 0;
  // fodret ur byns förråd, i hela saker och högst det hö byn har; räcker det inte går djuren utan foder på vägen (steg 16.1.60)
  const hoG = gruppAv('torrgras'), hoHar = hoG ? Math.floor(radHar(r, hoG) / grundvarde('torrgras') + 1e-9) : 0;
  const foder = djurAv(f) ? Math.min(hoHar, Math.ceil(RESA.foderPerDygn * 2 * vd.utanBete - 1e-9)) : 0;
  radTaUr(r, 'mat', mat); if (pm.tar.torrkott) { r.hallbar = Math.max(0, (r.hallbar ?? 0) - pm.tar.torrkott); if (!r.hallbar) delete r.hallbar; }
  if (foder) radTar(r, 'torrgras', -foder);
  f.pack = { ...pm.tar }; if (vatten) f.pack.vattensack = vatten; if (talt) f.pack.talt = talt; if (foder) f.pack.torrgras = foder;
  f.behov = { matt: 1, vatska: 1, ork: 1, fulla: fullaKlunkar(f.pack), foder: 0 };
  count(s, 'fard packade mat', mat);
  FARDMATT.ut?.(s, vl, f);
}
// mätningen av världens färder (npm run fardrisk, steg 15.2.14): färden ger sig av och färdfolket dör. Sätts bara av mätningen
export const FARDMATT: { risk?: (s: State, o: Parameters<typeof vagSkada>[1], fl: Parameters<typeof vagSkada>[2]) => void; steg?: (s: State, vl: Varlden, f: RadFard, t: number) => void; ut?: (s: State, vl: Varlden, f: RadFard) => void; dor?: (s: State, vl: Varlden, f: RadFard, n: number, orsak: string, t: number) => void } = {};
// ---------- vad en färd väntas kosta i törst och hunger (Alla resor i ett system: som huvudbyns sällskap i letaVal och 15.1.93) ----------
// Byn r väger en färd med n personer till platsen mal: den längsta sträckan utan vatten (dit och, när målet saknar vatten, den
// sista biten tillbaka med tiden nere) räknas med ledarens marginal, mot det vattnet räcker: vätskan när de går och klunkarna
// i säckarna byn kan packa (inga utan tekniken). Timmarna utan vatten kostar resenärerna som i letaVal: efter TORST.tomTim timmar
// törstar de ihjäl, och en död kostar RESA.lamnaKost. Den mat som håller till dagen den äts (packaMat) mot det de äter på
// dygnen dit och hem: dagarna utan mat kostar RESA.hungerKost per resenär och dygn, och svälten ihjäl lika mycket som törsten.
// Svarar med kostnaden i grundvärde och andelen av dem som väntas dö.
export function fardRisk(s: State, vl: Varlden, r: VarldRad, mal: { x: number; y: number }, n: number, o: { nere?: number; hem?: boolean; marg?: number; mat?: false } = {}): { kost: number; dod: number } {
  const v = varldMark(s), a = byPlats(vl, r.nr);
  if (!v || !a || n <= 0) return { kost: 0, dod: 0 };
  const vd = vagDygn(s, a.y * v.w + a.x, mal.y * v.w + mal.x);
  if (!vd) return { kost: 0, dod: 0 };
  // färdfolket är friska vuxna; farten är snön och den väntade orken på vägen, med tälten när byn kan sy dem
  const hem = o.hem ?? true, nere = o.nere ?? 0, marg = o.marg ?? RESA.margMitt, sno = snoPaMarken(s) >= RESA.snoFran ? RESA.snoFart : 1;
  const vag = ditOchHem(s, v, a, mal, vd.dygn, s.now, sno, nere, hem);
  const fart = sno * vantadOrkFart(s, s.now, vag / sno, r.tek.includes('talt') ? 0 : 1);
  // maten: det de äter på dygnen dit och hem, och högst det de bär när säckarna är packade (som packaFard)
  const tak = r.tek.includes('talt') ? 0 : 1, fl = vagForlustLangs(s, vd.rutor, n);
  const dygn = vag / fart + nere, vill = Math.ceil(n * matPerResenar() * dygn * marg - 1e-9);
  const vo0 = { rutor: vd.rutor, t0: s.now, fart: sno / marg, n, stanna: nere * 24, hem, utan: tak, forlust: fl.tim, matForlust: fl.mat };
  const sackar = r.tek.includes('vattensack') ? sackarFor(s, { ...vo0, mat: vill }) : 0;
  const bar = Math.max(0, Math.floor(n * (RESA.hander + (r.tek.includes('ryggsack') ? RESA.rygg : 0)) - sackar * viktOf('vattensack')));
  const h = Math.min(Math.floor(r.hallbar ?? 0), Math.floor(r.tal.mat)), farsk = Math.floor(r.tal.mat) - h;
  const pm = o.mat === false ? undefined : packaMat(s, n, Math.min(vill, bar), k => k === 'torrkott' ? h : k === 'kott' ? farsk : 0);
  const saknas = pm ? vill - Math.min(vill, bar) + pm.saknas : 0, utanMat = saknas / matPerResenar() / n; // dygn utan mat per resenär (mat: false för de som flyttar, som tar sin del av maten med sig)
  // maten de packar ruttnar på vägen när resan tar längre tid än den håller (hallerDygn), som i packningen (steg 15.2.14)
  const matHall = pm && Object.entries(pm.tar).map(([k, m]): [number, number] => [m, hallerDygn(s, k, s.now)]);
  // törsten och svälten: resan i klocktid med nätterna, orken, vägens väntade förluster, säckarna och maten (vattenLangsVagen); skadan
  // av alla torra och hungriga timmar räknas ihop mot läkningen, och den är andelen som väntas dö
  const vo1 = { ...vo0, klunkar: sackar * klunkarPerSack(), matHall }, dod = vagSkada(s, vo1, fl);
  FARDMATT.risk?.(s, vo1, fl);
  return { kost: n * (RESA.lamnaKost * dod + RESA.hungerKost * utanMat), dod };
}
// det som inte gått åt kommer hem (eller med de som flyttar): maten och höet, inte säckarna och tälten
export function packaUr(r: VarldRad | undefined, f: RadFard) {
  if (!r || !f.pack) return;
  for (const [k, n] of Object.entries(f.pack)) if (k !== 'vattensack' && k !== 'talt' && n >= 1) { radTar(r, k, Math.floor(n)); if (arHallbar(k)) r.hallbar = (r.hallbar ?? 0) + Math.floor(n); } // det torkade håller också hemma (steg 15.1.95)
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
  behovSteg(s, f as RadFard & { pack: Record<string, number> }, { n: fardAntal(f, BYHANDLING.barare), ruta: f.vg?.ruta, framme, djur: djurAv(f), matslut: () => fardMatslut(s, vl, f, t) }, t, dt);
  fardLeta(s, f, fardAntal(f, BYHANDLING.barare), t, dt);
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
  const lage = b.matt <= 0 ? 'svalt' : b.vatska <= 0 ? 'torst' : b.matt > KROPP.lakerMat && b.vatska > TORST.laker ? 'laker' : undefined;
  if (lage === 'laker') f.halsa = clamp((f.halsa ?? 1) + h / KROPP.lakerTim, 0, 1);
  else if (lage) f.halsa = (f.halsa ?? 1) - h / (lage === 'svalt' ? KROPP.svaltTim : TORST.tomTim);
  if ((f.halsa ?? 1) > 0) return true;
  // alla dör på vägen, i hela personer
  count(s, lage === 'torst' ? 'fard törstade ihjäl' : 'fard svalt ihjäl', n);
  fardDor(s, vl, f, n, lage!, t);
  return false;
}
// när maten tagit slut letar färden hela dagen, som sällskapet (steg 15.1.90), och den del av dagen den letar går i halv fart
export const fardLetaFart = (f: RadFard, t: number) => letaFartAv((f.letaHel ?? 0) > t ? 1 : 0);
function fardLeta(s: State, f: RadFard, n: number, t: number, dt: number) {
  if (!((f.letaHel ?? 0) > t) || !isLight(t)) return;
  f.letaArb = (f.letaArb ?? 0) + dt / HOUR * letaTaktVid(s, f.vg?.ruta, n, 10, t); // färdfolkets samlare är i mitten
  const m = Math.floor(f.letaArb + 1e-9);
  if (m < 1) return;
  f.letaArb -= m; f.pack!.bar = (f.pack!.bar ?? 0) + m;
  count(s, 'fard letade fram', m);
}
// dygnen kvar längs vägen i färdens fart, och dygnen hem härifrån
function dygnKvar(s: State, vl: Varlden, f: RadFard) {
  const v = varldMark(s), rutor = v && f.vg?.vag ? vagRutor(f.vg.vag as Parameters<typeof vagRutor>[0], v.w) : [];
  if (!v || !rutor.length) return { fram: 0, gatt: 0 };
  const k = kostnader(vl, v, 'fots'), pos = f.vg!.pos ?? 0, kost = (i: number) => isFinite(k[i]!) ? k[i]! : 1;
  let fram = -(f.vg!.gang ?? 0), gatt = 0;
  for (let i = 1; i < rutor.length; i++) (i <= pos ? (gatt += kost(rutor[i]!)) : (fram += kost(rutor[i]!)));
  return { fram: Math.max(0, fram) / VARLD.gangPerDygn, gatt: gatt / VARLD.gangPerDygn };
}
// maten är slut och färden hungrig: ledaren väger MATSLUT med samma poäng som sällskapets ledare (matLage i resa.ts)
export function fardMatLage(s: State, vl: Varlden, f: RadFard, t: number): MatLage {
  const n = Math.max(1, fardAntal(f, BYHANDLING.barare)), e = ledEg(vl, f), d = dygnKvar(s, vl, f), ut = f.gar === 'ut';
  const kvar = d.fram + (ut ? d.fram + d.gatt : 0), hem = ut ? d.gatt : d.fram;
  const hk = RESA.hungerKost * (e ? Math.max(0, 1 + RESA.matEmpati * (e.empati - 10) / 10) : 1);
  const varde = f.n > 0 ? f.n * enhet(f.g) : RESA.seVarde; // det färden bär, i grundvärde
  let djur: MatLage['djur'];
  const art = djurAv(f) ? f.last!.djur! : undefined, x = art && Object.values(DJUR).find(y => 'kott' in y && y.sak === SLAKTAD[art]) as { kott: string; slakt: Record<string, number> } | undefined;
  if (art && x && (x.slakt[x.kott] ?? 0) > 0) djur = { id: -1, kott: x.kott, m: x.slakt[x.kott]!, varde: tamArt(art).varde };
  return { n, kvar: Math.round(kvar * 100) / 100, hem: Math.round(hem * 100) / 100, hk, varde, leta: RESA.dagTim * letaTaktVid(s, f.vg?.ruta, n, 10, t), djur };
}
export function fardMatslutVal(s: State, vl: Varlden, f: RadFard, t: number) {
  const l = fardMatLage(s, vl, f, t), som = { skede: f.gar === 'ut' ? 'ute' : 'hemat' } as Sallskap;
  return { l, val: MATSLUT_IDS.filter(id => MATSLUT[id]!.kan?.(l, som) ?? true).map(id => ({ id, sc: MATSLUT[id]!.sc(l) })).sort((a, b) => b.sc - a.sc) };
}
export const FARDKROK: { vand?: (s: State, vl: Varlden, f: RadFard, t: number) => void } = {}; // byhandling.ts: färden vänder hem härifrån
function fardMatslut(s: State, vl: Varlden, f: RadFard, t: number) {
  const { l, val } = fardMatslutVal(s, vl, f, t), id = val[0]?.id;
  if (!id) return;
  if (id === 'leta') f.letaHel = t + DAY;
  else if (id === 'vanda') FARDKROK.vand?.(s, vl, f, t);
  else if (id === 'slakta' && l.djur && f.last) { delete f.last.djur; f.pack![l.djur.kott] = (f.pack![l.djur.kott] ?? 0) + l.djur.m; }
  count(s, `fard matslut ${id}`);
}
