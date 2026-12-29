import { PA_VAG, agareFor, arbetarAt, iEget, mestITjanst } from './tjanst';
import { saljKrok } from './forradsmal';
import { ELDARBETEN } from './eldarbeten';
import { onskan } from './naring';
import { eldTid } from './kruka';
import { eldById, eldForst, eldXY, eldarOf, narmasteEld } from './eld';
import { matAvstar } from './kultlatt';
import { DAY, Fire, HOUR, MIN, SEC, Person, State, Task } from './typer';
import { iFraga } from './fraga';
import type { Act } from './handlingar';
import { alive, byId, count, enTill, forstaGang, gjort, living, log, ova, stat } from './folk';
import { clamp, rnd } from './slump';
import { BYN, Del, addDel, sumOf } from './egendom';
import { alltIByn, amountOf, heltFordelat, iHelaForradet, put, ruttnarForst, skickAv, use, farTa, farTaHand, iBordan, iRackhall } from './lager';
import { satKo, satSats } from './stationfalt';
import { grundvarde } from './varde';
import { STATION, Station, flyttArv, isKlar, kanGoras, skaBort, stationFor, stationerOf, stationFull } from './stationer';
import { matPerDygn } from './ekonomi';
import { ageIndex, kallTid } from './tid';
import { KOTTSLAG, SAKER, isFood } from './saker';
import { RECEPT, saltRader, saltRecept } from './recept';
import { loggBer } from './berattelser';
import { balans } from './balans';
import { SJUK, insjukna } from './sjukdom';
import { INGREDIENSER, KATEGORIER, Kategori, Maltidsniva, RATT, RATT_HUVUD, RATT_HUVUD_LIST, RATT_SAKER, RattHuvud, grupperAv, hallerSteg, nivaAvGrupper, rattId, utsadeKrok } from './ratter';
import { type Ting, forstAv, tingLedigt, tingOf, urHanden, vattenI } from './agande';
import { temperature } from './vader';
import { roofed } from './byggnad';
import { getable, getable1, takeMaterial } from './behov';
import { ELDSTATIONER, stationBrinner, rokVed } from './stationseld';
import { bakKrok, rokKrok } from './stationseldkrok';
import { knows } from './teknik';

// ---------- matlagning (steg 2.8.1) ----------
// Byn lagar sin första mat på grillställningen (grill i STATIONER, stationer.ts): två grenar med en klyka var på var sin
// sida om elden och ett spett med vev emellan, av grenar och rep. Den monteras över elden som redan finns och används
// bara när elden brinner. Där grillas köttet och fisken (RATTER nedan), en råvara i taget, till en enkel rätt som håller
// längre och äts först (mat och haller i saker.ts). Alla kan grilla, men en ovan kock bränner en del av maten, och den är
// förstörd; färdigheten Matlagning växer när man grillar. Den som äter rått kött eller rå fisk blir lite sur av det, och
// kan bli matförgiftad (ratt nedan, från eat i behov.ts). Rå växtmat (bär, rötter, svamp) gör inget. Att en skicklig kock
// gör maten godare väntar på kvaliteten (steg 2.2.2). Allt räknas i arbetstimmar, likadant i båda lägena.
//
// Ur den långa kodkartan (steg 16.1.47):
// `ratt` (eat i behov.ts): rått kött och rå fisk (`ra` i saker.ts) ger en sur tanke och ibland matförgiftning
// (sjukdom.ts, slumpföljden `halsa`). Den grillade maten har lägre `mat` och äts därför först (FOOD). Balanstalen i
// blocket `MATLAG`. Statistik: `grillat`, `brant`, `rattAtit`, `matforgiftad`. Valet `kanTorka`/`torkTid` i val.ts före
// grillen. Frysningen är `ruttTemp` i lager.ts; ❄ visas i lagret (`frystAttr` i ui/flikar/sak.ts)

// ---------- balanstal (regel 8) ----------
export const MATLAG = balans('matlagning', {
  timme: 8, // så många av råvaran som grillas i timmen
  maxTim: 1, // ett pass vid grillen är högst så här många timmar
  min: 1, // byn grillar när det finns så mycket rått att grilla
  passExtra: 5, // ett pass vid grillen varar så många minuter längre än maten tar
  ruttna: 2, // råvaran som lagas först (ravaraPoang, steg 10.2.37): värdet gånger 1 + ruttna × hur långt den har ruttnat
  brann: 0.3, // en helt ovan kock bränner så stor del av maten ...
  brannFull: 10, // ... och den med färdigheten Matlagning så här hög bränner inget
  ovning: 0.15, // färdigheten växer så här mycket per timme vid grillen (gånger 0,4 + intelligens / 20)
  sjuk: 0.015, // chansen att bli matförgiftad av en hel portion rått kött eller rå fisk
  surt: -0.03, surtTim: 4, // tanken av att äta rått kött eller rå fisk, och hur länge den varar (timmar)
  forgiftad: -0.2, // tanken av att bli matförgiftad (ett halvt dygn)
  kockGlad: 0.03, // en mästerkock (Matlagning brannFull) ger maten så här mycket mer humör (steg 9.6.4)
});

// Råvarorna som grillas, torkas och röks (steg 2.8.1, 2.8.2, 9.6.8) och vad de blir, en rad per råvara. I den ordning de lagas:
// det som förstörs fortast först. RATTER, TORKAS och ROKAS räknas ur registret. En ny råvara blir en rad här och en sak i saker.ts
export interface Ratt { ra: string; blir: string }
const RAVAROR: readonly { ra: string; grill?: string; tork?: string; rok?: string }[] = [
  { ra: 'fisk', grill: 'grillfisk', tork: 'torrfisk', rok: 'rokfisk' },
  { ra: 'abborre', grill: 'grillfisk', tork: 'torrfisk', rok: 'rokfisk' }, // den hela abborren grillas som den är när den inte rensats, och hängs i stjärten
  { ra: 'gaddkott', grill: 'grillgadda', tork: 'torrgadda', rok: 'rokfisk' }, { ra: 'gadda', grill: 'grillgadda' }, // grillad fisk behåller artens näring (steg 7.4.3)
  { ra: 'mortkott', grill: 'grillmort', tork: 'torrmort', rok: 'rokfisk' },
  { ra: 'braxkott', grill: 'grillfisk', tork: 'torrfisk', rok: 'rokfisk' }, { ra: 'sikkott', grill: 'grillfisk', tork: 'torrfisk', rok: 'rokfisk' }, // steg 9.6.17
  { ra: 'svamp', tork: 'torrsvamp' }, // svampen, äpplena och röllekan torkas också (steg 13.6.1)
  { ra: 'ratlin', tork: 'lin' }, // linet rötas som köttet på torkställningen (steg 7.7.7)
  { ra: 'rolleka', tork: 'torrrolleka' }, { ra: 'appel', tork: 'torrappel' },
  { ra: 'giftsvamp', tork: 'torrgiftsvamp' }, // giftsvampen torkas till ett rusmedel (steg 15.6.1, syner.ts): den är ingen mat, så allt hängs upp
  ...KOTTSLAG.map(k => ({ ra: k, grill: 'grillkott', tork: 'torrkott', rok: 'rokkott' })), // köttet är eget per art men blir samma lagade kött (steg 3.7.14, 10.3.14)
];
const rattLista = (k: 'grill' | 'tork' | 'rok'): readonly Ratt[] => RAVAROR.flatMap(r => r[k] ? [{ ra: r.ra, blir: r[k]! }] : []);
export const RATTER = rattLista('grill');
// råvaran som lagas först (steg 10.2.37): den som byn har mest av i värde, mer av det som håller på att ruttna, och mer av det som
// har det kocken själv eller någon hen pratat med saknar (onskan i naring.ts, som när maten hämtas, steg 16.3.403)
const kockOnskan = (s: State, p: Person | undefined, k: string) => p && isFood(k) ? onskan(p, { [k]: 1 }, s.now) : 1;
export const ravaraPoang = (s: State, p: Person | undefined, k: string, n = amountOf(s, k)) => n * grundvarde(k) * (1 + MATLAG.ruttna * (1 - skickAv(s, k))) * kockOnskan(s, p, k);
// det som grillas nu: råvaran med högst poäng av dem det finns tillräckligt av (gränssnittet visar den på spettet)
// den troende kocken grillar inte det tron förbjuder (steg 10.3.16)
// det räknas som p får ta (farTa, steg 16.3.497): rätten är ägarens, så den som inget äger av råvaran låter ägaren grilla den
// hand = vid grillen: det hen bär dit och det som ligger inom räckhåll (steg 11.1.74)
const ravaraKvar = (s: State, k: string, p?: Person, hand = false) => !p ? amountOf(s, k) : hand ? farTaHand(s, p, k) : farTa(s, p, k);
export const grillVara = (s: State, p?: Person, hand = false) => { let b: Ratt | undefined, bv = 0; for (const r of RATTER) { if (ravaraKvar(s, r.ra, p, hand) < MATLAG.min || p && matAvstar(s, p, r.ra)) continue; const v = ravaraPoang(s, p, r.ra); if (!b || v > bv) { b = r; bv = v; } } return b; };
// p kan grilla: byn har grillen, elden brinner, det finns något att grilla och ingen annan grillar
export const kanGrilla = (s: State, p: Person) => kanGoras(s, 'grilla', p) && eldForst(s, p, 'grilla').ok && !!grillVara(s, p) && !!stationFor(s, 'grilla', p); // en grill rymmer sin arbetare (steg 10.2.5)
// kön vid grillen (KO, steg 16.3.159): det råa som ruttnar innan byn hinner äta det (ruttnarForst i lager.ts), och av det den del
// som måste grillas inom den tid stationerna mäts mot (STATION.hinner) för att hinna före röta, i minuter efter hur mycket som
// grillas i timmen. Rått som håller ett dygn ger en tjugofjärdedel i timmen; det som ruttnar inom timmen väntar helt
const GRILLAS = new Set(RATTER.map(r => r.ra));
satKo({ grilla: s => {
  const h = STATION.hinner / 60; let n = 0;
  for (const r of ruttnarForst(s, matPerDygn(s) / 24)) if (GRILLAS.has(r.k)) n += r.n * Math.min(1, h / Math.max(1e-9, r.tim));
  return n / MATLAG.timme * 60;
} });
// hur länge ett pass vid grillen varar
export const grillTid = (s: State, p?: Person) => { const r = grillVara(s, p); return Math.min(MATLAG.maxTim * HOUR, (r ? ravaraKvar(s, r.ra, p) / MATLAG.timme : 0) * HOUR + MATLAG.passExtra * MIN); };
// så stor del av maten p bränner
export const brannDel = (p: Person) => MATLAG.brann * clamp(1 - (p.skill.matlagning ?? 0) / MATLAG.brannFull, 0, 1);

// grilla i hours timmar. Arbetet går mot nästa hela bit (p.delar), och varje hel bit bränns eller inte (steg 9.6.4): chansen
// sjunker med färdigheten Matlagning. Rätten är deras som ägde råvaran; det som bränns är förstört
export function grilla(s: State, p: Person, hours: number) {
  const r = grillVara(s, p, true);
  if (!r || !s.fire.lit || !kanGoras(s, 'grilla')) { if (p.task) p.task.until = s.now; return; }
  const d = (p.delar ??= {}), t = (d[GRILL] ?? 0) + hours * MATLAG.timme, hela = Math.min(Math.floor(t + 1e-9), Math.floor(farTaHand(s, p, r.ra) + 1e-9));
  d[GRILL] = Math.min(t - Math.floor(t + 1e-9), 0.999);
  if (d[GRILL] <= 1e-9) delete d[GRILL];
  if (!Object.keys(d).length) p.delar = undefined;
  if (hela <= 0) return;
  let brant = 0;
  for (let i = 0; i < hela; i++) {
    const vems = use(s, p, r.ra, 1);
    if (rnd(s, 'mat', p) < brannDel(p)) { brant++; continue; }
    avI(s, r.blir, [r.ra], 1, alltIByn(s, r.blir)); put(s, r.blir, 1, addDel({}, vems, 1)); kockensHand(s, p, r.blir, 1);
  }
  count(s, 'grillat', hela); count(s, 'brant', brant); gjort(s, p, 'grillat', hela);
  ovaMat(s, p, hours);
  if (forstaGang(s, 'grillForsta')) log(s, `${p.name} grillade byns första ${SAKER[r.ra]!.namn.toLowerCase()} på spettet över elden.`, 'world', [p.id]);
}
const GRILL = 'grill:'; // arbetet mot nästa grillade bit (p.delar)
// det grillaren hämtar till grillen (HAMTAS, hamtning.ts): råvaran, så mycket som hinns i passet
export const grillHamtas = (s: State, p: Person, tk: Task) => { const r = grillVara(s, p), n = r ? Math.ceil(Math.min(farTa(s, p, r.ra), (tk.until - s.now) / HOUR * MATLAG.timme) - 1e-9) : 0; return n > 0 ? { [r!.ra]: n } : undefined; };
// kockens hand (steg 9.6.4): en skicklig kock ger maten en liten humörhöjning. Varje slag av lagad mat i förrådet minns hur
// skicklig kocken var (s.kockHand, medelvärdet efter mängden), och den som äter den får tanken (behov.ts)
export function kockensHand(s: State, p: Person, k: string, n: number) { handI(s, k, clamp((p.skill.matlagning ?? 0) / MATLAG.brannFull, 0, 1), n, alltIByn(s, k) - n); }
// n av k med kockens hand v läggs till de har som redan finns: medelvärdet efter mängden
function handI(s: State, k: string, v: number, n: number, har: number) { const h = (s.kockHand ??= {}); h[k] = har > 0 ? ((h[k] ?? 0) * har + v * n) / (har + n) : v; }
// rättens ingredienser (steg 16.3.101, Mat, matlagning och dryck: Rätterna och tillagningen): varje slag av rätt i förrådet minns
// vad den lagats av (s.rattAv, som kockens hand), som andelen av portionerna där varje råvara ingår, medelvärdet efter mängden.
// Rätten är samma sak i förrådet som förut, så att stackarna inte blir fler; ett slag som tagit slut minns bara den nya satsen
function avI(s: State, k: string, av: string[], n: number, har: number) {
  const m = (s.rattAv ??= {}), fore = har > 0 ? m[k] ?? {} : {}, ny: Record<string, number> = {};
  for (const i in fore) ny[i] = fore[i] * har / (har + n);
  for (const i of new Set(av)) ny[i] = (ny[i] ?? 0) + n / (har + n);
  m[k] = ny;
}
// ingredienserna i rätten k, den som ingår i flest portioner först (tom för det som inte är en lagad rätt)
export const rattAvOf = (s: State, k: string) => Object.entries(s.rattAv?.[k] ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([i]) => i);
// texten i rättens ruta: vad den är lagad av (namn = sakens namn)
export const rattAvText = (s: State, k: string, namn: (k: string) => string) => { const l = rattAvOf(s, k).map(i => namn(i).toLowerCase()); return l.length ? `Lagad av ${l.length > 1 ? `${l.slice(0, -1).join(', ')} och ${l[l.length - 1]}` : l[0]}` : ''; };
// av n portioner bränns var och en eller inte (steg 9.6.4): så många blir kvar
function oBrant(s: State, p: Person, n: number) { let k = 0; for (let i = 0; i < n; i++) if (rnd(s, 'mat', p) >= brannDel(p)) k++; return k; }
// övningen i matlagning för timmar timmars arbete
const ovaMat = (s: State, p: Person, timmar: number) => ova(s, p, 'matlagning', timmar * MATLAG.ovning * (0.4 + stat(p, 'intelligens', s.now) / 20));
// n av det färdiga delas efter ägarnas andelar i råvarorna ag; levande = bara de ägare som lever
// (kyrkans del är kyrkans, som en levande ägares)
function delaEfter(s: State, ag: Record<string, number>, n: number, levande = true) {
  const tot = Object.values(ag).reduce((a, b) => a + b, 0) || 1, del: Del = {};
  for (const o in ag) { if (levande) { const q = byId(s, Number(o)); if (Number(o) >= BYN && (!q || !alive(q))) continue; } del[o] = ag[o] / tot * n; }
  return del;
}
export const kockGlad = (s: State, per: Record<string, number>) => { let b = 0; for (const k in per) if (per[k] > 0) b = Math.max(b, s.kockHand?.[k] ?? 0); return b * MATLAG.kockGlad; };
// ---------- rått kött och rå fisk ----------
// p har ätit per (av varje slag, behov.ts) av en portion full: det råa köttet och den råa fisken (ra i saker.ts) gör en lite
// sur och kan ge matförgiftning, oftare ju mer av portionen som var rå. En dragning bara när något rått ätits
export function ratt(s: State, p: Person, per: Record<string, number>, full: number) {
  let ra = 0, mest = '';
  for (const k in per) if (SAKER[k]?.ra) { ra += per[k]; if (!mest || per[k] > per[mest]) mest = k; }
  if (ra <= 1e-9) return;
  count(s, 'rattAtit', ra);
  tanke(p, 'atRatt', s.now, { v: MATLAG.surt, tid: MATLAG.surtTim * HOUR });
  if (rnd(s, 'halsa', p) >= ra / full * MATLAG.sjuk * SJUK.ratt) return;
  const sak = SAKER[mest]!, vad = /fisk|abborre|gädda|mört|braxen|sik/i.test(sak.namn) ? 'rå fisk' : /kött|vilt|fläsk/i.test(sak.namn) || mest === 'vilt' ? 'rått kött' : `rå${sak.ett ? 'tt' : ''} ${sak.namn.toLowerCase()}`; // "rått kött", inte "rått fällt vilt" (steg 12.1.121)
  insjukna(s, p, 'matforgiftning', `av ${vad}`); p.sickWhy = `Matförgiftad av ${vad}`; // steg 9.5.1
  tanke(p, 'matforgiftad', s.now, { v: MATLAG.forgiftad }); smakForgiftad(p, mest); // en avsky (steg 9.6.6)
  count(s, 'matforgiftad');
  // det som åts står i raden, och ingen rad om hen redan blivit förgiftad samma timme (svampen, steg 6.7.5). Tiden står på
  // personen (steg 12.1.107): spelet räknar aldrig ur loggen
  if (!(p.forgiftadT !== undefined && p.forgiftadT > s.now - HOUR)) { loggBer(s, 'l_raMat', p.id, { namn: p.name, hen: p.sex === 'm' ? 'han' : 'hon', vad }, 'world', [p.id]); p.forgiftadT = s.now; }
}

// ---------- torkning (steg 2.8.2) ----------
// Torkställningen (tork i STATIONER, stationer.ts) är två A av korsade grenar som bär en lång slå, surrad med rep. Den står
// ute nära elden. Det kött och den fisk som byn inte hinner äta innan det ruttnar hängs upp på slån (köttet i remsor och
// abborren i stjärten) och torkar där på TORK.dygn dygn. Medan det hänger ruttnar det inte. Det torkade tas ner till lagret
// och håller så länge något får hålla där (LAGER.maxDygn), och det äts sist (mat i saker.ts). Att hänga upp och ta ner är
// en handling (torka), i arbetstimmar, likadant i båda lägena. Det som hänger är deras som ägde råvaran; den som dött
// har inget kvar där, och det blir byns när det tas ner.
// En ställning rymmer TORK.rymd (fyra köttbitar, steg 2.10.22). Har byn mer över än det får plats på ställningarna bygger den
// en till (torkBrist, forradsmal.ts): bristen sjunker när ställningarna räcker. Den som torkar hänger upp på och tar ner från alla ställningar.
// Frysningen: under istiden fryser maten i lagret och ruttnar bara LAGER.frost så fort (ruttTemp i lager.ts, sedan v60);
// det syns som ❄ i lagret och på saken.
export const TORK = balans('torkning', {
  dygn: 5, // så många dygn tar det att torka kött och fisk på ställningen
  maltDygn: 3, // och så många dygn gror det blötta kornet och torkar till malt (steg 9.6.13, brygg.ts)
  ortDygn: 2, // och så många dygn torkar röllekan (steg 13.6.1)
  rymd: 4, // så mycket ryms på en ställning (fyra köttbitar, steg 2.10.22)
  timme: 12, // så mycket som hängs upp eller tas ner i timmen
  maxTim: 1, // ett pass vid ställningen är högst så här många timmar
  // det råa som behålls (steg 10.2.11): det byn äter (matPerDygn i ekonomi.ts) så länge det råa håller; resten hängs upp. Inför och
  // under istiden vill byn ha torkad mat för vinterDygn dygn, och då hängs allt råa över TORK.min upp tills den har det
  vinterDygn: 4,
  min: 1, // byn hänger upp när det finns så här mycket över
});
export const TORKAS = rattLista('tork'); // det som torkas (torkställningen)
// rökeriet (steg 9.6.8): en station som torkställningen, där köttet och fisken röks på ROK.dygn dygn, också i regn och på
// vintern (handlingen roka har inget krav på vädret), och blir rökt mat som håller som den torkade och smakar lite bättre
export const ROK = balans('rokeri', {
  dygn: 1, // så många dygn tar det att röka kött och fisk
  glad: 0.01, // tanken av att äta rökt mat (smakar lite bättre)
});
export const ROKAS = rattLista('rok');
// det som hänger (q.k) och skiljer sig från raderna i TORKAS och ROKAS har en rad här: dygn = så många dygn det torkar (nyckeln i
// TORK, annars dygn). Det som bereds innan det hängs upp, som det blötta kornet, är ingen sak i saker.ts: ra = saken det är så
// länge det inte torkat, och blir = det som tas ner när det torkat
interface HangSort { dygn?: 'maltDygn' | 'ortDygn'; ra?: string; blir?: string }
export const HANG_SORT: Readonly<Record<string, HangSort | undefined>> = {
  maltkorn: { dygn: 'maltDygn', ra: 'korn', blir: 'malt' },
  rolleka: { dygn: 'ortDygn' },
};
// ---------- de torkande stationerna (steg 16.3.145) ----------
// Varje station där något hänger och torkar (eller röks) är en rad här, med stationens nyckel i STATIONER: rader = det som
// hängs upp där och vad det blir, act = handlingen vid den, raknare = byns statistik för det som tagits ner, dygn = så många
// dygn det som hänger (råvaran r) tar, regn = det torkar också medan det regnar eller snöar ute (blotved.ts). Har stationen en
// rad i ELDSTATIONER räknas tiden bara medan dess eld brinner (q.rok, stepStationsEld), annars från när det hängdes upp (q.t)
export interface TorkRad { rader: () => readonly { ra: string; blir: string }[]; act: Act; raknare: string; dygn: (r?: string) => number; regn: boolean }
export const TORK_RAD: Record<string, TorkRad> = {
  tork: { rader: () => TORKAS, act: 'torka', raknare: 'torkat', dygn: r => TORK[r && HANG_SORT[r]?.dygn || 'dygn'], regn: false },
  rokeri: { rader: () => ROKAS, act: 'roka', raknare: 'rokt', dygn: () => ROK.dygn, regn: true }, // handlingen roka har inget krav på vädret
};
export type TorkSlag = 'tork' | 'rokeri';
const torkDygn = (k: TorkSlag, r?: string) => TORK_RAD[k].dygn(r);
rokKrok.dygn = () => ROK.dygn;
// det som hänger i en station med eld (rökeriet) torkar bara medan elden brinner (steg 10.2.85): tiden räknas i q.rok, annars från q.t
const tidAv = (s: State, q: Hang, k: TorkSlag) => ELDSTATIONER[k] ? q.rok ?? 0 : s.now - q.t;
export type Hang = NonNullable<Station['tork']>[number];
// byns färdiga torkställningar (eller rökerier), och den första av dem
export const torkarna = (s: State, k: TorkSlag = 'tork') => stationerOf(s).filter(t => isKlar(t) && t.k === k);
export const torken = (s: State): Station | undefined => torkarna(s)[0];
const hangOf = (t: Station) => t.tork ?? (t.tork = []);
const hangtSumma = (t?: Station) => { let n = 0; for (const q of t?.tork ?? []) n += q.n; return n; };
// hur stor del av torkningen som är gjord (0–1): gränssnittet färgar maten efter det
export const torrDel = (s: State, q: Hang, k: TorkSlag = 'tork') => clamp(tidAv(s, q, k) / (torkDygn(k, q.k) * DAY), 0, 1);
const klar = (s: State, q: Hang, k: TorkSlag = 'tork') => tidAv(s, q, k) >= torkDygn(k, q.k) * DAY; // maltet gror och torkar (steg 9.6.13)
// så mycket rå mat (i saker) som finns över det byn äter innan det ruttnar (steg 10.2.11): det äts under så många dygn som det som
// ruttnar först håller. Inför och under istiden behålls inget rått förrän byn har sin torkade mat för vintern (torkVinter).
// Det som inte äts (röllekan, linet) behålls inte: allt av det är över (ejMat, steg 13.6.1)
const ejMat = (ra: string) => SAKER[ra]?.mat === undefined;
// så mycket av råvaran ra som får hängas upp, när overMat av maten är över
const overAv = (s: State, ra: string, overMat: number) => ejMat(ra) ? amountOf(s, ra) : overMat;
const ratOver = (s: State, k: TorkSlag = 'tork', utanRymd = false) => overskottTill(s, k, TORK_RAD[k].rader().map(r => r.ra), utanRymd);
// ---------- överskottet mellan sätten att spara maten (steg 15.1.208) ----------
// Det råa byn inte hinner äta (ratOverAv) fördelas mellan torkningen, rökningen, saltningen och syrningen efter värdet per
// arbetsminut: v = (grundvarde(blir) − grundvarde(ra)) / arbetsminuter per sak, för de sätt som går nu (stationen, en ledig stor
// kruka, saltet och tekniken finns). Det bästa sättet tar så mycket det rymmer, och resten går till nästa. Saltningen och
// syrningen tar hela recept. utanRymd = ställningarna och rökerierna räknas som om de rymde allt (det som säger att byn behöver en till)
// tankt = en sort byn saknar räknas som om den fanns och rymde allt, medan de som finns har den plats de har: det de inte rymmer är
// det som väntar på den (steg 16.3.521)
export type SparSatt = TorkSlag | 'salt' | 'syra';
const MED_SALT = new Set<SparSatt>(['salt', 'syra']); // sätten som tar hela recept med salt i
const hangMin = () => 2 * 60 / TORK.timme; // att hänga upp och ta ner en sak
function sparRader(): { satt: SparSatt; ra: string; blir: string; min: number; ger: number }[] {
  return [
    ...TORKAS.map(r => ({ satt: 'tork' as const, ra: r.ra, blir: r.blir, min: hangMin(), ger: 1 })),
    ...ROKAS.map(r => ({ satt: 'rokeri' as const, ra: r.ra, blir: r.blir, min: hangMin(), ger: 1 })),
    ...saltRader().map(r => { const d = saltRecept(r); return { satt: 'salt' as const, ra: r.ra, blir: r.blir, min: d.min / d.ger, ger: d.ger }; }), // SALTAS (recept.ts, steg 16.3.146)
    ...SYRAS.map(r => { const d = (RECEPT as Record<string, { min: number; ger?: number }>)[r.blir]; return { satt: 'syra' as const, ra: r.ra, blir: r.blir, min: d.min / d.ger!, ger: d.ger! }; }),
  ].filter(r => SAKER[r.ra] && SAKER[r.blir] && !ejMat(r.ra));
}
let sparRaderC: ReturnType<typeof sparRader> | undefined;
// platsen på ställningarna (eller i rökerierna): det lediga och det som är klart att ta ner
const rymdAv = (s: State, ts: Station[], k: TorkSlag) => { let n = 0; for (const t of ts) if (!skaBort(t)) { n += TORK.rymd - hangtSumma(t); for (const q of t.tork ?? []) if (klar(s, q, k)) n += q.n; } return n; }; // (i en station som ska bort hängs inget nytt upp, steg 16.3.450)
// saltet = så mycket salt som finns (annars byns), för frågan hur mycket som skulle gå åt (saltBruk)
export function sparFordelning(s: State, utanRymd = false, saltet = amountOf(s, 'salt'), tankt?: TorkSlag) {
  const rader = (sparRaderC ??= sparRader()), ut: Record<SparSatt, Record<string, number>> = { tork: {}, rokeri: {}, salt: {}, syra: {} };
  const alla = [...new Set(rader.map(r => r.ra))];
  let pool = ratOverAv(s, alla);
  if (pool < 1) return ut;
  const vet = (tek: string) => living(s).some(p => knows(p, tek));
  const krukor = tingOf(s).filter(t => t.k === 'lerkruka_stor' && !t.vaxt && !t.kok && !t.inne && t.ler === undefined && t.c > 0 && tingLedigt(s, t)).length;
  const rymd: Record<SparSatt, number> = {
    tork: utanRymd ? Infinity : rymdAv(s, torkarna(s, 'tork'), 'tork'), rokeri: utanRymd ? Infinity : rymdAv(s, torkarna(s, 'rokeri'), 'rokeri'),
    salt: vet('tork') ? Infinity : 0, syra: vet('syrning') ? krukor : 0, // syrningen: en kruka per recept
  };
  for (const k of Object.keys(TORK_RAD) as TorkSlag[]) if (!torkarna(s, k).length) rymd[k] = k === tankt ? Infinity : 0;
  let saltKvar = saltet; // saltet går åt i saltningen och syrningen: ett per recept
  const kvar: Record<string, number> = {}; for (const ra of alla) kvar[ra] = Math.floor(amountOf(s, ra) + 1e-9);
  const ordn = rader.map(r => ({ r, v: (grundvarde(r.blir) - grundvarde(r.ra)) / Math.max(1e-9, r.min) })).sort((a, b) => b.v - a.v);
  for (const { r } of ordn) {
    if (pool < 1) break;
    const recept = MED_SALT.has(r.satt);
    let n = Math.min(pool, kvar[r.ra], recept ? Infinity : rymd[r.satt]);
    if (recept) n = Math.min(Math.floor(n / r.ger), saltKvar, r.satt === 'syra' ? rymd.syra : Infinity) * r.ger;
    n = Math.floor(n + 1e-9);
    if (n < 1) continue;
    ut[r.satt][r.ra] = (ut[r.satt][r.ra] ?? 0) + n; pool -= n; kvar[r.ra] -= n;
    if (recept) { saltKvar -= n / r.ger; if (r.satt === 'syra') rymd.syra -= n / r.ger; } else rymd[r.satt] -= n;
  }
  return ut;
}
// så mycket av råvarorna som går till sättet satt (torkHamtas, torkArbete, torka, syraVill och saltningens förrådsmål)
export const overskottTill = (s: State, satt: SparSatt, ravaror: readonly string[], utanRymd = false) => { const f = sparFordelning(s, utanRymd)[satt]; let n = 0; for (const ra of ravaror) n += f[ra] ?? 0; return n; };
// saltet byn har bruk för (steg 16.3.459): det som skulle gå åt om det fanns, ett per recept som saltas eller syras
nyttVarubruk('salt', s => { const f = sparFordelning(s, false, Infinity); let n = 0; for (const r of sparRaderC ?? []) if (MED_SALT.has(r.satt)) n += (f[r.satt][r.ra] ?? 0) / r.ger; return Math.ceil(n - 1e-9); });
// samma överskott för vilka råvaror som helst (syrningen av kål och fisk, steg 13.6.2)
export function ratOverAv(s: State, ravaror: readonly string[]) {
  let n = 0, haller = Infinity; // i portioner: matPerDygn räknar portioner (steg 15.1.204)
  for (const ra of ravaror) { const a = amountOf(s, ra); if (a < 1 || ejMat(ra)) continue; n += a; haller = Math.min(haller, SAKER[ra]?.haller ?? 1); }
  if (!n) return 0;
  const spara = torkVinter(s) ? 0 : matPerDygn(s) * (haller === Infinity ? 1 : haller);
  // resornas mat (steg 15.1.94): det råa som byn annars äter färskt är överskott upp till det resorna saknar av mat som håller
  return Math.min(Math.floor(n + 1e-9), Math.max(0, Math.floor(n - spara + 1e-9)) + resMatBrist(s));
}
// ---------- resornas mat (steg 15.1.94, Mat, matlagning och dryck: Resornas mat) ----------
// Den mat som håller är det torkade, rökta och syrade. Det resorna saknade av den när de vägdes (s.resMatBehov, resMal i resa.ts)
// är byns behov det senaste dygnet (året i spelet): det största, som tälten. Behovet är ett förrådsmål för maten som håller,
// bredvid vinterförrådet: det råa räknas som överskott upp till det (ratOverAv) och maten som håller är värd mer (sakPaslag).
export const arHallbar = (k: string) => [...TORKAS, ...ROKAS, ...SYRAS].some(r => r.blir === k);
export const hallbarMat = (s: State) => { let n = 0; for (const k of new Set([...TORKAS, ...ROKAS, ...SYRAS].map(r => r.blir))) if (SAKER[k]?.mat !== undefined) n += Math.floor(amountOf(s, k) + 1e-9); return n; };
export function resMatVill(s: State) { let n = 0; for (const [t, m] of s.resMatBehov ?? []) if (t > s.now - DAY) n = Math.max(n, m); return Math.ceil(n - 1e-9); }
export const resMatBrist = (s: State) => Math.max(0, resMatVill(s) - hallbarMat(s));
// det råa p kan hänga upp, högst n saker: det byn har över av det p får ta (getable1: sitt eget och byns, som när det hämtas).
// Valet (kanTorka), passets tid (torkTid), hämtningen (torkHamtas) och arbetet framme (torka) frågar samma sak: är allt någon annans, och
// hen inte stjäl, finns inget att göra
function torkTar(s: State, p: Person, k: TorkSlag, n: number) {
  let kan = n, over = ratOver(s, k);
  const av: Record<string, number> = {};
  for (const r of TORK_RAD[k].rader()) { const m = Math.floor(Math.min(kan, overAv(s, r.ra, over), getable1(s, p, r.ra)) + 1e-9); if (m < 1) continue; av[r.ra] = m; kan -= m; if (!ejMat(r.ra)) over -= m; }
  return av;
}
// det som hämtas till torkställningen eller rökeriet (HAMTAS, hamtning.ts): det råa som får plats och hinns hängas upp i passet
export function torkHamtas(s: State, p: Person, tk: Task, k: TorkSlag = 'tork') {
  const ts = torkarna(s, k);
  if (!ts.length) return undefined;
  const av = torkTar(s, p, k, Math.min((tk.until - s.now) / HOUR * TORK.timme, ts.reduce((n, t) => skaBort(t) ? n : n + TORK.rymd - hangtSumma(t), 0)));
  return Object.keys(av).length ? av : undefined;
}
// byn vill ha mer torkad mat inför vintern: inför och under istiden, och den torkade och rökta maten räcker kortare än TORK.vinterDygn
function torkVinter(s: State) {
  if (!kallTid(ageIndex(s))) return false;
  let torr = 0; // det torkade, rökta och syrade (steg 13.6.2): den mat som håller så länge något får hålla i lagret
  for (const r of [...TORKAS, ...ROKAS, ...SYRAS]) if (SAKER[r.blir]?.mat) torr += amountOf(s, r.blir); // portioner (steg 15.1.204)
  return torr < matPerDygn(s) * TORK.vinterDygn;
}
// arbetet som väntar vid ställningarna: det som är klart att ta ner, och det råa som ska upp och får plats. fri = platsen
// som finns när det klara tagits ner, over = det råa som finns över. Med p bara det av det som p får hänga upp (farTa, steg 16.3.497)
function torkArbete(s: State, k: TorkSlag = 'tork', utanRymd = false, p?: Person) {
  const ts = torkarna(s, k);
  if (!ts.length) return { ner: 0, upp: 0, fri: 0, over: 0 };
  let ner = 0;
  for (const t of ts) for (const q of t.tork ?? []) if (klar(s, q, k)) ner += q.n;
  const fri = rymdAv(s, ts, k);
  const rader = TORK_RAD[k].rader(), har = (ejmat: boolean) => rader.reduce((n, r) => ejMat(r.ra) === ejmat ? n + Math.floor((p ? getable1(s, p, r.ra) : amountOf(s, r.ra)) + 1e-9) : n, 0);
  const over = (p ? Math.min(ratOver(s, k, utanRymd), har(false)) : ratOver(s, k, utanRymd)) + har(true);
  const upp = over >= TORK.min ? Math.min(over, fri) : 0;
  return { ner, upp: Math.max(0, upp), fri, over };
}
// en torkställning till (projekt.ts): 1 när byn saknar en, annars hur mycket av det råa som finns över som inte får plats på
// ställningarna, i ställningar (steg 2.10.22)
export function torkBrist(s: State) {
  const n = torkarna(s).length;
  if (!n) return 1;
  const a = torkArbete(s, 'tork', true); // så många ställningar som det råa som går till torkningen behöver (steg 10.2.11 och 15.1.208)
  return a.over >= TORK.min ? clamp((a.over - a.fri) / TORK.rymd, 0, 1) : 0;
}
// kön vid de torkande stationerna (KO, steg 16.3.159): det som är klart att ta ner och det råa som finns över, oavsett platsen,
// i minuter efter hur mycket som hängs upp eller tas ner i timmen. Saknar byn stationen är det det råa som skulle hängas upp i den
// (tankt i sparFordelning, steg 16.3.521)
const torkSaknas = (s: State, k: TorkSlag) => { const f = sparFordelning(s, false, undefined, k)[k]; let n = 0; for (const r of TORK_RAD[k].rader()) n += ejMat(r.ra) ? Math.floor(amountOf(s, r.ra) + 1e-9) : f[r.ra] ?? 0; return { ner: 0, over: n }; };
satKo(Object.fromEntries(Object.entries(TORK_RAD).map(([k, r]) => [r.act, (s: State) => { const a = torkarna(s, k as TorkSlag).length ? torkArbete(s, k as TorkSlag, true) : torkSaknas(s, k as TorkSlag); return (a.ner + (a.over >= TORK.min ? a.over : 0)) / TORK.timme * 60; }])));
// det som hänger är en sats i sin station (SATSER, steg 16.3.450). Försvinner stationen ligger det på marken: det som torkat klart
// som torkat, resten rått. Röker elden det behöver den brinna tills allt är klart
const torktTill = (k: TorkSlag, ra: string) => HANG_SORT[ra]?.blir ?? TORK_RAD[k].rader().find(r => r.ra === ra)!.blir;
const raAv = (k: string) => HANG_SORT[k]?.ra ?? k; // och saken det är innan det torkat
satSats('tork', {
  i: (_s, t) => !!t.tork?.length, bort: (_s, t) => { t.tork = []; },
  eldTim: (s, t) => ELDSTATIONER[t.k] ? torkKvar(s, t, t.k as TorkSlag) : 0,
  ut: (s, t) => {
    const k = t.k as TorkSlag, ut: Record<string, { k: string; n: number; ag: Del }> = {};
    for (const q of t.tork!) { const v = klar(s, q, k) ? torktTill(k, q.k) : raAv(q.k), u = ut[v] ??= { k: v, n: 0, ag: {} }; u.n += q.n; addDel(u.ag, q.ag ?? {}, 1); }
    return Object.values(ut);
  },
});
// p kan torka: byn har ställningen, något är klart att ta ner eller det finns rått över och plats, och ingen annan gör det
export function kanTorka(s: State, p: Person, k: TorkSlag = 'tork') {
  const act = TORK_RAD[k].act;
  if (!kanGoras(s, act, p) || !stationFor(s, act, p)) return false; // en ställning rymmer sin arbetare (steg 10.2.5)
  const a = torkArbete(s, k, false, p);
  return a.ner >= 1 || a.upp >= TORK.min || !!ELDSTATIONER[k] && rokVed(s, p, k, t => torkKvar(s, t, k));
}
// det som torkat eller rökts klart och väntar på att p tar ner det (steg 16.3.496): sakerna det blir i lagret. Tomt när inget är
// klart eller p inte kan arbeta där (raderna taNer i val.ts)
export function torktKlart(s: State, p: Person, k: TorkSlag = 'tork') {
  const ut = new Set<string>();
  for (const t of torkarna(s, k)) for (const q of t.tork ?? []) if (q.n > 1e-6 && klar(s, q, k)) ut.add(torktTill(k, q.k));
  const act = TORK_RAD[k].act;
  return ut.size && kanGoras(s, act, p) && stationFor(s, act, p) ? [...ut] : [];
}
// så många timmar det tar innan allt som hänger i stationen t (av slaget k) har torkat eller röks klart (steg 10.2.85)
const torkKvar = (s: State, t: Station, k: TorkSlag) => Math.max(0, ...(t.tork ?? []).map(q => (torkDygn(k, q.k) * DAY - tidAv(s, q, k)) / HOUR));
// värdet av att få bort en ställning (eller ett rökeri) som ska flyttas och har något hängande: det tas ner för den saken också när
// inget rått finns att rädda (steg 16.3.450)
export const torkArv = (s: State, k: TorkSlag = 'tork') => torkarna(s, k).reduce((m, t) => t.tork?.length ? Math.max(m, flyttArv(t)) : m, 0);
// hur länge ett pass vid ställningen varar
export const torkTid = (s: State, p: Person, k: TorkSlag = 'tork') => { const a = torkArbete(s, k, false, p); return Math.min(TORK.maxTim * HOUR, (a.ner + a.upp) / TORK.timme * HOUR + 5 * MIN); };

// n hela saker av det som hänger i q tas ner (steg 16.3.534): vems de är, hela saker var för sig. Det som är kvar är ägarnas i samma
// delar som förut, och tillsammans så många som hänger; den som dött har inget kvar där, och hens del är byns
function nerUr(s: State, q: Hang, n: number): Del {
  const fore = q.ag ?? {}, ks = Object.keys(fore), m = heltFordelat([Math.max(0, q.n - sumOf(fore)), ...ks.map(o => fore[o]!)], n), ut: Del = {}, kvar: Del = {};
  ks.forEach((o, i) => { const v = fore[o]! - m[i + 1]!, a = byId(s, Number(o)); if (v > 1e-6) kvar[o] = v; if (m[i + 1]! > 0 && a && alive(a)) ut[o] = m[i + 1]!; });
  q.n -= n;
  const sum = sumOf(kvar); q.ag = sum > q.n ? addDel({}, kvar, q.n / sum) : kvar;
  return ut;
}
// en äldre by där delar av saker hänger (steg 16.3.534): delarna av samma sak i samma station läggs ihop till hela, och resten är
// påbörjad hos ägarna, som i förrådet (put). Inget försvinner och inget kommer till
export function helaHangande(s: State) {
  for (const t of stationerOf(s)) {
    if (!t.tork?.length) continue;
    const k = t.k as TorkSlag, nu = (q: Hang) => klar(s, q, k) ? torktTill(k, q.k) : raAv(q.k);
    for (const vad of new Set(t.tork.map(nu))) {
      const qs = t.tork.filter(q => nu(q) === vad), tot = qs.reduce((n, q) => n + q.n, 0), hela = Math.floor(tot + 1e-6), rest = tot - hela, ag: Del = {};
      if (qs.every(q => Number.isInteger(q.n))) continue;
      for (const q of qs) for (const o in q.ag) { const a = byId(s, Number(o)); if (a && alive(a)) addDel(ag, { [o]: q.ag[o]! }); }
      heltFordelat(qs.map(q => q.n), hela).forEach((n, i) => { qs[i]!.n = n; qs[i]!.ag = addDel({}, ag, n / tot); });
      if (rest > 1e-6) put(s, vad, rest, addDel({}, ag, rest / tot));
    }
    t.tork = t.tork.filter(q => q.n > 0);
  }
}
// torka i hours timmar: först ner det som är klart, sedan upp med det råa som finns över, ställning för ställning. Arbetet går mot
// nästa hela sak och det som inte räckt till en ligger på uppgiften (torkArb, steg 16.3.534): fram till dess ligger det råa kvar i
// förrådet och det torkade hänger kvar
export function torka(s: State, p: Person, hours: number, k: TorkSlag = 'tork') {
  const ts = torkarna(s, k), RAD = TORK_RAD[k].rader(), tk = p.task;
  if (!ts.length) { if (tk) tk.until = s.now; return; }
  const arb = (tk?.torkArb ?? 0) + hours * TORK.timme;
  let kan = Math.floor(arb + 1e-6), nagot = false, over = iHelaForradet(() => ratOver(s, k)); // det byn har över räknas på hela förrådet; nagot = en hel sak fanns att flytta
  const del = Math.max(0, arb - kan);
  for (const h of ts.map(hangOf)) for (let i = 0; i < h.length;) {
    const q = h[i];
    if (!klar(s, q, k)) { i++; continue; }
    nagot = true;
    const n = Math.min(q.n, kan);
    if (n < 1) break;
    put(s, torktTill(k, q.k), n, nerUr(s, q, n));
    kan -= n; count(s, TORK_RAD[k].raknare, n);
    if (q.n < 1) h.splice(i, 1);
    if (k === 'tork' && forstaGang(s, 'torkForsta')) log(s, q.k === 'maltkorn' ? `${p.name} tog ner byns första torkade malt från torkställningen.` : q.k === 'ratlin' ? `${p.name} tog ner byns första rötade lin från torkställningen.` : `${p.name} tog ner byns första torkade ${RATTER.some(r => r.ra === q.k) ? SAKER[q.k]?.namn.endsWith('ött') ? 'kött' : 'fisk' : SAKER[q.k]?.namn.toLowerCase()} från torkställningen. Det håller länge i lagret.`, 'world', [p.id]);
  }
  for (const t of ts) {
    if (skaBort(t)) continue; // (steg 16.3.450)
    const h = hangOf(t);
    let plats = TORK.rymd - hangtSumma(t);
    for (const r of RAD) {
      // det hen bar hit valdes ur överskottet när det hämtades: det räknas inte om för att det ligger i händerna och inte i förrådet (steg 16.3.571)
      const finns = Math.floor(Math.min(plats, Math.max(overAv(s, r.ra, over), iBordan(p, r.ra)), iRackhall(p.x, p.y, () => getable1(s, p, r.ra))) + 1e-9);
      if (finns < 1) continue;
      nagot = true;
      const n = Math.min(kan, finns);
      if (n < 1) break;
      const vems = takeMaterial(s, p, r.ra, n, false, undefined, { blot: 0, hela: true, exakt: true }), sist = h[h.length - 1]; // hela saker, som när det hämtas: ägarnas påbörjade ligger kvar
      if (sist && sist.k === r.ra && s.now - sist.t < HOUR) { sist.n += n; sist.ag = addDel(sist.ag ?? {}, vems); }
      else h.push({ k: r.ra, n, t: s.now, ag: addDel({}, vems) });
      kan -= n; plats -= n; if (!ejMat(r.ra)) over -= n; count(s, 'upphangt', n);
    }
  }
  if (!tk) return;
  tk.torkArb = nagot && kan < 1 && del > 1e-6 ? del : undefined;
  if (!nagot) tk.until = s.now; // inget att göra
}

// ---------- kokningen i lerkrukan (steg 9.6.3, ratter.ts) ----------
// Den som lagar mat förbereder en rätt vid elden (delarna i TILLAGNING.koka, steg 16.3.103): huvudingrediensen, en råvara ur en annan grupp
// och, om det finns, rölleka som smak. Rätten läggs i en mellanstor lerkruka som ställs i elden och står där den passiva tiden
// (KATEGORIER: gröten 5 minuter, grytan 10 och soppan 15) utan kocken, så länge elden brinner. Sedan läggs portionerna i
// förrådet, och den tomma krukan är ledig igen. Rätten är deras som ägde råvarorna
export const KOK = balans('kokning', {
  dygn: 1, // byn lagar mat när rätterna räcker kortare än så här många dygn av det byn äter (matPerDygn, steg 10.2.11)
});
// smaken i rätten (steg 16.3.98): råvarorna i gruppen smak (INGREDIENSER) som får läggas i maten, den med högst poäng
// (ravaraPoang) av dem som räcker (ok). En ny smakråvara är bara en rad i INGREDIENSER
const arSmak = (k: string) => grupperAv(k).includes('smak');
const smakAv = (s: State, p: Person | undefined, ok: (k: string) => boolean, tar: (k: string) => number) => {
  let b: string | undefined, bv = -Infinity;
  for (const k in INGREDIENSER) { if (INGREDIENSER[k].ejKruka || !arSmak(k) || !ok(k)) continue; const v = ravaraPoang(s, p, k, tar(k)); if (v > bv) { b = k; bv = v; } }
  return b;
};
// råvarorna som går i krukan som huvud eller andra råvara: de med grupper, utom smaken och det som har ejKruka på sin rad
// (det redan grillade och det som först ska slaktas, steg 16.3.98)
const iKrukan = (k: string) => !!INGREDIENSER[k] && !INGREDIENSER[k].ejKruka && !arSmak(k);
export interface KokRecept { id: string; huvud: string; andra: string; smak?: string; kat: Kategori; niva: Maltidsniva; hh: RattHuvud; satser: number; vatten: number } // satser = så många satser som går i kärlet (järngrytan två, steg 12.5.5); vatten = det rätten kokas i, ur byns behållare (steg 16.3.100)
// det som kan kokas nu, av det p kan ta (eller byn har): huvudingrediensen med högst poäng (ravaraPoang, steg 10.2.37), en
// råvara ur en annan grupp (helst stärkelse), och smaken om den finns. I ett kärl som tar flera satser (järngrytan, steg 12.5.5)
// kokas så många satser som råvarorna räcker till
// den av råvarorna vars huvud (INGREDIENSER) kommer först i RATT_HUVUD_LIST (kött, fisk, säd, rot, svamp, bär): den rätten heter efter
const huvudPlats = (k: string) => { const i = (RATT_HUVUD_LIST as string[]).indexOf(INGREDIENSER[k]?.huvud ?? ''); return i < 0 ? Infinity : i; };
const rattHuvudForst = (ks: string[]) => ks.reduce((a, b) => huvudPlats(b) < huvudPlats(a) ? b : a);
// Soppan och grytan kokas i vatten ur en behållare (KATEGORIER.vatten, steg 16.3.100): utan så mycket vatten i byn kokas den rätten
// inte (utanVatten: det som skulle kokas om vattnet fanns, så att vattnet hämtas, receptVattenKrok nedan)
export function kokRecept(s: State, p?: Person, utanVatten = false): KokRecept | undefined {
  const t = ledigKruka(s, Infinity, p);
  for (let m = t ? KOKKARL[t.k].satser : 1; m >= 1; m--) { const r = kokReceptAv(s, p, m, utanVatten); if (r) return r; }
  return undefined;
}
// vattnet en sats av kategorin kokas i (KATEGORIER, steg 16.3.100)
export const kokVatten = (kat: Kategori) => (KATEGORIER[kat] as { vatten?: number }).vatten ?? 0;
function kokReceptAv(s: State, p: Person | undefined, m: number, utanVatten: boolean): KokRecept | undefined {
  const tar = (k: string) => (p ? getable(s, p, k) : amountOf(s, k)) - utsadeKrok.av(s, k), har = (k: string, n: number) => tar(k) >= n * m;
  const fri = (k: string) => !(p && matAvstar(s, p, k)); // den troende kocken lagar inte med något tron förbjuder, vilken råvara det än är (steg 10.3.16)
  const huvuden = Object.keys(INGREDIENSER).filter(k => INGREDIENSER[k].huvud && iKrukan(k) && har(k, RATT.huvud) && fri(k) && (RATT_HUVUD_LIST as string[]).includes(INGREDIENSER[k].huvud!))
    .map(k => ({ k, v: ravaraPoang(s, p, k, tar(k)) })).sort((a, b) => b.v - a.v);
  for (const { k: forst } of huvuden) {
    const g1 = grupperAv(forst), andra1 = Object.keys(INGREDIENSER).filter(k => k !== forst && iKrukan(k) && grupperAv(k).some(g => !g1.includes(g)) && har(k, RATT.andra) && fri(k))
      .sort((a, b) => (grupperAv(b).includes('starkelse') ? 1 : 0) - (grupperAv(a).includes('starkelse') ? 1 : 0) || kockOnskan(s, p, b) - kockOnskan(s, p, a))[0];
    if (!andra1) continue;
    // rätten heter efter den av de valda råvarorna som kommer först i RATT_HUVUD_LIST (steg 15.1.205): rötter och kött blir köttgryta
    const [huvud, andra] = rattHuvudForst([forst, andra1]) === andra1 ? [andra1, forst] : [forst, andra1];
    const hh = INGREDIENSER[huvud].huvud as RattHuvud, g0 = grupperAv(huvud);
    const smak = smakAv(s, p, k => har(k, RATT.smak) && fri(k), tar);
    const grupper = new Set([...g0, ...grupperAv(andra), ...(smak ? grupperAv(smak) : [])]), niva = nivaAvGrupper(grupper);
    if (niva !== 'lagad' && niva !== 'fin') continue;
    const kats = RATT_HUVUD[hh].kat as Kategori[], kat = grupperAv(andra).includes('starkelse') ? kats[0] : kats[kats.length - 1];
    const vatten = kokVatten(kat) * m;
    if (vatten > 0 && !utanVatten && !harReceptVatten(s, vatten)) continue;
    const kar = ledigKruka(s, vatten, p); // kärlet rätten kokas i: tomt, eller med en del av rättens vatten i (kanKoka kräver det)
    if (kar && KOKKARL[kar.k].satser < m) continue;
    // rättens hållbarhet är medelvärdet av ingrediensernas (steg 9.6.7): med torkad råvara håller den länge
    const haller = hallerMedel([[huvud, RATT.huvud], [andra, RATT.andra], ...(smak ? [[smak, RATT.smak] as [string, number]] : [])]);
    return { id: rattId(hh, kat, niva, haller), huvud, andra, smak, kat, niva, hh, satser: m, vatten };
  }
  return undefined;
}
// medelvärdet av ingrediensernas hållbarhet, efter mängden, avrundat till ett steg i HALLER_STEG (dygn). Det som inte ruttnar
// (salt, talg, örter) räknas inte; ruttnar inget, håller rätten RATT.haller
export const hallerMedel = (ing: [string, number][]) => { let h = 0, n = 0; for (const [k, m] of ing) { const d = SAKER[k]?.haller; if (d === undefined || SAKER[k]?.mat === undefined) continue; /* röllekan ruttnar men är ingen mat (steg 13.6.1) */ h += d * m; n += m; } return hallerSteg(n ? h / n : RATT.haller); };
// kokkärlen, det som tar mest först (steg 12.5.5): järngrytan tar dubbel sats och spricker inte, den mellanstora lerkrukan en
export const KOKKARL: Record<string, { satser: number }> = { jarngryta: { satser: 2 }, lerkruka_mellan: { satser: 1 } };
const KOKKARL_LIST = Object.keys(KOKKARL);
// ett kokkärl som är färdigt, som ingen använder (tingLedigt i agande.ts, steg 16.3.446) och som inte står på elden, det som tar mest först. Det är tomt, eller har bara vatten i och
// högst så mycket som rätten kokas i (vatten): krukan är också ett vattenkärl, och vattnet i den är det rätten kokas i, som tas ur
// den först (kokaKlar), så att den är tom när råvarorna läggs i (steg 16.3.100)
const kanKokaI = (t: Ting, vatten: number) => !t.inne || vattenI(t) === t.inne.n && t.inne.n <= vatten;
export const ledigKruka = (s: State, vatten = 0, p?: Person) => { for (const k of KOKKARL_LIST) { const t = forstAv(p, tingOf(s).filter(t => t.k === k && t.ler === undefined && kanKokaI(t, vatten) && !t.kok && !t.vaxt && t.c > 0 && tingLedigt(s, t, p))); if (t) return t; } return undefined; };
// krukorna som står på elden
export const kokarNu = (s: State) => tingOf(s).filter(t => t.kok && !t.kok.klar);
// så mycket av k som syras eller sjuder i krukorna just nu
export const iKrukorna = (s: State, k: string) => tingOf(s).reduce((n, t) => n + (t.kok?.r === k && !t.kok.klar ? t.kok.n : 0), 0);
// ---------- syrningen (steg 13.6.2) ----------
// Kål eller fisk packas med salt i en stor lerkruka (TILLVERKA.syra_kal och syra_fisk) och syras i sin egen saft i SYRA.dygn dygn,
// utan eld. Krukan är upptagen så länge (t.kok med syr). Det som syras är det byn inte hinner äta innan det ruttnar, samma
// överskott som torkningen (ratOverAv); surkålen och surfisken räknas i vinterförrådet (torkVinter)
export const SYRA = balans('syrning', {
  dygn: 3, // så många dygn syras kålen och fisken
  kall: 5, // under så många grader stannar syrningen, utom inne i ett hus
});
export const SYRAS: readonly Ratt[] = [{ ra: 'kal', blir: 'surkal' }, { ra: 'fisk', blir: 'surfisk' }];
// så många byn vill ha av det syrade blir (forradsmal.ts): det som finns och syras, och en hel kruka till för varje kruka av råvaran som finns över
export const syraVill = (s: State, blir: string, n: number) => { const r = SYRAS.find(q => q.blir === blir)!; return amountOf(s, blir) + iKrukorna(s, blir) + Math.floor(overskottTill(s, 'syra', [r.ra]) / n) * n; }; // steg 15.1.208
// saltningen: registret SALTAS står i recept.ts, eftersom handlingarna och TILLVERKA byggs ur det när filerna laddas (steg 16.3.146)
// så många byn vill ha av det saltade blir (forradsmal.ts): det som finns och det överskott av råvarorna som saltas till det (raderna
// i SALTAS) som går till saltningen, i hela recept (steg 15.1.208)
export const saltVill = (s: State, blir: string) => { const rader = saltRader().filter(r => r.blir === blir); if (!rader.length) return 0; const g = saltRecept(rader[0]).ger; return amountOf(s, blir) + Math.floor(overskottTill(s, 'salt', rader.map(r => r.ra)) / g) * g; };
// rätterna i förrådet och i krukorna, i mat (steg 10.2.11): mot det byn äter
const rattMat = (s: State) => RATT_SAKER.reduce((n, k) => n + amountOf(s, k), 0) + kokarNu(s).reduce((n, t) => n + (t.kok!.vatska || t.kok!.syr ? 0 : t.kok!.n), 0);
const ratterBehovs = (s: State) => iFraga(s, 'ratterBehovs', () => rattMat(s) < matPerDygn(s) * KOK.dygn);
// hur stor del av rätterna som fattas (0 till 1): i arbetet åt en servering mot kunderna den väntar på ett dygn (servera i
// foretag.ts, med hens rätter i krukorna, steg 16.3.239), annars byns som helhet. För ägaren själv det största av de två (steg 16.3.440)
export const serveraBrist = (s: State, p: Person): number => arbetarAt(p) === undefined && ratterBehovs(s) ? 1 : kundBrist(s, p);
// bristen mot kunderna i serveringen, hos den p arbetar åt eller hos p själv
export function kundBrist(s: State, p: Person): number { return iFraga(s, `kundBrist${p.id}`, () => kundBristNu(s, p)); }
function kundBristNu(s: State, p: Person): number {
  if (!s.foretag?.length) return 0;
  const ag = agareFor(p), { har, vill } = RATT_SAKER.map(k => saljKrok.servera(s, ag, k)).reduce((a, b) => b.vill > a.vill ? b : a, { har: 0, vill: 0 });
  return vill > 0 ? clamp(1 - har / (vill * KOK.dygn), 0, 1) : 0;
}
// p lagar bara åt sina egna kunder: byn har nog av rätter. En rätt är dens som ägde råvarorna, så då lagar hen av sina egna, som den
// anställda gör (steg 16.3.440)
export const lagarAtKunder = (s: State, p: Person) => arbetarAt(p) === undefined && !ratterBehovs(s) && kundBrist(s, p) > 0;
// det som kokar eller syras i krukorna, hänger på ställningarna och gräddas i ugnen är på väg åt dem det är gjort av (steg 16.3.240)
PA_VAG.push(s => [
  ...kokarNu(s).map(t => ({ k: t.kok!.r, n: t.kok!.n, ag: t.kok!.ag })),
  ...stationerOf(s).flatMap(t => (t.tork ?? []).flatMap(q => { const r = TORK_RAD[t.k]?.rader().find(r => r.ra === q.k); return r && q.ag ? [{ k: r.blir, n: q.n, ag: q.ag }] : []; })),
  ...stationerOf(s).flatMap(t => t.deg ? [{ k: 'brod', n: t.deg.n, ag: t.deg.ag }] : []),
]);
// p kan laga mat: kan krukan, elden brinner, en ledig kruka, något att koka, byn har för få rätter och ingen annan lagar mat
// (utanVatten: skulle laga mat om vattnet fanns, steg 16.3.100)
export const kanKoka = (s: State, p: Person, utanVatten = false): boolean => { if (lagarAtKunder(s, p)) return iEget(p, () => kanKoka(s, p, utanVatten)); if (!(knows(p, 'kruka') && eldForst(s, p, 'koka_mat').ok && !!ledigKruka(s, Infinity, p) && serveraBrist(s, p) > 0 && enTill(s, 'koka_mat', p))) return false; const r = kokRecept(s, p, utanVatten); return !!r && !!ledigKruka(s, r.vatten, p); };
// arbetena vid elden (ELDARBETEN i eld.ts): grillen står vid lägerelden, och krukan står i den närmaste elden som brinner tills
// rätten kokat (den längsta tiden i krukan, soppan)
ELDARBETEN.grilla = { eld: s => s.fire, tim: (s, p) => grillTid(s, p) / HOUR };
ELDARBETEN.koka_mat = { eld: (s, p) => narmasteEld(s, p), tim: () => (tillagMin('koka') + KATEGORIER.soppa.passiv) / 60 };
// timmarna tills gropen måste vara lagd: tills ritualens måltid, minus tiden satsen ligger i gropen (raden gropa i val.ts, steg 16.3.87)
export const gropKvar = (s: State) => Math.max(0, festKrok.om(s) - KATEGORIER.grop.passiv * MIN) / HOUR;
// förberedelsen är klar (KLAR i steg.ts): råvarorna tas, och rätten ställs på elden i krukan
export function kokaKlar(s: State, p: Person) {
  const r = kokRecept(s, p), t = r && ledigKruka(s, r.vatten, p), f = ELDARBETEN.koka_mat!.eld(s, p); // elden arbetet valde (steg 16.3.99)
  if (!r || !t || !f?.lit) return;
  if (r.vatten > 0) taReceptVatten(s, r.vatten, t); // soppan och grytan: vattnet ur krukan rätten kokas i först och sedan ur de andra behållarna, som blir kvar tomma (steg 16.3.100)
  const ag: Record<string, number> = {};
  for (const [k, n] of [[r.huvud, RATT.huvud], [r.andra, RATT.andra], ...(r.smak ? [[r.smak, RATT.smak]] : [])] as [string, number][]) addDel(ag, takeMaterial(s, p, k, n * r.satser), 1);
  const alla = RATT.portioner * r.satser; // järngrytan ger dubbelt (steg 12.5.5)
  const n = oBrant(s, p, alla);
  count(s, 'brant', alla - n); if (r.satser > 1) count(s, 'kokat_' + t.k);
  urHanden(t);
  t.kok = { r: r.id, n, kvar: KATEGORIER[r.kat].passiv * MIN, eld: f.id, ag, h: clamp((p.skill.matlagning ?? 0) / MATLAG.brannFull, 0, 1), av: [r.huvud, r.andra, ...(r.smak ? [r.smak] : [])] };
  count(s, 'kokat'); gjort(s, p, 'kokat', 1);
  if (r.niva === 'fin') specialSats(s, p, r.id, [r.huvud, r.andra, ...(r.smak ? [r.smak] : [])], ageIndex(s)); // byns egen rätt (steg 10.7.29)
  ovaMat(s, p, tillagMin('koka') / 60);
  if (forstaGang(s, 'kokForsta')) log(s, `${p.name} lagade byns första ${SAKER[r.id]!.namn.split(' · ')[0].toLowerCase()} i ${t.k === 'jarngryta' ? 'en järngryta' : 'en lerkruka'} över elden.`, 'world', [p.id]);
}
// det syrade ligger kvar i krukorna (steg 13.10.44): byns surkål och surfisk är det som ligger i dem, och det som äts eller byts
// bort tas ur krukan med minst kvar. Den tömda krukan är ledig igen. Det som inte ryms i krukorna (köpt surkål) ligger för sig
export function syratTas(s: State) {
  for (const { blir } of SYRAS) {
    let kvar = -1;
    for (const t of tingOf(s).filter(q => q.kok?.klar && q.kok.r === blir).sort((a, b) => b.kok!.n - a.kok!.n || a.id - b.id)) {
      if (kvar < 0) kvar = alltIByn(s, blir);
      t.kok!.n = Math.min(t.kok!.n, Math.max(0, kvar)); kvar -= t.kok!.n;
      if (t.kok!.n <= 0) t.kok = undefined;
    }
  }
}
// elden f tas isär (taIsar i brasor.ts): krukorna som står i den lyfts av och ställs i den närmaste eld som finns kvar, och följer
// den sedan som vilken kruka som helst (står still tills den brinner). Den första lägerelden finns alltid, så krukan blir aldrig utan eld
export function krukorUrElden(s: State, f: Fire) {
  const at = f.at ?? eldXY(s, f), ny = eldarOf(s).filter(e => e !== f).sort((a, b) => avst(s, a, at) - avst(s, b, at))[0];
  for (const t of kokarNu(s)) if (!t.kok!.syr && t.kok!.eld !== undefined && t.kok!.eld === f.id) t.kok!.eld = ny?.id;
}
const avst = (s: State, e: Fire, at: { x: number; y: number }) => { const p = eldXY(s, e); return Math.hypot(p.x - at.x, p.y - at.y); };
// krukorna på elden kokar medan elden de står i brinner (t.kok.eld, steg 16.3.99): slocknar den står kokningen still tills den tänds
// igen, vilka andra eldar i byn som än brinner (TAKTER i steg.ts, med tiden sedan sist dt i sekunder), och den färdiga rätten läggs i förrådet
// Det som syras (steg 13.6.2) står utan eld och syras när det är varmt nog (SYRA.kall) eller krukan står inne i ett hus
export function stepKok(s: State, dt: number) {
  syratTas(s);
  eldTid(s, dt); // krukorna som står i en eld som brinner slits där (steg 16.3.208)
  stepGrop(s, dt); // kokgropen (steg 10.7.28)
  const varmt = temperature(s) >= SYRA.kall;
  for (const t of kokarNu(s)) {
    if (t.kok!.syr ? varmt || t.x !== undefined && roofed(s, Math.floor(t.x), Math.floor(t.y!)) : !!eldById(s, t.kok!.eld)?.lit) t.kok!.kvar -= dt * SEC;
    if (t.kok!.kvar > 0) continue;
    if (t.kok!.syr) { const k = t.kok!; put(s, k.r, k.n, delaEfter(s, k.ag, k.n)); count(s, 'syrat_' + k.r, k.n); t.kok = { r: k.r, n: k.n, kvar: 0, ag: {}, klar: 1 }; continue; }
    if (t.kok!.vatska) { t.inne = { v: t.kok!.r as import('./vatskor').VatskaId, n: t.kok!.n, q: t.kok!.q, t: s.now }; count(s, 'kokt_' + t.kok!.r, t.kok!.n); t.kok = undefined; continue; } // buljongen står kvar i krukan (steg 10.7.24)
    const ag = delaEfter(s, t.kok!.ag, t.kok!.n);
    if (t.kok!.n > 0) { const har = alltIByn(s, t.kok!.r); handI(s, t.kok!.r, t.kok!.h ?? 0, t.kok!.n, har); avI(s, t.kok!.r, t.kok!.av ?? [], t.kok!.n, har); put(s, t.kok!.r, t.kok!.n, ag); }
    count(s, 'ratter', t.kok!.n);
    t.kok = undefined;
  }
}
import { smakForgiftad } from './rykten';

// ---------- stekhällen (steg 9.6.21) ----------
// En flat sten på härden inne i huset (tillbehöret stekhall, steg 10.2.87), och steken görs bara där när härden brinner. Kött eller fisk steks med talg (och smak, om det finns) till en
// stek: protein och fett är två grupper, så steken är lagad, med smak fin. Den smakar bättre (STEK.glad när man äter den)
export const STEK = balans('stek', {
  huvud: 2, talg: 1, // av köttet eller fisken och talgen; det blir lika många portioner som köttet
  glad: 0.02, // tanken av att äta en stek, utöver måltidens nivå
});
export const stekhallen = (s: State) => s.eldar?.find(f => f.hearth === 'hard' && f.lit && f.med?.includes('stekhall'));
export function stekRecept(s: State, p?: Person) {
  // den troende kocken steker inte med något tron förbjuder, som i kokRecept (steg 16.3.97)
  const tar = (k: string) => (p ? getable(s, p, k) : amountOf(s, k)) - utsadeKrok.av(s, k), har = (k: string, n: number) => !(p && matAvstar(s, p, k)) && tar(k) >= n;
  if (!har('talg', STEK.talg)) return undefined;
  // köttet före fisken, om inte kocken eller någon hen pratat med saknar det den andra har mer av (steg 16.3.403)
  const huvuden = (['kott', 'fisk'] as RattHuvud[]).flatMap(hh => Object.keys(INGREDIENSER).filter(k => INGREDIENSER[k].huvud === hh && iKrukan(k) && SAKER[k]?.ra && har(k, STEK.huvud)).map(k => ({ hh, huvud: k, v: kockOnskan(s, p, k) }))).sort((a, b) => b.v - a.v);
  for (const { hh, huvud } of huvuden) {
    const smak = smakAv(s, p, k => har(k, RATT.smak), tar);
    const niva = nivaAvGrupper(new Set([...grupperAv(huvud), 'fett', ...(smak ? grupperAv(smak) : [])]));
    return { id: rattId(hh, 'stek', niva, hallerMedel([[huvud, STEK.huvud], ['talg', STEK.talg], ...(smak ? [[smak, RATT.smak] as [string, number]] : [])])), huvud, smak, hh };
  }
  return undefined;
}
// härden med stekhällen, också när den inte brinner: den tänds för steken (ELDARBETEN i eld.ts)
const stekHard = (s: State) => s.eldar?.find(f => f.hearth === 'hard' && f.med?.includes('stekhall'));
ELDARBETEN.steka = { eld: stekHard, tim: () => tillagMin('steka') / 60 };
export const kanSteka = (s: State, p: Person) => knows(p, 'stekhall') && !!stekHard(s) && eldForst(s, p, 'steka').ok && ratterBehovs(s) && !!stekRecept(s, p);
export function stekaKlar(s: State, p: Person) {
  const r = stekRecept(s, p);
  if (!r || !stekhallen(s)) return;
  const ag: Record<string, number> = {};
  for (const [k, n] of [[r.huvud, STEK.huvud], ['talg', STEK.talg], ...(r.smak ? [[r.smak, RATT.smak]] : [])] as [string, number][]) addDel(ag, takeMaterial(s, p, k, n), 1);
  const n = oBrant(s, p, STEK.huvud);
  count(s, 'brant', STEK.huvud - n); count(s, 'stekt', n);
  if (n > 0) { avI(s, r.id, [r.huvud, 'talg', ...(r.smak ? [r.smak] : [])], n, alltIByn(s, r.id)); put(s, r.id, n, delaEfter(s, ag, n, false)); kockensHand(s, p, r.id, n); }
  ovaMat(s, p, tillagMin('steka') / 60);
  if (forstaGang(s, 'stekForsta')) log(s, `${p.name} stekte byns första ${SAKER[r.id]!.namn.split(' · ')[0].toLowerCase()} på stekhällen.`, 'world', [p.id]);
}

// ---------- rätterna p kan laga nu (steg 16.3.234, foretagsvaror.ts) ----------
// Rätten p skulle laga i krukan och på stekhällen av det hen kan ta (kokRecept, stekRecept): tekniken kan hen, och kärlet eller
// hällen finns i byn, också när den är upptagen just nu. Vattnet räknas inte: det hämtas när rätten ska kokas. ger = portionerna en
// sats väntas ge, utan dem kocken bränner (brannDel), och min = arbetet med satsen
export interface LagaSatt { act: Act; ger: string; av: Record<string, number>; n: number; min: number }
export function rattSatten(s: State, p: Person): LagaSatt[] {
  const ut: LagaSatt[] = [], obrant = 1 - brannDel(p);
  const lagg = (hur: Tillagning, ger: string, n: number, av: [string | undefined, number][]) => ut.push({ act: TILLAGNING[hur].act, ger, n: n * obrant, min: tillagMin(hur), av: Object.fromEntries(av.filter(([k]) => k)) });
  if (knows(p, TILLAGNING.koka.tek) && tingOf(s).some(t => KOKKARL[t.k] && t.ler === undefined && t.c > 0)) { const r = kokRecept(s, p, true); if (r) lagg('koka', r.id, RATT.portioner, [[r.huvud, RATT.huvud], [r.andra, RATT.andra], [r.smak, RATT.smak]]); }
  if (knows(p, TILLAGNING.steka.tek) && stekHard(s)) { const r = stekRecept(s, p); if (r) lagg('steka', r.id, STEK.huvud, [[r.huvud, STEK.huvud], ['talg', STEK.talg], [r.smak, RATT.smak]]); }
  return ut;
}
// ---------- bakugnen och brödet (steg 9.6.23) ----------
// Bagaren gör en deg av mjöl och vatten och eldar ugnen med en ved (delarna i TILLAGNING.baka, steg 16.3.103); degen jäser och gräddas sedan
// i ugnen (KATEGORIER.brod: 25 minuter) utan bagaren, och brödet läggs i förrådet. Brödet håller sex dygn
export const BAK = balans('bak', {
  mjol: 4, ved: 1, // så mycket mjöl per sats, och så mycket ved behövs för att elda ugnen (den läggs i ugnens eld); vattnet tas ur en fylld behållare
  brod: 4, // så många bröd blir det
  dygn: 1, // byn bakar när bröden räcker kortare än så här många dygn av det byn äter (steg 10.2.11)
});
bakKrok.passivTim = () => KATEGORIER.brod.passiv / 60; // ugnens eld ska brinna medan degen gräddas (stationseld.ts)
export const bakugnen = (s: State) => stationerOf(s).find(t => t.k === 'bakugn' && isKlar(t) && !t.deg && !skaBort(t));
// bröden byn vill ha: det den äter på BAK.dygn (steg 10.2.11), och hur mycket som fattas av det, 0–1 (raden baka i FORBATTRA, val.ts, steg 16.3.88)
export const brodMal = (s: State) => matPerDygn(s) * BAK.dygn;
export const brodBrist = (s: State) => { const m = brodMal(s); return m > 0 ? Math.max(0, 1 - amountOf(s, 'brod') / m) : 0; };
// kön vid bakugnen (KO, steg 16.3.159): satserna som saknas till bröden byn vill ha, med degen i ugnarna inräknad, gånger
// bagarens minuter för en sats
satKo({ baka: s => { let ugn = 0; for (const t of stationerOf(s)) ugn += t.deg?.n ?? 0; return Math.max(0, Math.ceil((brodMal(s) - amountOf(s, 'brod') - ugn) / BAK.brod - 1e-9)) * tillagMin('baka'); } });
export const kanBaka = (s: State, p: Person, utanVatten = false) => knows(p, 'bakugn') && !!bakugnen(s) && amountOf(s, 'brod') < brodMal(s) && !!stationFor(s, 'baka', p) && getable(s, p, 'mjol') >= BAK.mjol && (getable(s, p, 'ved') >= BAK.ved || stationBrinner(bakugnen(s))) && (utanVatten || harReceptVatten(s)); // utanVatten: bakar hen om vattnet fanns (steg 15.1.214)
export function bakaKlar(s: State, p: Person) {
  const t = bakugnen(s);
  if (!t || !harReceptVatten(s) || getable(s, p, 'mjol') < BAK.mjol) return;
  const ag: Record<string, number> = {};
  addDel(ag, takeMaterial(s, p, 'mjol', BAK.mjol), 1); taReceptVatten(s); // vattnet ur behållaren (steg 12.1.251); veden lades i ugnens eld när bagaren kom (stationseld.ts, steg 10.2.85)
  const n = oBrant(s, p, BAK.brod);
  count(s, 'brant', BAK.brod - n);
  t.deg = { n, kvar: KATEGORIER.brod.passiv * MIN, ag };
  ovaMat(s, p, tillagMin('baka') / 60);
  if (forstaGang(s, 'bakForsta')) log(s, `${p.name} satte in byns första deg i bakugnen.`, 'world', [p.id]);
}
// degen är en sats i ugnen (SATSER, steg 16.3.450): försvinner ugnen ligger mjölet på marken, eller bröden om de hann bli klara
satSats('deg', {
  i: (_s, t) => !!t.deg, bort: (_s, t) => { t.deg = undefined; }, eldTim: (_s, t) => Math.max(0, t.deg!.kvar) / HOUR,
  ut: (_s, t) => { const d = t.deg!; return [{ ...(d.kvar <= 0 ? { k: 'brod', n: d.n } : { k: 'mjol', n: BAK.mjol }), ag: d.ag }]; },
});
// en gång i timmen (steg.ts): degen i ugnen jäser och gräddas, och brödet läggs i förrådet
export function stepBak(s: State) {
  for (const t of stationerOf(s)) {
    if (!t.deg || t.deg.kvar > 0) continue; // degen gräddas medan ugnens eld brinner (stationseld.ts, steg 10.2.85)
    if (t.deg.n > 0) { put(s, 'brod', t.deg.n, delaEfter(s, t.deg.ag, t.deg.n)); count(s, 'bakat', t.deg.n); }
    t.deg = undefined;
  }
}
import { RECEPTVATTEN, harReceptVatten, taReceptVatten } from './agande';

// ---------- festmåltiden i kokgropen (steg 10.7.28, Mat, matlagning och dryck: Festmåltiden) ----------
// Kokgropen är en station ute med heta stenar. Inför en högtid med gille eller ett bröllop (festKrok.vantar, kult.ts) laddar en kock
// gropen med en stor sats: huvudingrediensen och råvaror ur nya grupper tills fyra grupper är med, smaken bland dem, i GROP.ganger
// gånger krukans mängder. Satsen ligger GROP-kategorins passiva tid i gropen utan kocken och sedan kvar tills ritualens måltid,
// då var och en som är med äter en portion. Det som blir över, och hela satsen om ritualen inte blir av, läggs i förrådet
export const GROP = balans('kokgrop', {
  ganger: 3, // satsen är så många gånger krukans mängder och portioner
  grupper: 4, // så många grupper har en festmåltid
  fore: 1, // gropen laddas när en ritual med mat börjar inom så här många dygn (år i spelet)
});
export const kokgropar = (s: State) => stationerOf(s).filter(t => t.k === 'kokgrop' && isKlar(t));
// en tom grop som ingen annan redan arbetar vid (en station rymmer sina arbetare, stationFull i stationer.ts)
export const tomGrop = (s: State, p?: Person) => kokgropar(s).find(t => !t.grop && !skaBort(t) && !(p && stationFull(s, t, p)));
export interface FestRecept { id: string; av: [string, number][] }
// festmåltiden som kan lagas av det p kan ta: huvudingrediensen med högst poäng, smaken och två råvaror ur nya grupper
export function festRecept(s: State, p?: Person): FestRecept | undefined {
  const g = GROP.ganger, tar = (k: string) => (p ? getable(s, p, k) : amountOf(s, k)) - utsadeKrok.av(s, k), har = (k: string, n: number) => tar(k) >= n;
  const smak = smakAv(s, p, k => har(k, RATT.smak * g) && !(p && matAvstar(s, p, k)), tar);
  if (!smak) return undefined;
  const huvuden = Object.keys(INGREDIENSER).filter(k => INGREDIENSER[k].huvud && iKrukan(k) && har(k, RATT.huvud * g) && !(p && matAvstar(s, p, k)) && (RATT_HUVUD_LIST as string[]).includes(INGREDIENSER[k].huvud!))
    .map(k => ({ k, v: ravaraPoang(s, p, k, tar(k)) })).sort((a, b) => b.v - a.v);
  for (const { k: huvud } of huvuden) {
    const grupper = new Set([...grupperAv(huvud), ...grupperAv(smak)]), andra: string[] = [];
    while (andra.length < 2) {
      const ny = (k: string) => grupperAv(k).filter(x => !grupper.has(x)).length;
      const k = Object.keys(INGREDIENSER).filter(k => k !== huvud && !andra.includes(k) && iKrukan(k) && ny(k) > 0 && har(k, RATT.andra * g) && !(p && matAvstar(s, p, k)))
        .sort((a, b) => ny(b) - ny(a) || ravaraPoang(s, p, b, tar(b)) - ravaraPoang(s, p, a, tar(a)))[0];
      if (!k) break;
      andra.push(k); for (const x of grupperAv(k)) grupper.add(x);
    }
    if (andra.length < 2 || grupper.size < GROP.grupper) continue;
    const av: [string, number][] = [[huvud, RATT.huvud * g], ...andra.map(k => [k, RATT.andra * g] as [string, number]), [smak, RATT.smak * g]];
    return { id: rattId(INGREDIENSER[rattHuvudForst([huvud, ...andra])].huvud as RattHuvud, 'grop', 'fest', hallerMedel(av)), av };
  }
  return undefined;
}
// p kan ladda gropen: kan kokgropen, en tom grop, en ritual med mat väntar, ingen annan laddar den och det finns råvaror
// kön vid kokgropen (KO, steg 16.3.159): satsen som väntar till ritualen med mat (festKrok.vantar, inom GROP.fore dygn) när
// ingen grop är laddad, gånger förberedelsens minuter
satKo({ gropa: s => festKrok.vantar(s, GROP.fore * DAY) && !kokgropar(s).some(t => t.grop) ? tillagMin('grop') : 0 });
export const kanGropa = (s: State, p: Person) => knows(p, 'kokgrop') && !!tomGrop(s, p) && festKrok.vantar(s, GROP.fore * DAY) && !kokgropar(s).some(t => t.grop) && enTill(s, 'gropa', p) && !!festRecept(s, p);
// förberedelsen är klar (KLAR i steg.ts): råvarorna tas och satsen läggs i gropen
export function gropKlar(s: State, p: Person, ref?: number) {
  const t = kokgropar(s).find(q => q.id === ref && !q.grop && !skaBort(q)) ?? tomGrop(s, p), r = festRecept(s, p);
  if (!t || !r) return;
  const ag: Record<string, number> = {};
  for (const [k, n] of r.av) addDel(ag, takeMaterial(s, p, k, n), 1);
  const alla = RATT.portioner * GROP.ganger;
  const n = oBrant(s, p, alla);
  count(s, 'brant', alla - n);
  t.grop = { r: r.id, n, kvar: KATEGORIER.grop.passiv * MIN, ag, h: clamp((p.skill.matlagning ?? 0) / MATLAG.brannFull, 0, 1), av: r.av.map(([k]) => k) };
  count(s, 'gropat'); gjort(s, p, 'gropat', 1);
  specialSats(s, p, r.id, r.av.map(([k]) => k), ageIndex(s)); // byns egen rätt (steg 10.7.29)
  ovaMat(s, p, tillagMin('grop') / 60);
  if (forstaGang(s, 'gropForsta')) log(s, `${p.name} lade byns första festmåltid i kokgropen bland de heta stenarna.`, 'world', [p.id]);
}
// satsen läggs i förrådet som en vanlig rätt, med kockens hand och ägarna efter råvarorna
function gropUpp(s: State, t: Station, at = 0) {
  const g = t.grop!, n = g.n - at;
  if (g.n > 0) { const har = alltIByn(s, g.r); handI(s, g.r, g.h ?? 0, g.n, har); avI(s, g.r, g.av ?? [], g.n, har); }
  if (n > 0) put(s, g.r, n, delaEfter(s, g.ag, n));
  count(s, 'ratter', g.n);
  t.grop = undefined;
}
// festmåltiden är en sats i gropen (SATSER, steg 16.3.450): försvinner gropen ligger råvarorna på marken (i receptets ordning:
// huvudet, två andra och smaken), eller portionerna om den hann bli klar
satSats('grop', {
  i: (_s, t) => !!t.grop, bort: (_s, t) => { t.grop = undefined; },
  ut: (_s, t) => { const g = t.grop!; return g.kvar <= 0 ? [{ k: g.r, n: g.n, ag: g.ag }] : (g.av ?? []).map((k, i) => ({ k, n: [RATT.huvud, RATT.andra, RATT.andra, RATT.smak][i] * GROP.ganger, ag: g.ag })); },
});
// med krukorna (stepKok): satsen bakas i gropen, och när den är klar och ingen ritual med mat väntar läggs den i förrådet
function stepGrop(s: State, dt: number) {
  for (const t of kokgropar(s)) {
    if (!t.grop) continue;
    if (t.grop.kvar > 0) t.grop.kvar -= dt * SEC;
    if (t.grop.kvar <= 0 && !festKrok.vantar(s)) { gropUpp(s, t); count(s, 'gropUtanFest'); }
  }
}
// ritualens måltid: gropen öppnas, och var och en som är med äter en portion som en vanlig måltid. Svarar med dem som åt
festKrok.servera = (s, med) => {
  const t = kokgropar(s).find(q => q.grop && q.grop.kvar <= 0), at = new Set<number>();
  if (!t) return at;
  // satsen bärs från gropen till festen och delas där (steg 11.1.77): var och en som är med äter en portion, och det som
  // blir över läggs i förrådet
  const k = t.grop!.r, med1 = med.slice(0, Math.floor(t.grop!.n + 1e-9));
  gropUpp(s, t, med1.length);
  for (const p of med1) { ataPortion(s, p, k); at.add(p.id); }
  count(s, 'festmaltid', at.size);
  return at;
};
import { ataPortion } from './behov';
import { festKrok } from './ratter';
import { nyttVarubruk } from './varubruk';
import { specialSats } from './special';
import { tanke } from './tankar';

// ---------- rätternas värde (steg 15.1.33) ----------
// en rätt är värd det den lagas av och arbetet, som annat man gör (vardeUr i varde.ts): en sats med huvudingrediensen, en
// råvara ur en annan grupp och smaken på en fin måltid, delad på portionerna, och med tillagningens teknik som nivå. Den som
// lagar väljer råvarorna efter det som finns, så värdet räknas på en vanlig sats: huvudingrediensens råvara (smakSak), rötter
// som stärkelsen (bär till det som självt är stärkelse) och röllekan som smaken. En fin måltid och festen får VARDE.fin och .fest ovanpå
const ANDRA_I_RATT = (h: RattHuvud) => h === 'sad' || h === 'rot' ? 'bar' : 'rotter', SMAK_I_RATT = 'rolleka';
const rattUrar = new Map<string, Ur | undefined>();
// läses av varde.ts (urOf) när ett värde räknas, inte när filen laddas: varde.ts och den här filen importerar varandra
export function rattUr(id: string): Ur | undefined {
  if (rattUrar.has(id)) return rattUrar.get(id);
  const r = rattInfo(id); let u: Ur | undefined;
  if (r) {
    const huvud = smakSak(id), andra = ANDRA_I_RATT(r.huvud), fin = r.niva !== 'lagad', pa = r.niva === 'fest' ? VARDE.fest : fin ? VARDE.fin : 0;
    const av: Record<string, number> = {}, lagg = (k: string, n: number) => { av[k] = (av[k] ?? 0) + n; };
    if (r.kat === 'stek') { lagg(huvud, STEK.huvud); lagg('talg', STEK.talg); if (fin) lagg(SMAK_I_RATT, RATT.smak); u = { av, min: tillagMin('steka'), ger: STEK.huvud, tek: TILLAGNING.steka.tek, pa }; }
    else if (r.kat === 'grop') { // festen: krukans mängder gånger GROP.ganger, med två råvaror ur nya grupper
      lagg(huvud, RATT.huvud * GROP.ganger); lagg(andra, RATT.andra * GROP.ganger); lagg(['bar', 'kott', 'svamp'].find(k => k !== huvud && k !== andra)!, RATT.andra * GROP.ganger); lagg(SMAK_I_RATT, RATT.smak * GROP.ganger);
      u = { av, min: tillagMin('grop'), ger: RATT.portioner * GROP.ganger, tek: TILLAGNING.grop.tek, pa };
    } else { lagg(huvud, RATT.huvud); lagg(andra, RATT.andra); if (fin) lagg(SMAK_I_RATT, RATT.smak); u = { av, min: tillagMin('koka'), ger: RATT.portioner, tek: TILLAGNING.koka.tek, pa }; }
  }
  rattUrar.set(id, u);
  return u;
}
import { Ur, VARDE } from './varde';
import { TILLAGNING, type Tillagning, rattInfo, smakSak, tillagMin } from './ratter';

// vattnet till bakningen (steg 15.1.214)
import { receptVattenKrok } from './torst';
receptVattenKrok.vill.push((s, p) => kanBaka(s, p, true) ? RECEPTVATTEN : 0);
// soppan och grytan (steg 16.3.100): vattnet till det som skulle kokas om vattnet fanns
receptVattenKrok.vill.push((s, p) => mestITjanst(s, p, 'koka_mat', () => { const vatten = () => kanKoka(s, p, true) ? kokRecept(s, p, true)?.vatten ?? 0 : 0; return lagarAtKunder(s, p) ? iEget(p, vatten) : vatten(); })); // också till serveringen hen är anställd i (steg 16.3.239), och till ägarens egna kunder
