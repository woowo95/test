// Bryggningen (steg 9.6.12–9.6.13, Mat, matlagning och dryck: Drycker upptäcks i steg). Bryggkaret är en station med innehåll
// (t.sats): satsen ligger i karet medan den jäser och syns där med sin färg. Arbetet är kort (BRYGG.prepMin och tappMin) och
// väntan lång; ingen arbetar medan det jäser. Under BRYGG.kall grader stannar jäsningen, utom i ett kar inne i ett hus. När
// satsen är klar silas den och hälls upp i stora lerkrukor, och karet är tomt igen. Vinet och ölet är rader i VATSKOR
// (vatskor.ts) och står i krukorna, där vinet blir bättre med tiden (MOGNAD i tunna.ts). Registret BRYGD har en rad per dryck.
//
// Ur den långa kodkartan (steg 16.1.47):
// Bryggningen (steg 9.6.12–9.6.13): registret BRYGD (vin och öl), bryggkaret som station med satsen i sig
// (`Station.sats`), `bryggVal` (lägga i, hälla upp, malta), `bryggKlar`, `maltaKlar`, `stepBrygg` (jäsningen) och
// `olUpptackt`. Scenarierna `vin` och `ol`.
import { PA_VAG, agareFor, arbetarAt, iEget, mestITjanst } from './tjanst';
import { ettAv } from './recept';
import { balans } from './balans';
import { SAKER, isFood } from './saker';
import { foodDays } from './ekonomi';
import { buffert, saljKrok, villHaAv, Materialslag } from './forradsmal';
import { alive, byId, count, forstaGang, gjort, living, log } from './folk';
import { satKo, satSats } from './stationfalt';
import { Station, isKlar, skaBort, stationerOf } from './stationer';
import { DAY, HOUR, MIN, type Act, Person, State } from './typer';
import { temperature } from './vader';
import { getable, takeMaterial } from './behov';
import { RECEPTVATTEN, harReceptVatten, narmast, taReceptVatten } from './agande';
import { KARARBETEN, VATSKOR, fyllVatska, karRymmer, ledigFor, ledigaFor, slagFor, taVatska, vatskaAv, VATSKEMAL, VatskaId } from './vatskor';
import { knows } from './teknik';
import { olTillKyrkan } from './kyrka';
import { BYN, kyrkaId, lends, sumOf } from './egendom';

export const BRYGG = balans('brygg', {
  prepMin: 3, // så många minuter tar det att lägga en sats i karet
  tappMin: 2, // och att sila och hälla upp den i krukorna
  kall: 5, // under så många grader stannar jäsningen, utom inne i ett hus
  maltKorn: 4, // så mycket korn blöts och torkas till lika mycket malt (steg 9.6.13), på TORK.maltDygn dygn
  maltMin: 2, // och så många minuters arbete
  surForsta: 0.3, // den första satsen öl i ett kar blir sur med den här chansen
  olVin: 2, // byn kommer på ölet när den har korn och gjort vin så här många gånger
  brannMin: 2, // så många minuter tar det att hälla en kruka vin eller en sats öl i brännpannan (steg 10.7.26)
  brannKok: 30, // så många minuter kokar pannan medan dess eld brinner
  brannVin: 5, brannOl: 8, // så mycket vin eller öl en bränning tar
  brannVana: 10, // chansen att få 2 sprit i stället för 1 är färdigheten i matlagning delad med det här
  mjodVin: 2, // och på mjödet när den har honung och gjort vin så här många gånger (steg 10.7.25)
});
// dryckerna som bryggs: det som läggs i karet, hur många dygn satsen jäser och hur mycket den ger. tek = tekniken
export interface BrygdDef { namn: string; tek: string; av: Record<string, number>; vatten: boolean; dygn: number; ger: number; gor: string } // gor = uppgiftens text
export const BRYGD: Record<string, BrygdDef> = {
  vin: { namn: 'Vin', tek: 'bryggkar', av: { bar: 10 }, vatten: true, dygn: 3, ger: 5, gor: 'Krossar bär med vatten i bryggkaret.' }, // 10 bär krossas med vatten och jäser i 3 dygn
  ol: { namn: 'Öl', tek: 'ol', av: { malt: 4, rolleka: 1 }, vatten: true, dygn: 2, ger: 8, gor: 'Lägger malt, vatten och rölleka i bryggkaret.' }, // maltet, vatten och rölleka (steg 9.6.13)
  bolmortsol: { namn: 'Bolmörtsöl', tek: 'ol', av: { malt: 4, bolmort: 1 }, vatten: true, dygn: 2, ger: 8, gor: 'Lägger malt, vatten och bolmört i bryggkaret.' }, // bolmörten i ölet i stället för röllekan (steg 15.6.2): ölet ger syner
  svagdricka: { namn: 'Svagdricka', tek: 'ol', av: { malt: 2 }, vatten: true, dygn: 1, ger: 8, gor: 'Lägger lite malt och vatten i bryggkaret till svagdricka.' }, // lite malt och vatten (steg 10.7.24)
  cider: { namn: 'Cider', tek: 'bryggkar', av: { appel: 10 }, vatten: false, dygn: 2, ger: 5, gor: 'Krossar äpplen i bryggkaret.' }, // äpplena jäser utan vatten (steg 13.6.3): den som kan vinet kan cidern
  mjod: { namn: 'Mjöd', tek: 'mjod', av: { honung: 3 }, vatten: true, dygn: 4, ger: 5, gor: 'Löser honungskakor i vatten i bryggkaret.' }, // honungen jäser till mjöd (steg 10.7.25)
};
export type BrygdId = VatskaId;
export const BRYGD_LIST = Object.keys(BRYGD) as BrygdId[];

// en sats är den som bryggde den, eller den hen arbetade åt (agareFor, steg 16.3.443). En död persons sats är byns, som annat på väg
const satsAv = (s: State, ag = BYN) => { const o = ag > BYN ? byId(s, ag) : undefined; return ag > BYN && !(o && alive(o)) ? BYN : ag; };
// kärlet satsen hälls upp i, i samma ordning som redskapen (narmast): satsens ägares eget, sedan byns, sedan ett hen får låna. Är satsen
// byns eller kyrkans lånar den som häller upp. Mellan två lika nära gäller ordningen i ledigaFor
function karTill(s: State, p: Person, v: VatskaId, ag?: number) {
  const vems = satsAv(s, ag), lantagare = vems > BYN ? byId(s, vems)! : p;
  return ledigaFor(s, v, p).filter(t => t.agare === vems || lends(s, t.agare, lantagare)).sort((a, b) => narmast(vems, a) - narmast(vems, b))[0];
}
// n av vätskan v hälls upp i krukorna och är satsens ägares, vems krukan än är. Ger det som inte fick plats. ge = någon annan som får det
function hallUpp(s: State, p: Person, v: VatskaId, n: number, ag?: number, ge?: () => number | undefined) {
  for (let t = karTill(s, p, v, ag); t && n > 0; t = karTill(s, p, v, ag)) {
    const m = Math.min(n, karRymmer(t));
    fyllVatska(s, v, m, t, ge?.() ?? satsAv(s, ag)); n -= m;
  }
  return n;
}
// det som finns och det som behövs av drycken v: byns, eller i arbetet åt ett företag det ägaren har att servera och kunderna det väntar
const dryckNu = (s: State, p: Person | undefined, v: VatskaId) => { const at = p && arbetarAt(p); if (at === undefined) return { har: vatskaAv(s, v), vill: villHaAv(s, v as Materialslag) }; return saljKrok.servera(s, at, v); };
// satserna i karen är på väg åt den de bryggs åt, och kornet på torkställningarna blir malt (steg 16.3.240)
PA_VAG.push(s => [
  ...karen(s).flatMap(k => k.sats?.ag !== undefined ? [{ k: k.sats.v, n: k.sats.n, ag: { [k.sats.ag]: 1 } }] : []),
  ...karen(s).flatMap(k => k.bran?.ag !== undefined ? [{ k: 'sprit', n: k.bran.n, ag: { [k.bran.ag]: 1 } }] : []),
  ...torkarna(s).flatMap(t => (t.tork ?? []).flatMap(q => q.k === MALTKORN && q.ag ? [{ k: 'malt', n: q.n, ag: q.ag }] : [])),
]);
// hur stor del av drycken som fattas, för den p brygger åt (raden brygga i FORBATTRA, val.ts)
export const dryckBrist = (s: State, p: Person | undefined, v: VatskaId) => { const d = dryckNu(s, p, v); return d.vill > 0 ? Math.min(1, Math.max(0, 1 - d.har / d.vill)) : 0; };
export const karen = (s: State) => stationerOf(s).filter(t => t.k === 'bryggkar' && isKlar(t));
// så många satser av drycken v som p har material till. Det som också är mat (bären) har sitt värde som mat i förrådsmålen (steg
// 10.2.1): det bryggs bara av när maten räcker över bufferten, så att vinet ärver bristen på mat
const satserAv = (s: State, p: Person, v: BrygdId) => Math.min(...Object.entries(BRYGD[v].av).map(([k, n]) => isFood(k) && foodDays(s) < buffert(s, 'mat') ? 0 : Math.floor(getable(s, p, k) / n)));
const tarSats = (kar: Station) => !kar.isar && !kar.flytt; // ett kar som ska plockas isär får ingen ny sats (steg 16.1.161)
const harKarl = (s: State, p: Person, v: VatskaId) => { const at = arbetarAt(p); return at === undefined || ledigaFor(s, v, p).some(t => t.agare === at); };
// så mycket av drycken v som p kan brygga nu: satserna det finns material till, i karen som är tomma eller väntar på att tappas (steg
// 16.3.240). Vattnet räknas inte, för det hämtas (receptVattenKrok)
const bryggbart = (s: State, p: Person, v: BrygdId) => harKarl(s, p, v) ? BRYGD[v].ger * Math.min(satserAv(s, p, v), karen(s).filter(kar => tarSats(kar) && (!kar.sats || kar.sats.klar)).length) : 0;
// det p kan göra vid karen: hälla upp en klar sats (när en ledig stor kruka finns) eller lägga en ny sats i ett tomt kar
// (at: i arbetet åt ett företag bara ägarens satser och det ägaren har kärl till; brännpannan bränner byns drycker, steg 16.3.239)
// För den som äger ett företag prövas det också som arbete åt hens egna kunder, av det hen själv äger, som den anställda gör (at): det av
// de två där störst del fattas (steg 16.3.440)
type BryggaVal = { act: 'brygga' | 'tappa' | 'malta' | 'branna'; kar: Station; v: BrygdId; at?: number; finns?: true }; // finns = satsen är redan gjord och ska hällas upp eller brännas
export function bryggVal(s: State, p: Person, opt?: { utanVatten?: true }): BryggaVal | undefined {
  const b = valjBrygd(s, p, opt);
  if (arbetarAt(p) !== undefined || !s.foretag?.length) return b;
  const kund = iEget(p, () => valjBrygd(s, p, opt));
  return kund && (!b || iEget(p, () => bryggBrist(s, kund, p)) > bryggBrist(s, b, p)) ? { ...kund, at: p.id } : b;
}
// bryggningens poäng följer bristen (steg 15.1.215): 1 − det byn (eller kunderna, at) har av drycken mot det den vill ha, samma brist som
// valjBrygd sorterar efter. Att tappa eller bränna en sats som redan finns är hela bristen
export const bryggBrist = (s: State, b: BryggaVal, p?: Person): number => b.finns ? 1 : b.at !== undefined && p && arbetarAt(p) === undefined ? iEget(p, () => dryckBrist(s, p, b.v)) : dryckBrist(s, p, b.v);
function valjBrygd(s: State, p: Person, opt?: { utanVatten?: true }): BryggaVal | undefined {
  const at = arbetarAt(p);
  for (const kar of karen(s)) {
    const sats = kar.sats;
    if (at !== undefined) { if (sats?.klar && sats.ag === at && karTill(s, p, sats.v, sats.ag)) return { act: 'tappa', kar, v: sats.v, finns: true }; continue; }
    if (kar.bran && kar.bran.kvar <= 0 && karTill(s, p, 'sprit', kar.bran.ag)) return { act: 'tappa', kar, v: 'sprit', finns: true }; // spriten i brännpannan (steg 10.7.26)
    if (sats?.klar && karTill(s, p, sats.v, sats.ag)) return { act: 'tappa', kar, v: sats.v, finns: true };
  }
  // karet brygger den dryck byn har störst brist på mot sitt förrådsmål (steg 10.7.24): öl och svagdricka delar maltet
  const brist = (v: BrygdId) => { const d = dryckNu(s, p, v); return d.vill > 0 ? 1 - d.har / d.vill : 0; };
  const vilka = BRYGD_LIST.filter(v => knows(p, BRYGD[v].tek) && dryckNu(s, p, v).har < dryckNu(s, p, v).vill && harKarl(s, p, v)).sort((a, b) => brist(b) - brist(a)); // så mycket som dricks (steg 10.2.12)
  for (const kar of karen(s)) {
    if (kar.sats || !tarSats(kar)) continue;
    for (const v of vilka) {
      const d = BRYGD[v];
      if (d.vatten && !harReceptVatten(s) && !opt?.utanVatten) continue; // utanVatten: brygger hen om vattnet fanns (steg 15.1.214)
      if (satserAv(s, p, v) >= 1) return { act: 'brygga', kar, v };
    }
  }
  // brännpannan (steg 10.7.26): när byn vill ha sprit och har en kruka vin eller en sats öl att bränna
  if (at === undefined) for (const kar of karen(s)) if (kar.bran && kar.bran.kvar > 0 && !stationBrinner(kar) && eldKan(s, p, kar)) return { act: 'branna', kar, v: 'sprit', finns: true }; // pannans eld slocknade innan spriten var klar: den eldas igen
  if (at === undefined && knows(p, 'sprit') && vatskaAv(s, 'sprit') < villHaAv(s, 'sprit' as Materialslag) && brannAv(s)) for (const kar of karen(s)) if (kar.med?.includes('brannpanna') && !kar.bran && !skaBort(kar) && eldKan(s, p, kar)) return { act: 'branna', kar, v: 'sprit', finns: true };
  // maltet (steg 9.6.13): kornet blöts och hängs på en torkställning med plats, när en dryck av malt saknar malt
  const tork = torkarna(s).find(t => !skaBort(t) && TORK.rymd - (t.tork ?? []).reduce((n, q) => n + q.n, 0) >= BRYGG.maltKorn), kar0 = karen(s)[0];
  const maltV = vilka.find(v => BRYGD[v].av.malt && getable(s, p, 'malt') < BRYGD[v].av.malt);
  if (kar0 && tork && maltV && !maltHanger(s) && getable(s, p, 'korn') - utsadeKrok.av(s, 'korn') >= BRYGG.maltKorn) return { act: 'malta', kar: tork, v: maltV };
  return undefined;
}
// satsen i karet och spriten i brännpannan (SATSER, steg 16.3.450). Försvinner karet innan satsen jäst klart ligger det som
// lades i den kvar; vattnet, drycken och spriten rinner ut, eftersom en vätska bara finns i en behållare
satSats('brygd', { i: (_s, t) => !!t.sats, bort: (_s, t) => { t.sats = undefined; }, ut: (_s, t) => t.sats!.klar ? [] : Object.entries(BRYGD[t.sats!.v]!.av).map(([k, n]) => ({ k, n })) });
satSats('brannpanna', { i: (_s, t) => !!t.bran, bort: (_s, t) => { t.bran = undefined; }, eldTim: (_s, t) => Math.max(0, t.bran!.kvar) / HOUR });
// kön vid bryggkaren (KO, steg 16.3.159): satserna som saknas av dryckerna någon i byn kan brygga, mot det byn vill ha och med
// det som jäser inräknat, gånger arbetet att lägga och tappa en sats; satserna som jäst klart och ska tappas; och spriten som saknas, som väntar på karet när
// byn inte har något (steg 16.3.521) och annars bränns i ett kar med brännpanna: ett kar till utan pannan hjälper inte
const kanNagon = (s: State, tek: string) => living(s).some(p => knows(p, tek));
const iKaren = (s: State, v: BrygdId) => karen(s).reduce((n, k) => n + (k.sats?.v === v ? k.sats.n : 0), 0);
satKo({
  brygga: s => BRYGD_LIST.reduce((m, v) => m + (kanNagon(s, BRYGD[v].tek) ? Math.max(0, Math.ceil((villHaAv(s, v as Materialslag) - vatskaAv(s, v) - iKaren(s, v)) / BRYGD[v].ger - 1e-9)) * (BRYGG.prepMin + BRYGG.tappMin) : 0), 0),
  tappa: s => karen(s).filter(k => k.sats?.klar || k.bran && k.bran.kvar <= 0).length * BRYGG.tappMin,
  branna: s => kanNagon(s, 'sprit') && (k => !k.length || k.some(t => t.med?.includes('brannpanna')))(karen(s)) ? Math.max(0, Math.ceil(villHaAv(s, 'sprit' as Materialslag) - vatskaAv(s, 'sprit') - 1e-9)) * BRYGG.brannMin : 0,
});
// det bryggden har bruk för (steg 16.3.459): det en sats tar av varje dryck som någon kan brygga, byn har ett kar till och vill ha mer av,
// och kornet till maltet när det saknas
const bryggSaknas = (s: State) => karen(s).length ? BRYGD_LIST.filter(v => kanNagon(s, BRYGD[v].tek) && vatskaAv(s, v) + iKaren(s, v) < villHaAv(s, v as Materialslag)) : [];
for (const k of new Set(BRYGD_LIST.flatMap(v => Object.keys(BRYGD[v].av)))) nyttVarubruk(k, s => bryggSaknas(s).reduce((n, v) => Math.max(n, BRYGD[v].av[k] ?? 0), 0));
nyttVarubruk('korn', s => bryggSaknas(s).some(v => amountOf(s, 'malt') < (BRYGD[v].av.malt ?? 0)) && !maltHanger(s) ? BRYGG.maltKorn : 0);
// krukorna till dryckerna byn vill ha och kan göra (steg 16.3.209, VATSKEMAL i vatskor.ts)
for (const v of BRYGD_LIST) VATSKEMAL[v] = { per: BRYGD[v].ger, vill: s => kanNagon(s, BRYGD[v].tek) ? villHaAv(s, v as Materialslag) : 0 };
VATSKEMAL.sprit = { per: 1, vill: s => kanNagon(s, 'sprit') ? villHaAv(s, 'sprit' as Materialslag) : 0 };
// tappningarna som väntar på en ledig behållare (steg 16.3.209): satserna som jäst klart och spriten i brännpannan
KARARBETEN.tappa = s => karen(s).flatMap(kar => [...(kar.bran && kar.bran.kvar <= 0 ? [{ v: 'sprit' as VatskaId, n: kar.bran.n }] : []), ...(kar.sats?.klar ? [{ v: kar.sats.v as VatskaId, n: kar.sats.n }] : [])])
  .filter(a => !ledigFor(s, a.v)).map(a => ({ k: slagFor(a.v, a.n), n: 1, v: a.v }));
const maltHanger = (s: State) => torkarna(s).some(t => (t.tork ?? []).some(q => q.k === MALTKORN));
export const MALTKORN = 'maltkorn'; // det blötta kornet som hänger på torkställningen
// kornet blöts och hängs upp (KLAR för malta)
export function maltaKlar(s: State, p: Person, ref?: number) {
  const ts = torkarna(s).filter(x => !skaBort(x)), t = ts.find(x => x.id === ref) ?? ts[0];
  if (!t || getable(s, p, 'korn') < BRYGG.maltKorn) return;
  const ag = helaAv(s, 'korn', takeMaterial(s, p, 'korn', BRYGG.maltKorn, false, undefined, { blot: 0, hela: true })), n = sumOf(ag); // hela korn, så många som togs (steg 16.3.534)
  if (n < 1) return;
  (t.tork ??= []).push({ k: MALTKORN, n, t: s.now, ag: { ...ag } });
  count(s, 'maltat', n);
}
// byn har gjort vin nog för att komma på drycken (d = gränsen i BRYGG; nu på teknikens rad i TEKNIK, steg 16.3.459)
vinKrok.nog = (s, d) => (s.stat?.brygt_vin ?? 0) >= BRYGG[d];
// ölet (steg 9.6.13): byn kommer på det när den har korn och har gjort vin några gånger
export function olUpptackt(s: State) {
  if (tillfalleNu(s, TEK.ol)) upptack(s, TEK.ol, p => knows(p, 'bryggkar') && knows(p, 'sadesodling'), 'olForsta', p => `${p.name} förstår att kornet kan jäsa till öl som bären till vin.`);
}
// ---------- brännpannan (steg 10.7.26, Mat, matlagning och dryck: Spriten) ----------
// Pannan är ett tillbehör på bryggkaret med en egen liten eld (ELDSTATIONER.bryggkar). Bränningen har tre led: en kruka vin eller
// en sats öl hälls i pannan (BRYGG.brannMin), pannan kokar BRYGG.brannKok minuter medan elden brinner (stepStationsEld), och spriten
// hälls upp i en liten lerkruka (tappa). Den som har vana får 2 sprit, annars 1
// det som bränns: vinet eller ölet som byn har mest av mot det den vill ha, om det räcker till en bränning
const BRANN: Partial<Record<VatskaId, number>> = { vin: BRYGG.brannVin, ol: BRYGG.brannOl };
function brannAv(s: State): VatskaId | undefined {
  let bast: VatskaId | undefined, bv = -Infinity;
  for (const v of Object.keys(BRANN) as VatskaId[]) {
    const har = vatskaAv(s, v), n = BRANN[v]!;
    if (har < n) continue;
    const r = har / Math.max(1, villHaAv(s, v as Materialslag));
    if (r > bv) { bv = r; bast = v; }
  }
  return bast;
}
// sätten att göra dryckerna ur karet och pannan (foretagsvaror.ts): en sats är det som läggs i, arbetet att lägga och tappa den och
// det den ger. Bränningen räknas på 1 sprit, det den utan vana får (brannKlar). arbete = så mycket p kan göra nu i arbetet åt ett företag
// (steg 16.3.240): brännpannan bränner byns drycker, så där blir det inget
export interface BryggSatt { act: Act; ger: VatskaId; av: Record<string, number>; n: number; min: number; tek: string; arbete: (s: State, p: Person) => number }
export const bryggSatt = (): BryggSatt[] => [
  ...BRYGD_LIST.map(v => ({ act: 'brygga' as const, ger: v, av: BRYGD[v].av, n: BRYGD[v].ger, min: BRYGG.prepMin + BRYGG.tappMin, tek: BRYGD[v].tek, arbete: (s: State, p: Person) => bryggbart(s, p, v) })),
  ...(Object.keys(BRANN) as VatskaId[]).map(v => ({ act: 'branna' as const, ger: 'sprit' as const, av: { [v]: BRANN[v]! }, n: 1, min: BRYGG.brannMin + BRYGG.tappMin, tek: 'sprit', arbete: () => 0 })),
];
export function brannKlar(s: State, p: Person, ref?: number) {
  const kar = karen(s).find(t => t.id === ref && t.med?.includes('brannpanna')), v = brannAv(s);
  if (!kar || kar.bran || skaBort(kar) || !v || !stationBrinner(kar)) return; // ett kar som ska bort får ingen ny bränning (steg 16.1.161) // en bränning som redan går har fått sin ved
  taVatska(s, v, BRANN[v]!); // de tomma krukorna blir kvar
  kar.bran = { n: rnd(s, 'mat', p) < (p.skill.matlagning ?? 0) / BRYGG.brannVana ? 2 : 1, kvar: BRYGG.brannKok * MIN, ag: agareFor(p) };
  count(s, 'brant_' + v); gjort(s, p, 'brant', 1);
  if (forstaGang(s, 'brannForsta')) log(s, `${p.name} hällde ${VATSKOR[v].namn.toLowerCase()} i brännpannan och eldade under den.`, 'world', [p.id]);
}
// så många timmar pannans eld behöver brinna: det som är kvar av bränningen, eller en hel bränning för den som ska börja
brannKrok.tim = (_s, t) => { const b = (t as Station).bran; return (b ? Math.max(0, b.kvar) : BRYGG.brannKok * MIN) / HOUR; };
// mjödet (steg 10.7.25): byn kommer på det när den har honung och har gjort vin några gånger
export function mjodUpptackt(s: State) {
  if (tillfalleNu(s, TEK.mjod) && amountOf(s, 'honung') >= 1) upptack(s, TEK.mjod, p => knows(p, 'bryggkar'), 'mjodForsta', p => `${p.name} förstår att honungen kan jäsa i vatten som bären till vin.`);
}
// arbetet är klart (KLAR i steg.ts): en ny sats i karet, eller den klara satsen upphälld i krukorna
export function bryggKlar(s: State, p: Person, ref?: number) {
  const kar = karen(s).find(t => t.id === ref) ?? karen(s)[0];
  if (!kar) return;
  if (kar.bran && kar.bran.kvar <= 0) { // spriten hälls upp i en liten lerkruka (steg 10.7.26)
    const n = hallUpp(s, p, 'sprit', kar.bran.n, kar.bran.ag), upp = kar.bran.n - n;
    if (upp > 0) { count(s, 'sprit', upp); if (n > 0) kar.bran.n = n; else kar.bran = undefined; if (forstaGang(s, 'spritForsta')) log(s, `${p.name} hällde upp byns första sprit ur brännpannan.`, 'world', [p.id]); return; }
  }
  if (kar.sats?.klar) {
    const sats = kar.sats, giv = !sats.kund && sats.v === 'ol' ? byId(s, satsAv(s, sats.ag)) : undefined;
    // öl vid högtiden (steg 10.3.23): den som följer budet ger kyrkan av sitt öl, men inte av det som bryggdes åt kunderna
    const n = hallUpp(s, p, sats.v, sats.n, sats.ag, () => { const tr = giv && olTillKyrkan(s, giv); if (!tr) return undefined; count(s, 'ol_kyrkan'); return kyrkaId(tr.id); });
    count(s, 'tappat_' + kar.sats.v, kar.sats.n - n);
    if (n > 0) kar.sats.n = n; else kar.sats = undefined;
    return;
  }
  if (kar.sats) return;
  const b = bryggVal(s, p); // (materialet kan ha tagits medan man arbetade: då kan valet vara ett annat arbete eller ett annat kar)
  if (b?.act !== 'brygga' || b.kar !== kar) return;
  const v = b.v;
  const d = BRYGD[v];
  if (d.vatten && !harReceptVatten(s)) return;
  for (const [k, n] of Object.entries(d.av)) takeMaterial(s, p, k, n);
  if (d.vatten) taReceptVatten(s); // vattnet ur behållaren (steg 12.1.251)
  const forsta = !(kar.brygt ?? 0); // karet behåller jästen; den första satsen tar dubbelt så lång tid (steg 9.6.13)
  const malt = !!d.av.malt; // det som bryggs av malt (ölet och svagdrickan)
  kar.sats = { v, n: d.ger, ag: agareFor(p), ...(arbetarAt(p) !== undefined ? { kund: 1 as const } : {}), jas: 0, dygn: d.dygn * (malt && forsta ? 2 : 1), ...(malt && forsta && rnd(s, 'mat', p) < BRYGG.surForsta ? { sur: 1 as const } : {}) };
  kar.brygt = (kar.brygt ?? 0) + 1;
  count(s, 'brygt_' + v);
  specialSats(s, p, v, Object.keys(d.av), ageIndex(s), VATSKOR[v].namn); // byns egen dryck (steg 10.7.29)
  if (forstaGang(s, 'brygd_' + v)) log(s, `${p.name} lade byns första sats ${d.namn.toLowerCase()} i bryggkaret.`, 'world', [p.id]);
}
// en gång i timmen (steg.ts): satserna jäser när det är varmt nog eller karet står inne, och blir klara
// dt: sekunderna sedan sist (steg 12.1.107)
export function stepBrygg(s: State, dt = 3600) {
  olUpptackt(s); mjodUpptackt(s);
  const varmt = temperature(s) >= BRYGG.kall;
  for (const kar of karen(s)) {
    const sats = kar.sats;
    if (!sats || sats.klar || !(varmt || kar.inne)) continue;
    sats.jas += dt * HOUR / 3600;
    if (sats.jas >= sats.dygn * DAY) { if (sats.sur) { kar.sats = undefined; count(s, 'surSats'); continue; } sats.klar = 1; count(s, 'jast_' + sats.v); } // en sur sats hälls ut
  }
}
export type { VatskaId };
import { TORK, torkarna } from './matlagning';
import { utsadeKrok, vinKrok } from './ratter';
import { nyttVarubruk } from './varubruk';
import { TEK, tillfalleNu, upptack } from './teknik';
import { rnd } from './slump';
import { amountOf, helaAv } from './lager';
import { brannKrok, eldKan, stationBrinner } from './stationseld';
import { specialSats } from './special';
import { ageIndex } from './tid';

// ---------- vätskornas värde (steg 15.1.34, varde.ts) ----------
// en vätska är värd det den görs av och arbetet, som en sak man gör: raden i TILLVERKA som ger den (saften, teet, buljongen),
// satsen i bryggkaret (BRYGD) och bränningen (spriten ur vinet, en sprit per bränning; den vane får två). Det som görs av en
// vätska (osten av mjölken) räknar vätskan bland sitt material. Vattnet och snön är inget arbete och värda inget; mjölken
// står i boskap.ts. Vätskor som också är saker (tjäran, salvan, limmet, brännoljan) har sitt värde som sak, och mognaden
// lägger sitt värde ovanpå (mognadVarde i tunna.ts)
const vatskeUr = new Map<string, Ur | undefined>();
export function vatskaUr(k: string): Ur | undefined {
  if (vatskeUr.has(k)) return vatskeUr.get(k);
  let u: Ur | undefined;
  const t = Object.values(TILLVERKA).find(d => d.ger === k && (!SAKER[k] || d.vatska));
  if (t) u = { av: { ...ettAv(t), ...(t.vatska ? { [t.vatska.v]: t.vatska.n } : {}) }, min: t.min, ger: t.n, tek: t.tek };
  else if (k === 'sprit') u = { av: { vin: BRYGG.brannVin }, min: BRYGG.brannMin + BRYGG.tappMin, ger: 1, tek: 'sprit' };
  else if (BRYGD[k]) u = { av: BRYGD[k]!.av, min: BRYGG.prepMin + BRYGG.tappMin, ger: BRYGD[k]!.ger, tek: BRYGD[k]!.tek };
  vatskeUr.set(k, u);
  return u;
}
import type { Ur } from './varde';
import { TILLVERKA } from './tillverka';

// vattnet till bryggningen (steg 15.1.214): karet hämtar vatten när en sats med vatten skulle bryggas om vattnet fanns
import { receptVattenKrok } from './torst';
receptVattenKrok.vill.push((s, p) => mestITjanst(s, p, 'brygga', () => { const b = bryggVal(s, p, { utanVatten: true }); return b?.act === 'brygga' && !!BRYGD[b.v].vatten ? RECEPTVATTEN : 0; })); // också till företaget hen är anställd i (steg 16.3.239)
