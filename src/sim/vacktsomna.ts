// ---------- den väckta byn somnar (steg 11.13.12, Flera samhällen: Den väckta byn i tal) ----------
// Medan byn är väckt är byn sanningen: radens egna regler (maten, födda och döda, kunskapen och tron i rad.ts) står still för
// raden (r.vaken) från det att den börjar byggas, medan det världen gör mot byn (anfall, handel, gåvor) fortsätter att ändra raden. När byn somnar läggs det
// byn själv ändrat sedan den byggts (talen i byn nu mot talen när den var byggd, lasRad) till raden, så att båda delarna finns kvar, och
// teknikerna, tron och ledaren likadant (lasVackt, steg 16.3.353): det byn lärt sig, glömt, börjat tro på och den som leder
// skrivs till raden, och det byn inte ändrat rörs inte. Tillgången per varugrupp räknas om ur rikedomen (radVaror). Sist sparas en minnesbild:
// husen med väggarna, de gemensamma stationerna, gravarna, de heliga platserna, lagerplatserna, också de vid stationerna och i husen (steg 16.3.597), med förrådets saker (steg 16.3.482), fälten och hagarna. Vid nästa väckning
// byggs husen och stationerna ur minnesbilden först, på samma platser, och resten av det som fanns ligger kvar (återbygget, steg 11.13.22); resten byggs på nytt ur raden som vanligt (BYGGARE i vackt.ts)
import type { Fn } from './byggnader';
import type { GravStil } from './kvarlevor';
import type { HeligSlag } from './kult';
import { bitsOf, housesOf, Hus, iHusRek, nyBit, type Rek, rekNara, setRek } from './byggnad';
import { alive, byId, count } from './folk';
import { rikedomDelar } from './varde';
import { lasVackt, type RadLast, radNr, RADTAL_IDS, type RadtalId, type RadTro, type VarldRad } from './radtal';
import { nyDodsdag, nyLedareUrBy } from './radperson';
import { gastHos } from './klaner';
import { clamp, r3 } from './slump';
import { radMatVarde, minnsSlag, radRikedomUr, radVaror } from './priser';
import { type Ting, tingOf } from './agande';
import { State, useMap } from './typer';
import { faltOf, faltRutor, sammanfatta, type Falt, type Ruta } from './odling';
import { hagarOf, nyHage } from './hage';
import { changed, fastZon, isStored, stacksOf, type Zone } from './lager';
import { stationerOf } from './stationer';
import { groundOf } from './mark';
import { fastaI, nyaFasta } from './vacktfasta';

// en gemensam station som står färdig (steg 16.3.453): platsen och vridningen, om den står inne, delarnas platser och kvaliteten
export interface MinnesStation { k: string; x: number; y: number; rot?: 1; inne?: 1; delar?: { x: number; y: number; rot?: 1 }[]; q?: number }
// en hög i förrådet (steg 16.3.482): slaget, hur många, skicket och rutan. Tingen har ingen ruta: alla av ett slag står i en rad, med
// skicket i snitt, men en behållare med något i har en egen rad med vätskan
export type MinnesSak = [k: string, n: number, c: number, mer?: { x: number; y: number } | { inne: NonNullable<Ting['inne']> }];
// en lagerplats som hör till en station eller ett hus (fastZon, steg 16.3.597): stationens slag och ruta, eller husets funktion och mått, och
// platsen som den var. agd = den hör till den som äger huset (familjens förrådsrum)
export type MinnesRuta = Omit<Zone, 'hus' | 'stn' | 'ag' | 'tom' | 'helTom' | 'sortTom'> & { vid: { k: string; x: number; y: number } | { fn?: string; x: number; y: number; w: number; h: number }; agd?: 1 };
export interface VacktMinne {
  t: number;
  hus: { fn?: string; namn: string; x: number; y: number; w: number; h: number; rek?: Rek[]; rumFn?: Record<string, string>; vaggar: [number, number, string, string?][] }[]; // väggarna: x, y, material och dörren
  stationer?: MinnesStation[]; // saknas i ett minne från före steg 16.3.453: då ställs alla ut som nya
  gravar: { x: number; y: number; t: number; namn: string; stil: GravStil }[];
  heliga: { x: number; y: number; k: HeligSlag; t: number; om: string }[];
  lager?: { x: number; y: number; w: number; h: number; namn?: string; slag?: 'mat' | 'bransle' | 'material' | 'redskap' | 'utlager'; prio?: number }[]; // lagerplatserna ute (steg 11.13.22)
  rutor?: MinnesRuta[]; // lagerplatserna vid stationerna och i husen (steg 16.3.597); saknas i ett äldre minne: då räknas alla ut på nytt
  atgang?: State['actForbruk']; // det arbetet vid stationerna tagit ur förrådet, som avgör vad deras lagerplatser tar emot och om de finns kvar (stationAnv, steg 16.3.597)
  saker?: MinnesSak[]; // förrådets saker (steg 16.3.482); saknas i ett äldre minne: då dras allt ur radens tal
  // radens tal när byn somnade och dess tillgång per varugrupp och i husen, utan det världen gjort mot byn medan den var väckt (plundring, handel och
  // gåvor), som sakerna: skillnaden mot dem vid nästa väckning är det världen tagit och gett, och det byn använt och skaffat sedan dess
  tal?: VarldRad['tal']; varor?: Partial<Record<string, number>>; husV?: number;
  egnaHus?: number; // vad byns egna hus var värda när den somnade, med slitaget (steg 16.3.455)
  over?: number; // så mycket mer än raden byn själv var värd när den somnade (vakten i vackt.ts)
  falt?: { x: number; y: number; w: number; dir: number; n: number; agare?: string }[]; // fälten med ägarens namn, utan gröda (ett minne från före steg 16.3.453 saknar namnet)
  hagar?: { x: number; y: number; w: number; h: number }[];
  eld?: { x: number; y: number }; // elden, om den flyttats från där kartan lade den
}
// förrådets saker: varje hög i förrådet där den ligger, och de färdiga tingen, varje slag för sig, behållarna med det som står i dem.
// Det gästerna äger är inte byns, och fängelsets kruka (fhus) hör till fången: den minns som en tom kruka
function minnesSaker(b: State): MinnesSak[] {
  const gast = b.people.filter(p => p.gast).map(p => p.id), ut: MinnesSak[] = [], fyllda: MinnesSak[] = [], ting = new Map<string, { n: number; c: number }>();
  const skick = (c: number) => clamp(r3(c), 0.001, 1);
  for (const a of stacksOf(b)) {
    const n = Math.floor(a.n - gast.reduce((v, id) => v + (a.ag?.[id] ?? 0), 0) + 1e-6);
    if (n > 0 && minnsSlag(a.k) && isStored(b, a.x, a.y)) ut.push([a.k, n, skick(a.c), { x: a.x, y: a.y }]);
  }
  for (const t of tingOf(b)) if (minnsSlag(t.k) && !t.halv && t.ler === undefined && !gast.includes(t.agare)) {
    if (t.inne && t.inne.n > 0 && t.fhus === undefined) { fyllda.push([t.k, 1, skick(t.c), { inne: { ...t.inne } }]); continue; }
    const q = ting.get(t.k) ?? { n: 0, c: 0 }; q.n++; q.c += t.c; ting.set(t.k, q);
  }
  for (const [k, q] of ting) ut.push([k, q.n, skick(q.c / q.n)]);
  return [...ut, ...fyllda];
}
// lagerplatserna vid stationerna och i husen, med det de hör till
function minnesRutor(b: State): MinnesRuta[] {
  return (b.lagren ?? []).flatMap(({ hus, stn, ag, tom: _t, helTom: _h, sortTom: _s, ...z }): MinnesRuta[] => {
    const t = stationerOf(b).find(q => q.id === stn), h = housesOf(b).find(q => q.id === hus);
    const vid = t ? { k: t.k, x: t.x, y: t.y } : h && { ...(h.fn ? { fn: h.fn } : {}), x: h.x, y: h.y, w: h.w, h: h.h };
    return vid ? [{ ...z, vid, ...(ag !== undefined ? { agd: 1 as const } : {}) }] : [];
  });
}
// minnesbilden ur byn: de färdiga husen (en utbyggnad som inte är klar är inget färdigt hus: bara husets egna väggar minns), gravarna och de heliga platserna som inte vanhelgats
export function minnesbild(b: State, stationer: MinnesStation[]): VacktMinne {
  const delar = bitsOf(b);
  return {
    t: b.now,
    hus: housesOf(b).filter(h => h.klar !== undefined && h.flyttas === undefined).map(h => ({
      ...(h.fn ? { fn: h.fn } : {}), namn: h.namn, x: h.x, y: h.y, w: h.w, h: h.h, rek: h.rek.map(r => ({ ...r })), ...(h.rumFn ? { rumFn: { ...h.rumFn } } : {}),
      vaggar: delar.filter(q => q.hus === h.id && iHusRek(h, q.x, q.y)).map(q => (q.dorr ? [q.x, q.y, q.m, q.dorr] : [q.x, q.y, q.m]) as [number, number, string, string?]),
    })),
    stationer,
    gravar: (b.gravar ?? []).map(g => ({ x: g.x, y: g.y, t: g.t, namn: g.namn, stil: g.stil })),
    heliga: (b.heliga ?? []).filter(q => !q.skandad).map(q => ({ x: q.x, y: q.y, k: q.k, t: q.t, om: q.om })),
    lager: (b.lagren ?? []).filter(z => !fastZon(z)).map(z => ({ x: z.x, y: z.y, w: z.w, h: z.h, ...(z.namn ? { namn: z.namn } : {}), ...(z.slag ? { slag: z.slag } : {}), ...(z.prio !== undefined ? { prio: z.prio } : {}) })),
    rutor: minnesRutor(b), ...(b.actForbruk ? { atgang: structuredClone(b.actForbruk) } : {}),
    saker: minnesSaker(b),
    falt: faltOf(b).map(f => { const p = byId(b, f.agare); return { x: f.x, y: f.y, w: f.w, dir: f.dir, n: f.n, ...(p ? { agare: p.name } : {}) }; }),
    hagar: hagarOf(b).map(h => ({ x: h.x, y: h.y, w: h.w, h: h.h })),
    ...(b.fire.at ? { eld: { ...b.fire.at } } : {}),
  };
}
// trorna i en rad eller en läst by, den största först
const trorI = (t?: RadTro) => { const m = new Map<string, { andel: number; krig: number }>(); for (let q = t; q; q = q.annan) m.set(q.namn, { andel: q.andel, krig: q.krig }); return m; };
// tron: för varje tro läggs skillnaden i andelen troende och läggningen till radens, en ny tro kommer med det den har i byn, och
// en som ingen längre har försvinner. Raden rymmer de två största
function skrivTro(r: VarldRad, fore: RadTro | undefined, nu: RadTro | undefined) {
  if (JSON.stringify(fore) === JSON.stringify(nu)) return;
  const f = trorI(fore), n = trorI(nu), rad = trorI(r.tro);
  for (const k of f.keys()) if (!n.has(k)) rad.delete(k);
  for (const [k, v] of n) {
    const a = f.get(k), q = a && rad.get(k);
    rad.set(k, a && q ? { andel: clamp(q.andel + v.andel - a.andel, 0, 100), krig: clamp(q.krig + v.krig - a.krig, 0, 100) } : v);
  }
  const [forsta, andra] = [...rad].filter(([, v]) => v.andel > 0).sort((a, b) => b[1].andel - a[1].andel).map(([namn, v]): RadTro => ({ namn, ...v }));
  if (forsta) r.tro = andra ? { ...forsta, annan: andra } : forsta; else delete r.tro;
  if (forsta && r.syn) r.syn.krigisk = forsta.krig; // som i radTro (rad.ts)
}
// ledaren: har byn bytt ledare blir den nya radens
function skrivLedare(s: State, b: State, vl: NonNullable<State['varld']>, r: VarldRad, fore: RadLast, nu: RadLast) {
  const p = nu.ledare === fore.ledare ? undefined : b.people.find(q => q.id === nu.ledare);
  if (!p) return;
  const lever = (namn: string, kon: 'm' | 'k') => b.people.some(q => alive(q) && q.fastRoll !== undefined && q.name === namn && q.sex === kon)
    || fastaI(r, b.now).some(q => q.namn === namn && q.kon === kon) // (den som inte byggdes in i byn; de döda är redan borta, nyaFasta)
    || !!r.syn && gastHos(s, r.syn, { namn, sex: kon }); // (eller är gäst i huvudbyn)
  nyLedareUrBy(vl, r, p, b.now, clamp(b.styre?.sedan ?? b.now, b.vackFran ?? b.now, b.now), l => lever(l.namn, l.kon));
}
// de gemensamma stationerna som står i byn (staende i vackt.ts, som sätter kroken)
export const stationsKrok: { staende: (b: State) => MinnesStation[] } = { staende: () => [] };
// byn somnar: det byn ändrat läggs till raden, och minnesbilden sparas
export function somna(s: State, b: State) {
  const vl = s.varld, r = vl && b.vackt !== undefined ? radNr(vl, b.vackt) : undefined;
  if (!r) return;
  // en by som inte byggts färdigt har inte ändrat något: raden lever vidare efter sina regler, med samma ledare (steg 16.3.434)
  if (b.vackI !== undefined) { delete r.vaken; nyDodsdag(vl!, r, s.now); return; }
  useMap(b);
  const nu = lasVackt(b), fore = b.vackFore, varor = radVaror(r), rad = fore?.rad ?? { tal: { ...r.tal }, varor: { ...varor } }; // (en by som väcktes före steg 16.3.482 vet inte vad världen gjort)
  // det byn själv ändrat, lagt till radens tal
  const med = (tal: VarldRad['tal'], k: RadtalId) => Math.max(0, Math.round((tal[k] ?? 0) + nu[k] - (fore?.[k] ?? nu[k])));
  const egna = Object.fromEntries(RADTAL_IDS.map(k => [k, med(rad.tal, k)])) as VarldRad['tal'];
  for (const k of RADTAL_IDS) r.tal[k] = med(r.tal, k);
  const kan = new Set(nu.tek), glomda = new Set(fore?.tek?.filter(id => !kan.has(id)));
  const nya = [...kan].sort().filter(id => !r.tek.includes(id));
  if (nya.length || r.tek.some(id => glomda.has(id))) r.tek = [...r.tek.filter(id => !glomda.has(id)), ...nya]; // en ny array, som radKunskap (rad.ts): utrustningen minns per array (utrMinne i radanfall.ts, steg 16.1.58)
  delete r.varor; delete r.hus; // tillgången räknas om ur det som är kvar av rikedomen utöver maten (radVaror i priser.ts)
  r.tal.rikedom = radRikedomUr({ ...r }); egna.rikedom = Math.max(egna.rikedom, radMatVarde(r, egna.mat)); // en by är aldrig värd mindre än sin mat (steg 16.3.455)
  nyaFasta(s, b, r); // de fasta som dött eller flyttat är borta (steg 16.3.354), och de besökarna mött blir fasta (steg 11.13.14)
  if (fore?.tek) { skrivTro(r, fore.tro, nu.tro); skrivLedare(s, b, s.varld!, r, fore, nu); }
  nyDodsdag(vl!, r, b.now); // ledaren som lever fast dödsdagen kom medan byn var väckt (steg 16.3.355)
  r.minne = minnesbild(b, stationsKrok.staende(b));
  r.minne.tal = egna;
  r.minne.varor = Object.fromEntries(Object.entries(radVaror({ ...r })).map(([g, n]) => [g, n! - ((varor[g] ?? 0) - (rad.varor[g] ?? 0))])); // (en kopia av raden: dess egen tillgång räknas när någon frågar)
  r.minne.husV = egna.rikedom - radMatVarde(r, egna.mat) - Object.values(r.minne.varor!).reduce<number>((a, n) => a + n!, 0);
  if (fore?.rikedom !== undefined) r.minne.over = nu.rikedom - egna.rikedom;
  r.minne.egnaHus = Math.round(rikedomDelar(b).hus);
  r.t = b.now;
  delete r.vaken;
  useMap(s);
  count(s, 'vackt_somnade');
}
// minnesbilden byggs: husen på sina platser med sina väggar, färdiga (byggFardigt), sedan stationerna (stallMinnets i vackt.ts), och gravarna och de heliga platserna.
// Ett hus där något redan står byggs inte
export function byggMinne(b: State, m: VacktMinne | undefined, fardigt: (b: State, h: Hus) => void, stall: (b: State, l: MinnesStation[]) => void) {
  if (!m) return;
  if (m.eld) b.fire.at = { ...m.eld }; // elden står där den stod förra gången, före husen som byggs runt den
  for (const q of m.hus) {
    const rek = q.rek ?? [{ x: q.x, y: q.y, w: q.w, h: q.h }]; // (ett minne från före steg 16.3.4 är en rektangel)
    if (housesOf(b).some(h => rek.some(r => rekNara(h, r.x, r.y, r.w, r.h, 0)))) continue;
    b.nextBit ??= 1;
    const h: Hus = { id: b.nextBit++, namn: q.namn, rek: [], x: q.x, y: q.y, w: q.w, h: q.h, ...(q.fn ? { fn: q.fn as Fn } : {}), ...(q.rumFn ? { rumFn: { ...q.rumFn } } : {}) };
    setRek(h, rek); housesOf(b).push(h);
    for (const [x, y, mt, dorr] of q.vaggar) nyBit(b, x, y, mt, h.id, dorr ? { dorr } : undefined);
    fardigt(b, h);
  }
  stall(b, m.stationer ?? []);
  for (const g of m.gravar) (b.gravar ??= []).push({ ...g, vem: 0 }); // (ingen i byn: vem 0 är ingen person)
  for (const q of m.heliga) (b.heliga ??= []).push({ ...q, tro: -1 }); // trons plats får sin tro när tron byggs (steg 11.13.19)
  // återbygget (steg 11.13.22): lagerplatserna, fälten och hagarna där de låg. Fälten står utan ägare (agare 0) och utan gröda, så
  // att byggaren för fälten ger dem till hushållen (vacktfalt.ts) innan den lägger nya, och hagen får staketet runt om
  if (m.lager?.length) { const inne = (b.lagren ?? []).filter(fastZon); b.lagren = [...m.lager.map(z => ({ ...z })), ...inne]; changed(b); }
  const g = groundOf(b);
  for (const q of m.falt ?? []) {
    const f: Falt = { id: b.nextFalt = (b.nextFalt ?? 0) + 1, ...q, agare: 0, steg: 'bereda', klara: 0, kvar: 0, rord: b.now, r: Array.from({ length: q.n }, (): Ruta => ({ st: 'sa' })) };
    (b.falt ??= []).push(f);
    for (const i of faltRutor(f)) { g.trees[i] = 0; g.cover[i] = 0; }
    sammanfatta(f);
  }
  for (const q of m.hagar ?? []) nyHage(b, q);
  b.byggV = (b.byggV ?? 0) + 1;
}
