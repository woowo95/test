import { gen, sakAgd } from './ord';
import { TIMMINNEN, binIn, binUt } from './timminne';
import { kartaBorta } from './ort';
import { han, mark, tal } from './ord';
import { tabortBuske } from './buskar';
import { freeTools, tingOf } from './agande';
import { balans } from './balans';
import { KLOCKA, SLAGHINDER, kanNa } from './klocka';
import { FAROR } from './efterstrid';
import { GANG } from './gang';
import { brasorOf } from './brasor';
import { hearthOf, heatAt } from './eld';
import { rasar } from './bygg';
import { Bit, MATERIAL, bitAt, bitsOf, blocked, dorrDef, gridOf, touch, vagBort } from './byggnad';
import { Station, stationAt, stationDef, stationRutor, stationerOf, taBort } from './stationer';
import { ALDER, ageOf, alive, count, livet, living, log, byId, upptagen } from './folk';
import { Kroppsdel, kanGa, skada } from './halsa';
import { isKost, naVattnet } from './is';
import { eldPlats, vaderstreck } from './karta';
import { bynsAvstand, bynsMitt } from './omrade';
import { avbryt, minska, nagotPa, stacksOf, tidy } from './lager';
import { die } from './liv';
import { groundOf, markslag } from './mark';
import { TORR } from './trad';
import { nyStubbe } from './skog';
import { faltAt, faltBrann, faltIndex, faltOf, faltRutor, grodaPa, harStaket } from './odling';
import { rivStaket } from './hage';
import { tamDor, tamdjurOf } from './tamdjur';
import { wearUsed } from './redskap';
import { larma, larmNu, handelse } from './rykten';
import { SAKER } from './saker';
import { isLight, kalender } from './tid';
import { TORST, drickPlats } from './torst';
import { vattenNu } from './sjo';
import { DAY, H, HEARTHS, HOUR, HOUR_S, MIN, Person, SEC, State, T, Task, W, inMap, fragMinne } from './typer';
import { allaBarn, drabbadHus, upplev } from './uppvaxt';
import { VAG, findPath, isSoil } from './vag';
import { VADER, blixtNu, snoPaMarken, torrTim, vaderNu } from './vader';
import { hash3 } from './slump';
import { ACTS, larmAvbryter, vaken } from './handlingar';
import { tecken } from './religion';
import { paSig } from './utrustning';
import { notis } from './notiser';

// Eldsvådor och skogsbrand (steg 3.8.5, "Motgångarna i spelet" och "Elden" i designdokumentet). Inte en rad i MOTGANGAR:
// branden har ingen tid i kalendern utan börjar när en gnista eller blixten tänder något som brinner. Gnistor flyger från
// lägerelden (spread i HEARTHS, typer.ts: lägerelden mest, härden mindre) och från brasorna, och blixten slår ner
// i åskan (blixtNu i vader.ts). Det som kan brinna på en ruta är marken (skog, ungskog och gräs; bar jord och byns mark inte),
// grödorna, väggarna av trä och ris (brinner i MATERIAL, byggnad.ts) och sakerna i förrådet (utom de som inte brinner,
// brinnerInte i saker.ts). Elden tar sig till grannrutorna, fortare när marken är torr (torrTim i vader.ts: en per torr
// timme, mindre när det regnat) och på sommaren, och när det blåser, och långsammare i regn; regnet släcker den också. En ruta
// brinner tills det som brann är slut (timmarna i BRAND efter det som brinner) eller tills den släcks. Det som brunnit blir
// aska: skogen blir en planta i bar mark, som växer upp när gräset kommit tillbaka (growGround i mark.ts), väggarna tappar
// skick och rasar, sakerna och grödan brinner upp. Folk som ser branden ropar (larma i rykten.ts). När den är nära byn
// släcker de vuxna: med vattensäcken (hämtar vatten och häller på flera rutor) eller med händerna (långsamt, och man kan få
// brännskador); de andra går undan. Den som står i elden bränns. Allt räknas med hashade tal ur tiden och rutan, så att
// det levande läget och ikappräkningen blir lika. Branden sparas i s.brand och det som brunnit nyss i s.aska (det svarta).
//
// Ur den långa kodkartan (steg 16.1.47):
// Branden har inget tak: den når så långt som regnet, torrheten, bränslet, vinden och släckningen låter den (steg
// 12.1.86). Folk som ser branden ropar (`larma`, larmet `brand`); `brandVal` (val.ts, efter vargen och tornadon): när
// elden är nära byn (`BRAND.hot`) släcker de vuxna med vattensäcken (handlingen `slacka` med redskapet: fylla vid
// `drickPlats`, bära, `slackaFram` vid ankomsten i steg.ts) eller med händerna (`slackaSteg`, MEDAN, med brännskador),
// och de andra som är nära går undan (`flyEld`). Brännskadan är raden `brannskada` i SKADOR (halsa.ts), dödsorsaken
// `brand` i liv.ts. En stor brand eller en nära byn hamnar i krönikan, barndomsminnena och berättelserna (`mg:brand`).
// Gränssnittet: lågorna (`brand` i ikoner.ts, ritas i vaxter.ts) och den svarta marken (ui/mark.ts). Balanstalen i
// `BRAND`.

// gnista är en chans per fem minuter speltid, oavsett hur långt steget är (en tidsenhet, inget balanstal)
const FEM_MIN = 5 * MIN / SEC;
// spridningen räknas i delsteg om fem sekunder inne i varje slag (steg 6.4.1), likadant i levande läget och snabbläget
const DELSTEG = 5;

// Balanstal (regel 8)
export const BRAND = balans('brand', {
  // lösa tal som flyttats hit (steg 12.1.107)
  teckenR: 14, // så nära branden som stannade man ser tecknet (steg 8.5.18)
  vattenMin: 0.2, // minuter att springa i vattnet när man brinner
  avMin: 0.3, // minuter att slita av sig plagget som brinner
  hjalpNara: 1.5, // så nära (rutor) man släcker den som brinner med händerna
  djurDor: 1, // ett tamdjur eller en höna på en ruta som brinner dör med den här takten (per timme, räknat per tid; steg 10.10.10)
  klinad: 0.3, // en klinad vägg (steg 16.3.11) tar eld med så här mycket av sin vanliga antändning när elden kommer från en ruta under tak
  gnista: 0.0002, // (0,001 före steg 9.9.4: det brann i nästan varje by) // chansen per steg (5 minuter) att en gnista från en brinnande eld når marken, gånger eldstadens spread ...
  gnistaR: 2, // ... så här många rutor bort (slumpas)
  blixt: 0.5, // chansen att blixten slår ner nära byn när den slår ner (blixtNu i vader.ts) ...
  blixtR: 30, // ... så här många rutor från byns mitt (bynsMitt i omrade.ts, slumpas)
  ljusR: 4, // en brinnande ruta i brandens kant lyser så här många rutor bort (steg 9.2.20, raden brand i LJUSKALLOR)
  sprid: 0.008, // (0,7 före steg 9.9.4 och 0,03 före 10.2.17) // chansen per delsteg (5 sekunder) att elden tar sig från en ruta till en grannruta när marken är helt torr, gånger det som kan brinna där (antändning): i torrt högt gräs går kanten ungefär en ruta på två till tre minuter, så att en brand är några rutor efter fem minuter (steg 10.2.17, Brandens fart)
  hornet: 0.7, // ... gånger det här till en ruta snett bredvid
  torrTim: 48, // marken är helt torr efter så här många torra timmar (torrTim i vader.ts; två dygn, två år i spelet, steg 9.2.25) ...
  arstid: [0.6, 0.6, 1, 0.8], // ... och så här torr i tidsåldern (istid, vår, sommar, höst). I istiden är det snön och vätan som avgör om branden sprider sig (steg 16.3.402)
  sno: 0.85, // snön på marken gör den blöt (steg 9.2.102): torrheten gånger 1 − sno × snön (snoPaMarken i vader.ts, 0 till 1), så att branden sprids sämre ju mer snö som ligger men aldrig stoppas helt
  vind: 1.5, // blåsten (0 till 1) sprider elden så här mycket mer med vinden, och mindre mot den (steg 6.4.4) ...
  motvind: 0.15, // ... men aldrig mindre än så här mycket (gånger) rakt mot vinden
  gnistVind: 3, // gnistorna flyger så här många rutor till med vinden i full blåst
  regn: 2, // regnet släcker en ruta så här fort (rutor per timme i det kraftigaste regnet), och sprider den mindre
  // det som kan brinna: [antändning 0 till 1, timmar det brinner, hur lätt det släcks]. Högt gräs brinner snabbast, kort gräs
  // medel, skogen och det som är av trä lite långsammare (steg 6.4.1). Det sista talet gångrar händerna och vattensäcken: kort
  // gräs väldigt lätt, högt gräs lätt, skog och trä väldigt svårt, så en brand som vuxit in i skogen är svår att släcka (steg 6.4.2)
  // brandens fart (steg 9.2.25): skogen och det korta gräset tar eld lättare än förut (0,2 och 0,4)
  skog: [0.35, 3, 0.3], ung: [0.3, 1, 0.6], buske: [1, 1, 1.2], hog: [1, 0.5, 2], kort: [0.6, 0.3, 4], groda: [0.5, 0.5, 2], vagg: [0.25, 2, 0.3], sak: [0.35, 1, 1],
  aska: 0.32, // gräset på en ruta som brunnit (0 till 1; just över bar jord, så att det inte blir en stig)
  trad: 0.5, // träden dör när så här stor del av rutan har brunnit
  vaggSkick: 1.2, // en vägg tappar så här mycket av sitt skick gånger andelen som brunnit
  svart: 3, // marken syns svart så här många dygn (år i spelet) efter att den brunnit
  sagd: 3, // branden syns i loggen när så här många rutor har börjat brinna ...
  stor: 20, // ... och i krönikan när den bränt så här många, eller när den kommit nära byn
  sikt: 20, // man ser elden så här många rutor bort på dagen ...
  siktNatt: 0.5, // ... och så här stor del av det på natten (men glöden syns)
  hot: 10, // elden hotar byn när en ruta brinner så här nära byns område (utanforByn): då släcker de vuxna ...
  hotR: 2, hotVarde: 8, // ... och också längre bort, när det inom så här många rutor står så här mycket värt (husen, förrådet, stationerna, fälten; steg 10.2.44)
  husVarde: 2, faltVarde: 1, // det en husbit och en fältruta är värd (grundvärde) i hotet
  byVarde: 8, // en ruta som brinner nära byns område är värd så här mycket att släcka, utöver det som står nära (steg 10.11.3) ...
  inreVikt: 0.2, // ... en ruta inne i elden (den sprider inte) så här mycket av en kantruta ...
  slackGang: 4, // ... och värdet halveras när rutan ligger så här många rutor längre bort
  hetta: 1.2, // branden är het (steg 9.2.135): en ruta som brinner värmer som lägerelden tätt intill (värmen i heatAt, eld.ts; över KROPP.eldTatt blir man för varm) ...
  hettaR: 2, // ... ut till så här många rutor, avtagande
  fara: 2, // den som är så här nära en brinnande ruta och inte släcker går undan ...
  undan: 6, // ... så här många rutor bort ...
  undanMin: 30, // ... i så här många minuter
  handMin: 20, // ett pass att släcka med händerna (minuter) ...
  hand: 120, // (1,5 före steg 9.9.4) // ... släcker så här många rutor i timmen ...
  handR: 1.6, // ... inom så här många rutor från den som släcker
  sackRutor: 8, // (4 före steg 9.9.4) // en säck vatten släcker så här många rutor (gånger hur lätt rutan släcks, högst helt) ...
  sackR: 2.5, // ... inom så här många rutor från där den hälls
  brannHand: 0.15, // chansen i timmen att få en brännskada när man släcker med händerna ...
  brannHandGrad: [0.1, 0.4], // ... så här svår (slumpas mellan)
  // den som brinner (steg 6.4.16): kläderna eller håret tar eld, och hen bränns tills elden är släckt. Det är att brinna som skadar
  // den som är i elden (steg 12.1.80)
  tarEldHand: 0.2, // chansen att man börjar brinna när man bränns medan man släcker med händerna ...
  vaggEld: 0.3, // ... och i timmen när man står bredvid en brinnande vägg (elden hoppar över)
  smitta: 3, // elden smittar (steg 9.2.134): den som går eller står på en ruta som brinner börjar brinna med den här takten i sekunden
  // (en sekund är några minuter i spelet), så nästan säkert också den som bara går igenom ...
  bredvidEld: 0.15, // ... och den som står bredvid skog, ungskog, buskar eller gräs som brinner med den här i timmen (lägre än bredvid en vägg)
  brinnSkada: 6, // den som brinner får brännskador med den här takten (i timmen) ...
  brinnGrad: [0.1, 0.4], // ... så här svåra (slumpas mellan)
  plaggBrinner: 1.5, // chansen i timmen att ett plagg man har på sig brinner upp
  regnSlacker: 6, // regnet släcker den som brinner med den här takten (i timmen, i det kraftigaste regnet)
  vattenR: 4, // den som brinner går i vattnet om det är så här nära (rutor) ...
  rullMin: 1, // ... annars kastar hen plagget som brinner, eller rullar på marken så här många minuter
  hjalpR: 8, // de som står så här nära (rutor) springer dit och släcker med vattensäcken, ett skinn, en filt eller händerna ...
  hjalpMin: 0.5, // ... och det tar så här många minuter när de är framme
});

// en brinnande ruta: rutan, timmar den brunnit, timmar den kan brinna, hur långt den släckts (1 = släckt)
export type BrandRuta = [number, number, number, number];
// branden som pågår: när och var den började (kalla = gnistor, blixten eller en anfallare), rutorna som brinner och de som brunnit klart,
// hur många rutor som tagit eld, och vad den gjort
// brann = det av trä som brunnit upp (golv, dörrar, stationer, möbler och redskap), namnet och hur många (steg 6.4.3)
export interface Brand { husFolk?: number[]; slackare?: number[]; /* de som bodde i husen som brann och de som släckte (steg 12.1.131) */ brann_p?: number[]; t: number; x: number; y: number; kalla: 'gnista' | 'blixt' | 'anfall'; r: BrandRuta[]; ut: number[]; n: number; trad: number; vagg: number; saker: number; skadade: number; slackt: number; hot?: 1; sagd?: 1; brann?: Record<string, number> }

// ett tal mellan 0 och 1 ur byns frö, tiden (i steg), en ruta eller person och ett salt (hash3 i slump.ts, drar inget ur
// slumpföljderna)
const hash = hash3;
const ur = (s: State, a: number, salt: number) => hash(s.seed + salt * 7919, Math.round(s.now / 100), a); // (tiondels sekunder: ett eget tal i varje kort steg, steg 10.2.17)
const chans = (takt: number, dtSec: number) => 1 - Math.exp(-takt * dtSec / HOUR_S); // takt i timmen under dtSec sekunder

// hur torr marken är (0 till 1): torra timmar, tidsåldern, och snön som blöter marken
export function torrhet(s: State) {
  const sno = 1 - BRAND.sno * Math.max(0, Math.min(1, snoPaMarken(s))); // snön blöter marken (steg 9.2.102)
  if (s.testTorr) return sno; // testläget: marken är torkad helt (steg 9.2.24), men snön ligger kvar
  return Math.min(1, torrTim(s) / BRAND.torrTim) * BRAND.arstid[kalender(s).ai] * sno;
}
// hur lätt biten v tar eld: en vägg eller ett golv efter materialet, en öppning med en dörr som en vägg (steg 6.4.3)
const bitBrinner = (v: Bit | undefined) => !v ? undefined : v.k === 'oppning' ? (v.dorr ? 1 : undefined) : v.b >= 1 ? MATERIAL[v.m]?.brinner : undefined;
// en station eller möbel brinner om något den är gjord av brinner (inte stenringen)
const stationBrinner = (t: Station | undefined) => !!t && Object.keys(stationDef(t.k)?.av ?? {}).some(k => !SAKER[k]?.brinnerInte);
// ett redskap som ligger på marken eller i en möbel (ingen bär det)
const tingPaMarken = (s: State) => tingOf(s).filter(t => t.hos === undefined && t.lass === undefined && t.x !== undefined && t.y !== undefined && !SAKER[t.k]?.brinnerInte);
// det som kan brinna på en ruta: [antändning, timmar, hur lätt det släcks (det svåraste)], eller undefined. Sakerna slås upp en gång per steg
function bransleAv(s: State) {
  let saker: Set<number> | undefined;
  const g = groundOf(s);
  // fran = rutan elden kommer från: en klinad vägg tar eld trögare när elden kommer inifrån, under tak (steg 16.3.11)
  return (i: number, fran?: number): [number, number, number] | undefined => {
    const x = i % W, y = Math.floor(i / W);
    let f = 0, tim = 0, sl = Infinity;
    const lagg = (r: readonly number[], k = 1) => { if (r[0] * k > f) f = r[0] * k; if (r[1] > tim) tim = r[1]; if (r[2] < sl) sl = r[2]; };
    const fa = faltAt(s, x, y), v = bitAt(s, x, y);
    if (fa) { if (grodaPa(fa, faltIndex(fa, x, y))) lagg(BRAND.groda); }
    else if (!v && isSoil(g.tiles[i]) && !g.built?.[i]) { const m = markslag(g, i); if (m !== 'bar') lagg(BRAND[m]); } // inte under ett golv eller en vägg
    const b = bitBrinner(v);
    if (b) lagg(BRAND.vagg, b * (v!.kl && fran !== undefined && gridOf(s).tak[fran] >= 0 ? BRAND.klinad : 1));
    if (s.stationer?.length && stationBrinner(stationAt(s, x, y))) lagg(BRAND.sak);
    if (s.staket?.length && harStaket(s, i)) lagg(BRAND.sak); // staketet brinner som en station (steg 10.10.10)
    saker ??= new Set([...stacksOf(s).filter(st => st.n >= 1 && !SAKER[st.k]?.brinnerInte).map(st => st.y * W + st.x), ...tingPaMarken(s).map(t => Math.floor(t.y!) * W + Math.floor(t.x!))]);
    if (saker.has(i)) lagg(BRAND.sak);
    return f > 0 ? [f, tim, sl] : undefined;
  };
}

// rutorna som brinner (1) och som brunnit klart (2) i branden, för att slå upp dem fort (byggs om efter en laddning)
const karta = new WeakMap<Brand, Uint8Array>();
function kartaOf(b: Brand) {
  let k = karta.get(b);
  if (!k) { k = new Uint8Array(W * H); for (const i of b.ut) k[i] = 2; for (const r of b.r) k[r[0]] = 1; karta.set(b, k); }
  return k;
}
// bara brandens kant räknas (steg 6.4.5): en ruta vars grannar alla brinner eller har brunnit kan inte sprida elden mer,
// och den hoppas över tills den slocknar. Grannarna börjar aldrig om, så det ändrar ingenting i hur branden går
const inreKarta = new WeakMap<Brand, Uint8Array>();
function inreOf(b: Brand) {
  let k = inreKarta.get(b);
  if (!k) { k = new Uint8Array(W * H); inreKarta.set(b, k); }
  return k;
}
// hur många av de brinnande rutorna som räknas, alltså brandens kant (scenariot brandkant)
export const brandKant = (s: State) => s.brand ? s.brand.r.filter(r => !inreOf(s.brand!)[r[0]]).length : 0;
// brinner ruta i?
export const brinner = (s: State, i: number) => !!s.brand && kartaOf(s.brand)[i] === 1;
// hettan från branden vid (x, y) (steg 9.2.135), i samma enheter som lägerelden (heatAt i eld.ts): som tätt intill elden nära en ruta
// som brinner, avtagande ut till BRAND.hettaR rutor
// snön smälter av värmen (steg 10.2.51): runt en eld som brinner och vid en skogsbrand är marken bar, efter värmen i
// värmesystemet som finns (heatAt i eld.ts och brandHetta här). Inget sparas per ruta: snön på en ruta är kartans snö
// gånger det som är kvar efter värmen där. snoSmalt = hur mycket av snön som smält på (x, y), 0 till 1
export const snoSmalt = (s: State, x: number, y: number) => {
  const h = Math.max(heatAt(s, x, y), brandHetta(s, x, y));
  return h <= VADER.snoVarmeFran ? 0 : Math.min(1, (h - VADER.snoVarmeFran) / (VADER.snoVarmeHel - VADER.snoVarmeFran));
};
export const snoVid = (s: State, x: number, y: number) => { const n = snoPaMarken(s); return n > 0 ? n * (1 - snoSmalt(s, x, y)) : 0; };
export function brandHetta(s: State, x: number, y: number) {
  const b = s.brand;
  if (!b?.r.length) return 0;
  const k = kartaOf(b), cx = Math.floor(x), cy = Math.floor(y), R = Math.ceil(BRAND.hettaR);
  let v = 0;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const xx = cx + dx, yy = cy + dy;
    if (!inMap(xx, yy) || k[yy * W + xx] !== 1) continue;
    const d = Math.hypot(xx + 0.5 - x, yy + 0.5 - y);
    if (d <= BRAND.hettaR + 0.5) v = Math.max(v, BRAND.hetta * (1 - d / (BRAND.hettaR + 1)));
  }
  return v;
}
// rutorna som brinner och de bredvid, för vägsökningen (steg 9.2.136, groundOf(s).brand): 1 = brinner, 2 = bredvid
function brandKarta(s: State) {
  const g = groundOf(s), b = s.brand;
  if (!b?.r.length) { g.brand = undefined; return; }
  const m = new Uint8Array(W * H);
  for (const r of b.r) { const i = r[0], x = i % W, y = (i - x) / W; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inMap(x + dx, y + dy) && !m[(y + dy) * W + x + dx]) m[(y + dy) * W + x + dx] = 2; }
  for (const r of b.r) m[r[0]] = 1;
  g.brand = m;
}
// den som blir extremt varm av branden går undan från den (steg 9.2.135), i stället för att söka skugga under träd som kan brinna
export function brandUndan(s: State, p: Person) {
  const b = s.brand;
  if (!b?.r.length || !kanGa(p)) return undefined;
  const n = narmast(b, p.x, p.y);
  return n.d > BRAND.hettaR + 0.5 ? undefined : bortFran(s, p, n.i);
}
// ljuset från branden (steg 9.2.20): rutorna i brandens kant som inte är släckta, en gång per tid (frågas ofta)
const ljusMinne = fragMinne<{ t: number; r: number[] }, Brand>();
export function brandLjus(s: State): readonly number[] {
  const b = s.brand;
  if (!b) return [];
  const m = ljusMinne.get(b);
  if (m && m.t === s.now) return m.r;
  const inre = inreOf(b), r = b.r.filter(q => !inre[q[0]] && q[3] < 1).map(q => q[0]);
  ljusMinne.set(b, { t: s.now, r });
  return r;
}
// hur många av rutorna intill i som brinner eller har brunnit i branden som pågår (0 till 8): blir de fler har elden spritt sig (steg 16.3.532)
export function brandIntill(s: State, i: number) {
  if (!s.brand) return 0;
  const k = kartaOf(s.brand), x = i % W, y = Math.floor(i / W);
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inMap(x + dx, y + dy) && k[(y + dy) * W + x + dx]) n++;
  return n;
}
// rutorna som brinner just nu (gränssnittet ritar lågorna)
export const brinnande = (s: State): readonly BrandRuta[] => s.brand?.r ?? [];

// går byggbiten b att tända: den är av något som brinner, och brinner inte och har inte brunnit i branden som pågår (steg 16.3.378)
export const kanTandas = (s: State, b: Bit) => !!bitBrinner(b) && !(s.brand && kartaOf(s.brand)[b.y * W + b.x]);
// ruta i tar eld (om den kan; u = talet som ska vara under antändningen): en ny brand eller en ruta till i den som pågår. Scenariot brand tänder också
const SPRIDS: Record<Brand['kalla'], string> = { blixt: 'Blixten tände skogen. Det brinner!', gnista: 'Gnistor från elden tände marken. Det brinner!', anfall: 'Elden som anfallarna tände sprider sig. Det brinner!' };
export function tand(s: State, i: number, kalla: Brand['kalla'], u: number, bransle = bransleAv(s), fran?: number) {
  const fu = bransle(i, fran);
  if (!fu || u >= fu[0]) return;
  let b = s.brand;
  if (!b) { b = s.brand = { t: s.now, x: i % W, y: Math.floor(i / W), kalla, r: [], ut: [], n: 0, trad: 0, vagg: 0, saker: 0, skadade: 0, slackt: 0 }; count(s, 'brand'); count(s, 'brand ' + kalla); forlustFore(s, 'brand'); }
  const k = kartaOf(b);
  if (k[i]) return;
  k[i] = 1; b.r.push([i, 0, fu[1], 0]); b.n++; count(s, 'brand ruta');
  if (!b.sagd && b.n >= BRAND.sagd) {
    b.sagd = 1;
    log(s, SPRIDS[b.kalla], 'world');
  }
}

// testläget (steg 4.5.6.6): rutan (x, y) tar eld, med tand som en blixt, och sedan sprids branden efter de vanliga reglerna.
// Brinner inget på rutan (vatten, sten, bar jord) tänds inget; i snön tänds det, men branden sprids sämre (steg 9.2.102), och svaret säger varför. Bara i kopian av byn
export function tandTest(s: State, x: number, y: number): { ok: boolean; text: string } {
  if (!inMap(x, y)) return { ok: false, text: 'Rutan är utanför kartan' };
  const i = y * W + x, k = s.brand && kartaOf(s.brand)[i];
  if (k === 1) return { ok: false, text: 'Det brinner redan där' };
  if (k === 2) return { ok: false, text: 'Rutan har redan brunnit' };
  const g = groundOf(s), vad = g.tiles[i] === T.Vatten ? 'vatten' : !isSoil(g.tiles[i]) ? 'sten' : markslag(g, i) === 'bar' ? 'bar jord' : 'inget som brinner';
  const fu = bransleAv(s)(i);
  if (!fu) return { ok: false, text: `Inget brinner där (${vad})` };
  tand(s, i, 'blixt', 0);
  const e = eldPlats(s), d = Math.round(Math.hypot(x - e.x, y - e.y));
  // hur torr marken är och hur fort branden väntas sprida sig till en grannruta av samma slag (steg 9.2.24): en chans per
  // delsteg (5 sekunder, spelets tid) på sprid × antändningen × torrheten
  const dry = torrhet(s), p5 = BRAND.sprid * fu[0] * dry, slag = MARKORD[markslag(g, i)] ?? 'där';
  const fart = p5 > 0 ? (() => { const sek = 5 / Math.min(1, p5); return sek < 90 ? `en ruta på ungefär ${Math.round(sek)} sekunder ${slag}` : `en ruta på ungefär ${Math.round(sek / 60)} minuter ${slag}`; })() : 'den sprider sig inte';
  const text = `Testläget: en brand tändes ${d ? `${d} ${d === 1 ? 'ruta' : 'rutor'} ${vaderstreck(s, x, y)} om elden` : 'vid elden'} (torrhet ${Math.round(dry * 100)} %, ${fart}).` + (dry <= 0 ? ' Marken är för blöt för att den ska sprida sig.' : snoPaMarken(s) > 0 ? ' Snön på marken gör att den sprids sämre.' : '');
  log(s, text, 'world');
  return { ok: true, text };
}

const MARKORD: Record<string, string> = { skog: 'i skogen', ung: 'i ungskogen', buske: 'bland buskarna', hog: 'i det höga gräset', kort: 'i det korta gräset' };
// testläget (steg 9.2.24): marken torkas helt, så att en brand kan provas när som helst (bara i kopian av byn)
export function torkaTest(s: State): { ok: boolean; text: string } {
  s.testTorr = 1;
  return { ok: true, text: 'Testläget: marken är helt torr, också i istiden, tills testläget stängs (snön blöter den ändå lite)' };
}
// blixten slog ner på rutan (steg 9.2.21): den syns i gränssnittet en kort stund. Bara nedslagen den senaste timmen sparas
export function nedslag(s: State, x: number, y: number) {
  const i = y * W + x, g = groundOf(s);
  if (isSoil(g.tiles[i]) && !g.built?.[i]) (s.aska ??= []).push([i, Math.round(s.now)]); // rutan svärtas alltid (steg 9.2.26)
  s.nedslag = [...(s.nedslag ?? []).filter(n => s.now - n.t < HOUR).slice(-7), { x, y, t: s.now }];
}
// testläget (steg 6.4.7): en vanlig blixt slår ner på rutan (x, y). Den tänder som blixten i vädret (gnistor nedan): bara
// när det finns något som brinner och marken är torr nog, med en ny slumpsiffra för varje blixt. Svaret säger om den tände och varför
export function blixtTest(s: State, x: number, y: number): { ok: boolean; text: string } {
  if (!inMap(x, y)) return { ok: false, text: 'Rutan är utanför kartan' };
  nedslag(s, x, y);
  const i = y * W + x, k = s.brand && kartaOf(s.brand)[i], dry = torrhet(s), fu = bransleAv(s)(i);
  const g = groundOf(s), vad = g.tiles[i] === T.Vatten ? 'i vattnet' : !isSoil(g.tiles[i]) ? 'i berget' : markslag(g, i) === 'bar' ? 'på bar jord' : 'där inget brinner';
  const var_ = `${Math.round(Math.hypot(x - eldPlats(s).x, y - eldPlats(s).y))} rutor ${vaderstreck(s, x, y)} om elden`;
  let text: string;
  if (k === 1) text = `Blixten slog ner ${var_}, där det redan brinner`;
  else if (k === 2) text = `Blixten slog ner ${var_}, där det redan har brunnit`;
  else if (!fu) text = `Blixten slog ner ${var_} ${vad}, och inget tog eld`;
  else if (dry <= 0) text = `Blixten slog ner ${var_}, men marken är för blöt och inget tog eld`;
  else {
    const fore = s.brand?.n ?? 0;
    count(s, 'blixtProv'); // varje blixt får en egen slumpsiffra, räknad i byn och inte i modulen (regel 4)
    tand(s, i, 'blixt', hash(s.seed + 3860, Math.round(s.now / SEC), s.stat!.blixtProv) / dry);
    const tande = (s.brand?.n ?? 0) > fore;
    text = tande ? `Blixten slog ner ${var_} och tände marken` : `Blixten slog ner ${var_} men tände inte (marken är ${dry < 0.5 ? 'bara lite' : 'ganska'} torr, och det var tur)`;
  }
  log(s, 'Testläget: ' + text + '.', 'world');
  return { ok: true, text };
}

// ---------- varje steg (steg.ts) ----------
export function brandSteg(s: State, dtSec: number) {
  const dry = torrhet(s);
  if (dry > 0) gnistor(s, dtSec, dry);
  const b = s.brand;
  if (!b) return;
  const v = vaderNu(s), k = kartaOf(b), inre = inreOf(b), bransle = bransleAv(s);
  // elden tar sig till grannrutorna, i delsteg om fem sekunder (steg 6.4.1): det som tänds i ett delsteg sprider sig i nästa
  const n = Math.max(1, Math.round(dtSec / DELSTEG)), dt = dtSec / n;
  const sprid = BRAND.sprid * dry * (1 - v.nb) * dt / DELSTEG;
  // med vinden fortare, mot den långsammare (steg 6.4.4): en faktor per grannruta, efter hur väl hållet stämmer med vinden
  const vx = Math.cos(v.rikt), vy = Math.sin(v.rikt), medVind = (dx: number, dy: number) => Math.max(BRAND.motvind, 1 + BRAND.vind * v.vind * (dx * vx + dy * vy) / Math.hypot(dx, dy));
  const fv: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) fv.push(dx || dy ? medVind(dx, dy) * (dx && dy ? BRAND.hornet : 1) : 0);
  if (sprid > 0) for (let d = 0; d < n; d++) {
    const slag = Math.round(s.now / 100) - Math.round((n - 1 - d) * dt * 10), kvar = (n - 1 - d) * dt; // delstegets tid i tiondels sekunder (ett eget slumptal i varje kort steg, steg 10.2.17), och tiden kvar av slaget
    const nya: number[] = [];
    for (const [i] of b.r) {
      if (inre[i]) continue;
      const x = i % W, y = Math.floor(i / W);
      let kant = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx, c = sprid * fv[(dy + 1) * 3 + dx + 1];
        if ((!dx && !dy) || !inMap(nx, ny) || k[j]) continue;
        kant = true;
        const u = hash(s.seed + 3851, slag, i * 9 + (dy + 1) * 3 + dx + 1);
        if (u >= c) continue; // antändningen är högst 1: slå bara upp det som brinner när det kan behövas
        const fu = bransle(j, i);
        if (fu && u < c * fu[0]) nya.push(j);
      }
      if (!kant) inre[i] = 1; // grannarna brinner eller har brunnit: rutan sprider aldrig mer
    }
    for (const j of nya) {
      const fore = b.r.length;
      tand(s, j, b.kalla, 0, bransle);
      if (b.r.length > fore) b.r[fore][1] = (kvar - dtSec) / HOUR_S; // har brunnit bara resten av slaget när slaget räknas nedan
    }
  }
  // rutorna brinner, regnet släcker, och det som brunnit klart blir aska
  const regn = v.nb * BRAND.regn * dtSec / HOUR_S;
  for (const r of b.r) { r[1] += dtSec / HOUR_S; r[3] += regn; }
  slocknar(s, b);
  djurIElden(s, b, dtSec);
  // de som ser elden ropar, de som är nära byn släcker och de andra går undan
  const hot = hotar(s, b);
  if (hot && !b.hot) { b.hot = 1; log(s, 'Elden närmar sig byn!', 'world'); count(s, 'brand hot'); }
  ser(s, b);
  soker(s, b, hot);
  eldSmittar(s, b, dtSec);
  brandKarta(s);
  if (b.r.length) return;
  // branden är slut
  const delar = [`brände ${mark(b.ut.length)}`, b.trad && `${tal(b.trad, true)} träd`, b.vagg && `rev ${b.vagg === 1 ? 'en vägg' : `${tal(b.vagg)} väggar`}`, b.saker && `${b.saker === 1 ? 'en sak' : `${tal(b.saker)} saker`}`, b.brann && `och det här brann upp: ${brannText(b)}`].filter(Boolean);
  count(s, 'brandSlocknat');
  log(s, `Branden har slocknat. Den ${delar.join(', ')}${b.skadade ? `, och ${tal(b.skadade)} brändes` : ''}.`, 'world');
  if (b.hot || b.ut.length >= BRAND.stor) {
    notis(s, 'motgang', `Branden har slocknat. Den ${delar.join(', ')}${b.skadade ? `, och ${tal(b.skadade)} brändes` : ''}.`);
    kronikaBer(s, 'k_brand', b.t, { mark: mark(b.ut.length), vaggar: b.vagg ? ` och ${b.vagg === 1 ? 'en vägg' : `${tal(b.vagg)} väggar`}` : '', blixt: b.kalla === 'blixt', nara: !!b.hot }); // mallen (steg 12.1.135)
    allaBarn(s, 'brand');
    for (const p of living(s)) if (p.born < b.t) livet(s, p, 'mg:brand'); // de som klarade den (steg 3.9.8)
  }
  for (const p of living(s)) if (Math.hypot(p.x - b.x, p.y - b.y) < BRAND.teckenR) tecken(s, p, 'brandStopp'); // branden som stannade (steg 8.5.18)
  // tankarna (steg 12.1.131): de som bodde i ett hus som brann, de som var med och släckte, och den som mist det mesta
  for (const id of b.husFolk ?? []) { const q = byId(s, id); if (q && alive(q)) tanke(q, 'husetBrann', s.now); }
  if (b.slackt) for (const id of b.slackare ?? []) { const q = byId(s, id); if (q && alive(q)) { tanke(q, 'slackteElden', s.now); handelse(s, q, 'slackte'); } }
  delete s.brand;
  forlustEfter(s, 'brand');
}

// gnistor från elden och brasorna, och blixten när den slår ner (en gång i timmen)
function gnistor(s: State, dtSec: number, dry: number) {
  const v = vaderNu(s), takt = BRAND.gnista * dry * (1 + BRAND.vind * v.vind) * (1 - v.nb) * dtSec / FEM_MIN;
  const fx = Math.cos(v.rikt) * v.vind * BRAND.gnistVind, fy = Math.sin(v.rikt) * v.vind * BRAND.gnistVind; // gnistorna flyger med vinden (steg 6.4.4)
  const fran = (x: number, y: number, spread: number, salt: number) => {
    if (ur(s, salt, 3852) >= takt * spread) return;
    const R = BRAND.gnistaR, nx = x + Math.round((ur(s, salt, 3853) * 2 - 1) * R + fx), ny = y + Math.round((ur(s, salt, 3854) * 2 - 1) * R + fy);
    if (inMap(nx, ny) && (nx !== x || ny !== y)) tand(s, ny * W + nx, 'gnista', ur(s, salt, 3855), undefined, y * W + x);
  };
  if (s.fire.lit) { const e = eldPlats(s); fran(e.x, e.y, hearthOf(s.fire).spread, 0); }
  for (const f of brasorOf(s)) if (f.lit) fran(f.at!.x, f.at!.y, hearthOf(f).spread, f.id! + 1); // de andra lägereldarna gnistrar som den första (steg 4.5.6.8)
  for (const t of s.stationer ?? []) { const d = t.eld?.lit ? eldDef(t) : undefined; if (d?.gnistor) { const at = eldPlatsAv(t); fran(Math.floor(at.x), Math.floor(at.y), HEARTHS[0].spread * d.gnistor, 60000 + t.id); } } // fyrfatet och ässjan gnistrar som härden (steg 12.4.11 och 13.1.10)
  for (const b of s.branningar ?? []) { const t = b.slut > s.now ? stationerOf(s).find(q => q.id === b.st) : undefined; if (t) fran(t.x + 1, t.y + 1, HEARTHS[0].spread, 50000 + t.id); } // kolmilan och blästerugnen gnistrar som en lägereld medan de brinner (steg 12.2.1 och 12.2.3)
}
// blixten nära byn (raden blixten i TAKTER, en gång i timmen, steg 12.1.107): slår den ner i torr mark kan den tända
export function blixtTimme(s: State) {
  const dry = torrhet(s);
  if (dry <= 0 || !blixtNu(s) || ur(s, 0, 3856) >= BRAND.blixt) return;
  const e = bynsMitt(s), R = BRAND.blixtR, nx = e.x + Math.round((ur(s, 0, 3857) * 2 - 1) * R), ny = e.y + Math.round((ur(s, 0, 3858) * 2 - 1) * R);
  if (inMap(nx, ny)) { count(s, 'blixt nara'); nedslag(s, nx, ny); tand(s, ny * W + nx, 'blixt', ur(s, 0, 3859) / dry); }
}

// rutorna som brunnit klart eller släckts: det som brann där blir aska efter hur stor del som hann brinna
function slocknar(s: State, b: Brand) {
  const k = kartaOf(b), kvar: BrandRuta[] = [], g = groundOf(s);
  let rev = false, flytt = false;
  for (const r of b.r) {
    if (r[1] < r[2] && r[3] < 1) { kvar.push(r); continue; }
    const i = r[0], x = i % W, y = Math.floor(i / W), a = Math.min(1, r[1] / r[2]);
    k[i] = 2; b.ut.push(i);
    if (r[3] >= 1) { b.slackt++; count(s, 'brand slackt'); }
    count(s, 'brand ut');
    // marken: gräset blir aska, och träden dör (där det var skog kommer en planta, som växer upp när gräset är tillbaka)
    if (isSoil(g.tiles[i]) && !g.built?.[i]) {
      if (g.cover[i] > BRAND.aska) g.cover[i] -= a * (g.cover[i] - BRAND.aska);
      if (a >= BRAND.trad) tabortBuske(g, i); // busken brinner upp (steg 6.5.3)
      // brandens spår (steg 9.2.26): ett stort träd blir en kolnad stam som står kvar som torrakan (s.kolnad) tills den faller
      // eller huggs, ett litet blir en svart stubbe, och en planta brinner upp
      if (g.trees[i] > 0 && a >= BRAND.trad) {
        if (g.trees[i] >= VAG.ungskog) { b.trad++; count(s, 'brand trad'); }
        if (g.trees[i] >= 1 && g.alder) {
          if ((g.alder[i] ?? 0) < TORR(g.art, i)) g.alder[i] = TORR(g.art, i);
          if (!(s.kolnad ??= []).includes(i)) s.kolnad.push(i);
        } else {
          if (g.trees[i] >= VAG.ungskog) { nyStubbe(s, x, y, 0); s.stubbar![s.stubbar!.length - 1].kol = 1; }
          g.trees[i] = 0;
        }
        if (s.halvfallt) delete s.halvfallt[i];
      }
      (s.aska ??= []).push([i, Math.round(s.now)]);
    }
    // väggen tappar skick och rasar; ett golv av trä eller hö blir jordgolv, och dörren brinner upp (steg 6.4.3)
    const v = bitAt(s, x, y), br = bitBrinner(v), upp = a >= BRAND.trad;
    if (v && br && v.k === 'vagg') {
      v.c -= a * BRAND.vaggSkick; rev = true;
      if (v.hus !== undefined) for (const q of husFolk(s).get(v.hus) ?? []) if (!(b.husFolk ??= []).includes(q.id)) b.husFolk.push(q.id); // de som bor där (steg 12.1.131)
      if (v.c <= 0) { const h = rasar(s, v); b.vagg++; count(s, 'brand vagg'); drabbadHus(s, h, 'eldsvådan som förstörde huset'); }
    } else if (v && br && upp) {
      if (v.k === 'golv') { brann(b, MATERIAL[v.m].namn); if (MATERIAL[v.m].vag) vagBort(s, v); else { v.m = 'jord'; v.fore = undefined; } }
      else { brann(b, dorrDef(v.dorr)?.namn ?? 'Dörr'); delete v.dorr; }
      count(s, 'brand ' + v.k); rev = true;
    }
    // stationen eller möbeln brinner upp, med redskapen i den, och redskapen som ligger på marken
    const st = s.stationer?.length ? stationAt(s, x, y) : undefined;
    if (upp && st && stationBrinner(st)) {
      for (const k of tingOf(s).filter(q => q.vid === st.id && q.hos === undefined && q.lass === undefined && !SAKER[q.k]?.brinnerInte)) { brann(b, SAKER[k.k]?.namn ?? k.k); s.ting = tingOf(s).filter(q => q !== k); kartaBorta(s, k); }
      brann(b, stationDef(st.k)?.namn ?? st.k); count(s, 'brand station'); taBort(s, st, true); flytt = true;
    }
    if (upp && s.staket?.length && harStaket(s, i)) { rivStaket(s, i); brann(b, 'Staket'); count(s, 'brand staket'); }
    if (upp) for (const k of tingPaMarken(s)) if (Math.floor(k.x!) === x && Math.floor(k.y!) === y) { brann(b, SAKER[k.k]?.namn ?? k.k); s.ting = tingOf(s).filter(q => q !== k); kartaBorta(s, k); count(s, 'brand redskap'); }
    // sakerna brinner upp, och grödan
    for (const st of stacksOf(s)) {
      if (st.x !== x || st.y !== y || st.n < 1 || SAKER[st.k]?.brinnerInte) continue;
      const n = Math.min(Math.floor(st.n), Math.round(st.n * a));
      if (n > 0) { minska(s, st, n); b.saker += n; count(s, 'brand sak', n); flytt = true; }
    }
    const fa = faltAt(s, x, y);
    if (fa && grodaPa(fa, faltIndex(fa, x, y))) { faltBrann(s, fa); count(s, 'brand falt'); }
  }
  b.r = kvar;
  if (rev) touch(s);
  if (flytt) tidy(s);
}

// tamdjuren som står på en ruta som brinner dör, med takten BRAND.djurDor räknad per tid (steg 10.10.10). Djuren
// flyr inte elden
function djurIElden(s: State, b: Brand, dtSec: number) {
  if (!b.r.length) return;
  const k = kartaOf(b), c = 1 - Math.exp(-BRAND.djurDor * dtSec / HOUR_S), pa = (x: number, y: number) => inMap(Math.floor(x), Math.floor(y)) && k[Math.floor(y) * W + Math.floor(x)] === 1;
  for (const d of [...tamdjurOf(s)]) if (pa(d.x, d.y) && ur(s, d.id, 3865) < c) { tamDor(s, d, 'i elden'); count(s, 'brand djur'); } // också hönorna (steg 16.3.60)
}
// det som brann upp skrivs i branden (namnet och hur många)
function brann(b: Brand, namn: string) { (b.brann ??= {})[namn] = (b.brann[namn] ?? 0) + 1; }
// det som brann upp, i ord: "Kista, Trägolv ×3"
const brannText = (b: Brand) => Object.entries(b.brann ?? {}).map(([k, n]) => n > 1 ? `${k.toLowerCase()} (${tal(n)})` : k.toLowerCase()).join(', ');

// brinner det nära byn (dess område, steg 6.2.4) eller nära något som är värt mycket? Då släcker de vuxna (steg 10.2.44)
function hotar(s: State, b: Brand) {
  const ut = bynsAvstand(s);
  return b.r.some(r => ut.at(r[0]) <= BRAND.hot || vardeNara(s, r[0]) >= BRAND.hotVarde);
}
// värdet på kartan (grundvärdet av husens bitar, högarna, stationerna och fälten), räknat en gång i timmen
const vardeKarta = fragMinne<{ h: number; v: Float32Array }>();
TIMMINNEN.vardeKarta = { ut: s => { const c = vardeKarta.get(s); return c && { h: c.h, v: binUt(c.v) }; }, in: (s, v) => { const o = v as { h: number; v: string }; vardeKarta.set(s, { h: o.h, v: binIn(o.v, Float32Array) }); } }; // (steg 12.1.248)
function vardeNara(s: State, i: number) {
  const h = Math.floor(s.now / HOUR);
  let c = vardeKarta.get(s);
  if (!c || c.h !== h) {
    const v = new Float32Array(W * H);
    for (const bt of bitsOf(s)) v[bt.y * W + bt.x] += BRAND.husVarde;
    for (const a of stacksOf(s)) v[a.y * W + a.x] += a.n * (SAKER[a.k] ? grundvarde(a.k) : 0);
    for (const st of stationerOf(s)) v[st.y * W + st.x] += grundvarde(st.k) || BRAND.husVarde;
    for (const f of faltOf(s)) for (const j of faltRutor(f)) v[j] += BRAND.faltVarde;
    vardeKarta.set(s, c = { h, v });
  }
  const x0 = i % W, y0 = Math.floor(i / W), R = BRAND.hotR;
  let n = 0;
  for (let y = Math.max(0, y0 - R); y <= Math.min(H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(W - 1, x0 + R); x++) n += c.v[y * W + x];
  return n;
}
// den närmaste brinnande rutan till (x, y) och avståndet dit
function narmast(b: Brand, x: number, y: number, utom?: (i: number) => boolean) {
  let best = -1, bd = Infinity;
  for (const r of b.r) {
    if (utom?.(r[0])) continue;
    const d = Math.hypot(r[0] % W + 0.5 - x, Math.floor(r[0] / W) + 0.5 - y);
    if (d < bd) { bd = d; best = r[0]; }
  }
  return { i: best, d: bd };
}

// de som är vakna och ser elden ropar (som vid vargen och tornadon)
function ser(s: State, b: Brand) {
  const sikt = BRAND.sikt * (isLight(s.now) ? 1 : BRAND.siktNatt);
  const ser = living(s).filter(p => vaken(p) && !larmNu(s, p, 'brand') && narmast(b, p.x, p.y).d <= sikt);
  if (!ser.length) return;
  if (!living(s).some(p => !!larmNu(s, p, 'brand'))) count(s, 'brand sedd');
  larma(s, 'brand', 1, ser);
  for (const p of ser) tecken(s, p, b.kalla === 'blixt' ? 'blixt' : 'brand'); // det oförklarliga (steg 4.1.2.1)
}
// den som vet om elden avbryter det hen gör när hen ska släcka eller gå undan (inte den som slåss, vårdar eller bärs)
function soker(s: State, b: Brand, hot: boolean) {
  for (const p of living(s)) {
    // den som sitter inlåst kan varken släcka eller fly: elden gör bara viljan att ta sig ut större (utVilja i fangelse.ts), och går den över
    // gränsen medan hen bara sitter av tiden (valjerOm i ACTS) väljer hen om
    if (p.fange) { if (p.task && ACTS[p.task.act]?.valjerOm && larmNu(s, p, 'brand') && brandKrok.villUt(s, p)) avbryt(s, p); continue; }
    if (!p.task || !larmAvbryter(p.task, 'brand') || !larmNu(s, p, 'brand') || !brandMal(s, b, p, hot) || brandKrok.skyddForst(s, p)) continue; // valet tar skyddet före branden (raden skydd)
    avbryt(s, p); count(s, 'brand avbryter');
  }
}
// elden smittar (steg 9.2.134): den som är i elden tar eld, och det är att brinna som skadar (brinnerSteg)
function eldSmittar(s: State, b: Brand, dtSec: number) {
  const k = kartaOf(b);
  // elden smittar (steg 9.2.134): den som är på en ruta som brinner börjar nästan säkert brinna, också den som bara går igenom; och
  // elden hoppar över från en brinnande vägg, och med en lägre chans från marken som brinner, till den som står bredvid
  for (const p of living(s)) {
    if (p.brinner !== undefined || !alive(p)) continue;
    const x = Math.floor(p.x), y = Math.floor(p.y);
    if (inMap(x, y) && k[y * W + x] === 1) { if (ur(s, p.id, 3869) < 1 - Math.exp(-BRAND.smitta * dtSec)) antand(s, p, 'i elden'); continue; }
    let vagg = false, mark = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inMap(x + dx, y + dy) && k[(y + dy) * W + x + dx] === 1) { if (bitAt(s, x + dx, y + dy)?.k === 'vagg') vagg = true; else mark = true; }
    if (vagg && ur(s, p.id, 3868) < chans(BRAND.vaggEld, dtSec)) antand(s, p, 'från väggen');
    else if (mark && ur(s, p.id, 3870) < chans(BRAND.bredvidEld, dtSec)) antand(s, p, 'bredvid elden');
  }
}

// ---------- den som brinner (steg 6.4.16) ----------
// p börjar brinna: hen och de vuxna nära slutar med det de gör och väljer på nytt (Fara i val.ts)
export function antand(s: State, p: Person, var_: string) {
  if (p.brinner !== undefined || !alive(p)) return;
  p.brinner = s.now;
  count(s, 'brinner'); count(s, 'brinner: ' + var_); // och orsaken, för testerna (aldrig ur loggen)
  const b = s.brand; // en rad per person och brand, hur många gånger hen än tar eld (steg 10.2.17)
  if (!b?.brann_p?.includes(p.id)) { if (b) (b.brann_p ??= []).push(p.id); log(s, `${p.name} brinner (${var_.replace(/\bhen\b/, han(p))})!`, 'world', [p.id]); }
  avbryt(s, p);
  for (const q of living(s)) if (q !== p && hjalpare(s, q, p)) avbryt(s, q);
}
// q kan hjälpa den som brinner: en vuxen som kan gå, inte brinner själv och står nära
const hjalpare = (s: State, q: Person, p: Person) => q.brinner === undefined && !q.fange && kanGa(q) && ageOf(q, s.now) >= ALDER.vuxen && Math.hypot(q.x - p.x, q.y - p.y) <= BRAND.hjalpR;
export const slacktP = (s: State, p: Person, hur: string) => {
  if (p.brinner === undefined) return;
  p.brinner = undefined;
  count(s, 'brinner slackt'); count(s, `brinner slackt ${hur}`);
}
// varje slag (steg.ts, efter brandSteg): den som brinner bränns, plaggen kan brinna upp, och regnet släcker
export function brinnerSteg(s: State, dtSec: number) {
  const v = vaderNu(s), DELAR: Kroppsdel[] = ['armV', 'armH', 'benV', 'benH', 'bal', 'handV', 'handH', 'huvud'];
  for (const p of living(s)) {
    if (p.brinner === undefined) continue;
    if (!alive(p)) { p.brinner = undefined; continue; }
    if (v.nb > 0 && ur(s, p.id, 3869) < chans(BRAND.regnSlacker * v.nb, dtSec)) { slacktP(s, p, 'regnet'); continue; }
    if (ur(s, p.id, 3871) < chans(BRAND.brinnSkada, dtSec)) {
      const d = DELAR[Math.floor(ur(s, p.id, 3872) * DELAR.length)], g = BRAND.brinnGrad[0] + ur(s, p.id, 3873) * (BRAND.brinnGrad[1] - BRAND.brinnGrad[0]);
      count(s, 'brinner skadad');
      if (s.brand?.brann_p?.includes(p.id)) { s.brand.skadade++; count(s, 'brand skadad'); } // i branden (steg 12.1.80)
      const dod = skada(s, p, d, 'brannskada', g, 'brand', 'när hen brann');
      if (dod) { die(s, p, dod); p.brinner = undefined; continue; }
      if (s.brand?.brann_p?.includes(p.id)) upplev(s, p, 'drabbad', 'eldsvådan'); // steg 4.1.1.2
    }
    const pl = paSig(s, p).filter(t => !SAKER[t.k]?.brinnerInte);
    if (pl.length && ur(s, p.id, 3874) < chans(BRAND.plaggBrinner, dtSec)) {
      const t = pl[Math.floor(ur(s, p.id, 3875) * pl.length)];
      s.ting = tingOf(s).filter(q => q !== t); kartaBorta(s, t);
      count(s, 'brinner plagg');
      log(s, `${gen(p.name)} ${sakAgd(t.k)} brann upp.`, 'world', [p.id]);
    }
  }
}
// den som brinner släcker sig själv (Fara i val.ts, först): i vattnet om det är nära, annars kastar hen plagget eller rullar på marken
// elden på rutan (x, y) och de runt den: 0 = ingen, 1 = en ruta intill brinner, 2 = rutan själv brinner
function eldVid(s: State) {
  const k = s.brand && kartaOf(s.brand), het = (x: number, y: number) => inMap(x, y) && k?.[y * W + x] === 1;
  return (x: number, y: number) => { if (!k) return 0; if (het(x, y)) return 2; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (het(x + dx, y + dy)) return 1; return 0; };
}
// närmaste plats där inget brinner på rutan eller bredvid den: där den som brinner släcker sig (p själv när ingen brand finns nära).
// Finns ingen sådan i närheten: den närmaste där rutan själv inte brinner (steg 16.3.654)
function utEld(s: State, p: Person) {
  const eld = eldVid(s), x0 = Math.floor(p.x), y0 = Math.floor(p.y);
  for (const hogst of [0, 1]) {
    if (eld(x0, y0) <= hogst) return { x: p.x, y: p.y };
    for (let r = 1; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = x0 + dx, y = y0 + dy;
      if (inMap(x, y) && !blocked(s, x + 0.5, y + 0.5) && eld(x, y) <= hogst) return { x: x + 0.5, y: y + 0.5 };
    }
  }
  return { x: p.x, y: p.y };
}
export function slackaSigVal(s: State, p: Person) {
  if (p.brinner === undefined) return;
  const eld = eldVid(s), vatten = naVattnet(s, p) ? drickPlats(s, p, { r: BRAND.vattenR, ok: (x, y) => eld(x, y) === 0 }) : undefined; // vattnet intill elden tänder hen igen (steg 16.3.654)
  if (vatten) return { act: 'slackaSig' as const, why: 'Brinner och springer i vattnet', skal: 'vatten' as const, spot: vatten, dur: BRAND.vattenMin * MIN };
  const spot = utEld(s, p); // ur elden först, så att hen inte rullar i det som brinner och tar eld igen (steg 10.2.17)
  const pl = paSig(s, p).find(t => !SAKER[t.k]?.brinnerInte);
  if (pl) return { act: 'slackaSig' as const, why: `Brinner och sliter av sig ${SAKER[pl.k]?.namn ?? pl.k}`, spot, dur: BRAND.avMin * MIN, ref: pl.id };
  return { act: 'slackaSig' as const, why: 'Brinner och rullar på marken', spot, dur: BRAND.rullMin * MIN };
}
// där p släcker den som brinner (steg 16.3.654): hos hen, eller när hens ruta brinner på den närmaste rutan intill som är fri från eld och
// inom räckhåll. undefined när ingen sådan finns eller när vägen dit bara går genom elden
function hjalpPlats(s: State, p: Person, m: Person) {
  if (!s.brand) return { x: m.x, y: m.y };
  const eld = eldVid(s), x0 = Math.floor(m.x), y0 = Math.floor(m.y), till = (q: { x: number; y: number }) => Math.hypot(q.x - p.x, q.y - p.y);
  let spot: { x: number; y: number } | undefined = eld(x0, y0) < 2 ? { x: m.x, y: m.y } : undefined;
  if (!spot) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const q = { x: x0 + dx + 0.5, y: y0 + dy + 0.5 };
    if (inMap(x0 + dx, y0 + dy) && !blocked(s, q.x, q.y) && eld(x0 + dx, y0 + dy) < 2 && Math.hypot(q.x - m.x, q.y - m.y) <= BRAND.hjalpNara && (!spot || till(q) < till(spot))) spot = q;
  }
  if (!spot) return;
  const g = groundOf(s), is = isKost(s), vag = (genom: boolean) => findPath(g, p.x, p.y, spot.x, spot.y, genom, is);
  stationRutor(s);
  return vag(false) || !vag(true) ? spot : undefined;
}
// de som står nära den som brinner springer dit och släcker (Fara i val.ts, före att släcka branden i byn)
export function hjalpaVal(s: State, p: Person) {
  if (p.brinner !== undefined) return;
  const nara = living(s).filter(q => q.brinner !== undefined && q !== p && hjalpare(s, p, q) && !upptagen(s, p, 'hjalpaBrinnande', q.id)) // någon annan hjälper redan
    .map(q => ({ q, d: Math.hypot(q.x - p.x, q.y - p.y) })).sort((a, b) => a.d - b.d);
  for (const { q: m } of nara) {
    const spot = hjalpPlats(s, p, m);
    if (!spot) continue;
    const med = freeTools(s, p, 'vattensack') >= 1 ? 'vattensäcken' : `det ${han(p)} har`;
    return { act: 'hjalpaBrinnande' as const, why: `Släcker elden på ${m.name} med ${med}`, spot, dur: BRAND.hjalpMin * MIN, ref: m.id };
  }
}
// klart (KLAR i steg.ts): den som brann är släckt; ett plagg som slets av ligger på marken
export function slackaSigKlar(s: State, p: Person, t: Task) {
  const pl = t.ref !== undefined ? tingOf(s).find(q => q.id === t.ref && q.bar === p.id) : undefined;
  if (pl) { delete pl.bar; const x = Math.floor(p.x), y = Math.floor(p.y); if (!nagotPa(s, x, y)) { pl.x = x; pl.y = y; } } // ligger något redan där får plagget en plats i förrådet (placeTools)
  slacktP(s, p, pl ? 'plagget' : t.skal === 'vatten' ? 'vattnet' : 'rullade');
}
export function hjalpaKlar(s: State, p: Person, t: Task) {
  const q = living(s).find(o => o.id === t.ref);
  if (q && q.brinner !== undefined && Math.hypot(q.x - p.x, q.y - p.y) <= BRAND.hjalpNara) slacktP(s, q, 'hjälp');
}

// vad p gör åt branden: släcker (de vuxna när elden är nära byn), eller går undan (den som är nära elden)
type BrandMal = { act: 'slacka' | 'flyEld'; why: string; spot: { x: number; y: number }; dur: number; tool?: string; ref?: number };
// hur många som släcker varje brinnande ruta med händerna (utom p)
function slackare(s: State, utom: Person) {
  const m = new Map<number, number>();
  for (const q of living(s)) if (q !== utom && q.task?.act === 'slacka' && !q.task.tool && q.task.ref !== undefined) m.set(q.task.ref, (m.get(q.task.ref) ?? 0) + 1);
  return m;
}
// vad det är värt för p att släcka den brinnande rutan i (steg 10.11.3): värdet av det som står nära (och byn), delat med hur
// många som redan släcker där; en kantruta väger mer än en inre, och en nära mer än en långt bort. 0 om inget hotas där
function slackVarde(s: State, b: Brand, i: number, p: { x: number; y: number }, ut: ReturnType<typeof bynsAvstand>, m: Map<number, number>) {
  const vn = vardeNara(s, i), nara = ut.at(i) <= BRAND.hot, v = vn + (nara ? BRAND.byVarde : 0);
  if (!(v > 0) || !(nara || vn >= BRAND.hotVarde)) return 0; // hotad, med summan som redan är räknad (steg 12.1.104)
  const d = Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.y);
  return v * (inreOf(b)[i] ? BRAND.inreVikt : 1) / (1 + (m.get(i) ?? 0)) / (1 + d / BRAND.slackGang);
}
// den brinnande ruta som är mest värd för p att släcka (bara de som godkänns), och dess värde
function bastSlack(s: State, b: Brand, p: { x: number; y: number }, m: Map<number, number>, ok?: (r: Brand['r'][number]) => boolean) {
  const ut = bynsAvstand(s);
  let best = -1, bv = 0;
  for (const r of b.r) {
    if (ok && !ok(r)) continue;
    const v = slackVarde(s, b, r[0], p, ut, m);
    if (v > bv) { bv = v; best = r[0]; }
  }
  return best;
}
function brandMal(s: State, b: Brand, p: Person, hot: boolean): BrandMal | undefined {
  if (!kanGa(p) || !b.r.length) return;
  const n = narmast(b, p.x, p.y);
  if (hot && ageOf(p, s.now) >= ALDER.vuxen) {
    // var och en väljer den ruta som är mest värd att släcka (steg 10.11.3): det som står nära, delat med hur många som redan
    // släcker där, och kanten före det inre; också den med vattensäcken (steg 12.1.80)
    const i = bastSlack(s, b, p, slackare(s, p));
    if (i >= 0 && freeTools(s, p, 'vattensack') >= 1 && naVattnet(s, p)) {
      const spot = drickPlats(s, p);
      if (spot) return { act: 'slacka', why: 'Hämtar vatten i säcken till elden', spot, dur: TORST.fyllSek * SEC, tool: 'vattensack', ref: i };
    }
    const fot = i >= 0 ? fotfaste(s, b, i, p) : undefined;
    if (fot) return { act: 'slacka', why: 'Släcker elden med händerna', spot: fot, dur: BRAND.handMin * MIN, ref: i };
  }
  if (n.d > BRAND.fara) return;
  return bortFran(s, p, n.i);
}
// bort från den brinnande rutan i
function bortFran(s: State, p: Person, i: number): BrandMal {
  const cx = i % W + 0.5, cy = Math.floor(i / W) + 0.5, dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1, u = ur(s, p.id, 3863) * 2 * Math.PI;
  const ux = l > 0.1 ? dx / l : Math.cos(u), uy = l > 0.1 ? dy / l : Math.sin(u);
  // platsen ligger på land (steg 9.2.136): närmare elden, eller åt sidan, om vattnet tar vid
  const vt = vattenNu(s), land = (x: number, y: number) => vt[Math.floor(y) * W + Math.floor(x)] !== T.Vatten;
  for (const v of [0, 0.6, -0.6, 1.2, -1.2]) for (let r = BRAND.fara + BRAND.undan; r >= 1; r--) {
    const c = Math.cos(v), sn = Math.sin(v), vx = ux * c - uy * sn, vy = ux * sn + uy * c;
    const x = Math.min(W - 1.5, Math.max(1.5, cx + vx * r)), y = Math.min(H - 1.5, Math.max(1.5, cy + vy * r));
    if (land(x, y) && !brinner(s, Math.floor(y) * W + Math.floor(x))) return { act: 'flyEld', why: 'Elden är nära, går undan', spot: { x, y }, dur: BRAND.undanMin * MIN };
  }
  return { act: 'flyEld', why: 'Elden är nära, går undan', spot: { x: p.x, y: p.y }, dur: BRAND.undanMin * MIN };
}
// platsen bredvid den brinnande rutan i, på sidan mot p (inte i elden)
function bredvid(b: Brand, i: number, p: { x: number; y: number }) {
  const k = kartaOf(b), cx = i % W + 0.5, cy = Math.floor(i / W) + 0.5, dx = p.x - cx, dy = p.y - cy, l = Math.hypot(dx, dy) || 1;
  for (const f of [1, 1.5, 2.5]) {
    const x = cx + dx / l * f, y = cy + dy / l * f;
    if (inMap(Math.floor(x), Math.floor(y)) && k[Math.floor(y) * W + Math.floor(x)] !== 1) return { x, y };
  }
  return { x: cx + dx / l, y: cy + dy / l };
}
// där den som släcker ruta i ställer sig (steg 9.9.4): bredvid rutan på sidan mot p, annars på en annan ruta intill, aldrig i
// en vägg, i vattnet eller i det som brinner. undefined om ingen sådan plats finns
function fotfaste(s: State, b: Brand, i: number, p: { x: number; y: number }) {
  const k = kartaOf(b), ok = (x: number, y: number) => inMap(Math.floor(x), Math.floor(y)) && !blocked(s, x, y) && k[Math.floor(y) * W + Math.floor(x)] !== 1;
  const m = bredvid(b, i, p);
  if (ok(m.x, m.y)) return m;
  const cx = i % W + 0.5, cy = Math.floor(i / W) + 0.5, runt: { x: number; y: number }[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && ok(cx + dx, cy + dy)) runt.push({ x: cx + dx, y: cy + dy });
  return runt.sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y) || u.y - v.y || u.x - v.x)[0];
}
// så nära branden är p (0 till 1): hälften på BRAND.slackGang rutor, som värdet av att släcka (steg 16.3.531)
export const brandNara = (s: State, p: Person) => s.brand?.r.length && larmNu(s, p, 'brand') ? 1 / (1 + narmast(s.brand, p.x, p.y).d / BRAND.slackGang) : 0;
// det p väljer när hen vet om branden (val.ts, efter vargen och tornadon)
export function brandVal(s: State, p: Person): BrandMal | undefined {
  const b = s.brand;
  if (!b || !larmNu(s, p, 'brand')) return;
  return brandMal(s, b, p, !!b.hot && hotar(s, b));
}

// ---------- att släcka (steg.ts) ----------
// hur lätt den brinnande rutan i släcks (det svåraste som brinner där; 1 om inget finns kvar)
const latt = (bransle: ReturnType<typeof bransleAv>, i: number) => bransle(i)?.[2] ?? 1;
// medan man släcker med händerna: den närmaste brinnande rutan inom räckhåll släcks lite i taget, och man kan bränna sig
export function slackaSteg(s: State, p: Person, t: Task, dtSec: number) {
  const b = s.brand;
  if (t.tool) return; // vattensäcken fylls
  if (!b) { t.until = s.now; return; }
  const k = kartaOf(b), bransle = bransleAv(s); // högarna slås upp en gång (steg 12.1.104): släckningen ändrar inga högar i slingan
  // tiden räcker till flera rutor (steg 9.9.4): när en ruta är släckt går resten av tiden till nästa inom räckhåll. Förut gick
  // resten förlorad, så att ingen släckte mer än en ruta per slag hur fort hen än arbetade
  let kvar = dtSec;
  for (let varv = 0; varv < 40 && kvar > 1e-6; varv++) {
    let r = b.r.find(q => q[0] === t.ref && q[3] < 1);
    if (!r || Math.hypot(r[0] % W + 0.5 - p.x, Math.floor(r[0] / W) + 0.5 - p.y) > BRAND.handR) {
      // nästa ruta inom räckhåll, den som är mest värd att släcka (steg 10.11.3); annars går hen till den som är mest värd
      const sl = slackare(s, p), inom = (q: Brand['r'][number]) => q[3] < 1 && Math.hypot(q[0] % W + 0.5 - p.x, Math.floor(q[0] / W) + 0.5 - p.y) <= BRAND.handR;
      const n = bastSlack(s, b, p, sl, inom);
      r = n >= 0 ? b.r.find(q => q[0] === n) : undefined;
      if (!r) {
        const mi = bastSlack(s, b, p, sl, q => q[3] < 1);
        if (mi < 0 || !kanGa(p)) { if (varv === 0) t.until = s.now; return; }
        const pl = fotfaste(s, b, mi, p);
        if (!pl) { if (varv === 0) t.until = s.now; return; }
        t.ref = mi; t.tx = pl.x; t.ty = pl.y; t.phase = 'go'; t.pk = undefined; t.path = undefined; // går till nästa ruta som brinner
        return;
      }
    }
    t.ref = r[0];
    const takt = BRAND.hand * latt(bransle, r[0]) / HOUR_S, tid = Math.min(kvar, (1 - r[3]) / Math.max(1e-9, takt));
    r[3] += takt * tid; kvar -= tid;
    if (!(b.slackare ??= []).includes(p.id)) b.slackare.push(p.id); // (steg 12.1.131)
    if (k[r[0]] === 1 && ur(s, p.id, 3864 + varv * 17) < chans(BRAND.brannHand, tid)) {
      const DELAR: Kroppsdel[] = ['handV', 'handH', 'armV', 'armH'];
      const d = DELAR[Math.floor(ur(s, p.id, 3865) * DELAR.length)], g = BRAND.brannHandGrad[0] + ur(s, p.id, 3866) * (BRAND.brannHandGrad[1] - BRAND.brannHandGrad[0]);
      b.skadade++; count(s, 'brand skadad');
      const dod = skada(s, p, d, 'brannskada', g, 'brand', 'när hen släckte elden');
      if (dod) { die(s, p, dod); return; }
      if (ur(s, p.id, 3876) < BRAND.tarEldHand) antand(s, p, 'när hen släckte');
      return;
    }
  }
}
// säcken är fylld (KLAR i steg.ts): bär den till det som brinner. Utan säck i handen blir det inget
export function slackaFylld(s: State, p: Person, t: Task) {
  const b = s.brand;
  if (!t.tool || !b?.r.length) return;
  const i = b.r.some(r => r[0] === t.ref) ? t.ref! : narmast(b, p.x, p.y).i;
  const m = bredvid(b, i, p);
  t.ref = i; t.phase = 'back'; t.tx = m.x; t.ty = m.y; t.why = 'Bär vatten till elden';
}
// framme vid elden med säcken (arrive i steg.ts): vattnet släcker de närmaste rutorna, och säcken slits
export function slackaFram(s: State, p: Person, _t: Task) {
  const b = s.brand;
  if (b) {
    const nara = b.r.map(r => ({ r, d: Math.hypot(r[0] % W + 0.5 - p.x, Math.floor(r[0] / W) + 0.5 - p.y) })).filter(q => q.d <= BRAND.sackR).sort((a, c) => a.d - c.d || a.r[0] - c.r[0]);
    const sl = bransleAv(s);
    for (const q of nara.slice(0, BRAND.sackRutor)) q.r[3] = Math.min(1, q.r[3] + (sl(q.r[0])?.[2] ?? 1));
    if (nara.length) { count(s, 'brand sack'); wearUsed(s, p, 1); if (!(b.slackare ??= []).includes(p.id)) b.slackare.push(p.id); }
    slocknar(s, b);
  }
  p.task = undefined;
}

// det svarta efter elden: rutorna som brann och när (gränssnittet ritar dem mörka). Det gamla tas bort (timblocket i steg.ts)
export function askaSteg(s: State) {
  // de kolnade stammarna som fallit eller huggits glöms (steg 9.2.26), och det svarta ligger kvar där en stam står
  if (s.kolnad?.length) { const g = groundOf(s); s.kolnad = s.kolnad.filter(i => g.trees[i] >= 1 && (g.alder?.[i] ?? 0) >= TORR(g.art, i)); if (!s.kolnad.length) delete s.kolnad; }
  if (s.aska?.length && s.aska[0][1] < s.now - BRAND.svart * DAY) {
    const stam = new Set(s.kolnad ?? []);
    s.aska = s.aska.filter(a => a[1] >= s.now - BRAND.svart * DAY || stam.has(a[0]));
    if (!s.aska.length) delete s.aska;
  }
}
// slaget hålls kort medan det brinner (klocka.ts, steg 10.2.14)
SLAGHINDER.push(s => s.brand ? KLOCKA.slag : undefined);
// branden och en bybo som kan nå varandra under ett slag, plus synhållet: byn går i korta steg (steg 10.2.18)
FAROR.push(s => { const b = s.brand; return !!b?.r.length && living(s).some(q => kanNa(narmast(b, q.x, q.y).d, 0, GANG.fart)); });
import { grundvarde } from './varde';
import { eldDef, eldPlatsAv } from './stationseld';
import { forlustFore, forlustEfter } from './tankelage';
import { tanke } from './tankar';
import { husFolk } from './byggnader';
import { kronikaBer } from './berattelser';
export const brandKrok = { villUt: (_s: State, _p: Person) => false, skyddForst: (_s: State, _p: Person) => false }; // skyddForst: val.ts, skyddar hen sig redan mot det som valet tar före branden?
