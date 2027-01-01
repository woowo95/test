// ---------- den väckta byn (fas 11.13, Flera samhällen: Den väckta byn i tal) ----------
// En by i världen som huvudbyns sällskap besöker väcks: byn byggs direkt ur radens tal av registret BYGGARE, där varje rad lägger
// en del av byn på plats, i registrets ordning. Allt dras ur byns frö och radens tal som de är när väckningen börjar, så att
// samma rad alltid ger samma by. Den väckta byn går sedan i samma slag som huvudbyn (s.vackta, steg 11.13.1)
//
// Ur den långa kodkartan (steg 16.1.47):
// Det körs på två sätt med samma rader: `vackBy` kör alla rader på en gång, och `borjaVacka` sprider dem över resan
// (köhändelsen `vackSteg`), så att byn är byggd när sällskapet kommer fram. Minnesbilden (vacktsomna.ts) är en rad i
// registret. Byggarna står i filerna nedan.
import { balans } from './balans';
import { ALDER, ageOf, alive, byId, familjOf, living, newPerson, startSkills } from './folk';
import { BYGGNADER, type Byggnad, egenSovplats, Fn, HUS, arHem, lagerVidStation, stationensHyllor, verkstadPlats, FN } from './byggnader';
import { delarIRum, horn, fyllPlatser, kanTek, STATIONER, StationDef, StationSlag, stationSite, delarAv, stationerOf, stationRutor, storlek, allmanInne, isKlar, type Station, stationAt, stationRyms } from './stationer';
import { nyKvalitet } from './kvalitet';
import { nyEld } from './brasor';
import { grundvarde, rikedomDelar, tingVarde } from './varde';
import { radMatVarde, minnsSlag, radMaten, radSaker, radVaror, sakerIGrupp, sakGrupp, VACKSAK, VARUGRUPP_IDS, VarugruppId } from './priser';
import { isFood, isTool, SAKER } from './saker';
import { isStored, laggIn, lagerNy, lagerStorre, overflow, stacksOf, zoneAt, zonesOf, type Zone } from './lager';
import { newTing, tingOf } from './agande';
import { planeraHus, platsRunt } from './byggplan';
import { bitsOf, housesOf, Hus, husRutor, iHusRek, roofed, roomAt, touch } from './byggnad';
import { bedFor, bitFardig, workOn } from './bygg';
import { groundOf, utanBuskar } from './mark';
import { tabortBuske } from './buskar';
import { kronaOver } from './skog';
import { changed, iForradet, laggPa, put } from './lager';
import { ACTS } from './handlingar';
import { TEK } from './teknik';
import { clamp, nyFoljd } from './slump';
import { byPlats } from './landmarken';
import { lasRad, lasVackt, radNr, type RadtalId, VarldRad } from './radtal';
import { startSmak } from './rykten';
import { byggSkog } from './vacktskog';
import { newSeder, sederTarget } from './seder';
import { rnd } from './slump';
import { BYN } from './egendom';
import { stepDelning } from './delning';
import { DAY, HOUR, inMap, Person, State, useMap, W } from './typer';
import { byggLiven } from './vacktliv';
import { byggRelationer } from './vacktrel';
import { byggTro } from './vacktro';
import { byggFalt, VACKTDJUR } from './vacktfalt';
import { byggKronika } from './vacktkronika';
import { count } from './folk';
import { KOHANDELSER, laggIKo, PERIODRADER } from './varldslag';
import { lever, RAD } from './rad';
import { sallskapNu, vackKrok } from './resa';
import { pair } from './varld';
import { tomKarta } from './vacktplats';
import { KARTA } from './kartflytt';
import { byggMinne, type VacktMinne, type MinnesSak, type MinnesStation, somna, stationsKrok } from './vacktsomna';
import { byggFasta } from './vacktfasta';
import { gastSakerhet, larOrt, O_BESOKT, O_KANT, radensPlatser, radKanner } from './ort';
import { varldPlatsNr } from './landmarken';

export const VACKT = balans('vackt', {
  inkorning: 6, // timmar i verkligheten som byn går i simuleringen före ankomsten (ett kvarts år i spelet), steg 11.13.8
  parFran: 19, parTill: 52, // de vuxnas åldrar i ett hushåll (år i spelet)
  mannenFran: -3, mannenTill: 6, // så mycket äldre än kvinnan mannen är (år i spelet)
  barnMax: 4, // så många barn som mest i ett hushåll
  modersAlder: 17, // modern är minst så mycket äldre än barnet
  ensam: 0.15, // chansen att ett hushåll är en ensam äldre
  aldreFran: 50, aldreTill: 72, // den ensammas ålder
  kunskap: 0.7, // chansen att en vuxen kan en teknik på nivå 1; varje nivå högre gånger detta igen (steg 11.13.4)
  lar: 6, larVuxen: 20, // åldern då man börjar kunna tekniker och då man kan dem som en vuxen
  skickAr: 0.25, skickBas: 0.4, // färdigheten i teknikens arbete: år över ALDER.skickFran gånger skickAr, gånger skickBas + slumpen
  stationer: 0.4, // stationerna och möblerna kostar högst så stor del av radens hus och varor, i grundvärdet av materialet (steg 11.13.6)
  matBillig: 20, // räcker inte rikedomen till maten väger en sort som minst exp(-20 gånger det den kostar över den billigaste) (steg 16.3.273), och kostar maten för lite som mest exp(20 gånger det)
  husSlitna: 0.2, // räcker radens rikedom inte till husen är de slitna, men aldrig i sämre skick än så här (steg 16.3.455)
  verkstad: 6, // så många gånger prövar byn en verkstad eller en utbyggnad åt en station som inte får plats (steg 16.3.453)
  ort: 0.6, // chansen att en vuxen minns en plats byn känner (steg 11.13.15) ...
  ortBesokt: 0.3, // ... och att den som minns en plats byn besökt själv varit där; annars känner hen den
  vakenMax: 3, // så många dygn (år i spelet) får en by vara väckt; sedan somnar den, med besökarna kvar som när de gick in (steg 11.13.24)
});

// en byggare lägger en del av byn på plats: b = den väckta byn, s = huvudbyn, r = raden
export interface Byggare { namn: string; bygg: (b: State, s: State, r: VarldRad) => void }
export const BYGGARE: Byggare[] = [
  { namn: 'de fasta', bygg: (b, s, r) => byggFasta(s, b, r) }, // de huvudbyn känner och radens fasta personer först (steg 11.13.13)
  { namn: 'folket', bygg: (b, _s, r) => byggFolk(b, r) }, // radens antal, med åldrar, kön och släkt
  { namn: 'kunskapen', bygg: (b, _s, r) => byggKunskap(b, r) }, // radens tekniker spridda på folket (steg 11.13.4)
  { namn: 'platserna', bygg: (b, _s, r) => byggPlatser(b, r) }, // det byn vet om platserna i världen, spritt på de vuxna (steg 11.13.15)
  { namn: 'relationerna', bygg: (b, _s, r) => byggRelationer(b, r) }, // vänner, ovänner och par som i en by i samma ålder (steg 11.13.18), före husen så att hemmen byggs för paren
  { namn: 'minnet', bygg: (b, _s, r) => byggMinne(b, r.minne, byggFardigt, stallMinnets) }, // husen, stationerna, gravarna och de heliga platserna från förra besöket (steg 11.13.12)
  { namn: 'husen', bygg: (b, _s, r) => byggHus(b, r) }, // de gemensamma husen, stationerna och möblerna (steg 11.13.6)
  { namn: 'hemmen', bygg: (b, _s, r) => { byggHem(b); inredHem(b, r); fyllPlatser(b); sovsalar(b); } }, // ett hem per hushåll runt det som redan står (steg 11.13.5), stationerna som hör hemma i dem och sovplatserna de tog (steg 16.3.453)
  { namn: 'fälten', bygg: (b, _s, r) => { byggFalt(b, r); byggGemensamma(b, 'fälten'); } }, // fälten och djuren efter teknikerna, före förråden så att de räknas i rikedomen (steg 11.13.20)
  { namn: 'förråden', bygg: (b, _s, r) => byggForrad(b, r) }, // radens mat och rikedom i hela saker, hos ägare (steg 11.13.7)
  { namn: 'skogen', bygg: (b, _s, r) => byggSkog(b, r) }, // den röjda skogen, stubbarna och stigarna efter byns ålder och folk (steg 11.13.21)
  { namn: 'tron', bygg: (b, _s, r) => { byggTro(b, r); byggGemensamma(b, 'tron'); } }, // radens tro och ledare (steg 11.13.19)
  { namn: 'liven', bygg: (b, _s, r) => byggLiven(b, r) }, // ett liv bakåt för var och en, med den riktiga släkten och de dödas gravar (steg 11.13.16)
  { namn: 'krönikan', bygg: (b, _s, r) => byggKronika(b, r) }, // byns krönika bakåt ur världens krönika och folkets liv (steg 11.13.17)
];

// byns frö: ur huvudbyns frö och radens nummer, så att samma rad alltid får samma karta
export const vacktFro = (s: State, nr: number) => ((s.seed * 7919 + nr * 104729) % 2147483646) + 1;

// någon i byn kan timmerväggen: annars finns inga hus, som i en by som inte kommit så långt
const kanTimra = (b: State) => b.people.some(p => (p.tek?.timmervagg ?? 0) >= 1);
// de som inte har en sovplats under tak
const utanHem = (b: State) => living(b).filter(p => !bedFor(b, p));
// den tomma byn: marken ur byns frö och världsrutans marksort
export function vacktGrund(s: State, r: VarldRad, now = s.now): State {
  const b = tomKarta(s, s.varld && byPlats(s.varld, r.nr), vacktFro(s, r.nr), r.grundad, now, { W: KARTA.bredd, H: KARTA.hojd }, { vackt: r.nr });
  b.seder = newSeder();
  return b;
}
// väck raden nr: byn byggs med alla rader i BYGGARE
export function vackBy(s: State, nr: number): State | undefined {
  const r = s.varld && radNr(s.varld, nr);
  if (!r) return undefined;
  const b = vacktGrund(s, r);
  b.vackRad = JSON.parse(JSON.stringify(r));
  for (const g of BYGGARE) { useMap(b); g.bygg(b, s, r); }
  vackKlar(s, b);
  return b;
}
// ---------- vakten för den väckta byn (steg 16.3.273) ----------
// När byn är byggd jämförs den med raden den byggdes ur: invånarna är radens antal, rikedomen och maten ligger nära raden, alla
// har ett hem om byn kan bygga hus, och alla resurser är hela. Vakten rättar inget: det som larmar rättas i byggarna. Den ligger
// här bredvid byggarna, som radVakt i rad.ts och lagerVakt i lager.ts (vakt.ts är byns nattvakt). Varje rad i registret ger
// larmets text, eller inget. b är vald med useMap, r = raden som den var när byn byggdes, tal = byns tal nu
export const VACKTVAKT = balans('vacktvakt', {
  rikedom: 0.15, // rikedomen får skilja sig från radens med högst så stor del av den
  mat: 0.1, // maten får vara så stor del mindre än radens, aldrig mer
});
// maten en by minns (steg 16.3.482): portionerna och vad de var värda
function minnetsMat(minne: VacktMinne) {
  let n = 0, varde = 0;
  for (const [k, m, c] of minne.saker ?? []) if (isFood(k)) { n += m; varde += m * c * grundvarde(k); }
  return { n, varde };
}
// det en by som minns sina saker ska vara värd (steg 16.3.482). Radens rikedom räknar maten som byns (steg 16.3.455) men inte silvret, som
// raden har i ett eget tal. Därför: raden, det byn var värd utöver den förra gången, och värdet av det silver som kommit eller försvunnit
// sedan dess. Medan byn sover går radens hus och varor mot sitt mål (radRikedom), och skillnaden mellan byn och raden krymper lika fort
const minnsVard = (r: VarldRad) => { const { skillnad, krympt } = minnsUtover(r); return r.tal.rikedom + skillnad - krympt; };
// skillnaden mellan byn och raden, och så mycket av den som krympt bort medan byn sov
function minnsUtover(r: VarldRad) {
  const m = r.minne;
  if (!m?.saker || !m.tal) return { skillnad: 0, krympt: 0 };
  const skillnad = (m.over ?? 0) + (Math.floor(r.tal.silver) - Math.floor(m.tal.silver)) * grundvarde('silver');
  return { skillnad, krympt: skillnad * (1 - (1 - RAD.rikDygn) ** (Math.max(0, r.t - m.t) / DAY)) };
}
const delad = (v: number | undefined) => v !== undefined && !Number.isInteger(v);
export const VACKTVAKTER: { typ: string; fel: (b: State, r: VarldRad, tal: Record<RadtalId, number>) => string | undefined }[] = [
  { typ: 'invånarna', fel: (_b, r, tal) => tal.folk !== Math.max(1, Math.round(r.tal.folk)) ? `${tal.folk} invånare, raden har ${r.tal.folk}` : undefined },
  // var byn värd mer än raden redan när den somnade förra gången får den vara det igen, och inget mer, och silver som kommit eller
  // försvunnit sedan dess räknas med (minnsVard, steg 16.3.482). Marginalen är alltid av raden
  { typ: 'rikedomen', fel: (_b, r, tal) => {
    const rad = r.tal.rikedom, minns = minnsVard(r), mal = Math.min(rad, minns), kvar = Math.max(rad, minns);
    return Math.max(mal - tal.rikedom, tal.rikedom - kvar) > rad * VACKTVAKT.rikedom ? `rikedom ${tal.rikedom}, raden har ${rad}${minns !== rad ? `, och efter det byn minns ska den vara värd ${Math.round(minns)}` : ''}` : undefined;
  } },
  { typ: 'maten', fel: (_b, r, tal) => tal.mat > r.tal.mat || tal.mat < Math.floor(r.tal.mat * (1 - VACKTVAKT.mat)) ? `${tal.mat} portioner, raden har ${r.tal.mat}` : undefined },
  { typ: 'hemmen', fel: b => { const utan = kanTimra(b) ? utanHem(b) : []; return utan.length ? `${utan.length} av ${b.people.length} utan hem: ${utan.map(p => p.name).join(', ')}` : undefined; } },
  { typ: 'hela resurser', fel: b => { const a = stacksOf(b).find(q => delad(q.n) || delad(q.dold) || Object.values(q.ag ?? {}).some(delad)); return a && `${a.k} ${a.n}, ägarna ${JSON.stringify(a.ag ?? {})}`; } },
];
export const vacktVakt = (b: State, r: VarldRad, tal: Record<RadtalId, number> = lasRad(b)): [string, string][] =>
  VACKTVAKTER.flatMap(v => { const f = v.fel(b, r, tal); return f ? [[`den väckta byn: ${v.typ}`, `${r.namn} (${r.nr}) ${f}`] as [string, string]] : []; });
// den som lyssnar på larmen: testernas vakter (kor.ts och scenario.ts), och webbläsarens konsol i spelet (main.ts och arbetare.ts).
// Byns statistik räknar dem också (vackt_larm), så att de syns i en sparad by (npm run by)
export const vacktLarm: { lyss?: (typ: string, text: string) => void } = {};
// byn är byggd: sederna och delningen räknas, och byn går i slagen
function vackKlar(s: State, b: State) {
  useMap(b);
  utanBuskar(b); // byn har stått länge (steg 16.3.202)
  b.seder.v = sederTarget(b);
  stepDelning(b);
  b.vackFran = b.now; // (steg 11.13.24)
  const tal = lasVackt(b);
  for (const [typ, text] of vacktVakt(b, b.vackRad!, tal)) { count(s, 'vackt_larm'); vacktLarm.lyss?.(typ, text); }
  // det byn ändrar från och med nu läggs till raden när den somnar (steg 11.13.12), och det världen ändrar i raden från och med att byn började byggas till byns förråd nästa gång (steg 16.3.482)
  b.vackFore = { ...tal, rad: { tal: b.vackRad!.tal, varor: radVaror(b.vackRad!) } };
  delete b.vackI; delete b.vackRad; // radens tal behövdes bara medan byn byggdes
  useMap(s);
}

// raden står still för sina regler från det att byn byggs ur den tills den somnar (steg 11.13.12 och 16.3.434): bara en av dem ändras
function vaknar(r: VarldRad) { r.vaken = 1; }
// ---------- väckningen i skeden (steg 11.13.8) ----------
// När ett sällskap ger sig av mot en by i världen börjar byn väckas: radens tal fryses (en kopia i byn), raden räknas som väckt (vaknar), och varje rad i BYGGARE
// räknas vid en känd tid under resan, jämnt fördelade från avfärden till starten. Starten är den väntade ankomsten (vägens dygn,
// vagDygn) minus inkörningen (VACKT.inkorning), eller avfärden om resan är kortare. Sedan går byn i slagen med huvudbyn, så att
// den har levt en stund när sällskapet kommer. Tiderna ligger i världens kö, så levande läge och ikappräkning ger samma by
export function borjaVacka(s: State, nr: number, t0: number, dygn: number) {
  const vl = s.varld, r = vl && radNr(vl, nr);
  if (!vl || !r || r.nr === vl.huvud || r.sort !== 'by' || !lever(vl, r) || r.tal.folk < 1 || s.vackta?.some(b => b.vackt === nr)) return undefined;
  const start = Math.max(t0, t0 + dygn * DAY - VACKT.inkorning * HOUR);
  const b = vacktGrund(s, r, start);
  vaknar(r);
  b.vackI = 0; b.vackRad = JSON.parse(JSON.stringify(r));
  (s.vackta ??= []).push(b);
  useMap(s);
  BYGGARE.forEach((_, i) => laggIKo(vl, Math.round(t0 + (start - t0) * (i + 1) / BYGGARE.length), 'vackSteg', { sak: nr, data: { i } }));
  count(s, 'vackning_borjad');
  return b;
}
KOHANDELSER.vackSteg = (s, _vl, p) => {
  const b = s.vackta?.find(x => x.vackt === p.sak && x.vackI === p.data?.i);
  if (!b || !b.vackRad) return;
  useMap(b);
  BYGGARE[b.vackI!].bygg(b, s, b.vackRad);
  b.vackI!++;
  if (b.vackI! >= BYGGARE.length) { vackKlar(s, b); count(s, 'vackt'); }
  useMap(s);
};
// en väckt by somnar när inget sällskap längre är på väg dit eller där, och det byn ändrat skrivs till raden (somna i vacktsomna.ts)
export function vacktSomna(s: State) {
  const vl = s.varld;
  if (!vl || !s.vackta?.length) return;
  const mal = new Set(sallskapNu(vl).filter(sl => sl.skede !== 'hemat').map(sl => vl.platser?.find(q => q.nr === sl.mal && q.k === 'by')?.by)); // (en ruin eller annan plats hör till en by med by, men är ingen by)
  const fore = s.vackta.length;
  // en by som varit väckt längre än VACKT.vakenMax somnar också: den kostar datortid som en by till (steg 11.13.24)
  const platser = new Set(sallskapNu(vl).filter(sl => sl.skede !== 'hemat').map(sl => sl.mal)); // de små kartorna (steg 11.13.25)
  const dit = (b: State) => b.vacktPlats !== undefined ? platser.has(b.vacktPlats) : b.vackt === undefined || mal.has(b.vackt);
  const vaken = (b: State) => b.vackHall || dit(b) && (b.vackFran === undefined || s.now - b.vackFran <= VACKT.vakenMax * DAY);
  for (const b of s.vackta) if (!vaken(b)) { if (dit(b)) count(s, 'vackt_for_lange'); somna(s, b); }
  s.vackta = s.vackta.filter(vaken);
  if (s.vackta.length < fore) count(s, 'vackt_somnat', fore - s.vackta.length);
  if (!s.vackta.length) delete s.vackta;
}
vackKrok.borja = borjaVacka;
PERIODRADER.push({ namn: 'väckta byar som somnar', period: 'timme', fn: s => vacktSomna(s) });
// testknappen: raden nr väcks genast och går i slagen med huvudbyn tills den somnar av sig själv eller testknappen trycks igen
export function vackTest(s: State, nr: number) {
  if (s.vackta?.some(b => b.vackt === nr)) { for (const b of s.vackta.filter(x => x.vackt === nr)) somna(s, b); s.vackta = s.vackta.filter(b => b.vackt !== nr); if (!s.vackta.length) delete s.vackta; return undefined; }
  const b = vackBy(s, nr), r = s.varld && radNr(s.varld, nr);
  if (b && r) { b.vackHall = 1; (s.vackta ??= []).push(b); vaknar(r); }
  return b;
}

const mellan = (b: State, fran: number, till: number) => fran + rnd(b, 'vackt') * (till - fran);
const fodd = (b: State, alder: number) => b.now - alder * DAY;
// folket: hushåll efter hushåll tills raden är full. Ett hushåll är ett par med barn, eller ibland en ensam äldre
export function byggFolk(b: State, r: VarldRad) {
  const n = Math.max(1, Math.round(r.tal.folk));
  const ny = (sex: 'm' | 'k', alder: number, mor?: Person, far?: Person) => { const p = newPerson(b, sex, fodd(b, alder), mor, far); b.people.push(p); return p; };
  while (b.people.length < n) {
    const kvar = n - b.people.length;
    if (kvar === 1 || rnd(b, 'vackt') < VACKT.ensam) { ny(rnd(b, 'vackt') < 0.5 ? 'm' : 'k', mellan(b, VACKT.aldreFran, VACKT.aldreTill)); continue; }
    const ka = mellan(b, VACKT.parFran, VACKT.parTill), ma = Math.max(VACKT.parFran, ka + mellan(b, VACKT.mannenFran, VACKT.mannenTill));
    const k = ny('k', ka), m = ny('m', ma);
    pair(b, k, m, true);
    const barn = Math.min(n - b.people.length, Math.floor(rnd(b, 'vackt') * (VACKT.barnMax + 1)), Math.max(0, Math.floor(ka - VACKT.modersAlder)));
    for (let i = 0; i < barn; i++) ny(rnd(b, 'vackt') < 0.5 ? 'm' : 'k', mellan(b, 0, ka - VACKT.modersAlder), k, m);
  }
  for (const p of b.people) {
    const kom = !!p.fastRoll && Object.values(p.skill).some(v => v > 0); // den som kom med hela sin person kan redan det hen kan: slumptalen dras ändå, så att de andra får samma (steg 16.3.453)
    startSkills(b, kom ? { ...p, skill: { ...p.skill } } : p, ageOf(p, b.now));
    if (!kom) startSmak(b, p);
  }
}

// kunskapen: varje teknik i raden kan en del av folket, fler ju lägre nivån och ju äldre man är, som i en by där man lärt av
// varandra. Den äldsta vuxna som fått flest tekniker kan den om ingen annan gör det, så att byn inte glömt något. Den som kan en
// teknik har färdigheten i arbetet där man kommer på den efter sin ålder, som de andra färdigheterna (startSkills)
export function byggKunskap(b: State, r: VarldRad) {
  const folk = b.people, alder = new Map(folk.map(p => [p.id, ageOf(p, b.now)]));
  const vuxen = (p: Person) => clamp((alder.get(p.id)! - VACKT.lar) / (VACKT.larVuxen - VACKT.lar), 0, 1);
  const tekn = r.tek.filter(id => TEK[id]).sort((a, c) => TEK[a].niva - TEK[c].niva || (a < c ? -1 : 1));
  const iByn = new Set(tekn);
  // det en fast person redan kunde läggs till efteråt: kunskapen sprids som om ingen kunde något, så att samma rad ger samma spridning
  // vid varje väckning (steg 16.3.453)
  const kunde = folk.map(p => p.tek);
  for (const p of folk) p.tek = undefined;
  for (const id of tekn) {
    const krav = TEK[id].krav.filter(k => iByn.has(k)); // det byn glömt som tekniken bygger på kan ingen (steg 16.1.109)
    const chans = VACKT.kunskap ** (TEK[id].niva - 1);
    let kan = 0;
    for (const p of folk) if (rnd(b, 'vackt') < chans * vuxen(p) && krav.every(k => (p.tek?.[k] ?? 0) >= 1)) { (p.tek ??= {})[id] = 1; kan++; }
    if (kan) continue;
    const vem = folk.filter(p => vuxen(p) >= 1).sort((a, c) => Object.keys(c.tek ?? {}).length - Object.keys(a.tek ?? {}).length || alder.get(c.id)! - alder.get(a.id)!)[0] ?? folk[0];
    if (vem) { vem.tek ??= {}; for (const k of [...krav, id]) vem.tek[k] = 1; }
  }
  for (const p of folk) {
    const a = alder.get(p.id)!;
    for (const id in p.tek ?? {}) for (const act of TEK[id]?.omr ?? []) {
      const k = ACTS[act]?.arbete;
      if (k) p.skill[k] = Math.max(p.skill[k] ?? 0, clamp((a - ALDER.skickFran) * VACKT.skickAr * (VACKT.skickBas + rnd(b, 'vackt')) * (p.pot.intelligens / 12), 0, 12));
    }
  }
  folk.forEach((p, i) => { for (const id in kunde[i]) (p.tek ??= {})[id] = Math.max(p.tek[id] ?? 0, kunde[i]![id]); });
}

// platserna: varje vuxen minns en plats byn känner (radKanner i ort.ts) med chansen VACKT.ort, på radens nivå, utom att bara en
// del av dem som minns en plats byn besökt själva varit där (VACKT.ortBesokt). Uppgifterna är från i dag, säkra som en gästs
// (ORT.gastKant och gastRykte). Byns egen plats och närområdet känner alla ändå (kannerOrt). Så kan de berätta om världen
export function byggPlatser(b: State, r: VarldRad) {
  const vl = b.varld, egen = vl && byPlats(vl, r.nr);
  if (!vl || !egen) return;
  const nr = radensPlatser(vl, r);
  nr.delete(egen.nr);
  const platser = [...nr].sort((a, c) => a - c).map(n => [n, radKanner(vl, r, n)] as const).filter(([n, v]) => v !== undefined && varldPlatsNr(vl, n));
  for (const p of b.people) {
    if (ageOf(p, b.now) < ALDER.vuxen) continue;
    for (const [n, v] of platser) {
      if (rnd(b, 'vackt') >= VACKT.ort) continue;
      const niva = v === O_BESOKT && rnd(b, 'vackt') >= VACKT.ortBesokt ? O_KANT : v!;
      larOrt(b, p, n, niva, gastSakerhet(niva));
    }
  }
}
// marken är röjd sedan länge där byn byggt ett hus eller lagt en lagerplats: träden, buskarna och stubbarna på rutorna är borta
function rojd(b: State, rutor: number[]) {
  const g = groundOf(b), bort = new Set(rutor);
  for (const i of bort) { g.trees[i] = 0; tabortBuske(g, i); }
  b.stubbar = b.stubbar?.filter(k => !bort.has(k.y * W + k.x));
}
// ett planerat hus byggs färdigt på en gång: träden och stubbarna på platsen är borta, alla delar är klara, och den sista byggs
// av en bybo som vanligt (workOn), så att huset blir färdigt som andra hus. En utbyggnad räknas som det större huset från början:
// väggen som öppnas har aldrig stått där, så den ger inget virke tillbaka, och golvet i öppningen (slutUt i bygg.ts) byggs också
export function byggFardigt(b: State, h: Hus) {
  const p = living(b)[0], helt = h.ut ? { ...h, rek: h.ut.rek } : h;
  if (!p || !bitsOf(b).some(q => q.hus === h.id)) return;
  const g = groundOf(b);
  for (const i of kronaOver(b, helt)) g.trees[i] = 0;
  rojd(b, [...husRutor(helt), ...bitsOf(b).filter(q => q.hus === h.id).map(q => q.y * W + q.x)]); // också delarna utanför husets rektanglar (ett minne från före rektanglarna)
  for (let bs = bitsOf(b).filter(q => q.hus === h.id); bs.length; bs = bitsOf(b).filter(q => q.hus === h.id && q.b < 1)) {
    for (const q of bs) bitFardig(q, q === bs[bs.length - 1] ? 0.999 : 1);
    for (const q of bs) if (h.ut?.oppnas.some(([x, y]) => q.x === x && q.y === y)) q.mat = 0;
    touch(b);
    if (!workOn(b, p, bs[bs.length - 1], 3600)) break;
  }
  const inne = (b.stackar ?? []).filter(a => iHusRek(h, a.x, a.y));
  b.stackar = (b.stackar ?? []).filter(a => !inne.includes(a));
  for (const a of inne) put(b, a.k, a.n, a.ag, a.c);
  changed(b); h.barUt = undefined; touch(b);
  urVagen(b);
  gorPlats(b); // huset kan ha flyttat en lagerplats som låg i vägen: det som låg där får plats igen direkt, som när allt läggs ut
}
// det som stod ute där huset byggdes har fått sitt mål (flyttUrVagen i stationer.ts): i en by som levt är det redan buret eller
// uppbyggt på en ny plats när huset står. Finns ingen plats är stationen borta, och stallUt prövar den igen (steg 16.3.453)
function urVagen(b: State) {
  const undan = stationerOf(b).filter(t => (t.flytt?.skal ?? t.isar) === 'vagen');
  if (!undan.length) return;
  b.stationer = stationerOf(b).filter(t => !undan.includes(t));
  b.byggV = (b.byggV ?? 0) + 1; touch(b);
  for (const t of undan) {
    const d: StationDef = STATIONER[t.k as StationSlag], at = stationSite(b, t.k, byggarenAv(b, d));
    delete t.flytt; delete t.isar; delete t.isarVinst;
    if (at) stallPa(b, t, at);
  }
}
// hemmen: som i en riktig by har en familj (ett par med minst HUS.familjMin) ett eget familjehus, och alla andra sover i byns
// sovsalar. Husen är av det material teknikerna ger, som när byn bygger själv (planeraHus i byggplan.ts). Utan väggar att bygga
// med (timmerväggen) finns inga hus, som i en by som inte kommit så långt
export function byggHem(b: State) {
  if (!kanTimra(b)) return;
  for (const o of [...b.people].sort((a, c) => a.id - c.id)) {
    const pa = byId(b, o.partner);
    if (!pa || !alive(pa) || pa.id < o.id) continue;
    const folk = familjOf(b, o.id);
    if (folk.length < HUS.familjMin || housesOf(b).some(h => arHem(h) && (h.ag === o.id || h.ag === pa.id))) continue;
    const tomt = housesOf(b).find(h => h.fn === 'familjehus' && h.ag === undefined); // ett familjehus ur minnet som ingen äger (steg 11.13.12)
    if (tomt) { tomt.ag = o.id; touch(b); continue; } // (touch: vem som sover var räknas om)
    const h = planeraHus(b, 'familjehus', { v: 1, plats: folk.length, ag: o.id });
    if (h) byggFardigt(b, h);
  }
  sovsalar(b);
}
// sovsalar tills alla har en sovplats under tak, och familjehus som byggs ut när familjen inte ryms (BYGGNADER.familjehus). Går ett
// familjehus inte att bygga ut där det står sover de som inte ryms i en sovsal, som de gör när byn lever (boende i byggnader.ts)
function sovsalar(b: State) {
  if (!kanTimra(b)) return;
  const ids = new Set(living(b).map(p => p.id));
  for (let n = 0; n < 20; n++) {
    const f = BYGGNADER.familjehus.akut(b), u = utanHem(b).filter(p => egenSovplats(b, p, ids)).length; // de minsta sover hos sin mor eller far, om de har någon i byn (steg 16.3.664)
    const h = (f.v > 0 && f.hus !== undefined ? planeraHus(b, 'familjehus', f) : undefined) ?? (u > 0 ? planeraHus(b, 'sovsal', { v: 1, plats: u }) : undefined);
    if (!h) break;
    byggFardigt(b, h);
  }
}
// stationerna som hör hemma i hemmen ställs ut, och husen som prövas efter hemmen (ett sovrum där en möbel inte får plats) byggs ut, tills
// inget behövs: först nu har varje hem sin familj, så att sovplatserna räknas rätt, och nästa väckning hittar inget kvar att bygga (steg 16.3.685)
function inredHem(b: State, r: VarldRad) {
  for (let n = 0; n < 20; n++) {
    stallUt(b, r);
    if (!byggGemensamma(b, 'hemmen')) break;
  }
}

// de gemensamma husen och stationerna: varje station och möbel som någon i byn kan bygga står där en gång, den billigaste först,
// tills materialet i dem är VACKT.stationer av radens rikedom (stallUt). Sedan byggs de gemensamma hus som byn vill ha efter det som står
// (samlingshuset när scenen finns, hirdhuset runt dockan), med samma behov som i en by som bygger själv (byggGemensamma). Hemmen byggs efter, runt det som redan står. Det någon äger (kistor, pynt, bäddar),
// djurens stationer och trons möbler hör till senare byggare
const kostnad = (d: StationDef) => Object.entries(d.av).reduce((a, [m, n]) => a + n * grundvarde(m), 0);
const gemensam = (d: StationDef) => !d.tro && !d.brasa && !d.vrak && !d.hage && !d.fahus && !d.sover && !d.golv && !d.pynt && !d.enda && !d.forvar?.privat;
const GEMENSAMMA = () => (Object.keys(STATIONER) as StationSlag[]).filter(k => gemensam(STATIONER[k]));
export function byggHus(b: State, r: VarldRad) {
  stallUt(b, r);
  byggGemensamma(b, 'husen');
  fyllPlatser(b);
}
// de gemensamma stationerna som står färdiga i byn, också de som blivit en eld (härden, fältet hard)
export function staende(b: State): MinnesStation[] {
  const harda = GEMENSAMMA().filter(k => (STATIONER[k] as StationDef).hard);
  return [
    ...stationerOf(b).filter(t => isKlar(t) && !!STATIONER[t.k as StationSlag] && gemensam(STATIONER[t.k as StationSlag])).map(t => ({
      k: t.k, x: t.x, y: t.y, ...(t.rot ? { rot: 1 as const } : {}), ...(t.inne ? { inne: 1 as const } : {}),
      ...(t.delar?.length ? { delar: t.delar.map(q => ({ x: q.x, y: q.y, ...(q.rot ? { rot: 1 as const } : {}) })) } : {}), ...(t.q !== undefined ? { q: t.q } : {}),
    })),
    ...harda.flatMap(k => (b.eldar ?? []).filter(f => f.hearth === 'hard' && f.at).map(f => ({ k, x: f.at!.x, y: f.at!.y, ...(roofed(b, f.at!.x, f.at!.y) ? { inne: 1 as const } : {}) }))),
  ];
}
stationsKrok.staende = staende;
// slagen som inte står i byn och som någon kan bygga ställs ut, den billigaste först, så länge materialet i alla stationer ryms i
// VACKT.stationer av radens hus och varor. En station som står inne på den allmänna platsen (allmanInne) och inte får plats i något hus får en
// verkstad, som när byn bygger själv (BYGGNADER.verkstad), och räcker den inte byggs den ut tills stationen får plats. En station med en egen
// regel för platsen (vaggan i ett sovrum, hyllan på en full
// hög) väntar på sitt rum: därför ställs det som saknas ut igen när hemmen står och när maten ligger i förrådet (steg 16.3.453)
function stallUt(b: State, r: VarldRad) {
  const star = staende(b), finns = new Set(star.map(t => t.k));
  let kvar = radSaker(r) * VACKT.stationer - star.reduce((a, t) => a + kostnad(STATIONER[t.k as StationSlag]), 0);
  const slag = GEMENSAMMA().filter(k => !finns.has(k)).sort((a, c) => kostnad(STATIONER[a]) - kostnad(STATIONER[c]) || (a < c ? -1 : 1));
  for (const k of slag) {
    const d: StationDef = STATIONER[k], kr = kostnad(d), p = byggarenAv(b, d);
    if (!p || kr > kvar) continue;
    let at = stationSite(b, k, p);
    for (let n = 0; n < VACKT.verkstad && !at && allmanInne(k) && kanTimra(b); n++) { // en verkstad åt den
      const hus = planeraHus(b, 'verkstad', { v: HUS.verkstadAkut, plats: verkstadPlats(k) });
      if (!hus) break;
      byggFardigt(b, hus); at = stationSite(b, k, p);
    }
    if (!at) continue;
    stallStation(b, p, k, at);
    kvar -= kr;
  }
}
// den som ställer ut en station: den första som kan tekniken
const byggarenAv = (b: State, d: StationDef) => b.people.filter(q => kanTek(q, d)).sort((a, c) => a.id - c.id)[0];
// stationerna ur minnesbilden på sina platser, också när ingen längre kan bygga dem. Är platsen inte ledig ställs stationen ut som en ny (steg 16.3.453)
function stallMinnets(b: State, l: MinnesStation[]) {
  const plats = l.filter(m => STATIONER[m.k as StationSlag]).map(m => ({ m, k: m.k as StationSlag, p: byggarenAv(b, STATIONER[m.k as StationSlag]) ?? living(b)[0] })).filter(q => q.p);
  const utan = plats.filter(({ m, k, p }) => { const { q: _q, ...t } = m; if (!stationRyms(b, { ...t, id: 0, kvar: 0 })) return true; stallStation(b, p, k, m, m); return false; });
  for (const { m, k, p } of utan) { const at = stationSite(b, k, p); if (at) stallStation(b, p, k, at, { q: m.q }); }
}
// de gemensamma husen som prövas efter byggaren (fältet vack på raden i BYGGNADER, steg 16.3.360): vart och ett byggs när dess eget
// behov (akut) finns och någon kan bygga väggen, som när byn bygger själv. Svaret säger om något byggdes
function byggGemensamma(b: State, efter: Byggnad['vack']) {
  if (!kanTimra(b)) return false;
  let byggt = false;
  for (const fn of FN) {
    const d: Byggnad = BYGGNADER[fn];
    if (d.vack !== efter || !d.akut) continue;
    iMinnetsHus(b, fn, d);
    const a = d.akut(b), h = a.v > 0 ? planeraHus(b, fn, a) ?? runtNyPlats(b, d, () => planeraHus(b, fn, a)) : undefined;
    if (h) { byggFardigt(b, h); byggt = true; }
  }
  return byggt;
}
// stationen ute som huset byggs runt (omkring på raden), och rutorna huset vill ha runt den
function stationRunt(b: State, d: Byggnad) {
  const q = d.omkring?.(b)[0], t = q && stationerOf(b).find(u => !u.delar && delarAv(u).every(e => e.x >= q.x && e.y >= q.y && e.x + e.w <= q.x + q.w && e.y + e.h <= q.y + q.h));
  return q && t && { q, t, till: (x: number, y: number) => { t.x += x + 1 - q.x; t.y += y + 1 - q.y; touch(b); } }; // till: dit där huset har sitt hörn i (x, y)
}
// ett hus ur minnesbilden som byggdes runt en station: stationen som nu ställts ute står i det igen
function iMinnetsHus(b: State, fn: Fn, d: Byggnad) {
  const r = stationRunt(b, d), h = r && housesOf(b).find(o => o.fn === fn && o.klar !== undefined && o.w >= r.q.w + 2 && o.h >= r.q.h + 2);
  if (!r || !h) return;
  const { w, h: hh } = storlek(r.t.k, r.t.rot), x = h.x + 1 + r.t.x - r.q.x, y = h.y + 1 + r.t.y - r.q.y, upp = stationRutor(b).at;
  for (let i = 0; i < w * hh; i++) if (upp.has((y + Math.floor(i / w)) * W + x + i % w)) return;
  r.till(h.x, h.y);
}
// ett hus som byggs runt en station ute och inte får plats där den ställdes: stationen står i stället där huset får plats runt den,
// för i en by som inte levt än är alla platser lika fria. Får huset inte plats där heller står stationen kvar
function runtNyPlats(b: State, d: Byggnad, plan: () => Hus | undefined) {
  const r = stationRunt(b, d), at = r && platsRunt(b, r.q.w + 2, r.q.h + 2);
  if (!r || !at) return undefined;
  const { x, y } = r.t;
  r.till(at.x, at.y);
  const h = plan();
  if (!h) { r.t.x = x; r.t.y = y; touch(b); }
  return h;
}
// stationen står färdig på platsen at, byggd av p: som när den byggs i byn (startStation och finishStation i stationer.ts). En station ur
// minnesbilden (minns) har sina delar och sin kvalitet kvar
function stallStation(b: State, p: Person, k: StationSlag, at: { x: number; y: number; rot?: 1 }, minns?: { delar?: Station['delar']; q?: number }) {
  const d: StationDef = STATIONER[k];
  const t: Station = { id: b.nextStation = (b.nextStation ?? 0) + 1, k, x: at.x, y: at.y, kvar: 0, klar: b.now };
  stallPa(b, t, at, minns?.delar?.map(q => ({ ...q })));
  if (d.agd) t.ag = p.id;
  if (minns?.q !== undefined) t.q = minns.q;
  else if (d.mobel) nyKvalitet(b, p, t, 0, d.namn.toLowerCase());
}
// stationen t ställs på platsen at, med delarna där de stod (delar) eller i rummet
function stallPa(b: State, t: Station, at: { x: number; y: number; rot?: 1; inne?: 1 }, delar = delarIRum(b, t.k, at)) {
  t.x = at.x; t.y = at.y; delete t.rot; delete t.inne; delete t.delar;
  if (at.rot) t.rot = 1;
  if (at.inne) t.inne = 1;
  if (delar) { t.delar = delar; horn(t); }
  (b.stationer ??= []).push(t);
  if ((STATIONER[t.k as StationSlag] as StationDef).hard) nyEld(b, t, true);
  b.byggV = (b.byggV ?? 0) + 1;
  touch(b);
}

// förråden och ägandet: radens mat (portioner) och rikedom (grundvärde) blir hela saker, som i ruinen och handlarens last: bland
// det byn kan göra (sakens tek) dras saker med byns slump, tills gruppens del är slut. Rikedomen som inte redan står i husen och
// maten delas på varugrupperna som radens tillgång (radVaror). Maten väljs efter hur länge den håller: det som ligger i ett förråd är
// det som inte ruttnat. Maten är en del av rikedomen: räcker den inte till dyr mat har byn mer av den billiga (matVikt), och ingen
// sort tas som gör att resten av portionerna inte ryms i rikedomen ens i den billigaste (steg 16.3.444).
// Allt som lagts ut räknas, också det som inte fått plats i lagret (utlagt). Förrådshuset är en del av husen: byggs det för det som
// lagts ut dras maten och varorna om när det står, så att de får resten av rikedomen.
// Varje sak ägs av en vuxen, dragen efter slumpen; redskapen blir ting hos sin ägare. Silvret är radens.
// En by som minns sina saker (minnesbilden, steg 16.3.482) börjar från dem i stället (minnetsForrad).
// Delningen (stepDelning) räknas efteråt, som i en by som lever. Raden ändras inte
// vikterna vikt(k) för sorterna l, lagda så att en portion i snitt är värd snitt: en sort väger mindre ju dyrare den är, eller mer om det
// som redan dragits blev billigare än så, bara så mycket som behövs (maten är värd lika mycket som radens, steg 16.3.455)
function matVikt(l: string[], vikt: (k: string) => number, snitt: number): (k: string) => number {
  const lagst = Math.min(...l.map(grundvarde));
  const v = l.map(k => [vikt(k), grundvarde(k) - lagst] as const);
  const medel = (x: number) => { let n = 0, sum = 0; for (const [w, d] of v) { const e = w * Math.exp(-x * d); n += e; sum += e * d; } return lagst + sum / n; };
  const ner = medel(0) > snitt;
  let lag = ner ? 0 : -VACKT.matBillig, hog = ner ? VACKT.matBillig : 0;
  for (let i = 0; i < 24; i++) { const m = (lag + hog) / 2; if (medel(m) > snitt) lag = m; else hog = m; }
  return k => vikt(k) * Math.exp(-hog * (grundvarde(k) - lagst));
}
export function byggForrad(b: State, r: VarldRad) {
  const tek = new Set(r.tek), vuxna = b.people.filter(p => ageOf(p, b.now) >= ALDER.vuxen);
  const agare = () => (vuxna.length ? vuxna[Math.floor(rnd(b, 'vackt') * vuxna.length)] : b.people[0])?.id;
  const maten = radMaten(r), kopia: VarldRad = { ...r, varor: r.varor ? { ...r.varor } : undefined }, varor = radVaror(kopia);
  const ovriga = VARUGRUPP_IDS.filter(g => g !== 'mat'), radSum = ovriga.reduce((a, g) => a + (varor[g] ?? 0), 0);
  // ryms = så många av sorten som får plats i det som är kvar av delen, per = vad en sak tar av den
  const dra = (g: VarugruppId, budget: number, per: (k: string) => number, ryms: (k: string, kvar: number) => number, vikt: (l: string[], kvar: number) => (k: string) => number, drog?: (k: string, n: number) => void) => {
    nyFoljd(b, 'vackt', g); // varje varugrupp för sig: har raden ändrats lite blir förråden nästan desamma, inte helt andra (steg 16.3.453)
    const l = (g === 'mat' ? [...maten.sorter] : sakerIGrupp(g).filter(k => VACKSAK(k, tek))).filter(k => per(k) > 0);
    while (l.length && budget > 0) { // varje varv tar något ur delen eller stryker en sort som inte ryms
      const w = vikt(l, budget), tot = l.reduce((a, k) => a + w(k), 0);
      let x = rnd(b, 'vackt') * tot, k = l[0];
      for (const q of l) { x -= w(q); if (x < 0) { k = q; break; } }
      const n = Math.min(1 + Math.floor(rnd(b, 'vackt') * (SAKER[k]!.redskap ? 1 : SAKER[k]!.stack ?? 5)), Math.floor(ryms(k, budget)));
      if (n <= 0) { l.splice(l.indexOf(k), 1); continue; }
      const ag = agare();
      if (ag === undefined) return;
      if (SAKER[k]!.redskap) for (let j = 0; j < n; j++) newTing(b, k, 1, ag); else laggIn(b, k, n, ag);
      budget -= n * per(k);
      drog?.(k, n);
    }
  };
  const billigast = Math.min(...maten.sorter.map(grundvarde));
  // ny mat, värd varde tillsammans så långt det går och aldrig mer: av en sort som är dyrare än den billigaste ryms så många att de andra
  // portionerna (kvar) har råd att vara av den billigaste
  const draMat = (n: number, varde: number) => dra('mat', n, () => 1, (k, kvar) => Math.min(kvar, grundvarde(k) > billigast ? (varde - kvar * billigast) / (grundvarde(k) - billigast) : kvar),
    (l, kvar) => matVikt(l, maten.vikt, varde / kvar), (k, m) => { varde -= m * grundvarde(k); });
  const silver = () => { if (r.tal.silver >= 1) laggIn(b, 'silver', Math.floor(r.tal.silver), agare()); }; // silvret är en del av rikedomen
  // det som lagts ut tas tillbaka och läggs ut en gång till om hus byggdes åt det (lagg svarar true), så att huset är en del av det byn är värd
  const medHusen = (lagg: () => boolean) => {
    const stackar = structuredClone(stacksOf(b)), ting = new Set(tingOf(b).map(t => t.id));
    if (!lagg()) return;
    b.stackar = []; b.ting = tingOf(b).filter(t => ting.has(t.id)); changed(b);
    for (const a of stackar) put(b, a.k, a.n, a.ag, a.c);
    lagg();
  };
  if (r.minne?.saker) {
    const minne = r.minne;
    iForradet(() => { minnetsRutor(b, minne); medHusen(() => {
      const hus = housesOf(b).length;
      minnetsForrad(b, r, minne, { varor, hus: kopia.hus!, ovriga, agare, dra, draMat, silver });
      return housesOf(b).length > hus;
    }); }); // (hus byggda åt sakerna tar av dem också här, steg 16.3.660)
    return;
  }
  iLagret(b); // fröna från fälten in i lagret innan de räknas: vid nästa väckning finns lagerplatserna redan, och förråden ska bli desamma (steg 16.3.453)
  silver();
  const redan = stacksOf(b).reduce((a, q) => a + (isFood(q.k) ? q.n : 0), 0); // fröna som är mat (fälten, steg 11.13.20)
  // maten och varorna läggs ut. true = byn byggde ett förrådshus åt dem
  const laggUt = () => {
    const n = Math.floor(r.tal.mat - redan);
    slitHusen(b, utlagt(b) + Math.max(0, n) * billigast - r.tal.rikedom); // räcker det inte ens till den billigaste maten är husen slitna
    draMat(n, Math.min(radMatVarde(r, n), r.tal.rikedom - utlagt(b))); // maten är värd det radens mat är, eller det rikedomen räcker till när husen och resten står
    if (iLagret(b)) return true;
    stallUt(b, r); // hyllan, som står på en full hög i förrådshuset (steg 16.3.453)
    const kvar = Math.max(0, r.tal.rikedom - utlagt(b)); // det som inte redan står i husen, maten och det andra som lagts ut
    for (const g of ovriga) dra(g, radSum > 0 ? kvar * (varor[g] ?? 0) / radSum : 0, grundvarde, (k, v) => v / grundvarde(k), () => () => 1);
    return iLagret(b);
  };
  medHusen(laggUt);
}
// en by som är fattigare än sina hus har slitna hus: skicket i alla väggar och golv sjunker lika mycket, tills husen är värda bort mindre (steg 16.3.455)
function slitHusen(b: State, bort: number) {
  const hus = rikedomDelar(b).hus;
  if (bort <= 0 || hus <= 0) return;
  const kvar = Math.max(0, 1 - bort / hus);
  for (const q of bitsOf(b)) q.c = Math.min(q.c, Math.max(VACKT.husSlitna, q.c * kvar));
  touch(b);
}
// lagerplatserna vid stationerna och i husen där de låg när byn somnade (steg 16.3.597), innan nya räknas ut. Är stationen eller huset borta,
// flyttat, utbyggt eller något annat, eller rutan inte ledig, läggs platsen inte tillbaka: då räknas den ut som förut (stationensHyllor)
function minnetsRutor(b: State, minne: VacktMinne) {
  if (minne.atgang) b.actForbruk = structuredClone(minne.atgang);
  const zs = zonesOf(b);
  for (const { vid, agd, ...z } of minne.rutor ?? []) {
    const t = 'k' in vid ? stationerOf(b).find(q => q.k === vid.k && q.x === vid.x && q.y === vid.y && isKlar(q) && !q.inne) : undefined;
    if (t && lagerVidStation(b, t)(z.x, z.y)) zs.push({ ...z, stn: t.id });
    const h = 'k' in vid ? undefined : housesOf(b).find(q => q.klar !== undefined && q.fn === vid.fn && q.x === vid.x && q.y === vid.y && q.w === vid.w && q.h === vid.h);
    if (!h) { changed(b); continue; }
    const ny: Zone = { ...z, hus: h.id, ...(agd && h.ag !== undefined ? { ag: h.ag } : {}) }, i = zs.findIndex(q => q.hus === h.id && q.x === z.x && q.y === z.y); // förrådshuset har redan sin plats: den får sorten den hade
    if (i >= 0) zs[i] = ny;
    else if (husPlatsLedig(b, h, ny)) zs.push(ny);
    changed(b);
  }
}
// lagerplatsen z får plats på golvet i huset h: ingen annan lagerplats ligger där, och ingen station utom möbeln platsen vill ha
function husPlatsLedig(b: State, h: Hus, z: Zone) {
  for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) {
    const t = stationAt(b, x, y);
    if (roomAt(b, x, y)?.hus !== h.id || zoneAt(b, x, y) >= 0 || t && t.k !== z.mobel && !z.rum) return false;
  }
  return true;
}
// förrådet ur minnesbilden (steg 16.3.482): allt byn minns läggs ut, varje hög där den låg och före allt annat, och bara det raden själv
// ändrats sedan dess (r.tal och r.varor nu mot minnesbildens, som saknar det världen gjort mot byn medan den var väckt) tas bort eller dras nytt. Byns egna värden (djuren, husen och fröna) byggs
// om ur raden och blir inte exakt desamma. Den skillnaden är ingen förbrukning och tas aldrig ur de andra sakerna: bara den del av radens ändring som djuren och husen själva följt med i räknas dem till godo, och hus byn byggt sedan dess (nyaHus)
function minnetsForrad(b: State, r: VarldRad, minne: VacktMinne, m: {
  varor: Partial<Record<string, number>>; hus: number; ovriga: VarugruppId[]; agare: () => number | undefined; silver: () => void; draMat: (n: number, varde: number) => void;
  dra: (g: VarugruppId, budget: number, per: (k: string) => number, ryms: (k: string, kvar: number) => number, vikt: (l: string[], kvar: number) => (k: string) => number) => void;
}) {
  const { varor, ovriga, agare } = m, tal = minne.tal ?? r.tal, gruppen = (k: string) => ovriga.find(g => g === sakGrupp(k)) ?? 'redskap';
  stationensHyllor(b); // lagerplatserna vid stationerna som byn inte minns, som den annars gör inom en timme: där låg en del av högarna
  rojLagren(b); // buskarna som marken får på nytt vid väckningen hade byn röjt under sina lagerplatser: annars får högen inte ligga där den låg
  // tingen byn redan har är en del av dem den minns
  const finns = new Map<string, number>();
  const minns = minne.saker!.filter(([k]) => minnsSlag(k)).map((q): MinnesSak => {
    const [k, n, c, mer] = q;
    if (!isTool(k)) return [...q];
    const har = finns.get(k) ?? tingOf(b).filter(t => t.k === k).length, tar = Math.min(har, n);
    finns.set(k, har - tar);
    return [k, n - tar, c, mer];
  });
  // ett minnat ting är värt som det blir när det ställs ut, med vätskan i (tingVarde)
  const tinget = ([k, , c, mer]: MinnesSak) => ({ k, c, ...(mer && 'inne' in mer ? { inne: { ...mer.inne } } : {}) });
  const ett = () => 1, varde = (q: MinnesSak) => isTool(q[0]) ? tingVarde({ id: 0, agare: BYN, ...tinget(q) }) : q[2] * grundvarde(q[0]);
  const summan = (l: MinnesSak[], per: (q: MinnesSak) => number) => l.reduce((a, q) => a + q[1] * per(q), 0);
  const hog = (q: MinnesSak, n: number, ag?: Record<number, number>) => { const at = q[3]; if (n > 0 && at && 'x' in at) laggPa(b, q[0], n, q[2], at, ag); };
  // sakerna l läggs ut, utom det som är värt bort i måttet per: det tas lika mycket ur varje slag, och en hel sak först när så mycket är borta
  const lagg = (l: MinnesSak[], bort: number, per: (q: MinnesSak) => number) => {
    const alla = summan(l, per), del = alla > 0 ? clamp(bort / alla, 0, 1) : 0;
    let ska = 0, tagit = 0;
    for (const q of l) {
      const [k, n, c] = q, v = per(q);
      ska += n * v * del;
      const tas = v > 0 ? Math.min(n, Math.floor((ska - tagit) / v + 1e-6)) : 0;
      tagit += tas * v;
      let kvar = n - tas;
      if (isTool(k)) { for (; kvar > 0; kvar--) Object.assign(newTing(b, k, c, agare() ?? BYN), tinget(q)); continue; }
      const ag = agare();
      hog(q, kvar, ag === undefined ? undefined : { [ag]: kvar });
    }
  };
  const mat = minns.filter(([k]) => isFood(k)), saker = ovriga.map(g => ({ g, l: minns.filter(([k]) => !isFood(k) && gruppen(k) === g) }));
  const { n: matDa, varde: matVardeDa } = minnetsMat(minne), maten = radMaten(r), billigast = Math.min(...maten.sorter.map(grundvarde));
  // har raden ändrats sedan dess har byn radens mat och silver, annars är maten den som låg där
  const dHus = minne.husV !== undefined ? m.hus - minne.husV : 0;
  const radMatDa = minne.husV !== undefined ? tal.rikedom - minne.husV - Object.values(minne.varor ?? {}).reduce<number>((a, n) => a + n!, 0) : 0; // radens mat när byn somnade, i dess värde då
  const andrad = dHus !== 0 || radMatDa > 0 && radMatVarde(r) !== radMatDa || (['mat', 'silver'] as const).some(k => Math.floor(r.tal[k]) !== Math.floor(tal[k]))
    || ovriga.some(g => (varor[g] ?? 0) !== (minne.varor?.[g] ?? varor[g] ?? 0)); // (ett byte kan vara lika mycket värt åt båda hållen)
  const matNu = andrad ? Math.floor(r.tal.mat) : Math.min(matDa, Math.floor(r.tal.mat));
  // fröna från fälten läggs i högarna byn minns av dem, hos den som odlar, och de högarna har resten. Hade byn inga frön kvar till en gröda har den
  // det inte nu heller: hushållet skaffar dem som i en by som lever.
  // Det ätbara utsädet är en del av radens portioner (steg 16.3.675): har raden färre kvar än så är resten uppätet
  const fron = b.stackar ?? [];
  b.stackar = []; changed(b);
  let atbart = matNu;
  for (const q of minns) for (const f of fron) if (f.k === q[0]) {
    const n = Math.min(f.n, q[1], isFood(f.k) ? atbart : Infinity);
    hog(q, n, f.ag); f.n -= n; q[1] -= n;
    if (isFood(f.k)) atbart -= n;
  }
  const vardeDa = saker.map(({ l }) => summan(l, varde)), sum = vardeDa.reduce((a, n) => a + n, 0); // utöver fröna, som odlarna fått
  // de andra sakerna ändras så mycket som radens ändrats. dVaror = ändringen av radens tillgång i en varugrupp, dHus = av dess hus och
  // dRik = av båda; maten räknas för sig (steg 16.3.455). egna = så mycket mer det som byggts om (djuren, husen och fröna) är värt nu än när byn somnade
  const dVaror = (g: VarugruppId) => (varor[g] ?? 0) - (minne.varor?.[g] ?? varor[g] ?? 0);
  const dRik = dHus + ovriga.reduce((a, g) => a + dVaror(g), 0);
  // husen är i det skick de var när byn somnade: värda det de var då och det radens hus ändrats sedan dess
  const husenSom = () => { if (minne.egnaHus !== undefined) slitHusen(b, rikedomDelar(b).hus - Math.max(0, minne.egnaHus + dHus)); };
  husenSom();
  const d = rikedomDelar(b), nyaHus = minne.egnaHus !== undefined ? Math.max(0, d.hus - Math.max(0, minne.egnaHus + dHus)) : 0, fronMat = stacksOf(b).reduce((a, q) => a + (isFood(q.k) ? q.n * q.c * grundvarde(q.k) : 0), 0);
  // nyaHus = det husen ändå är värda mer än så: byn har byggt hus sedan den somnade (den har lärt sig timra eller vuxit), och slitna hus har en gräns
  // (husSlitna). De är byggda av det byn hade, så det tas ur de andra sakerna, som i en by som väcks första gången (steg 16.3.660)
  const egna = d.hus - nyaHus + d.redskap + d.forrad - fronMat - (tal.rikedom + (minne.over ?? 0) - matVardeDa - Math.floor(tal.silver) * grundvarde('silver') - sum);
  // djuren är en andel av radens rikedom, och husen har en egen del i den: så stor del av ändringen kan de ha följt med i, aldrig mer
  const djurDel = dRik ? clamp(egna / dRik, 0, VACKTDJUR.andel) : 0, husKvar = dHus * (1 - djurDel);
  const husTog = clamp(egna - djurDel * dRik, Math.min(0, husKvar), Math.max(0, husKvar));
  // rum = så mycket mer de andra sakerna ska vara värda tillsammans än de byn minns
  const rum = dRik * (1 - djurDel) - husTog - nyaHus - minnsUtover(r).krympt;
  // räcker det inte att de andra sakerna försvinner har byn bytt en del av maten den har kvar mot den billigaste
  nyFoljd(b, 'vackt', 'minnet mat');
  const nya = Math.max(0, matNu - matDa), borta = Math.max(0, matDa - matNu);
  // utsädet odlarna fått byts aldrig: det som tas bort och byts är maten utöver det, som är värd perUt i snitt (steg 16.3.675)
  const utover = summan(mat, ett), perUt = utover > 0 ? summan(mat, varde) / utover : 0;
  const matKvar = utover - borta, bytbar = matKvar * (perUt - billigast), brist = Math.max(0, -rum - sum);
  // maten byn har kvar ska ha ändrats lika mycket i värde som radens: har en portion av den blivit värd mer (byn har lärt sig laga den) eller
  // var byns billigare än radens har byn bytt så många av portionerna den har kvar mot bättre eller sämre (steg 16.3.455)
  const dMat = andrad && radMatDa > 0 ? radMatVarde(r) - radMatDa - radMatVarde(r, nya) + borta * perUt : 0;
  const netto = (Math.abs(dMat) > maten.pris ? dMat : 0) - brist, battre = netto > 0 && maten.pris > perUt ? Math.min(matKvar, Math.round(netto / (maten.pris - perUt))) : 0;
  const bytt = netto < 0 && bytbar > 0 ? Math.min(matKvar, Math.ceil(matKvar * -netto / bytbar)) : 0;
  if (netto < 0) slitHusen(b, -netto - Math.max(0, bytbar)); // räcker inte det heller är husen slitna
  const byts = Math.max(bytt, battre);
  lagg(mat, borta + byts, ett);
  if (nya || byts) m.draMat(nya + byts, radMatVarde(r, nya) + (bytt ? bytt * billigast : radMatVarde(r, battre)));
  // de andra sakerna: varugrupperna så som radens tillgång ändrats, och tillsammans så mycket som det finns rum för
  const har = saker.map(({ g }, i) => Math.max(0, vardeDa[i] + dVaror(g) * (1 - djurDel))), harSum = har.reduce((a, n) => a + n, 0);
  const ska = Math.max(0, sum + rum), radSum = ovriga.reduce((a, g) => a + (varor[g] ?? 0), 0);
  const mal = saker.map(({ g }, i) => harSum > 0 ? har[i] * ska / harSum : radSum > 0 ? ska * (varor[g] ?? 0) / radSum : 0);
  saker.forEach(({ g, l }, i) => { nyFoljd(b, 'vackt', `minnet ${g}`); lagg(l, vardeDa[i] - mal[i], varde); });
  m.silver();
  iLagret(b);
  stallUt(b, r); // hyllan, som står på en full hög i förrådshuset (steg 16.3.453)
  husenSom(); // (ett hus som byggts åt stationerna eller förrådet hör till husen raden har)
  saker.forEach(({ g }, i) => { const n = mal[i] - vardeDa[i]; if (n > 1e-6) m.dra(g, n, grundvarde, (k, v) => v / grundvarde(k), () => () => 1); });
  iLagret(b);
}
// värdet av allt som hittills lagts ut i byn: rikedomen, och det som ligger utanför lagret med sitt grundvärde
function utlagt(b: State) {
  const d = rikedomDelar(b);
  return d.hus + d.redskap + stacksOf(b).reduce((v, a) => v + (isStored(b, a.x, a.y) ? 0 : a.n * a.c * grundvarde(a.k)), d.forrad);
}
// plats för allt som lagts ut, och ett förrådshus om byn vill ha ett (BYGGNADER.forrad). Huset flyttar lagerplatser som ligger i vägen, så
// det som då hamnar utanför får plats igen när det står. true = huset byggdes
function iLagret(b: State) {
  gorPlats(b);
  const a = BYGGNADER.forrad.akut(b);
  // byggaren lägger förrådshuset en gång; att det byggs ut eller får sällskap sker när byn lever, så att återbygget (steg 11.13.22) inte lägger ett nytt vid varje besök
  const h = a.v > 0 && !housesOf(b).some(q => q.fn === 'forrad') && kanTimra(b) ? planeraHus(b, 'forrad', a) : undefined;
  if (!h) return false;
  byggFardigt(b, h);
  return true;
}
// marken under lagerplatserna utanför husen är röjd
function rojLagren(b: State) {
  const rutor: number[] = [];
  for (const z of zonesOf(b)) if (z.hus === undefined) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) if (inMap(x, y)) rutor.push(y * W + x);
  rojd(b, rutor); changed(b);
}
// det som inte fått plats i lagret ligger bredvid: byn gör lagret större eller en ny lagerplats, som när den lever (lagerStorre
// och lagerNy), och lägger in det som låg utanför. Radens mat och rikedom är det som ligger i förrådet, så här får allt plats, också det som
// inte tar skada ute och därför inte ger något lagerbehov när byn lever (steg 16.3.123). Byn har levt där länge och redan röjt för sina
// lager, så platserna får ligga i skog också utan yxa (rojt), och de är röjda som under ett hus (steg 16.3.564)
function gorPlats(b: State) {
  rojLagren(b);
  for (let n = 0; n < 40; n++) {
    // det som ligger bredvid en lagerplats räknas i förrådet men tar ingen ny plats, så det läggs också in: annars saknar det alltid
    // plats, och varje ny lagerplats blir av dess sort (bristSort) medan maten blir kvar ute (steg 16.3.273)
    const bredvid = new Set(overflow(b)), ute = stacksOf(b).filter(a => bredvid.has(a) || !isStored(b, a.x, a.y));
    if (!ute.some(a => !isStored(b, a.x, a.y))) break;
    if (!lagerStorre(b, true) && !lagerNy(b, true)) break;
    rojLagren(b);
    // högar som växte ihop med den nya kanten har redan fått en ny plats i lagret (enPerRuta): bara de som ligger kvar där de låg läggs in (steg 16.3.675)
    const flyttas = (b.stackar ?? []).filter(a => ute.includes(a));
    b.stackar = (b.stackar ?? []).filter(a => !flyttas.includes(a));
    for (const a of flyttas) put(b, a.k, a.n, a.ag, a.c);
  }
}
// testknappen Väck: den närmaste levande grannbyn till huvudbyn väcks, eller somnar om den redan är väckt
export function vackTestNarmast(s: State): { ok: boolean; text: string } {
  const vl = s.varld, h = vl && radNr(vl, vl.huvud);
  if (!vl || !h) return { ok: false, text: 'Det finns ingen värld runt byn' };
  const hem = byPlats(vl, h.nr), avst = (r: VarldRad) => { const p = byPlats(vl, r.nr); return hem && p ? Math.max(Math.abs(p.x - hem.x), Math.abs(p.y - hem.y)) : Infinity; };
  const r = (vl.rader ?? []).filter(q => q.nr !== vl.huvud && q.sort === 'by' && lever(vl, q) && q.tal.folk >= 1).sort((a, c) => avst(a) - avst(c) || a.nr - c.nr)[0];
  if (!r) return { ok: false, text: 'Ingen by i världen lever' };
  const namn = byPlats(vl, r.nr)?.namn ?? 'byn';
  const b = vackTest(s, r.nr);
  if (!b) return { ok: true, text: `${namn} somnade` };
  return { ok: true, text: `${namn} väcktes: ${b.people.length} invånare, ${housesOf(b).length} hus och ${(b.stationer ?? []).length} stationer` };
}
