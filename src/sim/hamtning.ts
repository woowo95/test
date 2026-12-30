// ---------- hämtningen (steg 9.2.43 och 11.1.74, Hämtningen i designdokumentet) ----------
// Inget svävar. Den som tar något ur förrådet når bara stackarna inom räckhåll (LAGER.rackvidd, lager.ts). Den som kommer fram
// till sitt arbete och inte har materialet inom räckhåll går därför först till den närmaste stacken där det ligger, tar det
// (som eget, byns, gåva eller stöld, behov.ts takeMaterial), går till nästa stack om det inte räckte och bär det sedan till
// platsen, där arbetet tar det hen bär först. Det som blir över bärs tillbaka till förrådet när arbetet är klart, och den
// som avbryts lägger ner det där hen står.
// HAMTAS är registret: vad varje arbete tar vid sin plats. byns = till byns eld eller hus (byns först, takeOrder)
import { Act, HOUR, Person, State, Task } from './typer';
import { farHjalpaMed, getable, getable1, takeFri, takeMaterial } from './behov';
import { count } from './folk';
import { halvOf } from './agande';
import { farTaSjalv, amountOf, arbetsplats, capacity, dropLoad, farTa, iBordan, iHelaForradet, iRackhall, iRackvidd, load, helaAv, narmasteMed, platsKrok, ownsId, rymsVid, use, type Uttag, vedIBordan, familjensMat, forstaMat, forstaMatUr } from './lager';
import { skoljtVid, vardHamtas } from './halsa';
import { fartVid, halvbyggd, nastaAv, stationBorja, stationDef, tillbehorDef } from './stationer';
import { PROJEKT } from './projekt';
import { DORRAR, type DorrSlag } from './byggnad';
import { troOf } from './religion';
import { addDel, kyrkaId, sumOf } from './egendom';
import { SAKER, isTool } from './saker';
import { iBorda } from './utrustning';
import { DJURARTER, GORS, REP_TIMME, borjaTool, djurKvar, forstRuttnar, verktygFor } from './redskap';
import { REST, RESTER, resterFor } from './rester';
import { farorNu, heligtAvstar } from './kultlatt';
import { fattasAv, villHaAv } from './forradsmal';
import { agareFor, arbetarAt } from './tjanst';
import { handelsTill } from './handel';
import { tandHamtas } from './eld';
import { ritualMat } from './kult';
import { eldBransle, eldaVed } from './stationseld';
import { BAK, festRecept, grillHamtas, kokRecept, STEK, stekRecept, torkHamtas } from './matlagning';
import { RATT } from './ratter';
import { GRODOR, odlaHamtas, STAKET, skrammaHar } from './odling';
import { forsokHamtas } from './teknik';
import { gravaHamtas, gravbesokHamtas, gravvardHamtas } from './grav';
import { foderFor, tamdjurOf } from './tamdjur';
import { ortSattaVal } from './kruka';
import { BRYGD, BRYGG, bryggVal } from './brygg';
import { SKRIFT } from './skriftTal';
import { iPackningen, resaHamtas } from './resa';
import { fargaHamtas } from './farg';

// fri = saken förblir ägarens (maten som grillas och äts): hen tar bara det hen får ta utan att be om det, sitt
// eget, familjens och byns (farTa i lager.ts, steg 16.3.497), och valet räknar med samma sak
// valfri = arbetet går att göra utan det som hämtas (förbandet, komposten): kanHamtas frågar inte efter det
// exakt = bara slagen i av, inte det som kan användas i stället (ERSATT): det torkade går inte att torka
// atAgaren = arbetet görs åt den som äger det som hämtas (slakten, steg 16.3.570): allt utom kyrkans får hämtas, det behåller sin ägare i
// bördan och räknas inte som taget
export interface Hamtas { fri?: true; atAgaren?: true; valfri?: true; exakt?: true; av: (s: State, p: Person, tk: Task) => Record<string, number> | undefined; torr?: (s: State, p: Person, tk: Task) => string | undefined; /* slaget som ska vara torrt: det räknas och tas bara ur torra högar (torrVed, steg 16.3.291) */ borja?: (s: State, p: Person, tk: Task) => void; /* när hämtningen börjar (stationen påbörjas, steg 15.1.43) */ byns?: boolean; fran?: (s: State, p: Person, tk: Task) => Fran; direkt?: true; lagg?: (s: State, p: Person, tk: Task) => void; hinner?: (s: State, p: Person, tk: Task, dit: { x: number; y: number }) => boolean } // lagg = det som bars till platsen mellan två vändor läggs så i stället för på marken (packningen) // hinner = hämtningen väger tiden: går hen till stacken eller till platsen med det hen har (steg 15.1.189) // direkt = hämtningen börjar när uppgiften väljs, inte när hen är framme (larmet: platsen i raden flyttas medan hen går, steg 15.1.189) // fran = den som äger det (en tro, steg 10.3.19), för alla slag eller per slag
// vems det som hämtas är: en ägare för allt, eller per slag en ägare och hur många av dem som är hens (resten tas som vanligt)
export type Fran = number | Record<string, [number, number]> | undefined;
// ägaren att leta efter i stackarna: den vars del av slaget k ännu inte hämtats
const agareAv = (fran: Fran, k: string, tk: Task) => typeof fran !== 'object' ? fran : fran[k] && (tk.ag?.[k]?.[fran[k]![0]] ?? 0) < fran[k]![1] - 1e-9 ? fran[k]![0] : undefined;
const agareAlla = (fran: Fran, slag: string[], tk: Task) => typeof fran !== 'object' ? fran : Object.fromEntries(slag.flatMap(k => { const a = agareAv(fran, k, tk); return a === undefined ? [] : [[k, a]]; }));
export const HAMTAS: Partial<Record<Act, Hamtas>> = {};
// Raderna (av) och tk.hamta säger alltid HELA mängden arbetet behöver, med det hen redan bär: saknas och hamtat drar av bördan en gång.
// Den som räknat fram det som fattas utöver bördan (saknas, och ammoTill, som räknar stenarna och pilarna hen bär) lägger till den här
function medBordan<T extends Record<string, number> | undefined>(tk: Task, rest: T): T { return rest && Object.fromEntries(Object.entries(rest).map(([k, n]) => [k, n + (tk.items?.[k] ?? 0)])) as T; }
// ett hantverk (GORS): materialet efter receptet, när hen inte redan påbörjat det (det påbörjade har materialet i sig), och
// verktyget när det är ett material (stenen bensylen slipas mot): det följer med till platsen och bärs hem igen. Valet (canMake)
// räknar båda med det p kan få, som det tas här (verktygFor i redskap.ts, steg 16.3.497)
for (const act of Object.keys(GORS) as Act[]) HAMTAS[act] = { av: (s, p, tk) => {
  if (halvOf(s, p, GORS[act]!)) return undefined;
  const k = borjaTool(s, p, act, tk.tool), av = k ? SAKER[k]?.skaffa?.av : undefined, v = k ? verktygFor(s, p, k) : undefined;
  return av && v && !isTool(v) ? { ...av, [v]: (av[v] ?? 0) + 1 } : av;
} };
// en station eller ett tillbehör till en möbel: receptet när den inte redan är påbörjad (stationer.ts), av det tron äger när
// det är trons möbel
HAMTAS.station = { borja: stationBorja, av: (s, p, tk) => { const k = tk.tool ?? '', h = stationDef(k) ? halvbyggd(s, k, p) : undefined, av = stationDef(k) ? nastaAv(k, h) : {}; return Object.keys(av).length ? av : undefined; }, /* en station i delar: nästa del (steg 12.1.17) */ fran: (s, p, tk) => { const tro = stationDef(tk.tool ?? '')?.tro ? troOf(s, p.tro) : undefined; return tro ? kyrkaId(tro.id) : undefined; } };
HAMTAS.tillbehor = { av: (_s, _p, tk) => tillbehorDef(tk.tool ?? '')?.av };
HAMTAS.talja = { av: () => SAKER.naver!.skaffa!.av }; // veden som nävern täljs ur (steg 16.3.54, redskap.ts)
HAMTAS.farga = { av: fargaHamtas }; // växterna till färgbadet (farg.ts, steg 13.3.2)
// dörren som hängs i en öppning (bygg.ts, steg 2.2.16 och 3.7.21): dörrens material
HAMTAS.dorr = { av: (_s, _p, tk) => DORRAR[tk.tool as DorrSlag]?.av };
// att slakta och rensa (redskap.ts bearbeta): arten som ruttnar först, så mycket som hinns
const djurHamtas: Hamtas = { atAgaren: true, av: (s, p, tk) => {
  const svalt = farorNu(s).svalt, a = forstRuttnar(s, DJURARTER.filter(q => q.act === tk.act && djurKvar(s, q, p) > 0 && !heligtAvstar(s, p, q.art, svalt)), p); // det som ruttnar först (steg 13.8.13)
  // hela djur: det som hinns, avrundat uppåt till ett helt djur (en del av ett djur går inte att slakta)
  const n = a ? Math.ceil(Math.min((tk.until - s.now) / HOUR * a.timme * redskapTal(a.act, tk.tool).fart, djurKvar(s, a, p)) - 1e-9) * a.mat : 0; // järnkniven (steg 12.2.6)
  return n > 0 ? { [a!.sak]: n } : undefined;
} };
for (const a of DJURARTER) HAMTAS[a.act] ??= djurHamtas;
// att bära resterna till sophögen eller komposten (rester.ts): så mycket som är över, upp till en börda
HAMTAS.sopor = { fri: true, av: (s, p) => { let kvar = Math.min(REST.bar, resterFor(s, p)); const av: Record<string, number> = {}; for (const k of RESTER) { const n = Math.min(kvar, Math.floor(farTa(s, p, k))); if (n > 0) { av[k] = n; kvar -= n; } } return Object.keys(av).length ? av : undefined; }, byns: true };
// att tvinna rep: höet till de rep hen hinner tvinna (redskap.ts twineRope), så många byn vill ha
HAMTAS.tvinna = { av: (s, p, tk) => { const n = Math.min((tk.until - s.now) / HOUR * REP_TIMME * fartVid(s, p, 'tvinna'), fattasAv(s, agareFor(p), 'rep', villHaAv(s, 'rep') + handelsTill(s, 'rep'))), v = Math.ceil(n * SAKER.rep!.skaffa!.av!.torrgras! - 1e-9); return v > 0 ? { torrgras: v } : undefined; } };

// matlagningen (matlagning.ts): råvarorna till rätten, stekhällen, degen, kokgropen, grillen och torkställningen
const satt = (av: [string, number][]) => { const ut: Record<string, number> = {}; for (const [k, n] of av) ut[k] = (ut[k] ?? 0) + n; return ut; };
HAMTAS.koka_mat = { av: (s, p) => { const r = kokRecept(s, p); return r && satt([[r.huvud, RATT.huvud * r.satser], [r.andra, RATT.andra * r.satser], ...(r.smak ? [[r.smak, RATT.smak * r.satser] as [string, number]] : [])]); } }; // järngrytan tar dubbel sats (steg 12.5.5)
HAMTAS.steka = { av: (s, p) => { const r = stekRecept(s, p); return r && satt([[r.huvud, STEK.huvud], ['talg', STEK.talg], ...(r.smak ? [[r.smak, RATT.smak] as [string, number]] : [])]); } };
HAMTAS.baka = { av: () => ({ mjol: BAK.mjol }) };
HAMTAS.gropa = { av: (s, p) => { const r = festRecept(s, p); return r && satt(r.av); } };
HAMTAS.grilla = { fri: true, av: (s, p, tk) => grillHamtas(s, p, tk) };
HAMTAS.torka = { exakt: true, av: (s, p, tk) => torkHamtas(s, p, tk) };
HAMTAS.roka = { exakt: true, av: (s, p, tk) => torkHamtas(s, p, tk, 'rokeri') };
// bryggningen (brygg.ts): kornet som maltas och det som går i karet
HAMTAS.malta = { av: () => ({ korn: BRYGG.maltKorn }) };
HAMTAS.brygga = { av: (s, p) => { const b = bryggVal(s, p); return b?.act === 'brygga' ? { ...BRYGD[b.v].av } : undefined; } };
// fälten, staketen, hagen, fågelskrämman och örtkrukan (odling.ts, hage.ts, kruka.ts)
HAMTAS.odla = { valfri: true, av: (s, p, tk) => odlaHamtas(s, p, tk) };
HAMTAS.staket = { av: () => ({ grenar: STAKET.grenar }) };
HAMTAS.hage = { av: (_s, _p, tk) => tk.ref === -1 ? undefined : { grenar: STAKET.grenar } };
HAMTAS.skramma = { av: () => ({ ...skrammaHar }) };
HAMTAS.ortSatta = { av: (s, p) => { const v = ortSattaVal(s, p); return v ? { [GRODOR[v.g].fro]: 1 } : undefined; } };
// fodret till det tama djuret (tamdjur.ts)
HAMTAS.mata = { av: (s, p, tk) => { const d = tamdjurOf(s).find(q => q.id === tk.ref), k = d && foderFor(s, p, d); return k ? { [k]: 1 } : undefined; } };
// försöket mot en teknik (teknik.ts), gravarna (grav.ts), runstenen och pergamentet (skrift.ts)
HAMTAS.forsok = { exakt: true, av: (s, p, tk) => forsokHamtas(s, p, tk) };
HAMTAS.gravvard = { av: (s, _p, tk) => gravvardHamtas(s, tk), byns: true };
HAMTAS.grava = { av: gravaHamtas, byns: true };
HAMTAS.gravbesok = { av: (s, p, tk) => gravbesokHamtas(s, p, tk), byns: true };
HAMTAS.runsten = { av: () => ({ huggen_sten: SKRIFT.stenar }), byns: true };
HAMTAS.skriva = { av: () => ({ pergament: 1 }), byns: true };
// betet till fisket: fiskrens, eller en mört hen eller familjen äger (steg.ts UTFALL.fiske)
HAMTAS.fiske = { valfri: true, av: (s, p): Record<string, number> | undefined => farTaSjalv(s, p, 'fiskrens') >= 1 ? { fiskrens: 1 } : farTaSjalv(s, p, 'mort', 'byn') >= 1 ? { mort: 1 } : undefined };

// det man kastar och skjuter när larmet gått (steg 15.1.69, vakt.ts): pilarna till bågen, stenarna till slungan, och stenarna att
// kasta för den som inget vapen fick, av byns först. Väl framme tar hen dem i handen (ammoIHanden)
HAMTAS.forsvar = { av: (s, p, tk) => medBordan(tk, ammoVidLarm(s, p)), byns: true, direkt: true, hinner: hinnerHamta }; // hämtas genast när larmet går (steg 15.1.189), när hen hinner tillbaka innan gänget är framme
HAMTAS.larmhjalp = HAMTAS.forsvar;
// jägaren med båge eller slunga tar med sig pilarna eller stenarna, som allt man bär till ett arbete (steg 15.1.133); det som blir
// kvar bärs hem med bördan
HAMTAS.jakt = { av: (s, p, tk) => tk.tool ? medBordan(tk, ammoTill(s, p, tk.tool)) : undefined, byns: true };
import { ammoTill, ammoVidLarm, vapenHamtat } from './vakt';
import { hinnerHamta } from './rovare';

// elden som ska tändas (eld.ts, steg 11.1.75): tändmaterialet, bränslet och stenarna, av byns först
HAMTAS.tanda = { av: (s, p, tk) => tandHamtas(s, p, tk), byns: true };

// måltiden vid bordet (val.ts, steg 11.1.77): en portion av den första maten hen får ta, bärd till bordet
HAMTAS.maltid = { fri: true, av: (s, p) => { const k = forstaMat(s, p); return k ? { [k]: 1 } : undefined; }, // den mat hen sedan äter (steg 12.1.56), ur familjens när varken hen själv eller byn har någon (en gåva, steg 16.3.571), eller ur en matdel när det är den som ger hen mat (steg 16.3.579)
  fran: (s, p, tk) => { const k = Object.keys(tk.hamta ?? {})[0] ?? forstaMat(s, p), o = k ? familjensMat(s, p, k) ?? forstaMatUr(s, p, k) : undefined; return o === undefined ? undefined : { [k!]: [o, 1] }; } };

// packningen till resan (resa.ts, steg 12.1.8): resenärens del, buren till samlingsplatsen
HAMTAS.resa = { av: resaHamtas, byns: true, lagg: (s, _p, tk) => iPackningen(s, tk) };

// ritualen (kult.ts, steg 11.1.77): maten till måltiden och offret, ur kyrkans egendom vid högtiden
HAMTAS.varda = { valfri: true, av: vardHamtas }; // förbandet och materialet till vården (halsa.ts)
HAMTAS.ritual = { av: (s, p) => ritualMat(s, p)?.av, fran: (s, p) => ritualMat(s, p)?.fran };

// det andra som görs efter ett projekt (PROJEKT i projekt.ts: tillverkningen vid stationerna, fällorna): receptet
const INGEN_FARA = { kyla: false, gras: 0 };
const hamtasFor = (act: Act): Hamtas | undefined => HAMTAS[act] ?? (PROJEKT[act]?.recept ? { av: (s, p) => PROJEKT[act]!.recept!(s, p, INGEN_FARA)?.av } : undefined);

// hela mängden arbetet behöver vid sin plats: det handlingen hämtar och veden till stationens eld, när arbetet görs vid en station med
// eld (stationseld.ts, steg 11.1.75; ässjans kol, steg 12.2.4)
function behover(s: State, p: Person, tk: Task): Record<string, number> | undefined {
  const av = hamtasFor(tk.act)?.av(s, p, tk), ved = eldaVed(s, p, tk), br = ved > 0 ? eldBransle(s, p, tk) : 'ved';
  return ved > 0 ? { ...av, [br]: (av?.[br] ?? 0) + ved } : av;
}
// arbetet pågår när det görs eller när materialet till det hämtas. Slagen det behöver räknas där det arbetar: under arbetet det som
// ligger inom räckhåll, under hämtningen hela förrådet. Den som väljer vad som ska bäras in frågar (barProv i lager.ts)
platsKrok.pagar = (s, p) => {
  const tk = p.task;
  if (!tk || tk.until <= s.now || !hamtasFor(tk.act) || !(tk.phase === 'do' || tk.phase === 'go' && (tk.hamtad || tk.vanda || tk.site))) return undefined;
  const at = arbetsplats(p, tk);
  return { at, slag: () => Object.keys((tk.phase === 'do' ? iRackhall(at.x, at.y, () => behover(s, p, tk)) : iHelaForradet(() => behover(s, p, tk), at)) ?? {}) };
};
// det som ligger inom räckhåll från platsen är redan hämtat (saknas): stacken väljs och det tas bara ur det som ligger utanför (steg 16.3.551)
const utanforPlatsen = (at: { x: number; y: number }) => (a: { x: number; y: number }) => !iRackvidd(at, a);
// en stack där p kan få något av slagen (getable), som när veden till elden hämtas: inte en stack med bara kyrkans, och inte det som
// redan ligger vid platsen (at)
const fanns = (s: State, p: Person, slag: string[], at: { x: number; y: number }, fran?: number | Record<string, number>) => (x: number, y: number) => utanforPlatsen(at)({ x: x - 0.5, y: y - 0.5 }) && iRackhall(x, y, () => slag.some(k => { const a = typeof fran === 'object' ? fran[k] : fran; return a !== undefined ? ownsId(s, a, k) >= 1 : kanFa(s, p, k) - iBordan(p, k) >= 1; }), utanforPlatsen(at)); // (och det som ska vara en bestämd ägares: en stack med hens)
// det p kan få av slaget k där frågan ställs (getable, eller farTa för det som är fri), och av det som ska vara torrt bara det torra (torrVed) och det hen bär
// (som harIn i brann.ts räknar det)
const torrSlag = (s: State, p: Person) => { const tk = p.task; return tk && hamtasFor(tk.act)?.torr?.(s, p, tk); };
// fri gäller det arbetet görs med och som förblir ägarens (maten som grillas). Bränslet till stationens eld brinner upp: det fås som annan ved
// (getable), samma fråga som valet (rokVed) och elden (elda) ställer
const arFri = (s: State, p: Person, tk: Task, k: string) => !!hamtasFor(tk.act)?.fri && k !== eldBransle(s, p, tk);
const exaktFor = (s: State, p: Person, tk: Task, k: string) => !!hamtasFor(tk.act)?.exakt && k !== eldBransle(s, p, tk); // bränslet till stationens eld är som annan ved
// det p får ta av slaget k till arbetet tk: samma fråga i valet (kanHamtas), hämtningen och arbetet framme
const farTill = (s: State, p: Person, tk: Task, k: string) => hamtasFor(tk.act)?.atAgaren ? farHjalpaMed(s, p, k) : arFri(s, p, tk, k) ? farTa(s, p, k) + iBordan(p, k) : exaktFor(s, p, tk, k) ? getable1(s, p, k) : getable(s, p, k);
const kanFa = (s: State, p: Person, k: string) => { const n = p.task ? farTill(s, p, p.task, k) : getable(s, p, k); return torrSlag(s, p) === k ? Math.min(n - iBordan(p, k), torrVed(s, k)) + iBordan(p, k) : n; };
// det av materialet som inte finns inom räckhåll från platsen (at, där p står när inget annat sägs), eller i det hen bär
// Det som ska vara en bestämd ägares (fran: kyrkans mat vid högtiden, den egna maten) finns bara om det är hens
function saknas(s: State, p: Person, av: Record<string, number>, at: { x: number; y: number } = p) {
  const ut: Record<string, number> = {}, tk = p.task, fran = tk && hamtasFor(tk.act)?.fran?.(s, p, tk);
  iRackhall(at.x, at.y, () => { for (const [k, n] of Object.entries(av)) { const a = tk && agareAv(fran, k, tk), v = Math.max(n - kanFa(s, p, k) - (tk?.hamtad ? 0 : tk?.items?.[k] ?? 0), a === undefined ? 0 : (typeof fran === 'object' ? fran[k]![1] : n) - ownsId(s, a, k) - (tk?.ag?.[k]?.[a] ?? 0)); if (v > 1e-9) ut[k] = v; } });
  return ut;
}
// när uppgiften väljs: det som hämtas direkt (Hamtas.direkt) hämtas genast, så att platsen (tk.site) kan flytta medan hen går (steg 15.1.189)
export const hamtaDirekt = (s: State, p: Person, tk: Task) => { if (hamtasFor(tk.act)?.direkt) iHelaForradet(() => hamtaForstNu(s, p, tk, false, { x: tk.tx, y: tk.ty }), p); };
// valet av aktivitet (valjTask i val.ts) frågar det här om varje rad det tänker ta, vilken handling det än är: får p ta något av varje
// sak som arbetet ska hämta? Annars kommer hen fram tomhänt och väljer om, om och om igen (steg 16.3.571). Samma lista (av) och
// samma mått på vad hen får ta som i hämtningen. Det som är en bestämd ägares (fran) räknas hos hen, och det som tas
// av byns först (byns) säger raden själv om det finns
export const hamtasAv = (s: State, p: Person, tk: Task) => hamtasFor(tk.act)?.av(s, p, tk);
export function kanHamtas(s: State, p: Person, tk: Task) {
  const h = hamtasFor(tk.act);
  if (!h || h.valfri || h.byns) return true;
  const av = h.av(s, p, tk), fran = h.fran?.(s, p, tk);
  if (typeof fran === 'object') return true; // en del av var sak är en viss ägares: raden har räknat den (ritualen)
  return !av || Object.entries(av).every(([k, n]) => n <= 1e-9 || (fran !== undefined ? ownsId(s, fran, k) : farTill(s, p, tk, k)) >= Math.min(1, n) - 1e-9);
}
// framme vid arbetet: ligger materialet inte inom räckhåll går hen först till förrådet. Svarar true när hen gick dit
export const hamtaForst = (s: State, p: Person, tk: Task, mer = false) => iHelaForradet(() => hamtaForstNu(s, p, tk, mer), tk.site ? undefined : p); // det som redan bars hit räknas
// mer = arbetet har fått sitt och behöver mer av det som tagit slut (tändmaterialet): det hen bär behålls och räknas
// också på vägen (tk.hamtad står kvar, som när hen går till nästa stack i hamtat)
// stod = platsen arbetet når ifrån: där hen står, eller målet när hen inte är framme än
function hamtaForstNu(s: State, p: Person, tk: Task, mer: boolean, stod = { x: p.x, y: p.y }) {
  if (tk.site || tk.hamtad && !tk.vanda && !mer) return false;
  // fler vändor: det som bars hit läggs vid platsen, där det ligger inom räckhåll, och hen går efter resten. Det läggs innan behovet
  // räknas, så att det räknas med det andra som ligger där (steg 16.3.551). Ryms det inte inom räckhåll (rutorna runt platsen är
  // fulla) läggs inget ner, och arbetet börjar med det hen bär (steg 16.3.640). Når arbetet det ändå inte börjar det med det som finns
  if (tk.vanda) {
    const lagg = hamtasFor(tk.act)?.lagg;
    if (!lagg && tk.items && !rymsVid(s, tk.items, p)) { tk.vanda = undefined; return false; }
    const buret = lagg ? [] : Object.entries(tk.items ?? {}), vid = () => iRackhall(p.x, p.y, () => buret.reduce((n, [k]) => n + amountOf(s, k), 0)), fore = vid();
    laggVid(s, p, tk);
    if (vid() < fore + buret.reduce((n, [, m]) => n + m, 0) - 1e-9) return false;
  }
  const av = behover(s, p, tk);
  if (!av) return false;
  const sak = saknas(s, p, av);
  const agare = agareAlla(hamtasFor(tk.act)?.fran?.(s, p, tk), Object.keys(sak), tk);
  const dit = Object.keys(sak).length ? narmasteMed(s, p, Object.keys(sak), agare, fanns(s, p, Object.keys(sak), stod, agare)) : undefined;
  if (!dit) return false; // det finns inom räckhåll, eller inte i någon stack (hos någon, i en kista): arbetet börjar som det är
  if (hamtasFor(tk.act)?.hinner?.(s, p, tk, dit) === false) return false; // hen hinner inte: till platsen med det hen har, och vid platsen vägs det igen
  if (!tk.vanda) hamtasFor(tk.act)?.borja?.(s, p, tk); // bygget påbörjas, så att platsen ligger fast (steg 15.1.43)
  tk.site = { x: tk.tx, y: tk.ty }; tk.stod = stod; tk.tx = dit.x; tk.ty = dit.y; tk.phase = 'go'; tk.hamta = medBordan(tk, sak);
  count(s, 'hamtar');
  return true;
}
// det arbetet behöver på en annan plats tas med från där p står (branden som bärs till en ny eld): det som ligger inom räckhåll
// läggs i det hen bär, och fattas något går hen till nästa stack och sedan tillbaka hit
export function taMed(s: State, p: Person, tk: Task) {
  if (tk.site || tk.hamtad) return;
  const av = hamtasFor(tk.act)?.av(s, p, tk);
  if (!av) return;
  const site = { x: tk.tx, y: tk.ty }, sak = saknas(s, p, av, site);
  if (!Object.keys(sak).length) return; // allt ligger redan där
  tk.site = site; tk.stod = undefined; tk.hamta = sak;
  hamtat(s, p, tk);
}
// vid stacken: det som behövs tas ur stackarna inom räckhåll och läggs i det hen bär. Räckte det inte och fick hen något går
// hen till nästa stack, annars till platsen
export function hamtat(s: State, p: Person, tk: Task) {
  if (tk.skolj) { skoljtVid(s, p, tk); return; } // vattnet där händerna sköljs före vården (steg 16.3.104, halsa.ts)
  if (tk.vapenTing !== undefined) { // vapnet som hämtas först (steg 15.5.2, vakt.ts): sedan till platsen, och det andra hämtas som vanligt
    if (!vapenHamtat(s, p, tk)) return; // inte framme vid vapnet än
    const site = tk.site!; tk.tx = site.x; tk.ty = site.y; tk.site = undefined; tk.hamta = undefined; tk.phase = 'go';
    hamtaDirekt(s, p, tk);
    return;
  }
  const av = tk.hamta!, h = hamtasFor(tk.act), byns = h?.byns ?? false, fran = h?.fran?.(s, p, tk), torr = h?.torr?.(s, p, tk), plats = arbetsplats(p, tk);
  let fick = 0;
  // vid stacken tas det ur stackarna, inte ur det hen redan bär (annars går det ur bördan och tillbaka i den, om och om igen)
  tk.hamtad = undefined;
  iRackhall(p.x, p.y, () => {
    for (const [k, n] of Object.entries(av)) {
      // så mycket hen orkar bära, och en sak i taget också när den är tyngre än så (ett helt djur dras)
      let v = Math.min(Math.ceil(n - (tk.items?.[k] ?? 0) - 1e-9), Math.max(tk.items ? 0 : 1, Math.floor(iBorda(k, capacity(s, p) - load(tk, s), tk.items?.[k] ?? 0) + 1e-9)));
      if (v <= 0 || torr === k && (v = Math.min(v, Math.floor(torrVed(s, k) + 1e-9))) <= 0) continue; // det som ska vara torrt: så mycket som ligger torrt här
      // bara hela saker bärs, för varje ägare: en ägares del av en sak (påbörjad) blir kvar som påbörjad
      // det som är en annan ägares (kyrkans mat vid högtiden) tas av hens, resten som vanligt
      const fk = agareAv(fran, k, tk), nf = fk === undefined ? 0 : typeof fran === 'object' ? Math.min(v, Math.ceil(fran[k]![1] - (tk.ag?.[k]?.[fk] ?? 0) - 1e-9)) : v;
      const had = tk.items?.[k] ?? 0, ut: Uttag = { blot: 0, hela: true, torr: torr === k || undefined, exakt: exaktFor(s, p, tk, k) };
      // det som görs åt ägaren (atAgaren) flyttas bara: hens eget först, sedan de andras, utan gåva, byte eller stöld
      const a = h?.atAgaren ? use(s, p, k, v, byns, arbetarAt(p), ut) : nf > 0 ? use(s, p, k, nf, true, fk, ut) : {}, b = !h?.atAgaren && v - sumOf(a) > 1e-9 && (typeof fran === 'object' || fk === undefined) ? arFri(s, p, tk, k) ? takeFri(s, p, k, v - sumOf(a), byns, ut) : takeMaterial(s, p, k, v - sumOf(a), byns, undefined, ut) : {};
      const d = helaAv(s, k, { ...a, ...Object.fromEntries(Object.entries(b).map(([o, x]) => [o, x + (a[+o] ?? 0)])) }), g = sumOf(d);
      if (g <= 1e-9) continue;
      if (k === 'ved') vedIBordan(tk, had, g, ut.blot); // den blöta veden är blöt i bördan också (steg 12.1.55)
      (tk.items ??= {})[k] = (tk.items[k] ?? 0) + g; addDel((tk.ag ??= {})[k] ??= {}, d); fick += g;
    }
  }, utanforPlatsen(plats));
  const fattas = Object.keys(av).filter(k => av[k] - (tk.items?.[k] ?? 0) > 1e-9), ryms = (k: string) => iBorda(k, capacity(s, p) - load(tk, s), tk.items?.[k] ?? 0) >= 1 - 1e-9;
  const kvar = fattas.filter(ryms), nasta = fick > 0 && kvar.length ? narmasteMed(s, p, kvar, agareAlla(fran, kvar, tk), fanns(s, p, kvar, plats, agareAlla(fran, kvar, tk))) : undefined;
  if (nasta) { tk.tx = nasta.x; tk.ty = nasta.y; tk.hamtad = 1; return; } // det hen redan bär räknas på vägen till nästa stack
  const site = tk.site!;
  tk.tx = site.x; tk.ty = site.y; tk.site = undefined; tk.hamta = undefined; tk.phase = 'go';
  tk.hamtad = 1; // hämtningen är gjord, också när den inte gav något: arbetet börjar med det som finns (ingen går fram och tillbaka)
  if (tk.items && fick > 0 && fattas.some(k => !ryms(k))) tk.vanda = 1; // bördan är full: det som inte fick plats hämtas i nästa vända
}
// det som bars till platsen läggs ner där (med ägarna), och bördan är tom
function laggVid(s: State, p: Person, tk: Task) {
  const lagg = hamtasFor(tk.act)?.lagg;
  if (tk.items) if (lagg) lagg(s, p, tk); else dropLoad(s, tk, p.x, p.y, undefined, true); // vid platsen, också i ett lager (med hamtad kvar: det som läggs ner är inte förbrukat, lager.ts)
  tk.vanda = undefined; tk.hamtad = undefined;
}
// kolmilan (steg 12.2.1, brann.ts): veden som reses till milan, när den är tom
HAMTAS.kola = { av: (s, _p, tk) => branningHamtas(s, tk), torr: (s, _p, tk) => branningTorr(s, tk) }; // det som ska vara torrt (torr i BRANNINGAR, steg 16.3.291)
HAMTAS.blasa = HAMTAS.kola; // malmen och kolet till blästerugnen (steg 12.2.3)
import { branningHamtas, branningTorr } from './brann';
import { torrVed } from './blotved';
// järnredskapen som smids (steg 12.2.6, jarnsaker.ts): materialet i receptet
HAMTAS.smida = { av: (_s, _p, tk) => smidaHamtas(tk) };
import { smidaHamtas } from './jarnsaker';
import { redskapTal } from './handlingar';
// maten till kunden vid disken (steg 14.1.6, kassa.ts): ur ägarens förråd
HAMTAS.betjana = { av: (s, _p, tk) => betjanHamtas(s, tk), fran: (s, _p, tk) => betjanFran(s, tk) };
import { betjanFran, betjanHamtas } from './kassa';
