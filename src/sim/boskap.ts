import { gen, sinOrd } from './ord';
// ---------- boskapen: får och getter (fas 9.8, Djuren i detalj) ----------
// Fåren, getterna och hönsen köps av handlaren som levande djur (varorna levfar, levget och levhons i HANDLARVAROR, handel.ts): när en sådan vara
// ligger i byn blir den ett djur (tamdjur.ts) som ägs av den som köpte det och betar i hagen (hage.ts). På våren får en vuxen
// tacka eller get ett lamm eller en killing om det finns en vuxen hane av samma art i byn och hon inte är hungrig, tills byn har
// BOSKAP.flock av arten. Fåren ger ull: den växer ut på ett par dygn (år i spelet) och klipps med kniven (handlingen klippa).
// Getterna mjölkas (steg 9.8.8), och slakten med kött, skinn, horn och talg (steg 9.8.7) byggs i sina steg. Allt stegas en gång i timmen
// (stepBoskap, steg.ts), likadant i båda lägena, med byns följd 'tamdjur'.
//
// Ur den långa kodkartan (steg 16.1.47):
// Fåren klipps (`klippVal`, `klippKlar`: ull), getterna mjölkas (`mjolkaVal`, `mjolkaKlar`: mjölk i en lerkruka), och
// gamla djur, hanar i en för stor flock och djur när byn svälter avlivas (`slaktOrsak`, `avlivaVal`, `avlivaKlar`:
// saken i fältet slaktas på artens rad i TAMDJUR) och slaktas vid slaktbänken. Scenarierna `boskap`, `tamslakt`, `slaktrad`, `hundslakt`, `mjolk`.
import { ovaArbete } from './kunna';
import { balans } from './balans';
import { ledigaRedskap, spand } from './agande';
import { freeOfKinds } from './redskap';
import { ALDER, ageOf, byId, count, forstaGang, gjort, living, log, upptagen, alive } from './folk';
import { brukAv, desperatMat, getable, levKrok } from './behov';
import { BYN } from './egendom';
import { satDjurFlytt } from './byte';
import { tillSalu } from './verksamheter';
import { chansPer } from './slump';
import { amountOf, changed, ownsAmount, put, stacksOf, tidy } from './lager';
import { kanGoras } from './stationer';
import { DAY, HOUR, Person, State } from './typer';
import { HOST, iIstiden, isLight, kalender, VAR } from './tid';
import { VINTER, hoAv, hoRacker } from './slatter';
import { HAGE, betesTal, djurIHagen, hageDygn, hageHel, hageKrok, hagarOf } from './hage';
import { farorNu } from './kult';
import { kanHallas } from './djurflykt';
import { heligtAvstar } from './kultlatt';
import { fyllVatska, karRymmer, ledigFor, ledigaFor, KARARBETEN, slagFor } from './vatskor';
import { djurDodat } from './seder';
import { GAMMAL_FRAN, HUND, TAM, TAMDJUR, TamArtId, Tamdjur, agda, arHona, dorAvAlderTim, nyttTamdjur, tamAlder, tamArt, tamdjurOf, tarAv } from './tamdjur';

export const BOSKAP = balans('boskap', {
  fodd: 1 / 60, // chansen i timmen på våren att en vuxen hona som inte är hungrig får ett ungt (ungefär ett vart tredje dygn)
  hungrig: 0.5, // en hona med minst så här mycket hunger får inga unga
  beteDygn: 2, // ett ungt föds bara när betet i någon hage räcker så här många dygn också för det (steg 10.2.33)
  sistVarde: 5, // det sista djuret av sitt kön i arten är så här mycket mer värt att behålla
  trogen: 20, // det trogna djuret (lojal i TAMDJUR) är 1 + så här många gånger lojaliteten mer värt att behålla (steg 16.3.142)
  ullTim: 1 / 48, // ullen växer ut på två dygn (två år i spelet)
  klippMin: 5, // minuter det tar att klippa ett får (en stor sak i Arbetstider)
  mjolkTim: 1 / 12, // en vuxen get har mjölk att ge två gånger om dygnet (utom i istiden)
  mjolkMin: 3, // minuter det tar att mjölka en get (en liten sak)
});
// de levande djuren som handlaren säljer, och vilken art de blir
export const LEVANDE: Record<string, TamArtId> = Object.fromEntries((Object.keys(TAMDJUR) as TamArtId[]).filter(id => tamArt(id).lev).map(id => [tamArt(id).lev!, id]));
// de levande bytena ur fällorna, och arten de blir (kultingen ur buren blir en ung gris, steg 10.10.13)
export const FANGADE: Record<string, TamArtId> = Object.fromEntries((Object.keys(TAMDJUR) as TamArtId[]).filter(id => tamArt(id).fangas).map(id => [tamArt(id).fangas!, id]));
// levande djur byts som allt annat (steg 15.1.143): så många av den levande varan k som byn har, i förrådet och som djur
export function levAntal(s: State, k: string) {
  const art = LEVANDE[k];
  return amountOf(s, k) + (art ? tamdjurOf(s).filter(d => d.art === art).length : 0);
}
export const arLevande = (k: string) => LEVANDE[k] !== undefined;
// så många djur av arten byn vill ha: ett av varje art handlaren säljer, och paret av en art som får ungar när en hage står klar
// och höet räcker till vintern också för det nya djuret. En art som går i flock (flock på raden, hönan) vill byn ha så många av
export function djurMal(s: State, art: TamArtId) {
  const a = tamArt(art);
  if (!a.lev) return 0;
  if (a.flock) return a.flock;
  const hage = !a.bete || hagarOf(s).some(h => hageHel(s, h));
  return a.unge && hage && hoAv(s) >= (betesTal(s) + a.ater) * VINTER.hoPerDjur ? 2 : 1;
}
// samma tre steg som för allt annat (bynBehov i behov.ts): under behover saknar byn varan, under buf vill den ha fler. Djuren byn vill ha
// saknas tills de finns; en art som går i flock (hönsen) saknas tills byn har ett djur av den och är värd sitt grundvärde tills flocken är full
export const levMal = (s: State, k: string) => (m => ({ behover: tamArt(LEVANDE[k]).flock ? Math.min(1, m) : m, buf: m }))(djurMal(s, LEVANDE[k]));
// byn vill ha betesdjur (hagen märks ut innan de kommer, steg 15.1.143)
export const villBetesdjur = (s: State) => (Object.keys(TAMDJUR) as TamArtId[]).some(a => tamArt(a).bete && djurMal(s, a) > 0);
// det djuret av den levande varan k ger som en person kan sakna (steg 15.1.164): ullen. Mjölken är byns i krukorna (steg 15.2.9)
const gerAv = (k: string): readonly string[] => { const a = LEVANDE[k] && tamArt(LEVANDE[k]); return a?.ull ? ['ull'] : []; };
// så många djur av varans art p äger, och varan hen äger (som blir ett djur)
const egnaDjur = (s: State, p: Person, k: string) => ownsAmount(s, p, k) + (LEVANDE[k] ? agda(s, p.id, LEVANDE[k]).length : 0);
const LEV_LIST = Object.keys(LEVANDE);
// djuret ägaren ag (en bybo eller BYN) har över av den levande varan k (steg 15.1.164): samma regel som djurhandeln säljer efter
// (tillSalu: ett par behålls). En bybo som inte behöver det djuret ger har också ett ensamt vuxet djur över, det äldsta
function djurOver(s: State, ag: number, k: string) {
  const art = LEVANDE[k];
  if (!art) return undefined;
  const d = tillSalu(s, ag, art);
  if (d || ag === BYN) return d?.id;
  const p = byId(s, ag);
  if (!p || gerAv(k).some(q => brukAv(q).saknar(s, p, q) > 0 || brukAv(q).behall(s, p, q) > 0)) return undefined;
  return agda(s, ag, art).filter(q => tamAlder(s, q) >= tamArt(art).vuxen).sort((a, b) => a.born - b.born || a.id - b.id)[0]?.id;
}
// djuret får en ny ägare (BYN: byn) där det står, och glömmer vem som matat det
function djurFlytt(s: State, id: number, till: number) {
  const d = tamdjurOf(s).find(q => q.id === id);
  if (!d || till < 0 && till !== BYN) return;
  d.agare = till === BYN ? undefined : till; d.lojal = undefined; d.matad = undefined;
  changed(s);
}
satDjurFlytt(djurFlytt);
Object.assign(levKrok, { ar: arLevande, antal: levAntal, mal: levMal, alla: () => LEV_LIST, eget: egnaDjur, ger: gerAv, over: djurOver, flytt: djurFlytt }); hageKrok.vill = villBetesdjur;
// hona eller hane: sätts när djuret kommer till byn (nyttTamdjur i tamdjur.ts), så att två djur av arten är ett par
export const hona = arHona;
const vuxen = (s: State, d: Tamdjur) => tamAlder(s, d) >= tamArt(d.art).vuxen;

// dt: sekunderna sedan sist (steg 12.1.107)
export function stepBoskap(s: State, dt = 3600) {
  const tim = dt / 3600;
  kopta(s);
  if (kalender(s).ai === VAR) foda(s, dt);
  const istid = iIstiden(kalender(s).ai);
  for (const d of tamdjurOf(s)) {
    if (tamArt(d.art).ull) d.ull = Math.min(1, (d.ull ?? 0) + BOSKAP.ullTim * tim);
    if (tamArt(d.art).mjolk && hona(d) && vuxen(s, d) && !istid && d.hunger < BOSKAP.hungrig && !d.torstTim) d.mjolk = Math.min(1, (d.mjolk ?? 0) + BOSKAP.mjolkTim * tim);
  }
}

// (ett djur utan vatten ger ingen mjölk, steg 10.10.31)
// det köpta levande djuret blir ett vuxet djur där det ligger, och ägs av den som ägde varan (annars byn); det fångade (kultingen)
// blir ett ungt djur, fött nu, och ägs av den som vittjade fällan
function kopta(s: State) {
  let n = 0;
  for (const a of stacksOf(s)) {
    const fangad = FANGADE[a.k], art = LEVANDE[a.k] ?? fangad;
    if (!art || a.n < 1 - 1e-9) continue;
    const ag = { ...(a.ag ?? {}) };
    while (a.n >= 1 - 1e-9) {
      const agare = Object.keys(ag).map(Number).filter(id => ag[id] >= 1 - 1e-9).sort((x, y) => ag[y] - ag[x] || x - y)[0];
      if (agare !== undefined) ag[agare] -= 1;
      const d = nyttTamdjur(s, art, a.x + 0.5, a.y + 0.5, agare, fangad ? s.now : s.now - tamArt(art).vuxen * DAY);
      const andra = tamdjurOf(s).filter(q => q !== d && q.art === art), honor = andra.some(hona), hanar = andra.some(q => !hona(q));
      if (!fangad && !tamArt(art).kon && honor !== hanar) d.hona = !honor; // det köpta djuret har det kön som arten saknar i byn (steg 15.1.143)
      d.ull = 1; a.n -= 1; n++;
      count(s, fangad ? 'boskapFangad' : 'boskapKopt');
      const q = agare !== undefined ? byId(s, agare) : undefined;
      if (forstaGang(s, `forsta_${art}`)) log(s, fangad ? `${q ? q.name : 'Någon'} bar hem en kulting levande ur buren. Den blev byns första ${tamArt(art).ord[1]}.` : `Byn fick ${tamArt(art).ord[0]} ${tamArt(art).ord[1]}, ${sinOrd({ ett: tamArt(art).ord[0] === 'ett' })} första.`, 'world', agare !== undefined ? [agare] : []);
    }
    a.n = 0; a.ag = undefined;
  }
  if (n) { tidy(s); changed(s); }
}

// på våren: en vuxen hona som inte är hungrig får ibland ett ungt, om det finns en vuxen hane av arten
function foda(s: State, dt: number) {
  const alla = tamdjurOf(s);
  for (const d of alla) {
    const a = tamArt(d.art);
    if (!a.bete || !a.unge || !hona(d) || !vuxen(s, d) || d.hunger >= BOSKAP.hungrig) continue; // oxen får inga ungar (steg 10.10.3)
    if (!alla.some(q => q.art === d.art && !hona(q) && vuxen(s, q))) continue;
    if (!rymsEnTill(s, d.art)) continue; // flocken växer bara så länge betet och höet räcker (steg 10.2.33)
    if (!chansPer(s, BOSKAP.fodd, 3600, dt, 'tamdjur')) continue;
    const u = nyttTamdjur(s, d.art, d.x, d.y, d.agare);
    u.hage = d.hage; count(s, `fodd_${d.art}`);
    const ag = d.agare !== undefined ? byId(s, d.agare) : undefined; if (ag && alive(ag)) tanke(ag, 'fickUnge', s.now, { unge: a.unge }); // (steg 12.1.131)
    if (forstaGang(s, `forstaUng_${d.art}`)) log(s, `Byns ${a.ord[1]} fick ${a.unge ?? 'en unge'}.`, 'world', d.agare !== undefined ? [d.agare] : []);
  }
}

// ---------- att klippa fåren ----------
// redskapet p klipper med: en ledig ullsax (steg 12.5.2), annars en ledig kniv, sin egen, byns eller en lånad, i arbetet åt ett företag ägarens
const klippRedskap = (s: State, p: Person) => freeOfKinds(s, p, ['ullsax']) ?? (ledigaRedskap(s, p, 'kniv') > 0 ? 'kniv' : undefined);
// de vuxna djuren av ägaren ag (eller ägarna) som ger ull
const ullDjur = (s: State, ag: number | readonly number[]) => agda(s, ag).filter(d => tamArt(d.art).ull && vuxen(s, d));
// djuren p får och kan klippa nu, i dagsljus
const klippbara = (s: State, p: Person) => {
  if (ageOf(p, s.now) < ALDER.vuxen || iIstiden(kalender(s).ai)) return []; // i istiden behöver fåret ullen
  const l = ullDjur(s, tarAv(p)).filter(d => (d.ull ?? 0) >= 1 && !upptagen(s, p, 'klippa', d.id) && kanHallas(s, d)); // inte ett djur som är skrämt eller leds (steg 16.3.449)
  return l.length && klippRedskap(s, p) ? l : [];
};
// En vuxen med kniv eller ullsax klipper ett får vars ull vuxit ut, i dagsljus och utom i istiden; ullen blir fårets ägares (eller byns).
// Hen klipper sina egna och byns djur, och i arbetet åt ett företag bara ägarens (tarAv i tamdjur.ts, steg 16.3.447)
export function klippVal(s: State, p: Person) {
  if (!isLight(s.now)) return undefined;
  let b: Tamdjur | undefined, bd = 40;
  for (const d of klippbara(s, p)) {
    const dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dd < bd) { b = d; bd = dd; }
  }
  return b;
}
export function klippKlar(s: State, p: Person, ref?: number) {
  const d = tamdjurOf(s).find(q => q.id === ref);
  if (!d || (d.ull ?? 0) < 1) return;
  d.ull = 0;
  put(s, 'ull', tamArt(d.art).ull!, d.agare !== undefined ? { [d.agare]: tamArt(d.art).ull! } : undefined); // det djuret ger är djurets ägares, som slakten (steg 15.1.147)
  ovaArbete(s, p, 'klippa', BOSKAP.klippMin); gjort(s, p, 'klippt'); count(s, 'klippt');
  if (forstaGang(s, 'klipptFar')) log(s, `${p.name} klippte byns första får och fick ull.`, 'world', [p.id]);
}

// ---------- att mjölka getterna (steg 9.8.8) ----------
// djuret har mjölk och p får mjölka det
const kanMjolkas = (d: Tamdjur, p: Person) => !!tamArt(d.art).mjolk && (d.mjolk ?? 0) >= 1 && (d.agare === undefined || d.agare === p.id);
// En vuxen getahona som inte är hungrig får mjölk utom i istiden. En vuxen mjölkar henne i dagsljus när byn har en ledig kruka,
// och mjölken blir en dryck i krukan (VATSKOR, vatskor.ts) som håller ett dygn. Kon kommer i fas 10, och då mjölkas också hon
export function mjolkaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !isLight(s.now) || !ledigFor(s, 'mjolk', p)) return undefined;
  let b: Tamdjur | undefined, bd = 40;
  for (const d of tamdjurOf(s)) {
    if (!kanMjolkas(d, p)) continue;
    if (upptagen(s, p, 'mjolka', d.id) || !kanHallas(s, d)) continue;
    const dd = Math.hypot(d.x - p.x, d.y - p.y);
    if (dd < bd) { b = d; bd = dd; }
  }
  return b;
}
// mjölkningarna som väntar för att ingen kruka är ledig (steg 16.3.209): djuren med mjölk som någon vuxen får mjölka, i dagsljus
KARARBETEN.mjolk = s => {
  if (!isLight(s.now) || ledigFor(s, 'mjolk')) return [];
  const vuxna = living(s).filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen), n: Record<string, number> = {};
  for (const d of tamdjurOf(s)) if (vuxna.some(p => kanMjolkas(d, p))) { const k = slagFor('mjolk', tamArt(d.art).mjolk! + (d.mjolkRest ?? 0)); n[k] = (n[k] ?? 0) + 1; }
  return Object.entries(n).map(([k, m]) => ({ k, n: m, v: 'mjolk' }));
};
// mjölken hälls i den minsta lediga krukan som rymmer allt, annars i den största (steg 10.10.1); det som inte ryms stannar i djuret
// till nästa mjölkning
export function mjolkaKlar(s: State, p: Person, ref?: number) {
  const d = tamdjurOf(s).find(q => q.id === ref);
  if (!d || (d.mjolk ?? 0) < 1) return;
  const n = tamArt(d.art).mjolk! + (d.mjolkRest ?? 0);
  const t = mjolkKar(s, n, p);
  if (!t || !fyllVatska(s, 'mjolk', n, t)) return;
  d.mjolk = 0; d.mjolkRest = Math.max(0, n - karRymmer(t)) || undefined;
  ovaArbete(s, p, 'mjolka', BOSKAP.mjolkMin); gjort(s, p, 'mjolkat'); count(s, 'mjolkat');
  forstaGang(s, 'mjolkHaft'); // byn har haft mjölk (tekniken Ost, steg 12.4.7)
  if (forstaGang(s, 'mjolkatGet')) log(s, `${p.name} mjölkade byns första ${tamArt(d.art).ord[1]}.`, 'world', [p.id]);
}
const mjolkKar = (s: State, n: number, p: Person) => {
  const lediga = ledigaFor(s, 'mjolk', p), storst = Math.max(...lediga.map(karRymmer));
  return lediga.find(t => karRymmer(t) >= Math.min(n, storst)); // den minsta som rymmer mjölken, annars den största, och bland lika stora den hen tar först (ledigaFor)
};

// ---------- slakten av tamdjuren (steg 9.8.7) ----------
// Ett får eller en get avlivas och slaktas vid slaktbänken som viltet (raderna far och get i DJUR, redskap.ts): kött, ben, skinn,
// talg och horn, och slaktrensen blir mat åt hunden. Byn slaktar det gamla djuret, ett av hanarna när flocken blivit för stor
// (en hane blir kvar), när byn svälter det som inte behövs för att flocken ska leva vidare (ett par blir kvar), och på hösten
// de djur byn inte har hö till över istiden (steg 9.8.9). Av alla djur som kan slaktas av samma skäl tas det som är minst värt att
// behålla, vilken art det än är, så att den trogna hunden slaktas sist (steg 16.3.142)
export const SLAKTDJUR = balans('slaktdjur', {
  kvarLiv: 0.2, // ett djur slaktas när mindre än så här stor del av livet är kvar (steg 10.2.33; förr vid 75 %)
  min: 5, // minuter det tar att avliva djuret och bära det till slaktbänken (en stor sak)
});
// fodret i förrådet räcker över istiden för de djur av arten som inte betar (grisen, steg 10.10.13): en sak om dygnet per djur (hungern
// växer med TAM.hungerTim × ater, och en sak foder gör djuret mätt), i en tidsålder (VINTER.hoPerDjur dygn, som höet)
export const foderRacker = (s: State, art: TamArtId) => {
  const a = tamArt(art), n = tamdjurOf(s).filter(q => q.art === art).length;
  return a.foder.reduce((x, k) => x + amountOf(s, k), 0) >= n * a.ater * VINTER.hoPerDjur;
};
// betet och höet räcker för ett djur till: någon hage har bete för det i BOSKAP.beteDygn dygn, och höet räcker över istiden (steg 10.2.33)
export const rymsEnTill = (s: State, art: TamArtId = 'far') => { const at = tamArt(art).ater; return hagarOf(s).some(h => hageDygn(s, h, at) >= BOSKAP.beteDygn) && hoAv(s) >= (betesTal(s) + at) * VINTER.hoPerDjur; };
// värdet av att behålla djuret: honan och den vuxna mer, det sista av sitt kön mycket mer (så att ett par blir kvar så länge
// något annat finns att slakta), mindre ju närmare slutet av livet det är, och det trogna djuret (lojal på artens rad) mer ju
// trognare det är sin ägare (BOSKAP.trogen, steg 16.3.142), så att en trogen hund slaktas sist av djuren
export function behallVarde(s: State, d: Tamdjur) {
  const a = tamArt(d.art), arten = tamdjurOf(s).filter(q => q.art === d.art), sitt = arten.filter(q => hona(q) === hona(d) && vuxen(s, q));
  const trogen = a.lojal ? 1 + BOSKAP.trogen * (d.lojal ?? HUND.start) : 1;
  return (hona(d) ? 2 : 1) * (vuxen(s, d) ? 1 : 0.7) * (sitt.length === 1 && sitt[0] === d ? BOSKAP.sistVarde : 1) * Math.max(0.05, 1 - tamAlder(s, d) / a.liv) * trogen;
}
// varför djuret ska slaktas, eller undefined (steg 10.2.33): när byn svälter (samma mått som valet av aktivitet), när betet inte
// räcker eller på hösten när höet inte räcker över istiden slaktas det som är minst värt att behålla, ett i taget; och det
// gamla, när mindre än SLAKTDJUR.kvarLiv av livet är kvar
// p = den som slaktar: någon annans djur slaktar bara den som är så hungrig att hen stjäl (boskapsstöld, steg 9.8.12)
// avelns värde (steg 15.1.225): ungarna djuret väntas få under nästa vår (eller den vår som pågår), räknat med chansen att det
// dör av ålder innan dess (dorAvAlderTim), gånger den levande varans grundvärde, och chansen att det dör innan våren är slut, så
// att köttet går förlorat om det inte slaktas nu. Honan får ungar med chansen BOSKAP.fodd i timmen; hanen räknas med sin del av
// honorna. Utan någon av det andra könet i arten, eller för en art som inte får ungar, är ungarnas värde 0
export function avelVarde(s: State, d: Tamdjur): { ung: number; dor: number } {
  const a = tamArt(d.art);
  if (!a.unge || !a.lev) return { ung: 0, dor: 0 };
  const arten = tamdjurOf(s).filter(q => q.art === d.art), andra = arten.filter(q => hona(q) !== hona(d)), samma = arten.filter(q => hona(q) === hona(d)).length;
  if (!andra.length) return { ung: 0, dor: 0 };
  let k = kalender(s), t = s.now;
  for (let i = 0; i < 4 && k.ai !== VAR; i++) { t = k.slut; k = kalender(s, t); }
  if (k.ai !== VAR) return { ung: 0, dor: 0 };
  // timmarna från nu till vårens början (t0) och slut (t1), och från nu tills djuret är gammalt och kan dö av ålder (tg)
  const t0 = Math.max(0, Math.max(t, d.born + a.vuxen * DAY) - s.now) / HOUR, t1 = (k.slut - s.now) / HOUR, tg = Math.max(0, d.born + a.liv * GAMMAL_FRAN * DAY - s.now) / HOUR, r = dorAvAlderTim(a);
  const lever = (x: number) => Math.exp(-r * Math.max(0, x - tg)); // chansen att djuret lever om x timmar
  // ungarna: fodd gånger chansen att leva, över vårens timmar (före tg lever det säkert)
  const ig = (x: number) => x <= tg ? x : tg + (1 - Math.exp(-r * (x - tg))) / r;
  const ungar = t1 > t0 ? BOSKAP.fodd * (ig(t1) - ig(t0)) : 0, per = hona(d) ? 1 : andra.length / Math.max(1, samma);
  return { ung: ungar * per * grundvarde(a.lev), dor: 1 - lever(t1) };
}
// varför det inte är gammalt djuret ändå kan slaktas, eller undefined: när byn svälter, när betet inte räcker (de djur som betar)
// eller på hösten när fodret inte räcker över istiden (höet för betesdjuren, fodret i förrådet för de andra)
function slaktSkal(s: State, d: Tamdjur): 'svalt' | 'bete' | 'host' | undefined {
  const a = tamArt(d.art);
  if (farorNu(s).svalt) return 'svalt';
  if (a.bete) {
    const bete = hagarOf(s).filter(h => djurIHagen(s, h).length);
    if (bete.length && bete.every(h => hageDygn(s, h) < HAGE.flyttDygn) && !hagarOf(s).some(h => hageDygn(s, h, 1) >= BOSKAP.beteDygn)) return 'bete';
  }
  if (kalender(s).ai === HOST && !(a.bete ? hoRacker(s) : foderRacker(s, d.art))) return 'host'; // höstslakten (steg 9.8.9): höet för betesdjuren, fodret i förrådet för grisen (steg 10.10.13)
  return undefined;
}
// djuret kan slaktas för något annat än åldern: arten slaktas, det drar inte släden, och av den art som får ungar blir ett kvar
const slaktbar = (s: State, d: Tamdjur) => { const a = tamArt(d.art); return !!a.slaktas && !spand(s, d.id) && !(a.unge && tamdjurOf(s).filter(q => q.art === d.art).length < 2); };
// av byns djur som kan slaktas av samma skäl det minst värda att behålla, det första vid lika, bland alla arter (steg 16.3.142);
// värdet räknas en gång per djur (steg 12.1.104)
function minstVart(s: State, skal: string) {
  let m: Tamdjur | undefined, mv = Infinity;
  for (const q of tamdjurOf(s)) {
    if (!slaktbar(s, q) || slaktSkal(s, q) !== skal) continue;
    const v = behallVarde(s, q); if (!m || v < mv) { m = q; mv = v; }
  }
  return m;
}
// minst = minstVart per skäl, som avlivaVal räknar en gång för alla djuren
export function slaktOrsak(s: State, d: Tamdjur, p?: Person, minst?: Map<string, Tamdjur | undefined>): string | undefined {
  const a = tamArt(d.art);
  if (!a.slaktas || spand(s, d.id)) return undefined; // inte dragdjuret som drar släden (steg 10.10.3)
  if (p && d.agare !== undefined && d.agare !== p.id) return desperatMat(s, p) ? 'stold' : undefined;
  // det gamla djuret som kan få ungar nästa vår är värt mer levande när ungarna är värda mer än köttet det kan dö ifrån (steg 15.1.225)
  if (tamAlder(s, d) > a.liv * (1 - SLAKTDJUR.kvarLiv)) { const av = avelVarde(s, d); if (!(av.ung > grundvarde(a.slaktas) * av.dor)) return 'gammal'; }
  if (!slaktbar(s, d)) return undefined; // ett blir kvar av den art som får ungar (grisen får inga, steg 10.10.13)
  const skal = slaktSkal(s, d);
  if (!skal) return undefined;
  let mv = minst?.get(skal);
  if (!minst?.has(skal)) { mv = minstVart(s, skal); minst?.set(skal, mv); }
  return mv === d ? skal : undefined;
}
export function avlivaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !kanGoras(s, 'slakta', p) || getable(s, p, 'kniv') < 1 || !isLight(s.now)) return undefined;
  const svalt = farorNu(s).svalt, minst = new Map<string, Tamdjur | undefined>();
  for (const d of tamdjurOf(s)) {
    if (heligtAvstar(s, p, d.art, svalt)) continue; // det heliga djuret avlivas inte, utom i svält (steg 10.3.15)
    if (upptagen(s, p, 'avliva', d.id) || !kanHallas(s, d)) continue;
    if (slaktOrsak(s, d, p, minst)) return d;
  }
  return undefined;
}
export function avlivaKlar(s: State, p: Person, ref?: number) {
  const d = tamdjurOf(s).find(q => q.id === ref);
  if (!d) return;
  const orsak = slaktOrsak(s, d, p);
  if (!orsak) return;
  d.dog = s.now; s.tamdjur = (s.tamdjur ?? []).filter(q => q !== d);
  djurDodat(s, [p], tamArt(d.art).slaktas, { ord: tamArt(d.art).ord }); // den som drar åt Värna (steg 16.3.322)
  const agare = d.agare !== undefined ? byId(s, d.agare) : undefined;
  put(s, tamArt(d.art).slaktas!, 1, orsak === 'stold' ? { [p.id]: 1 } : d.agare !== undefined ? { [d.agare]: 1 } : undefined);
  // boskapsstölden: ägaren saknar djuret och vet vem som tog det (rykten.ts), och lagen mot boskapsstöld kan döma (lagar.ts)
  if (orsak === 'stold' && agare) {
    count(s, 'boskapsstold');
    handelse(s, p, 'boskapsstold', agare, tamArt(d.art).ord[1], agare);
    log(s, `${p.name} slaktade ${gen(agare.name)} ${tamArt(d.art).ord[1]} i hungern.`, 'rel', [p.id, agare.id]);
  }
  count(s, 'tamDog_slaktad'); count(s, `slaktad_${orsak}`); gjort(s, p, 'avlivat'); ovaArbete(s, p, 'avliva', SLAKTDJUR.min);
  if (forstaGang(s, 'slaktatTamdjur')) log(s, `${p.name} avlivade ${tamArt(d.art).ord[3]} och bar det till slaktbänken.`, 'world', [p.id]);
}
import { handelse } from './rykten';
import { tanke } from './tankar';
// det djuren och bina ger (steg 15.1.34 och 16.3.95, varde.ts): en rad per sak. Raden säger vad en gång ger (ger), arbetet när
// saken tas (skord, minuter), hur länge den växer fram till nästa gång (tim, timmar) och skötseln av djuret eller kupan under tiden,
// per timme (skotsel: minuterna arbete och det som äts). Grundvärdet är som för andra saker byn gör: arbetet och det som går åt,
// delat på det en gång ger, alltså skörden plus skötseln under hela växttiden. En ny sak från djuren är en ny rad
export interface AvDjur { ger: number; skord: number; tim: number; skotsel: { min: number; av: Record<string, number> } }
export const AV_DJUREN: Record<string, () => AvDjur | undefined> = {
  ull: () => tamGang('ull', BOSKAP.klippMin, 1 / BOSKAP.ullTim), // klippningen (klippKlar) och ullen som växer ut på BOSKAP.ullTim
  mjolk: () => tamGang('mjolk', BOSKAP.mjolkMin, 1 / BOSKAP.mjolkTim), // mjölkningen (mjolkaKlar) och mjölken som fylls på BOSKAP.mjolkTim
  // skattningen (skattaKlar) av det som ligger över vinterhonungen i en full kupa, ett vax per BIN.vaxPer kakor. Kupan fylls av det
  // bina samlar vid fullt drag minus det de äter (BIN.honungTim − BIN.aterTim), och under tiden äter bina av honungen (BIN.aterTim)
  bivax: () => { const fyll = kupansFyll(); return { ger: fyll / BIN.vaxPer, skord: BIN.skattaMin, tim: fyll / (BIN.honungTim - BIN.aterTim), skotsel: { min: 0, av: { honung: BIN.aterTim } } }; },
};
// ---------- det mogna man tar av sina djur och kupor (steg 16.3.447, Ekonomi och handel: Företagen, De anställda) ----------
// En rad per handling: raden i ARBETEN (rad), vad en gång ger i vanliga fall (ger), minuterna (min), om ägaren ag har ett vuxet djur
// eller en bebodd kupa som ger det (har), och så många hela p kan ta nu av dem hen får ta av (nu: tarAv i tamdjur.ts, i arbetet åt
// ett företag ägarens). Ur raderna vet företagen vem som kan sälja varan och hur mycket en anställd hinner ge (sattFor i
// foretagsvaror.ts), och valet vad arbetet är värt för ägaren (mogen i val.ts). Mjölken är byns och har ingen rad
export interface Djurskord { act: Act; rad: string; ger: () => Record<string, number>; min: () => number; har: (s: State, ag: number) => boolean; nu: (s: State, p: Person) => Record<string, number> }
const kupansFyll = () => BIN.rymmer - BIN.vinter; // det som ligger över vinterhonungen i en full kupa
export const DJURSKORD = {
  klippa: {
    act: 'klippa', rad: 'klippa', min: () => BOSKAP.klippMin,
    ger: () => { const n = Object.values(TAMDJUR).flatMap((a: TamArt) => a.ull ? [a.ull] : []); return { ull: n.reduce((a, b) => a + b, 0) / Math.max(1, n.length) }; }, // medlet av arterna som ger ull
    har: (s, ag) => ullDjur(s, ag).length > 0,
    nu: (s, p) => ({ ull: klippbara(s, p).reduce((n, d) => n + tamArt(d.art).ull!, 0) }),
  },
  skatta: {
    act: 'skatta', rad: 'skatta', min: () => BIN.skattaMin,
    ger: () => ({ honung: kupansFyll(), bivax: kupansFyll() / BIN.vaxPer }),
    har: (s, ag) => agdaKupor(s, ag).length > 0,
    nu: (s, p) => skattbara(s, p).reduce((u, t) => { const n = attTa(t, p); return { honung: u.honung + n, bivax: u.bivax + Math.floor(((t.skattat ?? 0) + n) / BIN.vaxPer) }; }, { honung: 0, bivax: 0 }),
  },
} satisfies Record<string, Djurskord>;
// alla tamdjur som ger saken (varje art i TAMDJUR med fältet, steg 16.3.118), tillsammans: för varje art räknas arbetet och fodret
// per sak (skörden och skötseln under växttiden delat på det en gång ger, det som står på artens rad), och raden är medelvärdet av
// arterna per en sak (ger 1). Grundvärdet är då fast och detsamma i alla byar, vilka djur de än har. Skötseln är matningen,
// TAM.hungerTim × ater gånger i timmen, med TAM.mataMin minuters arbete och en sak av artens foder (det första på raden) varje gång
function tamGang(falt: 'ull' | 'mjolk', skord: number, tim: number): AvDjur | undefined {
  const arter = (Object.keys(TAMDJUR) as TamArtId[]).map(tamArt).filter(x => (x[falt] ?? 0) > 0);
  if (!arter.length) return undefined;
  const n = arter.length, av: Record<string, number> = {};
  let skordPer = 0, matPer = 0;
  for (const a of arter) {
    const ggr = TAM.hungerTim * a.ater, ger = a[falt]!;
    skordPer += skord / ger / n; matPer += ggr * TAM.mataMin / ger / n;
    if (a.foder[0]) av[a.foder[0]] = (av[a.foder[0]] ?? 0) + ggr / ger / n;
  }
  return { ger: 1, skord: skordPer, tim, skotsel: { min: matPer, av } };
}
export function djurUr(k: string): Ur | undefined {
  const g = AV_DJUREN[k]?.();
  if (!g) return undefined;
  const av: Record<string, number> = {};
  for (const j in g.skotsel.av) av[j] = g.skotsel.av[j]! * g.tim;
  return { av, min: g.skord + g.skotsel.min * g.tim, ger: g.ger };
}
import { BIN, agdaKupor, attTa, skattbara } from './bin';
import type { TamArt } from './tamdjur';
import type { Act } from './typer';
import type { Ur } from './varde';
import { grundvarde } from './varde';
