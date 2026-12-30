// Förråden (steg 6.2.13, "Arbetsordningen (Förråden)" i designdokumentet): registret FORRADSMAL har en rad per resurs med
// två mål. Bufferten är det byn behöver för att klara sig tills den kan hämta mer: under den är resursen ett behov under
// Försörjning (val.ts), och behovet växer ju mer som fattas. Lyxtaket ligger över bufferten: mellan dem fylls resursen bara
// när inget annat finns på Förbättra, och över taket arbetar ingen för den. Målen räknas i dygn som förrådet räcker, och
// räknas om en gång i timmen (och när ledarens påbud om förrådet ändras). Seden Förutseende och påbudet (styre.ts) höjer
// båda. En ny resurs är en ny rad.
// Materialen (steg 6.2.14): grenar, hö, sten, flinta och virke har var sin rad i MATERIALMAL. Bufferten är förbrukningen de
// senaste dygnen (s.forbruk, räknad när något tas ur förrådet i lager.ts) gånger materialDygn, minst radens minsta tal; det
// projekten och de påbörjade stationerna saknar är projektens brist (projektSaknar) och hämtas på projektets nivå (steg 16.3.92). Taket är materialMatt gånger bufferten, aldrig mer än lagerplatserna rymmer. Under
// bufferten är materialet ett behov under Försörjning, och över taket plockar ingen av det (eld.ts, val.ts, projekt.ts).
// Målen räknas en gång i timmen med arbetarna (arbetsTimme i val.ts) och sparas i s.arbBehov, så att alla lägen räknar likadant.
//
// Ur den långa kodkartan (steg 16.1.47):
// Talen står i blocket `FORRAD` (dygn, min, matt, minMatt per resurs, försiktigheten och vikten av ett tomt förråd). Det
// som tas ur förrådet räknas som förbrukat (`forbrukat` i takeOwn i lager.ts; grenar som bränsle räknas bort i
// takeFuel), `s.forbruk` glöms varje timme (`forbrukTimme` i timblocket), och `materialTimme` räknar bufferten och
// lagrets plats en gång i timmen in i `s.arbBehov.mal`. `materialBuffert`, `materialTak`, `underBuffert` och `overTak`
// frågas av samlandet (bredvidPa i steg.ts), tändmaterialet (tinderShort), flintan och stenarna (val.ts) och virkets
// projekt. Bufferten per jag (steg 6.2.20, bestWork i val.ts): matens buffert delas mellan byn och familjen efter
// delningen (`s.delning.andel`, delning.ts). Byns rad `mat` mäter den mat byn äger (`bynsMatAndel` i behov.ts) mot
// bufferten gånger andelen, och familjens rad `egenMat` den mat familjen äger (`familjMatDygn`, `familjOf`; den som
// saknar familj är sin egen) mot resten, gånger `egenintresse` (projekt.ts). Golvet `VAL.egenDygn` gäller som förut. Så
// samlar en fattig familj i en rik by medan en rik tar projekt (scenariot `delning`). Veden och materialen räknas på samma sätt
// (steg 16.3.91): radens `bynsAndel`, `famDygn` och `jagDygn` (veden: `bynsVedAndel`, `familjVedDygn` och `egnaVedDygn` i eld.ts;
// personen sin för det egna, `jagVikt` i val.ts) och `materialJag` för materialen, så att byns buffert inte ändras av det en familj äger (raderna `ved` och `egenVed`, `materialKvar`; scenariot `buffertjag`). Förråden till taket (steg 6.2.15):
// sist på Förbättra (`fylla` i val.ts, efter `forbattra`) fylls förråden mellan bufferten och taket, först det arbete
// hen helst gör, sedan maten, veden, grenarna och höet; maten räknas som full också när all mat, den som ruttnar med,
// når taket (`foodDaysAll` i ekonomi.ts, `matFullt`). Är allt vid taket blir tiden fritid (statistiken `fullaForrad`,
// annars `fylla`). Scenariot `fullaforrad`. Trösklarna (steg 6.2.16): blocket `TROSKEL` (system 'troskel') har alla
// minsta tal för vad byn sparar eller vill ha: reserverna till elden och tändmaterialet (förut RESERV i ekonomi.ts;
// `sparas(k)`, det av slaget k som bygget lämnar kvar, bygg.ts och stationer.ts), flintan (`flintaMinsta`,
// `flintaBehov`, `flintaSparas`), repet (`repVill`), kolet (`kolEld`) och gränserna för försök (`forsokMat`,
// `forsokVed`). Inga sådana tal står i andra filer. Ett redskap görs bara som projekt (`projektNu` i projekt.ts): i
// arbetet som behöver det (withTools och yxan till veden i val.ts; `axeTask` i skog.ts fäller och hugger bara), i ett
// pass till (`nastaRedskap`), på Förbättra och underhållet, och som pyssel på fritiden (craft).
import { paVagAt } from './tjanst';
import { ageIndex, kallTid } from './tid';
import { coldOf, temperature } from './vader';
import { clamp, r3 } from './slump';
import { stenTillPlan } from './byggsten';
import { tamAlder, tamArt, tamdjurOf } from './tamdjur';
import { SKRIFT } from './skriftTal';
import { trosMobelBrist } from './troshus';
import { fargKrok } from './fargkrok';
import { balans } from './balans';
import { ELD, VED, bynsVedAndel, egnaVedDygn, eldarOf, familjVedDygn, hearthOf, tandTim, vedPerDygn, woodDays } from './eld';
import { foodDays, foodDaysAll, matPerDygn } from './ekonomi';
import { utanforKretsen, MAT, type Behov, bynsMatAndel, egnaMatDygn, familjMatDygn } from './behov';
import { ERSATT, SAKER, bransleOf, gruppOf, isFood } from './saker';
import { kubbStalle, ljusPlatser, morkaPlatser } from './ljus';
import { stockLager, virkeKrok } from './skog';
import { farTaSjalv, tingNas, type Zone, allows, amountOf as iForradet, iHelaForradet, ownsAmount, ownsId, rymd, slagPaRutan, villageAmount, zonesOf } from './lager';
// förrådsmålen gäller hela byns förråd, också när frågan ställs mitt i ett arbete där bara det inom räckhåll nås (steg 11.1.74)
// det som kan användas i stället (ERSATT, den torkade röllekan, steg 13.6.1) räknas med
const amountOf = (s: State, k: string) => iHelaForradet(() => (ERSATT[k] ?? []).reduce((n, q) => n + iForradet(s, q), iForradet(s, k)));
import { Pabud, lagerAsikt, lakeBrist, legitimitet, nyttPabud, pabud } from './styre';
import { ALDER, ageOf, familjOf, living } from './folk';
import { TORST } from './torst';
import { harMyr } from './myr';
import { sportFor } from './sport';
import { foretagBord, STATION, STATIONER, StationDef, StationSlag, harStation, isKlar, pyntLust, stationerOf, tommaPlatser, villPynt } from './stationer';
import { satBrist } from './stationfalt';
import { finnsLedigtAt, nTools, tingOf } from './agande';
import { ACTS, type Act } from './handlingar';
import { brasaBrist, brasaStenMal } from './brasor';
import { BYGGNADER, fahusUtanKrubba, fnId, langhusRum, sovplatser, utanBadd } from './byggnader';
import { fahusHus } from './slatter';
import { latrinBrist } from './smuts';
import { faltOf } from './odling';
import { saltVill, syraVill, torkBrist } from './matlagning';
import { saltRader } from './recept';
import { DAY, Person, State, Stock, WEEK } from './typer';
import { iFraga } from './fraga';
import { TILLVERKA, TillverkDef } from './tillverka';
import { malKrok } from './malnlatt';
import { protesVill } from './protes';
import { knows } from './teknik';
import { byggVantar } from './bygg';

export const FORRAD = balans('forrad', {
  halvbyggd: 0.4, // en halvbyggd station väger så här mycket av det som är kvar upp till full brist mer än en ny (steg 13.8.12)
  lager: 1, // påbudet Förråden för ett material (steg 13.8.15): vid talet 1 vill byn ha så här många fulla stackar av det i lager
  forsiktig: 0.25, // en försiktig by (seden Förutseende eller påbudet) vill ha så mycket större förråd
  behovTomt: 3.2, behovMax: 3.5, // vikten av ett tomt förråd under Försörjning, och den högsta vikten
  // mat: förrådets dygn dämpar vikten ner till Min när förrådet räcker så länge byn vill (bufferten) ...
  matDygn: 4, matMin: 0.4, // bufferten för maten i dygn: där behovet nått ner till Min (steg 13.8.4)
  matSnart: 1, // maten för så här många dygn fattas byn också när lagret är fullt (steg 16.3.641)
  matEgenFull: 0.5, // spärren för den egna maten (steg 13.9.6): raden för egen mat är full vid så stor del av familjens buffert
  matMatt: 2, matMinMatt: 0.04, // ... och sedan vidare ner till MinMatt vid taket, Matt gånger bufferten: då upphör matarbetet nästan (steg 3.10.9)
  vedDygn: 3, vedMin: 0.15, // ... och för ved (steg 13.8.4)
  vedMatt: 2, vedMinMatt: 0.01, // över taket (Matt gånger bufferten) sjunker behovet vidare mot noll, aldrig tvärt (steg 10.2.4, 13.8.4)
  forbrukDygn: 3, // förbrukningen av ett material räknas över ungefär så här många dygn (ett glidande medel, steg 6.2.14)
  materialDygn: 2, // bufferten av ett material räcker så här många dygn med den förbrukningen ...
  materialMatt: 3, // ... och taket är så här många gånger bufferten
  kyla: 1.5, // inför och under istiden är vedens buffert så här många gånger större, och höets när det är kallt: en reserv till elden (steg 13.8.6)
});

// Trösklarna (steg 6.2.16): alla minsta tal för vad byn sparar eller vill ha, och gränserna för när byn prövar sig fram och
// bygger. Mängder i förrådets enheter
export const TROSKEL = balans('troskel', {
  // eldens del av materialets buffert (steg 10.2.7, eldReserv): så här många timmar av det eldarna bränner, och tändningen
  eldTim: 6, // ... så att ett recept eller bygge inte tar det elden behöver den närmaste tiden
  // tändmaterial (eld.ts)
  tandBrist: 12, // byn behöver samla tändmaterial när hö eller grenar är färre än så och elden är släckt
  tandVill: 12, // så mycket hö och grenar samlas det till när elden brinner
  tandVillSlocknad: 36, // ... och när elden är släckt
  // flintan (fynd.ts, redskap.ts)
  flintaMinsta: 1, // byn vill ha minst en flinta; mer efter förbrukningen (MATERIALMAL, steg 10.2.12)
  flintaSparas: 1, // flintor som sparas att tända eld med: ett redskap av flinta görs bara av det som är över (receptet plus detta)
  kolEld: 0.6, // kol hämtas ur den släckta elden när elden vill ha mindre än så här (val.ts)
  // gränserna för försök och bygge
  forsokMat: 1.1, // byn prövar sig fram fullt ut när maten räcker så här många dygn ...
  forsokVed: 2, // ... och veden så här många, och mindre med mindre (overskott i teknik.ts, steg 10.2.43)
});
// Redskapen och stationerna (steg 6.2.17): hur många byn vill ha är bufferten. Ett redskap räknas per vuxen från ALDER.vuxen
// (yxan från yxaFran)
export const VILLTAL = balans('vill', {
  rustBas: 0.15, rustHot: 0.6, // vapnen efter hoten (steg 10.2.75): rustning, hjälm och sköld åt så här stor del av de vuxna i fred, och upp till så här mycket mer vid stort hot ...
  bageBas: 0.1, bageHot: 0.4, // ... och bågar och slungor
  hotDygn: 6, hotStrider: 3, // hotet: så här många strider på så här många dygn är fullt hot
  spjutPerVuxna: 3, // byn vill ha ett spjut (och ett metspö) per så här många vuxna, minst ett; och dessutom de som slits ut (steg 10.11.9)
  snoskorPer: 4, halsbandPer: 3,
  korgPerVuxna: 3, // ... en korg
  hornPerDrickare: 3, // ett dryckeshorn per så många som druckit på sistone (p.supit, steg 13.4.1)
  yxaPerVuxna: 4, yxaFran: 16, yxaBygge: 1, // ... en yxa, räknat på dem som är över Fran år, och Bygge till medan ett hus byggs (träden där det ska stå)
});
// eldens del av materialets buffert (steg 10.2.7): det som lämnas kvar i förrådet till elden när något byggs, görs eller tvinnas
// (bygg.ts, stationer.ts, redskap.ts), räknat ur vad eldarna förbrukar: veden de bränner under TROSKEL.eldTim timmar, och det en
// tändning tar (grenarna som läggs i, höet eller nävern som tar eld och flintan) för varje eld som brinner eller ska tändas
// Tänddonet vägs mot det som väntar på det (vantar: timmarna tills det blir dåligt, steg 16.3.604): det som blir förlorat först får det
export function eldReserv(s: State, k: string, vantar?: () => number) {
  if (k === 'flinta') return vantar && vantar() < tandTim(s, k) ? 0 : TROSKEL.flintaSparas; // flintan går inte åt när man tänder, och en släckt eld ska kunna tändas igen
  const eldar = eldarOf(s).filter(f => f.lit || (f.want ?? 0) > 0);
  if (!eldar.length) return 0;
  if (k === 'ved') return Math.ceil(eldar.reduce((a, f) => a + hearthOf(f).burn, 0) * TROSKEL.eldTim);
  const roll = tandRoll(k); // tändmaterialet efter den del av tändningen det fyller (fältet tand, steg 16.3.124)
  if (roll === 'sticks') return Math.ceil(ELD.tandBransle / bransleOf(k)) * eldar.length;
  if (roll === 'grass') return tandBuffert(s, k) > 0 ? TROSKEL.tandBrist : 0; // med näver tänds elden utan hö (steg 6.3.3): samma regel som förrådsmålet
  return 0;
}

export interface Forradsmal {
  dygn: number; // förrådets dygn räknas mot så här många (gånger försiktigheten) ...
  min: number; // ... och vid bufferten väger behovet så här mycket
  matt: number; // lyxtaket: så här många gånger bufferten
  snart?: number; // det som fattas av så många dygn av resursen räknas också när lagret är fullt (maten, fyllmatt i val.ts, steg 16.3.641)
  minMatt: number; // vid taket väger behovet så här lite
  pabud: Pabud; // ledarens påbud om förrådet (styre.ts)
  egenFull?: number; // spärren för den egna maten (steg 13.9.6): så stor del av familjens buffert är gränsen
  kyla?: number; // inför och under istiden är bufferten så här många gånger större (veden, steg 13.8.6)
  behov: () => Behov; // behovet resursen fyller: dess slag i förrådet och hur mycket ett av slaget fyller (platsen i lagret, steg 16.3.90)
  perDygn: (s: State) => number; // så mycket av resursen byn gör av med på ett dygn (dygnen räknas mot den)
  // bufferten per jag (steg 6.2.20, 16.3.91): hur stor del av resursen i förrådet byn äger, och hur många dygn det familjen fam äger räcker den
  bynsAndel: (s: State) => number;
  famDygn: (s: State, fam: readonly Person[]) => number;
  nu: (s: State) => number; // så många dygn allt i förrådet räcker just nu, också maten som inte håller (taket räknar så)
  haller: (s: State) => number; // ... och utan maten som inte hinner ätas innan den ruttnar (bufferten räknar så)
  jagDygn: (s: State, p: Person) => number; // och hur många dygn p själv har av den (sitt eget, byns och familjens)
  paVag: (s: State) => number; // det som är på väg in i förrådet, i resursens enhet (steg 16.3.136): bränslet i stammarna som ligger i byn
}
export const FORRADSMAL = {
  mat: { dygn: FORRAD.matDygn, snart: FORRAD.matSnart, min: FORRAD.matMin, matt: FORRAD.matMatt, minMatt: FORRAD.matMinMatt, pabud: 'matlager', egenFull: FORRAD.matEgenFull, behov: () => MAT, perDygn: matPerDygn, bynsAndel: bynsMatAndel, famDygn: familjMatDygn, nu: foodDaysAll, haller: foodDays, jagDygn: egnaMatDygn, paVag: () => 0 },
  ved: { dygn: FORRAD.vedDygn, min: FORRAD.vedMin, matt: FORRAD.vedMatt, minMatt: FORRAD.vedMinMatt, pabud: 'vedlager', kyla: FORRAD.kyla, behov: () => VED, perDygn: vedPerDygn, bynsAndel: bynsVedAndel, famDygn: familjVedDygn, nu: woodDays, haller: woodDays, jagDygn: egnaVedDygn, paVag: bransleVag },
} as const satisfies Record<string, Forradsmal>;
export type Resurs = keyof typeof FORRADSMAL;
// Lager på väg (steg 16.3.136): det som ligger i de fällda stammarna i byn (stockLager i skog.ts) är på väg in i förrådet. Det räknas
// med i förrådsmålet, så att det som fattas, och värdet av att fälla ett nytt träd, sjunker medan stammarna ligger kvar att huggas
// bränslet på väg, räknat i ved: varje sak i stammarna gånger det den värmer (fältet bransle i SAKER)
export function bransleVag(s: State) { const l = stockLager(s); let v = 0; for (const k in l) v += l[k] * bransleOf(k); return v; }
// så många dygn det som är på väg av resursen k räcker
export const paVagDygn = (s: State, k: Resurs) => FORRADSMAL[k].paVag(s) / Math.max(1e-9, FORRADSMAL[k].perDygn(s));
// materialet k på väg in i förrådet, i hela saker: det i stammarna (virket), utom de stammar utom säger
export const materialPaVag = (s: State, k: string, utom?: (k: Stock) => boolean) => stockLager(s, utom)[k] ?? 0;

// bufferten i dygn för förrådsseden eller påbudet v, och extra (den som anar en hård vinter, motgang.ts)
export const onskatDygn = (k: Resurs, v: number, extra = 0) => { const r = FORRADSMAL[k]; return r.dygn * (1 + FORRAD.forsiktig * v + extra); }; // talet på raden är bufferten i dygn (steg 13.8.4)

// bufferten och lyxtaket i dygn (räknade ur påbudet). extra: p:s aning om en hård vinter
// inför och under istiden är vedens buffert större (steg 13.8.6): veden som väger mer i kylan står i förrådsmålet, inte i vikten
export const kallt = (s: State) => kallTid(ageIndex(s));
export const buffert = (s: State, k: Resurs, extra = 0) => { const r: Forradsmal = FORRADSMAL[k]; return onskatDygn(k, pabud(s, r.pabud), extra) * (r.kyla && kallt(s) ? r.kyla : 1); };
// lyxmålet: det byn skulle vilja ha, matt gånger bufferten, före platsen. Lyxtaket (steg 16.3.90) är aldrig större än lagret rymmer,
// samma regel som för materialen (takOch): det minsta av målet och platsen i dygn, och aldrig under bufferten. Byggbehovet för
// lagret frågar inte målen utan det som tar skada ute utan plats (lagerBehov i byggplan.ts, steg 16.3.123)
export const lyxmal = (s: State, k: Resurs, extra = 0) => FORRADSMAL[k].matt * buffert(s, k, extra);
// så många dygn av resursen k lagerplatserna rymmer (räknat en gång i timmen i materialTimme, s.arbBehov.mal); okänt = ingen gräns
export const platsDygn = (s: State, k: Resurs) => (s.arbBehov?.mal?.[k]?.t ?? Infinity) / Math.max(1e-9, FORRADSMAL[k].perDygn(s));
export const lyxtak = (s: State, k: Resurs, extra = 0) => { const b = buffert(s, k, extra); return Math.max(b, Math.min(FORRADSMAL[k].matt * b, platsDygn(s, k))); };

// så många dygn platserna rymmer med det som ligger på dem just nu (steg 16.3.480): den som är ute frågar den, för höet kan ha tagit en
// ruta sedan timmens början
export const platsNu = (s: State, k: Resurs) => resursRymmer(s, k, slagPaRutan(s)) / Math.max(1e-9, FORRADSMAL[k].perDygn(s));

// ---------- företagens varor (steg 15.1.97) ----------
// Det ett företag sålt av varje vara blir ägarens eget förrådsmål för varan, räknat ur försäljningen som byns mål räknas ur
// förbrukningen: det sålt per dygn gånger materialDygn, till närmaste hela sak (steg 16.3.235). Ägarens vanliga arbete fyller på (projekten och den egna maten, val.ts).
// En vara som aldrig säljer, eller som slutat sälja, får inget mål. salt = det ägaren ag sålt per dygn av varje vara (foretag.ts)
export const saljKrok = {
  salt: (_s: State, _ag: number): Record<string, number> => ({}),
  // det ägaren har att servera av samma verksamhet som varan k, med det som är på väg (PA_VAG), och så mycket kunderna väntas köpa på ett dygn (steg 16.3.239)
  servera: (_s: State, _ag: number, _k: string): { har: number; vill: number } => ({ har: 0, vill: 0 }),
};
export function foretagMal(s: State, ag: number, k: string) { return Math.round((saljKrok.salt(s, ag)[k] ?? 0) * FORRAD.materialDygn + 1e-9); }
// det ägaren har av slaget k: högarna, tingen och det som är på väg (PA_VAG i tjanst.ts, steg 16.3.240)
export const agarensAv = (s: State, ag: number, k: string) => iHelaForradet(() => ownsId(s, ag, k)) + tingOf(s).reduce((n, t) => n + (t.k === k && t.agare === ag && tingNas(s, t) ? 1 : 0), 0) + (paVagAt(s, ag)[k] ?? 0);
// Materialet till varorna (steg 16.3.239): det som fattas av en vara görs av materialet i dess recept (skaffa i SAKER, annars raden i
// TILLVERKA som ger den), och materialet av sitt i sin tur (korgen av hö, repet i en vara av hö). Alla slag en vara görs av, en gång per slag.
// Redskapet varan inte går att göra utan (kravs på handlingen i ACTS, verktyg i TILLVERKA) behövs också när varken ägaren eller byn
// har ett ledigt, och då materialet till redskapet (yxan till virket, och flintan till yxan)
export const kravs = (act?: string) => { const r = act ? ACTS[act as Act]?.redskap : undefined; return r && Object.keys(r).find(q => r[q]!.kravs && gruppOf(q) === q); };
const receptFor = (k: string): { av: Record<string, number>; ger: number; verktyg?: string } | undefined => {
  const r = SAKER[k]?.skaffa, t = r?.av ? undefined : Object.values(TILLVERKA).find(d => d.ger === k), verktyg = t?.verktyg ?? kravs(t?.act ?? r?.act);
  return r?.av ? { av: r.av, ger: r.ger ?? 1, verktyg } : t?.av ? { av: t.av, ger: t.n, verktyg } : verktyg ? { av: {}, ger: 1, verktyg } : undefined;
};
const GORS_AV = new Map<string, Set<string>>();
function gorsAv(k: string): Set<string> {
  let v = GORS_AV.get(k);
  if (!v) { v = new Set(); const ko = [k]; for (const q of ko) { const r = receptFor(q); for (const m of [...Object.keys(r?.av ?? {}), ...(r?.verktyg ? [r.verktyg] : [])]) if (!v.has(m)) { v.add(m); ko.push(m); } } GORS_AV.set(k, v); }
  return v;
}
// så mycket av k som går åt till n av g, när det ägaren redan har av det mellan dem (repet) räknats av
function gorsAvAntal(s: State, ag: number, g: string, n: number, k: string, vag: readonly string[] = []): number {
  const r = receptFor(g);
  if (!r || n <= 0 || vag.includes(g)) return 0;
  const ggr = Math.ceil(n / r.ger - 1e-9);
  let b = 0;
  for (const m in r.av) { const v = r.av[m]! * ggr; if (m === k) b += v; else if (gorsAv(m).has(k)) b += gorsAvAntal(s, ag, m, v + eldReserv(s, m) - agarensAv(s, ag, m), k, [...vag, g]); }
  const w = r.verktyg; // redskapet räcker till alla
  if (w && (w === k || gorsAv(w).has(k)) && !finnsLedigtAt(s, ag, w)) b += w === k ? 1 : gorsAvAntal(s, ag, w, 1 - agarensAv(s, ag, w), k, [...vag, g]);
  return b;
}
// det som väntar på k hos ägaren (steg 16.3.646): varan själv och varorna som görs av k, hur många var och en behöver, hur stor del av varans
// mål som fattas och det som lämnas kvar till elden
export function foretagKo(s: State, ag: number, k: string) {
  const ut: { k: string; n: number; v: number; spar?: number }[] = [];
  for (const g in saljKrok.salt(s, ag)) {
    const mal = foretagMal(s, ag, g), fattas = mal - agarensAv(s, ag, g);
    const n = fattas <= 0 ? 0 : g === k ? mal : gorsAv(g).has(k) ? gorsAvAntal(s, ag, g, fattas, k) : 0;
    if (n > 0) ut.push({ k: g, n, v: Math.min(1, fattas / mal), spar: g === k ? 0 : eldReserv(s, k) });
  }
  return ut;
}
// så mycket ägaren vill ha av k: målet för varan, och materialet till de varor som fattas (med eldens del, som receptet lämnar kvar)
function foretagBehov(s: State, ag: number, k: string) {
  let b = 0;
  for (const g in saljKrok.salt(s, ag)) if (gorsAv(g).has(k)) b += gorsAvAntal(s, ag, g, foretagMal(s, ag, g) - agarensAv(s, ag, g), k);
  return foretagMal(s, ag, k) + (b > 0 ? b + eldReserv(s, k) : 0);
}
// så mycket som fattas ägaren av varan k, eller av k som material till varorna: det ägaren har räknas av
export function foretagSaknar(s: State, ag: number, k: string) {
  const m = foretagBehov(s, ag, k);
  return m > 0 ? Math.max(0, m - agarensAv(s, ag, k)) : 0;
}
// varorna ägaren har för lite av mot sina mål, och hur många k som fattas av viljan vill (byns mål) eller för den som ägaren ag
export const foretagVaror = (s: State, ag: number) => Object.keys(saljKrok.salt(s, ag)).filter(k => foretagSaknar(s, ag, k) > 0);
export const fattasAv = (s: State, ag: number, k: string, vill: number) => Math.max(vill - amountOf(s, k), foretagSaknar(s, ag, k));
// hur stor del av ägarens samlade mål för slagen ks som fattas, i vikten per (0 till 1): det som bärs hem av slagen fyller målet
// tillsammans, som ägarens egen mat (bestWork i val.ts, steg 16.3.239)
export function varuBrist(s: State, ag: number, ks: readonly string[], per: (k: string) => number) {
  let mal = 0, har = 0;
  for (const k of ks) { mal += foretagMal(s, ag, k) * per(k); har += ownsId(s, ag, k) * per(k); }
  return mal > 0 ? clamp(1 - har / mal, 0, 1) : 0;
}
// hur stor del av det ägaren vill ha (varan, eller materialet till varorna) som fattas för det bästa av ks (0 till 1): projektets egen brist hos ägaren
export const foretagBrist = (s: State, ag: number, ks: readonly string[]) => ks.reduce((b, k) => { const m = foretagBehov(s, ag, k); return m > 0 ? Math.max(b, foretagSaknar(s, ag, k) / m) : b; }, 0);

// ---------- materialen (steg 6.2.14) ----------
interface Malrad {
  min: (s: State) => number; // byn vill alltid ha minst så här mycket (tändmaterialet till elden, flintan som tänder, det husen och eldringarna saknar)
  buffert?: boolean; // materialet har en buffert efter förbrukningen (steg 13.8.4): bara det byn behöver för att överleva och det som förbrukas
  // av sig självt; de andra hämtas när ett projekt eller bygge behöver dem (s.projektSaknar)
  // tändmaterialet (steg 16.3.124): den del av tändningen materialet fyller, det som tar eld (grass) eller pinnarna som läggs i
  // (sticks), med så många som tänddonets fält med samma namn säger (IGNITERS). Listan tandSlag byggs ur fältet, och finns
  // säger var på rutan det plockas (Tandrad)
}
// var tändmaterialet finns på rutan (steg 16.3.204; tandPaRutan och tandPlocka i eld.ts läser raden):
// 'gras': i gräset. Antalet på en full ruta och återväxten är gräsets egna (MARK.hoTacke, MARK.stubb och growGround i mark.ts)
// 'mark': som kvistar på all mark. saker = så många på en full ruta (gånger ARSTID.grenarIstid i istiden och fler vid buskarna),
// ater = så många som växer tillbaka per dygn (år i spelet), och nyckel = namnet i s.plockat, om det inte är slagets eget
export type Tandrad = { tand: TandRoll } & ({ finns: 'gras' } | { finns: 'mark'; saker: number; ater: number; nyckel?: string });
type Materialmal = Malrad & (Tandrad | { tand?: undefined });
export type TandRoll = 'grass' | 'sticks';
const fargVill = (s: State, k: string) => living(s).some(p => knows(p, 'fargning')) ? fargKrok.vaxter[k] ?? 0 : 0;
// bolmörten behövs av den som kokar drycken (ortkok) eller brygger ölet (ol, steg 16.1.93); drycken och ölet var för sig
const bolmortVill = (s: State, n: number, tek: readonly string[] = ['ortkok', 'ol']) => living(s).some(p => tek.some(k => knows(p, k))) ? n : 0;
const tand = (s: State) => s.fire.lit ? TROSKEL.tandVill : TROSKEL.tandVillSlocknad; // tändmaterialet invånarna vill ha
const harNaver = (s: State) => amountOf(s, 'naver') >= TROSKEL.tandBrist || nTools(s, 'kniv') + nTools(s, 'yxa') > 0 && amountOf(s, 'ved') >= 1;
export const MATERIALMAL = {
  grenar: { min: tand, buffert: true, tand: 'sticks', finns: 'mark', saker: 6, ater: 16, nyckel: 'kvist' },
  torrgras: { min: s => harNaver(s) ? 0 : tand(s) * (kallt(s) || coldOf(temperature(s)) > 0 ? FORRAD.kyla : 1), buffert: true, tand: 'grass', finns: 'gras' }, // hö till elden och åt djuren; kylan höjer reserven till elden (steg 13.8.6) // med näver, eller ett blad och ved att tälja den ur, behövs inget hö till tändningen (steg 6.3.3)
  sten: { min: s => eldarOf(s).filter(f => !f.ring).length * ELD.ring + brasaStenMal(s) + byggVantar(s, 'sten') }, // de stenar eldringarna saknar, runt eldarna som finns och dem byn planerar (steg 10.11.4), och stenfötterna under väggarna (steg 16.3.404)
  flinta: { min: s => (nTools(s, 'bagborr') > 0 ? 0 : TROSKEL.flintaMinsta) + flintaKrok.verktyg(s) }, // med en bågborr behövs ingen flinta till elden (steg 10.6.13), // och flintan till de redskap byn vill ha och saknar (steg 10.2.12)
  // virket och leran har ingen buffert (steg 13.8.12): det projekten saknar (projektSaknar), och det husen saknar hämtas av bygget
  // när det byggs (bygg i val.ts). Byggstenen bryts för det Byggplanen planerat (steg 10.10.5): förrådsmålet räknar de planerade
  // vägarna och väggarna (STENBEHOV i byggsten.ts), så att stenen som bröts vid berget körs hem
  virke: { min: () => 0 },
  byggsten: { min: stenTillPlan },
  // färgväxterna (steg 13.3.2, farg.ts): så mycket som ett bad tar, när någon kan färga
  mara: { min: s => fargVill(s, 'mara') }, vejde: { min: s => fargVill(s, 'vejde') }, krapp: { min: s => fargVill(s, 'krapp') },
  // bolmörten, drycken av den och ölet med den (steg 15.6.2): när någon kan koka den i örtköket, som färgväxterna när någon kan färga
  bolmort: { min: s => bolmortVill(s, 2), buffert: true }, bolmortsdryck: { min: s => bolmortVill(s, 1, ['ortkok']), buffert: true }, bolmortsol: { min: s => bolmortVill(s, 1, ['ol']), buffert: true },
  giftsvamp: { min: () => 1, buffert: true }, // giftsvampen (steg 15.6.1, syner.ts): en att börja med, sedan efter det som tagits (den torkade räknas in där den plockas, VILDA_ORTER i rundmal.ts)
  lera: { min: s => byggVantar(s, 'lera') }, // leran till krukorna är det krukans projekt saknar (projektSaknar, steg 13.8.12); leran till väggarna som klinas (steg 16.3.11)
  // steg 10.2.12: det som görs och tas av förrådet följer också förbrukningen; minst en (en att börja med, innan något använts)
  rep: { min: () => 0 }, // repet görs när ett projekt behöver det (steg 13.8.4)
  // kolet (steg 13.8.6): ingen buffert, så mycket som projekten saknar och det ässjan och fyrfaten bränner (kolKrok, satt i smedja.ts och mobler.ts),
  // och det de byggda blästerugnarna tar i en bränning (kolKrok.branning, brann.ts)
  kol: { min: s => kolKrok.eldar(s) + kolKrok.branning(s) },
  mossa: { min: s => harMyr(s) ? living(s).length : 0 }, // förbanden: en mossa per invånare där den går att få (steg 12.1.6)
  remsa: { min: s => living(s).some(p => knows(p, 'kniv')) ? living(s).length : 0 }, // förbanden: en remsa per invånare när någon kan kniven och kan skära dem (steg 16.1.71, 16.3.40), inte när någon bara kommit en bit på väg mot den
  // det som görs för att förbrukas (salvan, tjäran, limmet, tvålen och dryckerna) har en buffert efter förbrukningen, och en att börja med
  salva: { min: () => 1, buffert: true }, tjara: { min: () => 1, buffert: true }, benlim: { min: () => 1, buffert: true }, tval: { min: () => 1, buffert: true },
  vin: { min: () => 1, buffert: true }, ol: { min: () => 1, buffert: true }, svagdricka: { min: () => 1, buffert: true }, cider: { min: () => 1, buffert: true }, mjod: { min: () => 1, buffert: true }, sprit: { min: () => 2, buffert: true }, buljong: { min: () => 1, buffert: true }, // dryckerna (brygg.ts): det som dricks räknas i taVatska
} as const satisfies Record<string, Materialmal>;
export type Materialslag = keyof typeof MATERIALMAL;
export const MATERIAL_LIST = Object.keys(MATERIALMAL) as Materialslag[];
export const arMaterial = (k: string): k is Materialslag => k in MATERIALMAL;
// det elden behöver av hö och kvistar (steg 12.1.39): tändningens del av förrådsmålet, inte det som går åt till korgar och rep.
// Höet till de sakerna är en vanlig buffert efter förbrukningen och hör till deras projekt
export const tandBuffert = (s: State, k: string) => (MATERIALMAL as Record<string, Materialmal>)[k]?.min(s) ?? 0;
// tändmaterialet (steg 16.3.124): raderna med fältet tand, i tändningens ordning (det som tar eld före pinnarna: höet, sedan
// grenarna; inom samma del i registrets ordning), och den del av tändningen det fyller. Listan byggs en gång ur fältet (och igen
// om registret fått en rad); valet, tändningen och påfyllningen läser den
const TAND_ORDNING: readonly TandRoll[] = ['grass', 'sticks'];
let tandMinne: { n: number; k: Materialslag[] } | undefined;
export const tandSlag = (): readonly Materialslag[] => {
  const rader = MATERIALMAL as Record<string, Materialmal>, n = Object.keys(rader).length;
  if (tandMinne?.n === n) return tandMinne.k;
  const k = TAND_ORDNING.flatMap(roll => Object.keys(rader).filter(q => rader[q].tand === roll)) as Materialslag[];
  return (tandMinne = { n, k }).k;
};
export const tandRad = (k: string): Tandrad | undefined => { const r = (MATERIALMAL as Record<string, Materialmal>)[k]; return r?.tand ? r : undefined; };
export const tandRoll = (k: string): TandRoll | undefined => tandRad(k)?.tand;

// allt som tas ur förrådet räknas som förbrukat (lager.ts): materialens buffertar läser bara materialen (materialTimme), och
// sorteringen i lagret (oftaHamtas och ordning i lager.ts) läser alla slag, så att maten och veden som hämtas varje dag ligger närmast
export function forbrukat(s: State, k: string, n: number) {
  if (!n) return;
  const f = s.forbruk ??= {};
  f[k] = Math.max(0, (f[k] ?? 0) + n);
}
// en gång i timmen (timblocket i steg.ts): förbrukningen glöms långsamt, så att den följer de senaste dygnen
export function forbrukTimme(s: State) {
  for (const a in s.actForbruk ?? {}) { const g = s.actForbruk![a]; for (const k in g) { g[k] = r3(g[k] * (1 - 1 / (24 * FORRAD.forbrukDygn))); if (g[k] < 0.05) delete g[k]; } if (!Object.keys(g).length) delete s.actForbruk![a]; }
  const f = s.forbruk;
  if (!f) return;
  for (const k in f) { f[k] = r3(f[k] * (1 - 1 / (24 * FORRAD.forbrukDygn))); if (f[k] < 0.05) delete f[k]; } // under 0,05 skulle avrundningen hålla talet kvar för alltid
}
// det handlingen act tog ur förrådet (steg 16.1.171): stationens hyllor tar emot det som arbetet vid stationen faktiskt använder
export function actForbrukat(s: State, act: string, k: string, n: number) {
  if (n <= 0) return;
  const g = (s.actForbruk ??= {})[act] ??= {};
  g[k] = (g[k] ?? 0) + n;
}
// rutorna i lagerplatserna: f(z, x, y) för varje ruta
const lagerRutorna = (s: State, f: (z: Zone, x: number, y: number) => void) => { for (const z of zonesOf(s)) for (let y = z.y; y < z.y + z.h; y++) for (let x = z.x; x < z.x + z.w; x++) f(z, x, y); };
// det som ligger på rutan i lagerplatsen z och hör hemma där (pa = slaget på rutan, slagPaRutan): det tar rutans plats för maten och
// veden (resursRymmer, lyxtaket är platsen i lagret, steg 16.3.90). Det som inte hör hemma där bärs därifrån när lagret sorteras, och
// rutan räknas som ledig
const upptagen = (z: Zone, o: string | undefined): o is string => o !== undefined && allows(z, o);
// så mycket av slaget k lagerplatserna rymmer (materialens tak: en tom ruta och en ruta med ett annat material räknas, för materialen
// delar lagerplatsen och sorteras om efter vad som finns)
function rymmer(s: State, k: string) {
  let n = 0;
  lagerRutorna(s, (z, x, y) => { if (allows(z, k)) n += rymd(s, x, y, k); });
  return n;
}
// så mycket av resursen k (maten, veden) lagerplatserna rymmer, i det behovet räknar (fältet bransle i SAKER: en gren är 0,4 ved): en ruta med ett slag i
// behovet rymmer det slaget, en ruta där något annat som hör hemma där ligger inget, och en ledig ruta varje slag vägt efter hur mycket av förrådet det
// slaget är. Med ett tomt förråd räknas det första slaget (steg 16.3.90)
function resursRymmer(s: State, k: Resurs, pa: (x: number, y: number) => string | undefined) {
  const { slag, per } = FORRADSMAL[k].behov(), v = (q: string) => per?.[q] ?? 1;
  const andel = slag.map(q => ({ q, n: iForradet(s, q) * v(q) })).filter(a => a.n > 0), har = andel.reduce((n, a) => n + a.n, 0);
  const tom = har > 0 ? andel : [{ q: slag[0], n: 1 }], tomHar = har > 0 ? har : 1;
  let plats = 0;
  lagerRutorna(s, (z, x, y) => {
    const o = pa(x, y);
    if (upptagen(z, o)) { if (slag.includes(o)) plats += rymd(s, x, y, o) * v(o); return; }
    for (const a of tom) if (allows(z, a.q)) plats += a.n * rymd(s, x, y, a.q) * v(a.q) / tomHar;
  });
  return plats;
}
// bufferten och taket för varje material, räknade en gång i timmen (arbetsTimme i val.ts): b utan det minsta talet, t taket.
// Maten och veden får sin plats i lagret här (t, steg 16.3.90), som lyxtaket begränsas av
export function materialTimme(s: State): Record<string, { b: number; t: number }> {
  const ut: Record<string, { b: number; t: number }> = {}, pa = slagPaRutan(s);
  for (const k of MATERIAL_LIST) {
    const b = r3((s.forbruk?.[k] ?? 0) / FORRAD.forbrukDygn * FORRAD.materialDygn);
    ut[k] = { b, t: r3(rymmer(s, k)) };
  }
  for (const k of Object.keys(FORRADSMAL) as Resurs[]) ut[k] = { b: 0, t: r3(resursRymmer(s, k, pa)) };
  return ut;
}
// bufferten och taket för materialet k: det minsta talet räknas nu (elden kan ha tänts sedan timmens början)
// Ett material utan buffert (steg 13.8.4) vill byn ha så mycket av som projekten och byggena saknar (s.projektSaknar, en gång i timmen)
// Det de påbörjade stationerna väntar på är ingen buffert (steg 16.3.92): det är deras projekts brist (stationVantar, projektSaknar)
// och hämtas på projektets nivå
export function materialBuffert(s: State, k: Materialslag, m = s.arbBehov?.mal?.[k]) {
  const r: Materialmal = MATERIALMAL[k];
  return Math.max(r.min(s), r.buffert ? m?.b ?? 0 : s.projektSaknar?.[k]?.beh ?? 0, lagerAv(k, pabud(s, `lager_${k}`)));
}
// påbudet Förråden för materialet k (steg 13.8.15): över noll ett lager som växer med talet, hela saker; under noll inget
export const lagerAv = (k: string, v: number) => v > 0 ? Math.ceil(v * FORRAD.lager * (SAKER[k]?.stack ?? 1) - 1e-9) : 0;
// talen i påbudet Förråden, ett per material (styre.ts), läggs till när alla filer är lästa (lagerPabud i val.ts)
// förbanden (mossan och remsan) och salvan är den läkekunniges påbud Läkemedlen (steg 15.4.6, 16.1.71), med bristen ur de sjuka och sårade
const LAKEMEDEL = new Set(['mossa', 'remsa', 'salva']);
export const lagerPabud = () => { for (const k of Object.keys(MATERIALMAL)) nyttPabud(`lager_${k}`, { grupp: LAKEMEDEL.has(k) ? 'lakemedel' : 'forrad', namn: SAKER[k]?.namn ?? k, text: `Hur stort lager byn har av ${(SAKER[k]?.namn ?? k).toLowerCase()}`, sed: 'forsiktighet', asikt: (s, l) => lagerAsikt(s, l), allvar: LAKEMEDEL.has(k) ? 0.6 : 1,
  ...LAKEMEDEL.has(k) ? { fram: ['lakekunnig'], kostnad: 1, grupper: { skadad: 1, gammal: 1, krigare: 0.5 }, brist: (s: State): number => lakeBrist(s) } : {}, verkan: { ivardet: true, text: `${SAKER[k]?.namn ?? k} i lager`, tal: (s: State): number => lagerAv(k, pabud(s, `lager_${k}`)) } }); };
export function materialTak(s: State, k: Materialslag) { return takOch(s, k).tak; }
// taket och bufferten för slaget k: bufferten, och högst FORRAD.materialMatt gånger den eller det platsen rymmer. Taket är
// alltid minst en hel sak, också när bufferten är 0: det första av ett material (repet, kolet) läggs i lagret och räknas, kan
// förbrukas och får sedan ett tak efter förbrukningen
function takOch(s: State, k: Materialslag) {
  const m = s.arbBehov?.mal?.[k], b = materialBuffert(s, k, m);
  return { b, tak: Math.max(1, b, Math.min(FORRAD.materialMatt * b, m?.t ?? Infinity)) };
}
// bufferten per jag för materialet k (steg 6.2.20, 16.3.91, "Förråden"), som maten och veden: byn har sin del av bufferten,
// så stor del som byn delar (delning.ts), för det byn äger, och p:s familj sin för det den äger: resten, efter hur stor del av
// invånarna familjen är. Bufferten (materialBuffert) är hela byns, summan av jagens. a = andelen byn delar
export function materialJag(s: State, p: Person, k: Materialslag) {
  const a = s.delning?.andel ?? 1, b = materialBuffert(s, k), tak = Math.max(b + 1, materialTak(s, k)), fam = familjOf(s, p.id), n = Math.max(1, living(s).length);
  return iHelaForradet(() => ({
    a, by: villageAmount(s, k), bBy: b * a, takBy: tak * a,
    fam: fam.reduce((m, q) => m + ownsAmount(s, q, k), 0), bFam: b * (1 - a) * fam.length / n,
    // personen sin för det egna (som den egna maten, egnaMatDygn): det hen får ta (sitt eget, familjens och byns) och det de andra i familjen äger,
    // mot hens del av hela bufferten
    jag: farTaSjalv(s, p, k) + utanforKretsen(s, p, q => ownsAmount(s, q, k)), bJag: b / n,
  }));
}
// vems något är när förrådet frågas om det vill ha det: byns (by), och de personer som äger resten
export interface Vems { by: boolean; ids: readonly number[] }
export const BYNS: Vems = { by: true, ids: [] };
export const vemsAv = (n: number, ag?: Record<number, number>): Vems => {
  if (!ag) return BYNS;
  const ids = Object.keys(ag).map(Number).filter(o => o > 0 && ag[o]! > 1e-9);
  return { by: n - ids.reduce((a, o) => a + ag[o]!, 0) > 1e-9, ids };
};
// det p skaffar: byn får den del den delar (delning.ts), och p resten
export const vemsTur = (s: State, p: Person): Vems => { const a = s.delning?.andel ?? 1; return { by: a > 0, ids: a < 1 ? [p.id] : [] }; };
// Rummet kvar för maten eller veden för dem det gäller, i dygn av det som bärs hem (byn får sin del av en börda, andelen, och familjen resten). Bufferten och lyxmålet räknas per jag (Förråden, steg
// 6.2.20): byn har sin del (andelen den delar) för det byn äger, som matTal, och familjen resten för det den äger. Under sin buffert vill var och
// en ha in mer, vad de andra än har. Mot lyxmålet fyller de samma lagerplatser, så där gäller också platsen som är kvar när allt räknas. Det
// största rummet gäller, och är hela förrådet under taket får allt plats, vems det än är. Äger byn allt är det lyxtaket minus det som finns.
// Valet (fyllmatt i val.ts) och inbärningen (villHaIn, lager.ts) frågar båda här
export function jagRum(s: State, r: Resurs, vems: Vems, extra = 0) {
  return iHelaForradet(() => iFraga(s, `jagRum${r}|${vems.by ? 1 : 0}|${vems.ids.join()}|${extra}`, () => { // samma svar för alla slag och högar i frågan
    const R: Forradsmal = FORRADSMAL[r], nu = R.nu(s), a = s.delning?.andel ?? 1, buf = buffert(s, r, extra), kvar = platsDygn(s, r) - nu;
    // dygn = det jaget äger delat på dess del av det som bärs hem, storlek = familjens del av invånarna (lagret är lika stort för alla)
    const rum = (dygn: number, storlek = 1) => Math.max((buf - dygn) * storlek, Math.min((R.matt * buf - dygn) * storlek, kvar));
    let ut = lyxtak(s, r, extra) - nu;
    if (vems.by && a > 0) ut = Math.max(ut, rum(nu * R.bynsAndel(s) / a));
    if (a < 1) for (const id of vems.ids) { const f = familjOf(s, id); if (f.length) ut = Math.max(ut, rum(R.famDygn(s, f) / (1 - a), f.length / living(s).length)); }
    return ut;
  }));
}
// är förrådet av slaget k vid eller över sitt tak (steg 15.1.45)? Ett material har sitt eget tak (materialTak, också
// grenarna, steg 16.3.123), bränslet (ved och torv) och maten sitt lyxtak i dygn; det som saknar förrådsmål har inget tak. Samma fråga
// för alla saker. Det som är över taket bärs inte in och räknas inte till förrådet, utom materialet som också är en resurs: grenarna är
// bränsle och bärs in över sitt eget tak så länge veden är under sitt (villHaIn, steg 16.3.480)
// vems: de det gäller (jagRum). Maten och veden räknas per jag, så att en rik familjs mat inte stänger förrådet för byn (steg 6.2.20)
export function overTaket(s: State, k: string, vems: Vems = BYNS) {
  if (k in MATERIALMAL) return overTak(s, k as Materialslag);
  if (bransleOf(k) > 0) return jagRum(s, 'ved', vems) <= 0; // bränslet som inte är tändmaterial (ved och torv, steg 16.3.122)
  if (isFood(k)) return jagRum(s, 'mat', vems) <= 0;
  return false;
}
// resursen (maten eller veden) som slaget k är: grenarna är ett material, och bränsle
export const resursAv = (k: string) => (Object.keys(FORRADSMAL) as Resurs[]).find(r => FORRADSMAL[r].behov().slag.includes(k));
// bärs k in i förrådet och läggs där det räknas (steg 16.3.480)? Det som är under sitt tak, och materialet som också är en resurs så
// länge resursen är under sitt lyxtak: grenarna som ligger ute är ved byn går efter
export const villHaIn = (s: State, k: string, vems: Vems = BYNS) => { if (!overTaket(s, k, vems)) return true; const r = k in MATERIALMAL ? resursAv(k) : undefined; return !!r && jagRum(s, r, vems) > 0; };
// hur mycket till av slaget k som bärs in innan villHaIn säger nej, i saker (steg 16.3.645): upp till materialets eget tak och resursens, det största av dem
export function rumInnanTaket(s: State, k: string, vems: Vems = BYNS) {
  const r = resursAv(k), rum = [...k in MATERIALMAL ? [materialTak(s, k as Materialslag) - amountOf(s, k)] : [], ...r ? [jagRum(s, r, vems) * FORRADSMAL[r].perDygn(s) / (FORRADSMAL[r].behov().per?.[k] ?? 1)] : []];
  return rum.length ? Math.max(0, ...rum) : Infinity;
}
// är materialet under bufferten (ett behov), eller vid eller över taket (ingen plockar det)? Det man bär räknas med
// så många av slaget k byn vill ha i förrådet (steg 10.2.12): bufferten ur förbrukningen, i hela saker
export const villHaAv = (s: State, k: Materialslag) => Math.ceil(materialBuffert(s, k) - 1e-9);
export const underBuffert = (s: State, k: Materialslag, extra = 0) => amountOf(s, k) + extra < materialBuffert(s, k);
export const overTak = (s: State, k: Materialslag, extra = 0) => amountOf(s, k) + extra >= materialTak(s, k);
// hur mycket av materialet k hela byns förråd har, räknat som målen räknar
export const forradAv = (s: State, k: string) => amountOf(s, k);

// ---------- redskapen och stationerna (steg 6.2.17) ----------
// Bufferten för ett redskap är hur många byn vill ha av gruppen (GORS i redskap.ts). Under den är redskapet ett projekt
// (projekt.ts), och det görs bara som projekt: i arbetet som behöver det (withTools i val.ts, yxan till veden), på Förbättra
// eller som pyssel på fritiden. En ny grupp är en ny rad här.
const vuxna = (s: State, fran: number) => { let n = 0; for (const p of living(s)) if (ageOf(p, s.now) >= fran) n++; return n; };
const perVuxna = (s: State, per: number, fran: number = ALDER.vuxen) => Math.max(1, Math.floor(vuxna(s, fran) / per)); // minst ett att arbeta med
// spjuten till arbetet: ett per tre vuxna, när någon väl har börjat fiska eller jaga
const spjutVill = (s: State) => (s.stat?.fiskeForsok ?? 0) > 0 || (s.stat?.prod_jakt ?? 0) > 0 ? perVuxna(s, VILLTAL.spjutPerVuxna) : 0;
// flintan till redskapen byn vill ha och saknar (redskap.ts, satt där så att filerna inte importerar varandra)
virkeKrok.mal = s => materialBuffert(s, 'virke'); // stammen blir virke eller ved (skog.ts, steg 13.10.26)
export const flintaKrok = { verktyg: (_s: State) => 0 };
// kolet som eldarna som bränner kol vill ha (ässjan, fyrfaten), satt där de finns (steg 13.8.6)
export const kolKrok = { eldar: (_s: State) => 0, branning: (_s: State) => 0 };
// fängelserna som saknar en kruka (fangelse.ts, satt i steg.ts så att filerna inte importerar varandra)
export const fangKrokForrad = { krukor: (_s: State) => 0 };
// lerkrukorna till vätskorna byn vill ha i förrådet (steg 16.3.209), satt i vatskor.ts
export const vatskeKrukKrok = { krukor: (_s: State) => 0 };
// lerkrukorna byn vill ha utan att något arbete saknat en: de som vill ha en som pynt (lusten efter en till avtar, steg 10.2.43), en
// stor till varje fängelse som saknar en (steg 16.1.155) och de som vätskorna i förrådet behöver
export const krukGrund = (s: State) => iFraga(s, 'krukGrund', () => krukGrundNu(s));
const krukGrundNu = (s: State) => Math.round(living(s).reduce((n, p) => n + (villPynt(s, p, 'kruka') ? pyntLust(s, p) : 0), 0)) + fangKrokForrad.krukor(s) + vatskeKrukKrok.krukor(s);
const ortkokKan = (s: State) => living(s).some(p => (p.tek?.ortkok ?? 0) >= 1); // någon kan koka i örtköket (steg 9.4.14)
// hoten byn mött (steg 10.2.75): strider de senaste VILLTAL.hotDygn dygnen (inte leken och brottningen, som inget hot är), och rövare, vargar eller björnen nära nu (0 till 1)
export function hotNu(s: State) {
  const strider = (s.stridRapporter ?? []).filter(r => !r.lek && s.now - r.t < VILLTAL.hotDygn * DAY).length;
  return Math.min(1, strider / VILLTAL.hotStrider + (s.rovare ? 0.5 : 0) + (s.vargar?.length ? 0.3 : 0) + (s.bjornJakt && s.now - s.bjornJakt.sedd < VILLTAL.hotDygn * DAY ? 0.3 : 0)); // björnen sedd på sistone
}
// vapnen och rustningen växer med de vuxna och hoten (steg 10.2.75): bas i fred och upp till bas + hot vid fullt hot, andelar av de vuxna
const vapenVill = (s: State, bas: number, hot: number) => Math.ceil(vuxna(s, ALDER.vuxen) * (bas + hot * hotNu(s)) - 1e-9);
// tygets plagg görs när någon kan väva eller tyget finns, ullens när det finns ull i något led eller får som ger den (steg 12.1.20)
// (att någon kan tekniken frågas som i resten av tekniksystemet, knows, steg 12.1.205)
const tygPlagg = (s: State) => amountOf(s, 'lintyg') + amountOf(s, 'ylle') > 0 || living(s).some(p => knows(p, 'vavstol'));
const ullPlagg = (s: State) => amountOf(s, 'ylle') > 0 || living(s).some(p => knows(p, 'vavstol')) && (amountOf(s, 'ulltrad') + amountOf(s, 'ull') > 0 || tamdjurOf(s).some(d => !!tamArt(d.art).ull));
// den del av målet för en grupp som byn minns från när den inte räckte: det största behovet det senaste dygnet (krukSaknas i vatskor.ts)
// utöver det byn ändå vill ha. Där ingår de som redan finns, så inget läggs på den upp till taket (takAv i redskap.ts)
export const MINNESMAL: Record<string, (s: State) => number> = {
  lerkruka: s => Math.max(0, behovVill(s.krukBehov, s.now) - krukGrund(s)),
};
export const REDSKAPMAL: Record<string, (s: State) => number> = {
  spjut: s => Math.max(spjutVill(s), vapenVill(s, 0, VILLTAL.rustHot)), // det största av det arbetet behöver och det hotet kräver (steg 16.3.419): i fred räcker spjuten till jakten och fisket
  metspo: spjutVill, // ett metspö per spjut till jakten och fisket
  nat: s => Math.ceil(spjutVill(s) / 3), // ett nät på tre fiskare (steg 9.6.16)
  korg: s => perVuxna(s, VILLTAL.korgPerVuxna),
  nal: s => ((s.stat?.storaSar ?? 0) + (s.stat?.vard ?? 0) > 0 || living(s).some(p => !!p.tatV?.length) || living(s).some(p => knows(p, 'smedja')) && harStation(s, 'flatarbank') ? 1 : 0) + (living(s).some(p => knows(p, 'vavstol')) ? tommaPlatser(s, 'nal') : 0), // en bennål när byn haft ett stort sår eller någon vårdat (steg 15.1.195) eller vill ha ett märke (tatuering.ts, steg 10.7.5), och en järnnål när någon kan smida och byn syr vid slöjdbänken (steg 12.5.3)
  krycka: s => protesVill(s, 'krycka'), traben: s => protesVill(s, 'traben'), krok: s => protesVill(s, 'krok'), ogonlapp: s => protesVill(s, 'ogonlapp'), // proteserna (steg 9.5.11, protes.ts)
  naverask: s => ortkokKan(s) ? villHaAv(s, 'salva') + villHaAv(s, 'benlim') : 0, // näveraskarna (steg 9.4.14): salvan och limmet som byn vill ha förvaras i dem
  lerkruka: s => krukGrund(s) + MINNESMAL.lerkruka(s), // lerkrukorna (steg 16.3.209): pyntet, fängelset och vätskorna, och behovet när ett arbete inte hittade någon ledig
  kniv: s => 1 + tommaPlatser(s, 'kniv'), // en att arbeta med, och en till för en tom knivplats vid slaktbänken
  bensyl: s => tommaPlatser(s, 'bensyl'), // en till slöjdbänken (steg 2.3.2)
  rock: s => living(s).filter(p => ageOf(p, s.now) >= ALDER.barnklad).length, barnklader: s => living(s).filter(p => ageOf(p, s.now) < ALDER.barnklad).length, // barnen har barnkläder (steg 13.2.4) // en per person (steg 2.3.2), av vilket material som helst (klader.ts)
  skor: s => living(s).length,
  // steg 7.7: det som gör livet bättre, när någon kan göra det och materialet finns
  byxor: s => living(s).filter(p => ageOf(p, s.now) >= ALDER.barnklad).length, mossa: s => living(s).length,
  snoskor: s => Math.ceil(living(s).length / VILLTAL.snoskorPer), // några par till dem som går ut i snön
  halsband: s => Math.ceil(living(s).length / VILLTAL.halsbandPer), // det är få som bär smycken
  eldstal: s => living(s).some(p => !!p.tek?.smedja) ? 1 : 0, // ett eldstål när någon kan smida (steg 12.2.12)
  ullsax: s => tamdjurOf(s).some(d => !!tamArt(d.art).ull) && living(s).some(p => !!p.tek?.smedja) ? 1 : 0, // en ullsax när byn har får och någon kan smida (steg 12.5.2)
  jarnhacka: s => (stenTillPlan(s) > 0 || faltOf(s).length > 0) && living(s).some(p => !!p.tek?.smedja) ? 1 : 0, // en järnhacka när byn planerat något av sten eller har ett fält och någon kan smida (steg 12.5.4, 13.7.1)
  jarngryta: s => living(s).some(p => !!p.tek?.smedja && !!p.tek?.kruka) ? 1 : 0, // en järngryta när någon kan smida och laga mat i kruka (steg 12.5.5)
  sag: s => tommaPlatser(s, 'sag'), // en såg vid varje klyvplats som saknar en (steg 12.5.1)
  isborr: s => (s.is?.cm ?? 0) > 0 && living(s).some(p => !!p.tek?.smedja) ? 1 : 0, // en isborr när isen ligger (steg 12.2.11)
  spanne: s => Math.ceil(living(s).length / VILLTAL.halsbandPer), // spännet av järn som halsbandet (steg 12.2.10)
  // ledarens mantel (steg 8.3.14): byn gör en åt den som suttit en tidsålder med mer än hälften av legitimiteten
  // prästens dräkt med budet om den (steg 10.3.11)
  prastdrakt: s => (s.tron ?? []).filter(t => t.prast !== undefined && t.bud?.some(b => b.id === 'drakt') && (t.sk?.prast ?? 100) >= 34).length, tecken: s => s.tron?.some(t => t.slut === undefined && t.bud?.some(b => b.id === 'tecken')) ? Math.ceil(living(s).filter(p => p.tro !== undefined).length / 3) : 0, // system 8.5
  mask: s => (s.tron ?? []).filter(t => t.prast !== undefined && t.bud?.some(b => b.id === 'drakt') && (t.sk?.prast ?? 100) < 34).length,
  mantel: s => s.styre?.sedan !== undefined && s.now - s.styre.sedan >= WEEK && legitimitet(s).v > 0.5 ? 1 : 0,
  // tygets plagg (ylle sedan steg 9.8.14): en var när någon kan väva, också innan tyget finns, så att plagget väntar på tyget och
  // det ärver värdet bakåt till vävningen, spinningen och linet som sås (steg 12.1.20, grodorNu i odling.ts)
  tunika: s => tygPlagg(s) ? living(s).length : 0, skjorta: s => tygPlagg(s) ? living(s).length : 0,
  hatt: s => living(s).length, // en svalkande hatt var (steg 12.1.34)
  kappa: s => ullPlagg(s) ? living(s).length : 0, sjal: s => ullPlagg(s) ? living(s).length : 0, // ullens plagg (steg 9.8.15), när ullen finns eller fåren ger den (steg 12.1.20)
  balte: s => living(s).length, // ett per person (steg 2.3.3)
  axelrem: spjutVill, // en per spjut till jakten och fisket (steg 7.1.2)
  barsele: s => living(s).filter(c => c.mother !== undefined && ageOf(c, s.now) < TORST.ammaAr && living(s).some(m => m.id === c.mother)).length, // en per mor med ett spädbarn (steg 13.2.3)
  ryggsack: s => perVuxna(s, VILLTAL.korgPerVuxna), // lika många som korgarna, till dem som samlar (steg 7.1.3)
  rustning: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), hjalm: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), skold: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), bage: s => vapenVill(s, VILLTAL.bageBas, VILLTAL.bageHot), slunga: s => vapenVill(s, VILLTAL.bageBas, VILLTAL.bageHot), horn: () => 1, dryckeshorn: s => Math.ceil(living(s).filter(p => (p.supit ?? 0) > 0).length / VILLTAL.hornPerDrickare), // vapnen och rustningen efter de vuxna och hoten (steg 10.2.75); // vapnen och rustningen (system 8.7)
  jarnhjalm: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), ringbrynja: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), svard: s => vapenVill(s, VILLTAL.rustBas, VILLTAL.rustHot), // vapensmidet (steg 12.2.9): som läderrustningen
  skara: s => (s.angar?.length ?? 0) > 0 ? 1 : 0, // en skära när byn har en slåtteräng (steg 9.8.9)
  benspade: () => 1, // en, latrinen och rötterna (steg 2.7.2)
  bagborr: () => 1, // ett tänddon till elden (steg 10.6.13)
  kalke: () => 1, // en kälke till det tunga (steg 10.10.2)
  vagn: s => tamdjurOf(s).some(d => tamArt(d.art).styrka) ? 1 : 0, // en vagn till dragdjuret, som släden (steg 11.11.2)
  plog: s => tamdjurOf(s).some(d => tamArt(d.art).styrka) && faltOf(s).length > 0 ? 1 : 0, // en plog när byn har ett dragdjur och ett fält (steg 13.7.2)
  slade: s => tamdjurOf(s).some(d => tamArt(d.art).styrka) ? 1 : 0, // en släde när byn har ett dragdjur att spänna för (steg 10.10.3)
  // en till den som går ut i mörkret (steg 6.3.6) och de uppsatta byn saknar för ljus över hela området (morkaPlatser, steg 16.1.142); de som brunnit ut räknas som förbrukade
  // i redskapens glidande medel (villAv), så att förrådet räcker till dem som brinner ut (steg 16.1.5, ljus.ts); och minst så många
  // som samtidigt behövde en fackla det senaste dygnet när någon inte fick någon (facklaBehov, facklaSaknas i ljus.ts, steg 16.3.57), som tälten
  fackla: s => Math.max(1 + morkaPlatser(s).length, behovVill(s.facklaBehov, s.now)),
  talgljus: s => ljusPlatser(s).length, // ett till varje bord och hylla inne där folk är vakna i mörker (steg 6.3.8, ljus.ts)
  dorrpost: s => prydKrok.vill(s, 'dorrpost'), gavel: s => prydKrok.vill(s, 'gavel'), // snideriet (steg 16.3.19): platserna som vill ha prydnaden (prydnad.ts, steg 16.3.20)
  sate: s => finareKrok.sate(s), // pallar och stolar till de platser vid borden hemma som familjen har råd att göra finare (steg 12.4.4, mobler.ts)
  tunna: s => stationerOf(s).filter(t => t.k === 'bryggkar').length, // en tunna till varje bryggkar, där satsen mognar (steg 12.4.6, tunna.ts)
  penna: s => stationerOf(s).filter(t => t.k === 'skrivpulpet').length, // en fjäderpenna per skrivpulpet (steg 12.4.14, skrift.ts)
  oljelampa: s => ljusPlatser(s).length, // oljelampan till samma platser (steg 12.4.2): den blir kvar och fylls på
  slanda: () => 1, // en, dem som spinner, och en i vävstolen (steg 7.7.8)
  vattensack: s => Math.max(1, karlVill(s, 'vattensack')), // en, den som inte kan gå (steg 2.10.1), och så många som resorna behövde (steg 16.3.557)
  boll: s => sportFor(s, 'boll'), slagtra: s => sportFor(s, 'slagtra'), mal: s => sportFor(s, 'mal'), // en av varje när byn har vuxna nog till sporten (sport.ts, steg 4.3.1.2)
  bok: s => (s.ting ?? []).filter(t => t.k === 'bok' && (t.delar?.length ?? 0) >= SKRIFT.bokDelar && tingNas(s, t)).length + 1, // en bok med lediga delar till den som skriver (steg 10.6.6)
  baner: s => 1 + tingOf(s).filter(t => t.k === 'baner' && t.trofe !== undefined && tingNas(s, t)).length, // ett eget baner till byn (steg 15.5.12): värdet växer med hotet och seden Fejd (baner.ts); banren byn tagit räknas inte som byns eget (steg 15.5.14)
  trumma: s => tommaPlatser(s, 'trumma'), benflojt: s => tommaPlatser(s, 'benflojt'), lyra: s => tommaPlatser(s, 'lyra'), // ett av varje till scenen (steg 4.3.2.2)
  // en yxa per fyra över yxaFran år, och en till medan ett hus byggs (för träden där det ska stå)
  yxa: s => perVuxna(s, VILLTAL.yxaPerVuxna, VILLTAL.yxaFran) + (s.hus?.some(h => !h.klar) ? VILLTAL.yxaBygge : 0),
};
// de redskap av gruppen g som slitits sönder (redskapSlitet i agande.ts, steg 10.11.9) räknas som förbrukade, i samma glidande medel
// som materialen, så att byn har så många extra som går åt på materialDygn dygn
const redskapBuffert = (s: State, g: string) => Math.ceil((s.forbruk?.['@' + g] ?? 0) / FORRAD.forbrukDygn * FORRAD.materialDygn - 1e-9);
// hur många byn vill ha av gruppen g: de som används och de som går åt (bara när byn vill ha något av gruppen)
export const villAv = (s: State, g: string) => iFraga(s, `villAv ${g}`, () => { const n = REDSKAPMAL[g](s); return n > 0 ? n + redskapBuffert(s, g) : 0; });
// hur många byn vill ha av det tillverkade (tillverka.ts): materialen efter förbrukningen, det andra efter radens tal
export const tillverkVill = (s: State, d: TillverkDef) => arMaterial(d.ger) ? villHaAv(s, d.ger) : TILLVERKVILL[d.ger]?.(s) ?? d.vill;
// det tillverkade vars antal räknas ur byn och inte är ett fast tal i TILLVERKA
const TILLVERKVILL: Record<string, (s: State) => number> = {
  ridsadel: s => tamdjurOf(s).filter(d => tamArt(d.art).rids && tamAlder(s, d) >= tamArt(d.art).vuxen).length, // en ridsadel per vuxen häst (steg 11.11.4)
  packsadel: s => behovVill(s.sadelBehov, s.now), // packsadlarna: så många djur som byns största sällskap ville lasta det senaste året (steg 11.11.3)
  ost: s => amountOf(s, 'ost') + Math.floor(ostKrok.surnar(s) / (TILLVERKA.ysta.vatska?.n ?? 1)) /* mjölken till en ost, ur receptet (steg 12.1.255) */, // osten (steg 12.4.7): mjölken som annars skulle surna
  ...Object.fromEntries([...new Set(saltRader().map(r => r.blir))].map(b => [b, (s: State) => saltVill(s, b)])), // det överskott som går till saltningen (steg 15.1.208), för det varje rad i SALTAS blir (steg 16.3.146)
  surkal: s => syraVill(s, 'surkal', TILLVERKA.syra_kal.n), surfisk: s => syraVill(s, 'surfisk', TILLVERKA.syra_fisk.n), // det som annars ruttnar syras (steg 13.6.2)
  malarfarg: s => malKrok.vill(s) ? TILLVERKA.blanda_farg.n : 0, // en kruka målarfärg när något vill målas (steg 16.3.18)
  talt: taltVill, // tälten: så många som byns största sällskap med en natt på vägen behövde det senaste året (steg 11.11.1)
};
// tälten byn vill ha: det största behovet bland resorna med en natt som packats det senaste året (ett dygn)
export function behovVill(b: readonly (readonly [number, number, ...unknown[]])[] | undefined, nu: number) { let n = 0; for (const [t, m] of b ?? []) if (t > nu - DAY) n = Math.max(n, m); return n; }
export function taltVill(s: State) { return behovVill(s.taltBehov, s.now); }
// behållarna för vatten av sorten k byn vill ha: det största behovet bland resorna som vägts eller packats det senaste dygnet (karlBehovs i
// resa.ts, steg 16.3.557), i hela saker
export const karlVill = (s: State, k: string) => Math.ceil(behovVill(s.karlBehov?.filter(b => b[2] === k), s.now) - 1e-9);
// det som väntar på dem medan byn har färre än så (VANTAR i arbetsvantan.ts): den bästa resan som vägts utan dem, i arbetstimmar per dygn
export function karlVantar(s: State): [string, number][] {
  const v: Record<string, number> = {};
  for (const [t, , k, w] of s.karlBehov ?? []) if (t > s.now - DAY && w > (v[k] ?? 0)) v[k] = w;
  return Object.entries(v).filter(([k]) => tingOf(s).filter(t => t.k === k).length < karlVill(s, k));
}
// en station av sorten k: bufferten är en färdig. Halmbäddarna (det byn kan ha flera av, steg 2.2.5): en per den som sover
// under tak; borden (steg 2.2.15) en plats per invånare; förvaringen, pyntet, brasorna, latrinen och torkställningen efter
// sina egna mått. Bristen är hur stor del av bufferten som saknas (0 till 1), som projektets brist (projekt.ts)
// En halvbyggd station (en kista, ett pynt) väger mer än en ny (steg 13.8.12): bristen är den vanliga plus FORRAD.halvbyggd av det
// som är kvar upp till 1, så att den görs klar också när ingen längre vill ha en ny, men annat kan gå före
const harBrist = (s: State) => { const n = (s.eldar ?? []).filter(f => f.hearth === 'hard').length, hus = (s.hus ?? []).filter(h => h.klar && !(BYGGNADER as Record<string, { omkring?: unknown }>)[fnId(h)]?.omkring).length; /* torkhuset och vedboden har ingen härd */ return n < hus ? 0.5 : 0; };
// långhusets möbler (steg 10.2.68): ett högsäte i byn, och en bänk per STATION.bankPer sovplatser i långhuset
function langhusBrist(s: State, k: string) {
  const r = langhusRum(s);
  if (!r) return 0;
  const har = stationerOf(s).filter(t => t.k === k).length;
  if ((STATIONER[k as StationSlag] as StationDef).enda) return har ? 0 : 1;
  const vill = Math.ceil(sovplatser(s, r) / STATION.bankPer);
  return vill > 0 ? Math.max(0, (vill - har) / vill) : 0;
}
// arbetet som väntar vid stationen k (steg 12.1.150), i minuter: projekt.ts fyller i kroken (bristen i projekten för det som görs
// där gånger receptets minuter), eftersom projekten läser den här filen
export const koKrok = { vid: (_s: State, _k: StationSlag) => 0, harKo: (_k: StationSlag) => false, vantar: (_s: State, _k: StationSlag) => 0 }; // harKo: stationens arbete har en kö: projekten, raderna i KO eller djuren (steg 16.1.157, 16.3.521). vantar: bristen som det som väntar på en station byn saknar ger (steg 16.3.486)
// köns brist (steg 12.1.150, 16.3.159): hur mycket mer arbete som väntar vid stationerna av sorten k än de hinner
// (STATION.hinner minuter var); väntar dubbelt så mycket är bristen full
function koBrist(s: State, k: StationSlag, har: number) {
  return clamp(koKrok.vid(s, k) / (har * STATION.hinner) - 1, 0, 1);
}
// utanVantan: stationens egen brist, utan det som väntar på den (koKrok.vantar)
export function stationBrist(s: State, k: StationSlag, utanVantan = false) {
  const d: StationDef = STATIONER[k], b = Math.max(nyBrist(s, k, d), finareKrok.stugaSkap(s, k)); // och sjukstugans skåp, varje möbel med rummet skap (steg 13.1.14, 16.3.130, mobler.ts)
  const egen = !d.brasa && stationerOf(s).some(t => t.k === k && !isKlar(t)) ? b + (1 - b) * FORRAD.halvbyggd : b;
  return utanVantan ? egen : Math.max(egen, koKrok.vantar(s, k));
}
// byns brist på k utöver det någon vill ha som sitt eget (steg 16.3.130): den som bygger för den bygger en möbel som är rummets
// (nyStation i stationer.ts). Den privata förvaringen räknas i forvarBrist på dem som vill ha en egen (villKista), och det är deras
// eget behov, inte byns
export const byBrist = (s: State, k: StationSlag) => { const d: StationDef = STATIONER[k]; return Math.max(nyBrist(s, k, d, true), finareKrok.stugaSkap(s, k), koKrok.vantar(s, k)); };
// stationens brist ur fältet brist på dess rad i STATIONER (steg 16.3.157). Utan fältet är en station som byn saknar värd
// arbetet som väntar vid den, eller fältet saknas när den har ett eget mått (kolmilan, steg 16.1.157), och en arbetsstation som
// byn har vill ha en till när kön är längre än de hinner (koBrist, steg 16.3.159)
function nyBrist(s: State, k: StationSlag, d: StationDef, utanEgen = false) {
  if (d.brist) return d.brist(s, k, utanEgen);
  const har = stationerOf(s).filter(t => t.k === k && isKlar(t)).length;
  if (!har) return d.saknas ? d.saknas(s, k, utanEgen) : koKrok.harKo(k) ? clamp(koKrok.vid(s, k) / STATION.forstaHinner, 0, 1) : 1;
  return d.gor.length ? koBrist(s, k, har) : 0;
}
// bristerna som mäts här, en per sort som har en egen mätning (steg 16.3.157)
const trosBrist = (s: State, k: string) => Math.max(0, ...(s.tron ?? []).map(tr => trosMobelBrist(s, tr, k))); // trons möbler i trons hus (steg 10.3.19)
satBrist({
  harden: harBrist, // ett hus där folk sover utan en härd (steg 7.5.3)
  hogsate: langhusBrist, bank: langhusBrist, // högsätet och bänkarna i långhuset (steg 10.2.68)
  kubbe: s => kubbStalle(s) ? 1 : 0, // där folk brukar stå vid elden utan sittplats (steg 16.1.139, ljus.ts)
  krubba: s => { const n = fahusHus(s).length; return Math.max(foretagBord.krubbaBrist(s), n ? fahusUtanKrubba(s).length / n : 0); }, // en krubba i varje fähus (steg 10.2.88)
  brasa: brasaBrist,
  halmbadd: s => Math.max(living(s).length ? utanBadd(s) / living(s).length : 0, finareKrok.sjuk(s), foretagBord.baddBrist(s)), // och en bädd i sjukstugan (steg 13.1.14, mobler.ts)
  latrin: s => latrinBrist(s),
  tork: s => torkBrist(s),
  altare: trosBrist, gudabild: trosBrist, trosbank: trosBrist,
});
// platserna på husen som vill ha en prydnad av sorten k (satt i prydnad.ts, steg 16.3.20)
export const prydKrok = { vill: (_s: State, _k: string) => 0 };
export const finareKrok = { sate: (_s: State) => 0, sjuk: (_s: State) => 0, stugaSkap: (_s: State, _k: string) => 0, toa: (s: State) => latrinBrist(s) };
// mjölken som annars skulle surna (surnarSnart i vatskor.ts, steg 12.4.7), satt i steg.ts eftersom vatskor.ts läses före den här filen
export const ostKrok = { surnar: (_s: State) => 0 };
