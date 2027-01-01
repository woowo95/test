// Lagarna (system 8.4). En lag är en rad i registret LAGAR: vad den gäller, vilket straff den har från början och hur den väcks av det
// som hänt. Att stifta, ändra och ta bort en lag är frågor i röstsystemet (FRAGOR i rost.ts). Vad som tas upp en kväll väljs ur registret
// TAS_UPP, efter prioritet (steg 8.4.5). En lag läser spelet med `lagGaller`; ett brott i `doma` (styre.ts) får straffet i lagen.
//
// Ur den långa kodkartan (steg 16.1.47):
// Skatten till ledaren under Envälde (`s.delning.ledare`, delningen i lager.ts) och gästabudet. Straffen (`STRAFF_REG`)
// står i styre.ts.
import { HOUR, Person, State } from './typer';
import { tal } from './ord';
import { byId } from './folk';
import { notis } from './notiser';
import { balans } from './balans';
import { clamp, rnd } from './slump';
import { ALDER, ageOf, alive, count, isKin, living, log, relKey } from './folk';
import { senasteRad, kronikaBer } from './historik';
import { FRAGOR, MINISTRAR, ROST, Fraga, rostAv, rostaOm, vikter } from './rost';
import { gruppIntresse } from './grupper';
import { PAB, PABUD, PABUD_FRAGOR, fortroende, hardhetSteg, type Framlaggare, type Pabud, pabudAsikt, pabudFram, pabudFran, pabudOm, pabudSteg, STRAFF_NAMN, ledarHard, legitimitet, ledareOf, styreAv } from './styre';
import { fangelseLedigt } from './fangelse';
import { knows } from './teknik';
import { klanerOf } from './klaner';
import { klanHandelse } from './byrel';
import type { HandelseTyp } from './rykten';
import { alltIByn, iHelaForradet, ownedStock } from './lager';
import { DODSORSAKER } from './liv';
import type { Dodsorsak } from './liv';
import { FOOD } from './saker';
import type { SkriftLag } from './skrift';

export const LAG = balans('lag', {
  skog: 8, // förbudet att fälla nära byn: inom så många rutor från byns område
  fullt: 0.5, // ett nytt lagförslag väger så här mycket när byn har så många lagar den klarar
  naraTak: 0.3, bortVikt: 0.4, // förslaget att ta bort en lag: ogillandet gånger bortVikt, plus naraTak när byn nästan har så många den klarar
  tak: 6, // så många lagar klarar byn utan skrift (steg 8.4.3) ...
  takMinister: 1, // ... och så många fler per minister
  takVisas: 12, // fliken Styre visar högst så många, och taket blir aldrig högre (steg 10.6.10)
  takSkrift: 1, // varje gällande lag som står skriven med samma straff och tal som nu höjer taket så här mycket (steg 10.6.10)
  overTak: 0.15, // över taket efterlevs alla lagar så här mycket sämre per lag
  envalde: 0.5, // över den här Envälde-seden får bara ledaren lägga fram (steg 8.4.4)
  allmoge: -0.1, // under den här får vem som helst med inflytande över inflytande
  inflytande: 1, // den gränsen
  troskel: 0.25, // inget tas upp under den här prioriteten (steg 8.4.5)
  lottMin: 0.01, // en framläggare utan vikt i styret har ändå så här stor lott (steg 15.4.10)
  nedrostat: 3, // det som röstats ned tas inte upp igen på så här många dygn (år i spelet)
  dagsverke: 1.5, // så många gånger fler bygger med en lag om dagsverken
  plikt: 0.2, // arbetsplikten höjer viljan att arbeta för byn så här mycket
  bas: 0.25, viktSamlad: 0.4, viktLeg: 0.5, // hur konsekvent lagarna efterlevs (steg 8.4.9): grunden, hur samlad vikten är och legitimiteten
  stegHardare: 0.5, // Envälde och Fejd över det här gör straffet ett steg hårdare när lagen stiftas
  straffHard: 0.4, // ledaren vill ha ett steg hårdare eller mildare straff i en lag för varje så här mycket hårdheten skiljer sig från lagom (steg 11.12.3)
  lurHandel: 8, // den som är så här skicklig i handel (färdigheten, 0–20) och har lite empati röstar emot lagen mot att lura (steg 15.3.9, 16.1.72)
  pabudBrott: 6, // lagen om påbuden: så många brott mot påbuden som ryktas ger full prioritet (steg 15.4.17)
  fred: 2, // Fred med en granne: prioriteten är klanens ovilja (−inställningen / 100) gånger så här mycket (steg 15.4.8)
  amnesti: 4, // Amnesti: prioriteten är andelen straffade av de vuxna gånger så här mycket (steg 15.4.5)
  rikEmot: 0.4, rikAndel: 1.5, // den som äger mer än rikAndel gånger sin del av byns mat röstar så här mycket emot att förrådet delas lika
});
export const LAG_SKOG = LAG.skog;

const STEGEN = [0, 1, 4, 5, 2, 7, 8, 9, 3, 6]; // ordningen från mildast till hårdast (Fängelse 9 före Utvisning, steg 11.12.3)
// ett straff som kräver något finns bara när kravet är uppfyllt (Straff som kräver något): Fängelse kräver ett fängelse med ledig plats
export const straffKan = (s: State, k: number) => k !== 9 || !!fangelseLedigt(s);
// straffet som går att verkställa nu: lagens, eller det närmaste mildare som går
export function straffNu(s: State, k: number) {
  for (let i = STEGEN.indexOf(k); i >= 0; i--) if (straffKan(s, STEGEN[i])) return STEGEN[i];
  return 0;
}
// d steg hårdare (eller mildare) än k i STEGEN, förbi de straff som inte går nu
export function straffSteg(s: State, k: number, d: number) {
  let i = STEGEN.indexOf(k);
  for (let n = Math.abs(d); n > 0;) { const j = i + Math.sign(d); if (j < 0 || j >= STEGEN.length) break; i = j; if (straffKan(s, STEGEN[i])) n--; }
  while (!straffKan(s, STEGEN[i]) && i > 0) i--;
  return STEGEN[i];
}

// lagarna: en rad per lag. prio = hur väl det som hänt väcker den (0–1). rost = åsikten och intresset, −1 till 1. brott = händelserna som bryter
// mot den. kan = systemet den kräver finns
// handelser (steg 16.3.326) = händelserna i byn som lagen kan ha kommit ur: 'brott' är brotten i raden, annars slag av rader i krönikan.
// Saknas det kommer lagen ur något annat än en händelse (ledarens vilja, kyrkans önskan, ett tomt förråd)
export interface LagDef { handelser?: 'brott' | readonly string[]; fram?: Framlaggare; /* vem som får lägga fram lagen (steg 15.4.1): alla i styret om raden inte säger något */ namn: string; sym: string; text: string; straff: number; brott?: HandelseTyp[]; hardare?: Partial<Record<HandelseTyp, number>>; prio(s: State): number; rost(s: State, p: Person): { v: number; why: string }; kan?(s: State): boolean; tek?: string; om?: string; tal?: Record<string, LagTalDef>; erfar?: LagErfar; kostnad?: number /* hur mycket lagen kostar var och en, som budens storlek (steg 15.4.14) */ }
// egen erfarenhet (steg 15.4.12): händelserna där man själv var den drabbade (brotten om h saknas), dödsorsakerna hos någon nära, och skälet
export interface LagErfar { h?: HandelseTyp[]; dod?: string[]; why: string }
// ett tal i en lag (steg 10.5.4): stegen av tillåtna värden, värdet från början och det var och en vill ha. 0 i stegen kan betyda
// ingen, och ingen är då värt `ingen` (0 för en undre gräns, Infinity för en övre)
export interface LagTalDef { fram?: Framlaggare; /* vem som får lägga fram talet (steg 15.4.3): som lagen om det saknas */ kostnad?: number; /* hur mycket ett steg uppåt kostar var och en, som påbudens kostnad (steg 16.1.75) */ namn: string; ord: string; sym: string; // ord = ordet före talet i gränssnittet ("skatt 10 %", "från 12 år", steg 11.1.26)
  stege: number[]; start: number; ingen?: number; vill(s: State, p: Person): number; visa(v: number): string }
const talEff = (d: LagTalDef, v: number) => v === 0 && d.ingen !== undefined ? d.ingen : v;
// används talet (steg 16.1.19)? Värdet 0 med d.ingen betyder ingen, som i talEff: då står det inte i lagens text
export const talAnvands = (d: LagTalDef, v: number) => !(v === 0 && d.ingen !== undefined);
// platsen i stegen som ligger närmast värdet x
export function talPlats(d: LagTalDef, x: number) {
  let b = 0, bd = Infinity;
  d.stege.forEach((v, i) => { const e = talEff(d, v), dd = e === x ? 0 : Math.abs(e - x); if (dd < bd) { bd = dd; b = i; } });
  return b;
}
// talet k i lagen id som det gäller nu
export const lagTal = (s: State, id: string, k: string) => { const d = LAGAR[id].tal![k]; return talEff(d, s.styre?.lagar?.find(l => l.id === id)?.tal?.[k] ?? d.start); };
const lagTalRa = (s: State, id: string, k: string) => s.styre?.lagar?.find(l => l.id === id)?.tal?.[k] ?? LAGAR[id].tal![k].start;
const dev = (v: number) => (v - 10) / 10;
const antal = (s: State, k: string) => s.stat?.[k] ?? 0;
// äger p mycket mer mat än sin del av byns (lagen om att förrådet delas lika)
function rikPaMat(s: State, p: Person) { return iHelaForradet(() => rikPaMatHela(s, p)); } // hela förrådet, också inom räckhåll
function rikPaMatHela(s: State, p: Person) {
  const egen = ownedStock(s, p), n = Math.max(1, living(s).length);
  let m = 0, alla = 0;
  for (const k of FOOD) { m += egen[k] ?? 0; alla += alltIByn(s, k); }
  return m > 0 && m * n > alla * LAG.rikAndel;
}
export const LAGAR: Record<string, LagDef> = {
  // rånen med våld och gravrånen hör till lagen mot stöld och väcker den som stölderna (steg 15.3.8); båda döms ett steg hårdare
  stoldforbud: { namn: 'Förbud mot stöld', sym: '🖐️', text: 'Den som stjäl eller rånar straffas', straff: 4, brott: ['stold', 'gravstold', 'ran', 'gravran'], hardare: { gravstold: 1, ran: 1, gravran: 1 }, om: 'stölderna', handelser: 'brott', erfar: { why: 'Har själv blivit bestulen' }, prio: s => clamp((antal(s, 'rykte_stold') + antal(s, 'rykte_ran') + antal(s, 'rykte_gravran')) / 4, 0, 1), rost: (_s, p) => ({ v: 0.3 + dev(p.pot.empati) * 0.5, why: 'Vill inte bli bestulen' }) },
  boskapsforbud: { namn: 'Förbud mot boskapsstöld', sym: '🐾', text: 'Den som tar någon annans djur straffas', straff: 4, brott: ['boskapsstold'], om: 'boskapsstölderna', handelser: 'brott', kan: s => (s.tamdjur ?? []).some(d => d.art !== 'hund'), erfar: { why: 'Har själv fått djur stulna' }, prio: s => clamp((antal(s, 'rykte_boskapsstold') + antal(s, 'boskapStulen')) / 3, 0, 1), rost: (s, p) => ({ v: (s.tamdjur ?? []).some(d => d.agare === p.id) ? 0.8 : 0.2 + dev(p.pot.empati) * 0.4, why: (s.tamdjur ?? []).some(d => d.agare === p.id) ? 'Äger djur själv' : 'Vill inte bli bestulen' }) }, // steg 9.8.12
  slagsmalforbud: { namn: 'Förbud mot slagsmål', sym: '🥊', text: 'Den som slår någon straffas', straff: 1, brott: ['sla', 'misshandel'], om: 'slagsmålen', handelser: 'brott', erfar: { why: 'Har själv blivit slagen' }, prio: s => clamp(antal(s, 'rykte_sla') / 8, 0, 1), rost: (_s, p) => ({ v: dev(p.pot.empati) - dev(p.pot.aggression), why: dev(p.pot.aggression) > 0 ? 'Vill kunna göra upp själv' : 'Vill ha lugn i byn' }) },
  drapforbud: { namn: 'Förbud mot dråp', sym: '⚔️', text: 'Den som dödar någon straffas hårt', straff: 3, brott: ['drap'], om: 'ett dråp', handelser: 'brott', erfar: { dod: ['drap'], why: 'Har förlorat någon nära genom våld' }, prio: s => clamp(antal(s, 'rykte_drap') / 1, 0, 1), rost: (_s, p) => ({ v: 0.4 + dev(p.pot.empati) * 0.5 - dev(p.pot.aggression) * 0.3, why: 'Vill inte bli dräpt' }) },
  // lagen mot att lura i byten (steg 15.3.9): väcks när någon lurat andra flera gånger, som stölderna väcker lagen mot stöld
  lurforbud: { namn: 'Förbud mot att lura i byten', sym: '🦊', text: 'Den som lurar någon i ett byte straffas', straff: 4, brott: ['lurade'], om: 'luranden i bytena', handelser: 'brott', erfar: { why: 'Har själv blivit lurad' }, prio: s => clamp(antal(s, 'rykte_lurade') / 4, 0, 1), rost: (_s, p) => { const fiffig = (p.skill.handel ?? 0) > LAG.lurHandel && dev(p.pot.empati) < 0; return { v: fiffig ? -0.4 : 0.2 + dev(p.pot.empati) * 0.4, why: fiffig ? 'Vill göra goda byten' : 'Vill inte bli lurad' }; } },
  arbetsplikt: { kostnad: 2, namn: 'Arbetsplikt', sym: '📜', text: 'Den som kan arbeta ska arbeta', straff: 0, om: 'en vinter med svält', handelser: ['k_svalt'], erfar: { h: [], dod: ['svalt'], why: 'Har förlorat någon nära i svälten' }, prio: s => clamp(antal(s, 'dog av svält') / 2, 0, 1), rost: (_s, p) => ({ v: dev(p.pot.flit), why: dev(p.pot.flit) > 0 ? 'Arbetar ändå' : 'Vill bestämma sin tid själv' }) },
  matdelning: { namn: 'Förrådet delas lika', sym: '📜', text: 'Det man skaffar går till byn', straff: 1, om: 'en vinter med svält', handelser: ['k_svalt'], erfar: { h: [], dod: ['svalt'], why: 'Har förlorat någon nära i svälten' }, prio: s => clamp(antal(s, 'dog av svält') / 3, 0, 1) * (1 + (s.seder.v.gemenskap ?? 0)) / 2, rost: (s, p) => { const rik = rikPaMat(s, p); return { v: dev(p.pot.empati) * 0.5 + (s.seder.v.gemenskap ?? 0) * 0.5 - (rik ? LAG.rikEmot : 0), why: rik ? 'Vill behålla det hen skaffat' : 'Vill att alla får äta' }; } },
  skogsfred: { namn: 'Inte fälla träd nära byn', sym: '🌲', text: `Ingen fäller träd inom ${LAG_SKOG} rutor från byn`, straff: 0, om: 'att skogen tog slut nära byn', prio: s => clamp((s.fallda ?? 0) / 120, 0, 1) * clamp(1 - (s.seder.v.natur ?? 0), 0, 1), rost: (s, p) => ({ v: -(s.seder.v.natur ?? 0) * 0.5 + (p.tag === 'Trähuggare' ? -0.5 : 0.05), why: p.tag === 'Trähuggare' ? 'Hugger trä och vill ha det nära' : 'Vill ha skogen kvar' }) },
  // rusförbudet (steg 15.6.5, syner.ts): en sträng by förbjuder giftsvampen och bolmörten när ruset syns i byn; synriten är fri
  rusforbud: { namn: 'Förbud mot rus', sym: '{sym_yrsel}', text: 'Den som tar giftsvamp eller bolmört straffas', straff: 1, brott: ['rus'], om: 'ruset i byn', handelser: 'brott', kan: s => sedOppen(s, 'rus'),
    prio: s => clamp(s.seder.v.rus ?? 0, 0, 1) * clamp(antal(s, 'rykte_rus') / 4, 0, 1), rost: (s, p) => ({ v: clamp(drarSed(s, p, 'rus'), -1, 1), why: drarSed(s, p, 'rus') > 0 ? 'Vill inte ha ruset i byn' : 'Vill få ta det själv' }) },
  // skatt före silvret (steg 8.4.17); en skatt på rikedomen (steg 10.5.3, skatt.ts)
  skatt: { kostnad: 2, namn: 'Skatt', sym: '📜', text: 'Varje vuxen betalar varje år en del av det hen äger till byns förråd', straff: 4, om: 'att förrådet var tomt', prio: s => clamp(living(s).length / 30, 0, 1) * clamp(1 - (s.delning?.andel ?? 1) * 2, 0, 1), rost: (s, p) => ({ v: (s.seder.v.gemenskap ?? 0) * 0.5 + dev(p.pot.empati) * 0.5 - 0.1, why: 'Tycker att alla ska bidra' }) },
  dagsverke: { kostnad: 2, namn: 'Dagsverken på byns byggen', sym: '📜', text: 'De vuxna hjälper till på byns byggen', straff: 0, om: 'att byggena stod stilla', prio: s => clamp((s.byggen?.filter(b => b.b < 1).length ?? 0) / 60, 0, 1), rost: (s, p) => ({ v: dev(p.pot.flit) * 0.5 + (s.seder.v.arbete ?? 0) * 0.5, why: 'Vill ha husen klara' }) },
  stridsplikt: { kostnad: 2, namn: 'Stridsplikt', sym: '⚔️', text: 'De vuxna ska gå när byn anfalls', straff: 1, om: 'att byn anfölls', handelser: ['anfall', 'k_rovare'], prio: s => clamp((s.stat?.rovarflockar ?? 0) / 3, 0, 1) * clamp((s.seder.v.fejd ?? 0) + (s.seder.v.krig ?? 0) + 0.3, 0, 1), rost: (_s, p) => ({ v: dev(p.pot.mod), why: dev(p.pot.mod) > 0 ? 'Vill försvara byn' : 'Vill inte tvingas i strid' }) }, // steg 8.7.9
  // lagen om påbuden (steg 15.4.17): det ett påbud säger inte om blir ett lagbrott med böter, och byn lyder efter hur väl lagarna efterlevs
  pabudlag: { namn: 'Påbuden ska lydas', sym: '📜', text: 'Den som bryter mot ett påbud döms till böter', straff: 4, brott: ['pabudbrott'], om: 'att många bröt mot påbuden', handelser: 'brott', prio: s => clamp(antal(s, 'rykte_pabudbrott') / LAG.pabudBrott, 0, 1), rost: (s, p) => ({ v: dev(p.pot.flit) * 0.3 + (s.seder.v.rang ?? 0) * 0.4 - 0.05, why: dev(p.pot.flit) > 0 ? 'Vill att påbuden följs' : 'Vill bestämma själv' }) },
  // lagar om rösten (steg 8.4.6)
  rostKvinnor: { namn: 'Kvinnorna röstar inte', sym: '📜', text: 'Bara männen får rösta', straff: 0, om: 'ledarens vilja', prio: s => clamp((s.seder.v.rang ?? 0) - 0.6, 0, 1) * 0.6, rost: (_s, p) => ({ v: p.sex === 'k' ? -1 : dev(p.pot.mod) * 0.5 - dev(p.pot.empati) * 0.5, why: p.sex === 'k' ? 'Vill ha kvar sin röst' : 'Tycker att männen ska bestämma' }) },
  rostEgendom: { namn: 'Bara de med egendom röstar', sym: '💰', text: 'Den som inget äger får inte rösta', straff: 0, om: 'ledarens vilja', prio: s => clamp((s.seder.v.rang ?? 0) - 0.4, 0, 1) * 0.5 * clamp(-(s.seder.v.gemenskap ?? 0), 0, 1), rost: (s, p) => ({ v: agerNagot(s, p) ? 0.2 : -1, why: agerNagot(s, p) ? 'Äger något' : 'Äger inget' }) },
  rostStraffade: { namn: 'De straffade röstar inte', sym: '📜', text: 'Den som straffats hårt förlorar rösten', straff: 0, om: 'brotten i byn', handelser: ['k_ratt', 'k_utvisad'], prio: s => clamp(antal(s, 'straff') / 12, 0, 1) * 0.6, rost: (_s, p) => ({ v: 0.2 - (p.straffad ? 1 : 0), why: p.straffad ? 'Har själv straffats' : 'Vill inte att brottslingar bestämmer' }) },
  ledarBunden: { namn: 'Ledaren väger inte mer än hälften', sym: '⚖️', text: 'Ledarens vikt är begränsad', straff: 0, om: 'missnöjet med ledaren', prio: s => clamp(living(s).reduce((a, p) => a + (p.missnoje ?? 0), 0) / Math.max(1, living(s).length) * 2, 0, 1) * clamp(s.seder.v.rang ?? 0, 0, 1), rost: (s, p) => ({ v: p.id === s.styre?.ledare ? -1 : 0.3, why: p.id === s.styre?.ledare ? 'Vill behålla sin makt' : 'Vill ha en röst som räknas' }) },
};
const agerNagot = (s: State, p: Person) => (s.ting ?? []).some(t => t.agare === p.id);
// har p själv drabbats (steg 15.4.12): ur intrycken (en händelse i h där p var den det gällde) och ur sorgen (någon nära dog av en orsak i dod)
export function drabbadAv(s: State, p: Person, h: readonly HandelseTyp[], dod: readonly string[] = []) {
  if (h.length && p.intryck?.some(e => e.bev?.some(b => b.mot === p.id && h.includes(b.h)))) return true;
  return !!dod.length && !!p.sorg?.some(g => { const q = g.vem !== undefined ? byId(s, g.vem) : undefined; return !!q?.cause && dod.some(k => q.cause!.startsWith(DODSORSAKER[k as Dodsorsak].text)); });
}
// erfarenhetens del i rösten om lagen id: ROST.erfarenhet för den som själv drabbats av det lagen kom ur
export function lagErfarenhet(s: State, p: Person, id: string) {
  const e = LAGAR[id].erfar;
  return e && drabbadAv(s, p, e.h ?? LAGAR[id].brott ?? [], e.dod) ? { v: ROST.erfarenhet, why: e.why } : undefined;
}

// händelsen en lag kom ur (steg 16.3.326): när den hände, dess text, och den det gällde (gärningsmannen och offret, när den är ett brott)
// eller radens slag i krönikan
export interface LagHandelse { t: number; text: string; ids?: number[]; slag?: string }
// den senaste händelsen av dem som raden för lagen räknar, eller ingen
export function lagHandelse(s: State, id: string): LagHandelse | undefined {
  const d = LAGAR[id], h = d.handelser;
  if (!h) return undefined;
  if (h === 'brott') return (d.brott ?? []).flatMap(b => s.senasteBrott?.[b] ?? []).sort((a, b) => b.t - a.t)[0];
  const r = senasteRad(s, h);
  return r && { t: r[0], text: r[1], slag: r[2] };
}
// avNamn = namnet på den som lade fram lagen, när hen inte finns kvar i byns minne; ur = händelsen den kom ur
export interface Lag { id: string; t: number; straff: number; av: number; avNamn?: string; om: string; ur?: LagHandelse; tal?: Record<string, number> } // tal = lagens tal som ändrats (steg 10.5.4)
export const lagarNu = (s: State): Lag[] => s.styre?.lagar ?? [];
export const lagGaller = (s: State, id: string) => !!s.styre?.lagar?.some(l => l.id === id);
// står lagen skriven (steg 10.6.10): på en sten, ett blad eller i en bok, med samma straff och tal som nu
const sammaTal = (a?: Record<string, number>, b?: Record<string, number>) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {});
const passar = (k: SkriftLag | undefined, l: Lag) => !!k && k.id === l.id && k.straff === l.straff && sammaTal(k.tal, l.tal);
// var lagen står skriven: på en sten, på ett blad, i en bok (fliken Styre)
export const skrivenVar = (s: State, l: Lag) => [...(s.runstenar?.some(r => passar(r.lag, l)) ? ['på en sten'] : []), ...(s.ting?.some(t => passar(t.skrift?.lag, l)) ? ['på ett blad'] : []), ...(s.ting?.some(t => !!t.delar?.some(k => passar(k.lag, l))) ? ['i en bok'] : [])];
export const skrivenLag = (s: State, l: Lag) => skrivenVar(s, l).length > 0;
// taket (steg 8.4.3): minnet, ministrarna och de skrivna lagarna (steg 10.6.10), aldrig över takVisas
export const lagTakDelar = (s: State) => ({ minne: LAG.tak, ministrar: LAG.takMinister * Object.keys(s.styre?.ministrar ?? {}).length, skrivna: LAG.takSkrift * lagarNu(s).filter(l => skrivenLag(s, l)).length });
export const lagTak = (s: State) => { const d = lagTakDelar(s); return Math.min(LAG.takVisas, d.minne + d.ministrar + d.skrivna); };
// hardare = brotten som döms så många steg hårdare än lagens straff (stölden ur en grav, steg 13.1.4)
export const lagForBrott = (s: State, h: HandelseTyp) => lagarNu(s).find(l => (LAGAR[l.id].brott ?? []).includes(h));
// den som inte får rösta (steg 8.4.6)
export function utanRost(s: State, p: Person) {
  if (p.straffad && lagGaller(s, 'rostStraffade')) return true;
  if (p.utanRost) return true;
  if (p.sex === 'k' && lagGaller(s, 'rostKvinnor')) return true;
  return lagGaller(s, 'rostEgendom') && !agerNagot(s, p);
}
// hur konsekvent lagarna efterlevs (steg 8.4.9): hur samlad vikten är och legitimiteten, sämre över taket
export function efterlevs(s: State) {
  const v = vikter(s), n = v.length, h = v.reduce((a, x) => a + x.andel * x.andel, 0), samlad = n > 1 ? (h - 1 / n) / (1 - 1 / n) : 1, over = Math.max(0, lagarNu(s).length - lagTak(s));
  return clamp(LAG.bas + LAG.viktSamlad * samlad + LAG.viktLeg * legitimitet(s).v - LAG.overTak * over, 0, 1);
}
// straffet när lagen stiftas: radens, ett steg hårdare med Envälde och Fejd
// och steget domarens påbud Straffens hårdhet lägger till (steg 15.4.5); lagarna som redan gäller behåller sitt straff
const startStraff = (s: State, id: string) => straffSteg(s, LAGAR[id].straff, ((s.seder.v.rang ?? 0) + (s.seder.v.fejd ?? 0) > LAG.stegHardare ? 1 : 0) + hardhetSteg(s));
// det straff ledaren l vill ha i lagen id (steg 11.12.3): radens, ett steg för varje LAG.straffHard som hårdheten skiljer sig från lagom
const ledarStraff = (s: State, l: Person, id: string) => straffSteg(s, LAGAR[id].straff, Math.trunc((ledarHard(s, l) - 1) / LAG.straffHard));

// ---------- frågorna (steg 8.3.1 och 8.4.1–8.4.2) ----------
// ---------- vem som får lägga fram (steg 8.4.4) ----------
export function framlaggare(s: State): Person[] {
  const l = ledareOf(s), r = s.seder.v.rang ?? 0;
  if (!l) return [];
  if (r >= LAG.envalde) return [l];
  const ut = [l, ...Object.values(s.styre?.ministrar ?? {}).map(id => living(s).find(p => p.id === id)).filter((p): p is Person => !!p)];
  if (r <= LAG.allmoge) for (const x of vikter(s)) if (x.w >= LAG.inflytande && ageOf(x.p, s.now) >= ALDER.vuxen && !ut.includes(x.p)) ut.push(x.p);
  return ut;
}

// får p, som sitter i styret, lägga fram det raden gäller (Framläggarna, steg 15.4.1): alla i styret, eller ledaren och de namngivna
// ministrarna. Saknar byn ministern kan ingen lägga fram hens påbud
export function farLaggaFram(s: State, p: Person, fram: Framlaggare = 'alla') {
  if (fram === 'alla') return true;
  return fram.some(r => r === 'ledaren' ? ledareOf(s) === p : s.styre?.ministrar?.[r] === p.id);
}
// ---------- vad som tas upp (steg 8.4.5) ----------
// namnet på en levande eller död, också när den döda inte finns kvar i folket (namnet i någons intryck)
const personNamn = (s: State, id: number) => byId(s, id)?.name ?? s.people.flatMap(p => p.intryck ?? []).find(e => e.om === id)?.namn ?? '';
export interface LagForslag { fr: Fraga; prio: number; varfor: string }
// den som är straffad nu: utan röst, utan vård, i samhällstjänst eller straffad hårt (Amnesti, steg 15.4.5)
export const straffadNu = (s: State, p: Person) => !!p.straffad || !!p.utanRost || (p.utanVard ?? 0) > s.now || (p.tjanst ?? 0) > s.now;
export const TAS_UPP: { id: string; lista(s: State, p: Person): LagForslag[] }[] = [
  // posten prövas (steg 15.4.9): den i styret som har lågt förtroende för en minister lägger fram det, med sin misstro som prioritet
  { id: 'provning', lista: (s, p) => Object.entries(s.styre?.ministrar ?? {}).flatMap(([post, id]) => {
    const m = byId(s, id), def = MINISTRAR[post];
    if (!m || !alive(m) || m === p || !def) return [];
    const mis = Math.min(1, -fortroende(s, p, m));
    if (mis <= 0) return [];
    const k = def.vem(s, m);
    return k ? [{ fr: { f: 'provning', d: { post, id: m.id, namn: m.name, kand: k.id, kandNamn: k.name }, fram: p.id }, prio: mis, varfor: `${p.name} litar inte på ${m.name} som ${def.namn.toLowerCase()}` }] : [];
  }) },
  // Fred med en granne (steg 15.4.8): talsmannen, för den klan som ser sämst på byn och som byn inte redan slutit fred med
  { id: 'fred', lista: (s, p) => {
    if (s.styre?.ministrar?.talsman !== p.id || FRAGOR.fred.rost(s, p, {}).v <= 0) return [];
    const k = klanerOf(s).filter(x => x.fred === undefined && x.inst < 0).sort((a, b) => a.inst - b.inst)[0];
    return k ? [{ fr: { f: 'fred', d: { klan: k.id }, fram: p.id }, prio: clamp(-k.inst / 100 * LAG.fred, 0, 1), varfor: `${p.name} vill sluta fred med ${k.namn}` }] : [];
  } },
  // Amnesti (steg 15.4.5): domaren lägger fram den när hen själv vill (åsikten som en röst) och andelen straffade av de vuxna är stor
  { id: 'amnesti', lista: (s, p) => {
    if (s.styre?.ministrar?.domare !== p.id) return [];
    const vuxna = living(s).filter(q => ageOf(q, s.now) >= ALDER.vuxen), n = vuxna.filter(q => straffadNu(s, q)).length;
    const fr: Fraga = { f: 'amnesti', d: {}, fram: p.id };
    if (!n || rostAv(s, p, fr).v <= 0) return [];
    return [{ fr, prio: clamp(n / Math.max(1, vuxna.length) * LAG.amnesti, 0, 1), varfor: `${p.name} vill ge de straffade en ny chans` }];
  } },
  // ett påbud är en fråga med ett eller flera tal (steg 12.1.27, PABUD_FRAGOR): den som får lägga fram föreslår alla talen så som hen
  // själv vill ha dem, när något av dem skiljer sig nog från det som gäller
  // ett påbud (steg 12.1.27 och 15.4.1): den som får lägga fram det (fram på påbudets rad) och vars åsikt ligger minst ROST.skillnad från
  // det som gäller föreslår steget närmast sin åsikt, ett tal i taget. Prioriteten är stegets längd gånger påbudets allvar
  { id: 'pabud', lista: (s, p) => PABUD_FRAGOR.filter(f => PABUD[f.tal[0]!].kan?.(s) !== false && farLaggaFram(s, p, pabudFram(f))).flatMap(f => { // kan: det påbudet verkar i finns (steg 15.4.2)
    // ett påbud som pekar ut en person (tystnaden, steg 10.4.10): en annan person börjar från noll
    const o = pabudOm(s, f, p);
    if (!o) return [];
    const pd = o.om === undefined ? {} : { om: o.om, namn: personNamn(s, o.om) };
    const forslag = (tal: readonly Pabud[]): LagForslag[] => {
      const nya: Record<string, number> = {};
      let prio = 0;
      for (const k of tal) {
        const d = PABUD[k], egen = pabudAsikt(s, p, k, o.om), fran = pabudFran(s, k, o.om), steg = pabudSteg(d, egen);
        nya[k] = steg;
        if (Math.abs(egen - fran) >= ROST.skillnad) prio = Math.max(prio, Math.abs(steg - fran) * (d.allvar ?? PAB.allvar));
      }
      if (prio <= 0) return [];
      const hav = tal.every(k => nya[k] === 0), namn = f.tal.length > 1 && tal.length === 1 ? `${f.namn.toLowerCase()} (${PABUD[tal[0]!].namn.toLowerCase()})` : f.namn.toLowerCase();
      return [{ fr: { f: 'pabud', d: { k: f.id, ...nya, ...pd }, fram: p.id }, prio, varfor: `${p.name} vill ${hav ? 'häva' : 'ändra'} påbudet om ${namn}${o.om !== undefined ? ` om ${pd.namn}` : ''}` }];
    };
    return f.forSig ? f.tal.flatMap(k => forslag([k])) : forslag(f.tal);
  }) },
  { id: 'nylag', lista: (s, p) => knows(p, 'lag') ? Object.keys(LAGAR).flatMap(id => {
    if (!farLaggaFram(s, p, LAGAR[id].fram) || lagGaller(s, id) || LAGAR[id].kan?.(s) === false || (LAGAR[id].tek && !knows(p, LAGAR[id].tek!)) || LAGAR[id].rost(s, p).v <= 0) return [];
    const full = lagarNu(s).length >= lagTak(s) ? LAG.fullt : 1;
    return [{ fr: { f: 'nylag', d: { id }, fram: p.id }, prio: LAGAR[id].prio(s) * full, varfor: LAGAR[id].om ? `${p.name} vill ha en lag efter ${LAGAR[id].om}` : `${p.name} tycker att byn behöver en lag` }];
  }) : [] },
  // ett tal i en lag som gäller (steg 10.5.4): den som får lägga fram föreslår platsen i stegen närmast sitt eget
  { id: 'lagtal', lista: (s, p) => lagarNu(s).flatMap(l => Object.entries(LAGAR[l.id].tal ?? {}).flatMap(([k, d]) => {
    if (!farLaggaFram(s, p, d.fram ?? LAGAR[l.id].fram)) return [];
    const iE = talPlats(d, d.vill(s, p)), iO = d.stege.indexOf(lagTalRa(s, l.id, k));
    return iE !== iO ? [{ fr: { f: 'lagtal', d: { id: l.id, k, v: d.stege[iE] }, fram: p.id }, prio: clamp(Math.abs(iE - iO) / 3, 0, 1), varfor: `${p.name} vill ändra ${d.namn} i lagen ${LAGAR[l.id].namn.toLowerCase()}` }] : [];
  })) },
  // ett annat straff i en lag som gäller (steg 11.12.3): ledaren föreslår det straff som passar hens hårdhet
  { id: 'lagstraff', lista: (s, p) => p !== ledareOf(s) ? [] : lagarNu(s).flatMap(l => {
    if (!LAGAR[l.id].straff && !LAGAR[l.id].brott) return []; // lagar utan straff (rösten, arbetsplikten) ändras inte så
    const ny = ledarStraff(s, p, l.id), d = Math.abs(STEGEN.indexOf(ny) - STEGEN.indexOf(l.straff));
    return ny !== l.straff ? [{ fr: { f: 'lagstraff', d: { id: l.id, ny }, fram: p.id }, prio: clamp(d / 3, 0, 1), varfor: `${p.name} vill ha ett ${STEGEN.indexOf(ny) > STEGEN.indexOf(l.straff) ? 'hårdare' : 'mildare'} straff i lagen ${LAGAR[l.id].namn.toLowerCase()}` }] : [];
  }) },
  { id: 'bortlag', lista: (s, p) => lagarNu(s).filter(l => farLaggaFram(s, p, LAGAR[l.id].fram)).flatMap(l => {
    const v = LAGAR[l.id].rost(s, p).v, nara = lagarNu(s).length >= lagTak(s) - 1 ? LAG.naraTak : 0;
    return v < 0 ? [{ fr: { f: 'bortlag', d: { id: l.id }, fram: p.id }, prio: -v * LAG.bortVikt + nara, varfor: `${p.name} tycker illa om lagen` }] : [];
  }) },
];
export const nyckelFor = (fr: Fraga) => fr.f + ':' + JSON.stringify(fr.d); // samma fråga
const nyckel = nyckelFor;
// det p själv helst vill lägga fram: det med högst prioritet i hens egen lista, över tröskeln och inte nyss nedröstat
export function egetForslag(s: State, p: Person): LagForslag | undefined {
  const ned = styreAv(s).nedrostat ?? {};
  let bast: LagForslag | undefined;
  for (const r of TAS_UPP) for (const f of r.lista(s, p)) {
    if (f.prio < LAG.troskel || (ned[nyckel(f.fr)] ?? 0) > s.now) continue;
    if (!bast || f.prio > bast.prio) bast = f;
  }
  return bast;
}
// lotten (steg 15.4.10): bland framläggarna (framlaggare, vem som får lägga fram) som har något över tröskeln lottas en, vägd med
// var och ens vikt i styret, och den lägger fram det hen själv prioriterar högst. Lotten dras med byns följd lott
export function lottaFram(s: State): LagForslag | undefined {
  const andel = new Map(vikter(s).map(x => [x.p, x.andel]));
  const kand = framlaggare(s).flatMap(p => { const f = egetForslag(s, p); return f ? [{ f, w: Math.max(andel.get(p) ?? 0, LAG.lottMin) }] : []; });
  if (kand.length < 2) return kand[0]?.f;
  let x = rnd(s, 'lott') * kand.reduce((a, k) => a + k.w, 0);
  for (const k of kand) if ((x -= k.w) < 0) return k.f;
  return kand[kand.length - 1].f;
}
// en kväll: lotten avgör vem som lägger fram, och det hen vill tas upp
export function tasUppKvall(s: State) {
  const st = styreAv(s), ned = (st.nedrostat ??= {});
  const bast = lottaFram(s);
  if (!bast) return false;
  const gick = rostaOm(s, bast.fr);
  if (!gick) ned[nyckel(bast.fr)] = s.now + LAG.nedrostat * 24 * HOUR;
  const o = st.roster?.[st.roster.length - 1];
  if (o) o.varfor = bast.varfor;
  return true;
}

export const budgetBortKrok: { f?: (s: State) => void } = {};
// raderna i FRAGOR som hör till lagarna läggs till när allt är laddat (steg.ts)
export function lagRegister() {
FRAGOR.nylag = {
  namn: (_s, d) => `Ny lag: ${LAGAR[d.id as string].namn}`, om: (_s, d) => LAGAR[d.id as string].text, krets: 'byn',
  rost: (s, p, d) => LAGAR[d.id as string].rost(s, p),
  kostnad: (_s, d) => LAGAR[d.id as string].kostnad ?? 0, // (steg 15.4.14)
  erfarenhet: (s, p, d) => lagErfarenhet(s, p, d.id as string), // den drabbade vill ha lagen (steg 15.4.12)
  gor: (s, d, fram) => {
    const id = d.id as string, def = LAGAR[id], st = styreAv(s), ur = lagHandelse(s, id);
    (st.lagar ??= []).push({ id, t: s.now, straff: startStraff(s, id), av: fram?.id ?? -1, ...(fram ? { avNamn: fram.name } : {}), om: def.om ?? '', ...(ur ? { ur } : {}) });
    count(s, 'lag_ny');
    const t = `Byn stiftade en lag: ${def.namn.toLowerCase()}.`;
    log(s, t, 'world', fram ? [fram.id] : []); kronikaBer(s, 'k_nyLag', fram?.id ?? 0, { lag: def.namn.toLowerCase(), fram: fram?.name, antal: st.lagar!.length > 1 ? tal(st.lagar!.length) : undefined }); notis(s, 'lag', t, fram ? [fram.id] : []); // (steg 12.1.137)
  },
};
FRAGOR.bortlag = {
  namn: (_s, d) => `Ta bort lagen: ${LAGAR[d.id as string].namn}`, om: (_s, d) => LAGAR[d.id as string].text, krets: 'byn',
  rost: (s, p, d) => { const r = LAGAR[d.id as string].rost(s, p); return { v: -r.v, why: r.v < 0 ? r.why : 'Vill behålla lagen' }; },
  kostnad: (_s, d) => -(LAGAR[d.id as string].kostnad ?? 0), // att ta bort lagen lättar bördan (steg 15.4.14)
  erfarenhet: (s, p, d) => { const e = lagErfarenhet(s, p, d.id as string); return e && { v: -e.v, why: e.why }; }, // och vill behålla den (steg 15.4.12)
  gor: (s, d) => { const st = styreAv(s); st.lagar = st.lagar?.filter(l => l.id !== d.id); count(s, 'lag_bort'); if (d.id === 'skatt') { for (const p of s.people) p.skatteskuld = undefined; budgetBortKrok.f?.(s); } /* skulden stryks (steg 10.5.5), och budgeten försvinner (steg 10.5.7) */ log(s, `Byn tog bort lagen: ${LAGAR[d.id as string].namn.toLowerCase()}.`, 'world'); },
};
// ett tal i en lag (steg 10.5.4): var och en röstar efter om det nya ligger närmare det hen vill än det gamla
FRAGOR.lagtal = {
  namn: (_s, d) => { const td = LAGAR[d.id as string].tal![d.k as string]; return `${LAGAR[d.id as string].namn}: ${td.namn} ${td.visa(d.v as number)}`; }, om: (_s, d) => LAGAR[d.id as string].text, krets: 'byn',
  andr: (s, d) => ({ k: `lagtal:${d.id}:${d.k}`, fran: lagTalRa(s, d.id as string, d.k as string), till: d.v as number }), // från vad och till vad (steg 11.1.28)
  // kostnaden (steg 16.1.75): talets kostnad gånger hur många steg det flyttas, positiv uppåt och negativ nedåt
  kostnad: (s, d) => { const td = LAGAR[d.id as string].tal![d.k as string]; return (td.kostnad ?? 0) * (td.stege.indexOf(d.v as number) - td.stege.indexOf(lagTalRa(s, d.id as string, d.k as string))); },
  rost: (s, p, d) => {
    const td = LAGAR[d.id as string].tal![d.k as string], iE = talPlats(td, td.vill(s, p)), iO = td.stege.indexOf(lagTalRa(s, d.id as string, d.k as string)), iN = td.stege.indexOf(d.v as number);
    const v = Math.abs(iE - iO) > Math.abs(iE - iN) ? 0.5 : Math.abs(iE - iO) < Math.abs(iE - iN) ? -0.5 : -0.05;
    return { v, why: v > 0 ? `Vill ha ${td.namn} ${td.visa(td.stege[iE])}` : 'Tycker att det är bra som det är' };
  },
  gor: (s, d, fram) => {
    const l = s.styre?.lagar?.find(x => x.id === d.id), td = LAGAR[d.id as string].tal![d.k as string];
    if (!l) return;
    const fore = lagTalRa(s, l.id, d.k as string);
    (l.tal ??= {})[d.k as string] = d.v as number;
    count(s, 'lag_tal');
    const led = ledareOf(s), ensam = !!led && (vikter(s).find(x => x.p === led)?.andel ?? 0) > 0.5;
    const t = `${ensam ? `${led!.name} påbjöd en ändring av` : 'Byn ändrade'} lagen ${LAGAR[l.id].namn.toLowerCase()}: ${td.namn} är nu ${td.visa(d.v as number)} (förut ${td.visa(fore)}).`;
    log(s, t, 'world', fram ? [fram.id] : []); kronikaBer(s, 'k_lagtal', fram?.id ?? 0, { lag: LAGAR[l.id].namn.toLowerCase(), tal: td.namn, nu: td.visa(d.v as number), fore: td.visa(fore), ledare: ensam ? led!.name : undefined, fram: fram?.name });
  },
};
// ett annat straff i en lag (steg 11.12.3): ett hårdare straff vill den aggressiva ha och ett mildare den med empati
FRAGOR.lagstraff = {
  namn: (_s, d) => `Ändra straffet: ${LAGAR[d.id as string].namn}`, om: (_s, d) => LAGAR[d.id as string].text, krets: 'byn',
  andr: (s, d) => ({ k: `lagstraff:${d.id}`, fran: s.styre?.lagar?.find(x => x.id === d.id)?.straff ?? 0, till: d.ny as number }),
  rost: (s, p, d) => {
    const nu = s.styre?.lagar?.find(x => x.id === d.id)?.straff ?? 0, hardare = STEGEN.indexOf(d.ny as number) > STEGEN.indexOf(nu), v = (dev(p.pot.aggression) - dev(p.pot.empati)) * (hardare ? 1 : -1) * 0.5;
    return { v, why: v > 0 ? `Vill ha ett ${hardare ? 'hårdare' : 'mildare'} straff` : 'Tycker att straffet är bra som det är' };
  },
  gor: (s, d, fram) => {
    const l = s.styre?.lagar?.find(x => x.id === d.id);
    if (!l) return;
    const forut = STEGEN.indexOf(l.straff);
    l.straff = straffSteg(s, d.ny as number, hardhetSteg(s)); count(s, 'lag_straff'); // Straffens hårdhet (steg 15.4.5)
    const t = `Byn ändrade straffet i lagen ${LAGAR[l.id].namn.toLowerCase()} till ${STRAFF_NAMN[l.straff].toLowerCase()}.`, nu = STEGEN.indexOf(l.straff);
    log(s, t, 'world', fram ? [fram.id] : []); kronikaBer(s, 'k_lagstraff', fram?.id ?? 0, { lag: LAGAR[l.id].namn.toLowerCase(), straff: STRAFF_NAMN[l.straff].toLowerCase(), hardare: nu === forut ? undefined : nu > forut });
  },
};
// Fred med en granne (steg 15.4.8): en fråga per klan, som talsmannen lägger fram när klanen ser illa på byn. Ett ja höjer klanens
// inställning till byn med BYREL.fredslut, en gång
FRAGOR.fred = {
  namn: (s, d) => `Fred med ${klanerOf(s).find(k => k.id === d.klan)?.namn ?? 'grannen'}`, egna: (s, d) => klanerOf(s).filter(k => k.id === d.klan).map(k => k.namn), om: () => 'Byn sträcker ut handen till grannen', krets: 'byn',
  rost: (_s, p) => { const v = dev(p.pot.empati) * 0.5 - dev(p.pot.aggression) * 0.4 + 0.1; return { v, why: v > 0 ? 'Vill ha fred' : 'Litar inte på grannen' }; },
  // det egna intresset (steg 15.4.16): den som har förlorat släkt till klanen (dodKlan, satt när någon från klanen dödade hen i striden) förlorar på freden
  intresse: (s, p, d) => d.klan !== undefined && s.people.some(q => q.dodKlan === d.klan && q !== p && (isKin(p, q) || p.partner === q.id)) ? { v: -1, why: `Har förlorat släkt till ${klanerOf(s).find(k => k.id === d.klan)?.namn ?? 'grannen'}` } : undefined,
  gor: (s, d, fram) => {
    const k = klanerOf(s).find(x => x.id === d.klan);
    if (!k) return;
    k.fred = s.now; klanHandelse(s, k, 'fredslut'); count(s, 'fredslut');
    const t = `Byn slöt fred med ${k.namn}.`;
    log(s, t, 'world', fram ? [fram.id] : []); kronikaBer(s, 'k_fred', k.id, { by: k.namn });
  },
};
// Amnesti (steg 15.4.5): ett ja tar bort straffet för alla i byn som är straffade, utan röst, utan vård eller i samhällstjänst
FRAGOR.amnesti = {
  namn: () => 'Amnesti för de straffade', om: () => 'Alla som straffats får tillbaka sin röst, sin vård och sin tid', krets: 'byn',
  rost: (_s, p) => { const v = dev(p.pot.empati) * 0.5 - dev(p.pot.aggression) * 0.3 - 0.1; return { v, why: v > 0 ? 'Vill ge dem en ny chans' : 'Straffet ska stå fast' }; },
  intresse: (s, p) => gruppIntresse(s, p, { straffad: 1, straffadSlakt: 1, drabbad: -1 }), // de straffade och deras släkt vinner, den drabbade förlorar (steg 15.4.16)
  gor: (s, _d, fram) => {
    let n = 0;
    for (const p of living(s)) if (straffadNu(s, p)) { p.straffad = undefined; p.utanRost = undefined; p.utanVard = undefined; p.tjanst = undefined; n++; }
    count(s, 'amnesti');
    const t = `Byn gav amnesti, och ${n === 1 ? 'en straffad' : `${n} straffade`} fick tillbaka det de förlorat.`;
    log(s, t, 'world', fram ? [fram.id] : []); kronikaBer(s, 'k_amnesti', fram?.id ?? 0, { vilka: n === 1 ? 'en straffad' : `${tal(n)} straffade`, fram: fram?.name });
  },
};
// skulden på tinget vid Allmoge (steg 8.4.7): var och en röstar efter vad hen vet och vad hen tycker om den anklagade
FRAGOR.skuld = {
  namn: (_s, d) => `Är ${d.namn} skyldig?`, krets: 'byn',
  rost: (s, p, d) => { const op = s.rels[relKey(p.id, d.om as number)]?.op ?? 0, vet = p.intryck?.some(e => e.om === d.om && e.bev?.length) ? 0.5 : 0; return { v: vet + 0.1 - op / 200, why: vet ? 'Vet vad som hände' : op > 20 ? `Litar på ${d.namn}` : 'Tror på anklagelsen' }; },
  gor: () => {},
};

}
import { drarSed } from './seder';
import { sedOppen } from './styre';
