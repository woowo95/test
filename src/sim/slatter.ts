// ---------- djurens vinter: slåtterängen, höet och fähuset (steg 9.8.9, Djuren i detalj: Vintern) ----------
// Utan fähus fryser betesdjuren i istiden, och utan foder svälter de. Fähuset är en byggnad (raden fahus i BYGGNADER,
// byggnader.ts) där djuren står i istiden; där betar de inte utan äter hö (saken torrgras), som den som sköter djuren ger dem
// (handlingen mata, tamdjur.ts). Höet kommer från slåtterängen: ett gräsområde som byn märker ut som hagen men utan staket,
// där gräset får växa sig högt. Gångstråken (strak.ts) går runt ängen, och ingen bygger eller odlar där (odling.ts, byggplan.ts).
// På sensommaren och hösten slås ängen med skäran (en ny sak) i handlingen slatter, och höet bärs hem till förrådet. Djuren i
// fähuset ger gödsel, som hamnar i komposten (rester.ts). Byn slaktar på hösten de djur den inte har hö till (slaktOrsak i
// boskap.ts). Allt stegas en gång i timmen (stepVinter, steg.ts), likadant i båda lägena, utan slump.
//
// Ur den långa kodkartan (steg 16.1.47):
// Djurens vinter (steg 9.8.9, 9.8.16): slåtterängen (`Ang`, `angarOf`, `planeraAng`) som slås med skäran till hö
// (`slaVal`, `slaKlar`), fähuset (raden fahus i BYGGNADER; `fahusOf`, `fahusPlats`, `fahusAkut`) där djuren står i
// istiden och ger gödsel till komposten (`stepVinter`), och höet inför istiden (`hoAv`, `hoRacker`; lövkärvarna räknas
// som hö). Balanstalen i blocket `VINTER`. Scenarierna `slatter`, `hamla`.
import { kunnaFart, ovaArbete } from './kunna';
import { balans } from './balans';
import { ALDER, ageOf, count, forstaGang, gjort, living, log, upptagen } from './folk';
import { getable } from './behov';
import { amountOf, gain } from './lager';
import { DAY, H, HOUR, Person, State, T, W, fragMinne } from './typer';
import { stadium, tradArt } from './trad';
import { utanforByn } from './omrade';
import { heligRuta } from './kultlatt';
import { HOST, SOMMAR, iIstiden, isLight, kalender } from './tid';
import { groundOf } from './mark';
import { BAR, HIGH } from './vag';
import { getMap } from './karta';
import { gridOf, housesOf, Hus, husInne, husRutor, inneIHus } from './byggnad';
import { rumTaggar } from './rum';
import { komposten } from './rester';
import { Hage, betesTal, betesdjurOf, djurIHagen, halls, hageBrist, hageKant, hagarOf, lamnas, malHage, nyttId, rivStaket } from './hage';
import { Tamdjur, tamDor, tamEg, tamdjurOf, tamVarde } from './tamdjur';
import { faltOf, faltRiktning, faltSite, staketRutor } from './odling';
import { iByn } from './omrade';
import { paStrak } from './strak';

export const VINTER = balans('vinter', {
  angMarg: 1.5, // ängen får så här många gånger de rutor som höet till djuren behöver (alla rutor har inte högt gräs) ...
  angMin: 3, angMax: 10, // ... med sidan mellan så här många rutor
  angMatMin: 3, // minuter för att märka ut en äng
  ho: 3, // så mycket hö en ruta högt gräs ger när den slås
  slaMin: 4, // minuter för att slå en ruta (en liten sak)
  kylaHunger: 1 / 48, // ett djur utan fähus i istiden blir så här mycket hungrigare i timmen av kylan ...
  frysTim: 72, // ... och fryser ihjäl efter så här många timmar (tre dygn) ute i istiden
  perRuta: 1, // så många djur som står på en ruta golv i fähuset
  akut: 0.6, // hur akut fähuset är när djuren inte får plats, inför och under istiden
  godsel: 1 / 24, // gödseln ett djur i fähuset ger i timmen (en rest om dygnet) till komposten
  hoPerDjur: 7, // så mycket hö byn vill ha per betesdjur inför istiden (en tidsålder); har den mindre slaktas djur på hösten
  // lövtäkten (steg 9.8.16)
  hamlaR: 8, // björken som hamlas står högst så här många rutor utanför byns område
  lovDygn: 3, // det hamlade trädet har nya skott med löv att skära efter så här många dygn (år i spelet)
  lov: 4, // så många lövkärvar en skörd ger
  hamlaMin: 4, // minuter för att hamla eller skära skotten
  hamlaGrenar: 2, // grenarna man kapar när trädet hamlas första gången
});

// ---------- slåtterängen ----------
export interface Ang { id: number; x: number; y: number; w: number; h: number; slagen?: number } // slagen: när en ruta slogs senast (steg 16.3.115)
export const angarOf = (s: State) => s.angar ?? [];
export const angAt = (s: State, x: number, y: number) => angarOf(s).find(a => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
export function angRutor(a: Ang) { const r: number[] = []; for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) r.push(y * W + x); return r; }
// Ängen är ett projekt (raden ang i PROJEKT, projekt.ts, steg 10.2.36): när byn har betesdjur och en hage men ängarna är för
// små för höet djuren behöver i istiden märker någon ut en ny, så stor som det som saknas, på samma sorts plats som ett fält
const angBehov = (s: State) => Math.ceil(betesTal(s) * VINTER.hoPerDjur / VINTER.ho * VINTER.angMarg); // rutorna djuren behöver
const angHar = (s: State) => angarOf(s).reduce((n, a) => n + a.w * a.h, 0);
// det som står på spel för skäran (steg 15.1.165, SPEL i projekt.ts): höet som saknas till vintern, när byn har en äng, värt
// det som hänger på det: den del av betesdjuren som inte klarar vintern utan det, efter deras värde
export const hoFattas = (s: State) => {
  const beh = betesTal(s) * VINTER.hoPerDjur;
  if (!angarOf(s).length || beh <= 0) return 0;
  return Math.max(0, 1 - amountOf(s, 'torrgras') / beh) * betesdjurOf(s).reduce((a, d) => a + tamVarde(d.art), 0);
};
export const angBrist = (s: State) => betesdjurOf(s).length && hagarOf(s).length && angHar(s) * VINTER.angMarg < angBehov(s) ? 1 : 0;
const angSida = (s: State) => Math.min(VINTER.angMax, Math.max(VINTER.angMin, Math.ceil(Math.sqrt(Math.max(1, angBehov(s) - angHar(s))))));
// rutan ligger där ingen äng får ligga: i byns område eller på ett gångstråk (steg 10.10.28)
const iVagen = (s: State, i: number) => iByn(s, i % W, Math.floor(i / W)) || paStrak(s, i % W, Math.floor(i / W));
// Ängen och hagen byter plats mellan åren (steg 16.3.115, Djuren i detalj: Vintern): det som betats ner får vila som äng. En hage
// som djuren leddes ut ur när den betats ner (Hage.vilar), där inga djur hör hemma och som ligger där en äng får ligga, prövas
// som äng innan ny mark tas; av flera den som vilat längst
export function hageSomAng(s: State): Hage | undefined {
  let b: Hage | undefined;
  for (const h of hagarOf(s)) {
    if (h.vilar === undefined || tamdjurOf(s).some(d => d.hage === h.id) || angRutor(h).some(i => iVagen(s, i))) continue;
    if (!b || h.vilar < b.vilar!) b = h;
  }
  return b;
}
// en hage som djuren snart leds ut ur (lamnas: den är nedbetad eller vilar, och det finns en hage med bete åt dem eller projektet
// hage gör en ny): den blir äng, så ingen ny mark tas medan djuren flyttas
const hageBlirLedig = (s: State) => hagarOf(s).some(h => lamnas(s, h) && !angRutor(h).some(i => iVagen(s, i)) && (!!malHage(s, djurIHagen(s, h).length, h, true) || hageBrist(s) > 0));
// projektets arbete för p: att märka ut ängen, i första hand i den hage som vilar
export function angUppgift(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !angBrist(s) || living(s).some(q => q !== p && q.task?.act === 'ang')) return undefined;
  const h = hageSomAng(s);
  if (h) return { act: 'ang' as const, text: 'Låter den nedbetade hagen vila som slåtteräng, där gräset får växa sig högt till hö åt djuren.', min: VINTER.angMatMin / kunnaFart(s, p, 'ang'), spot: { x: h.x + h.w / 2, y: h.y + h.h / 2 } };
  if (hageBlirLedig(s)) return undefined;
  const n = angSida(s), at = faltSite(s, n, n * n, true, 0, 0);
  return at && { act: 'ang' as const, text: 'Märker ut en slåtteräng, där gräset får växa sig högt till hö åt djuren.', min: VINTER.angMatMin / kunnaFart(s, p, 'ang'), spot: { x: at.x + 0.5, y: at.y + 0.5 } };
}
export function angKlar(s: State, p: Person) {
  if (!angBrist(s)) return;
  const h = hageSomAng(s);
  if (h) {
    // hagen blir äng utan staket: pinnarna som inte också hägnar in en annan hage eller ett fält tas ner
    s.hagar = hagarOf(s).filter(q => q !== h);
    const kvar = new Set([...hagarOf(s).flatMap(q => hageKant(s, q)), ...faltOf(s).flatMap(f => staketRutor(s, f))]);
    for (const i of hageKant(s, h)) if (!kvar.has(i)) rivStaket(s, i);
    (s.angar ??= []).push({ id: nyttId(angarOf(s)), x: h.x, y: h.y, w: h.w, h: h.h });
    s.byggV = (s.byggV ?? 0) + 1; count(s, 'angar'); count(s, 'hageTillAng');
    log(s, `${p.name} lät den nedbetade hagen vila som slåtteräng, där gräset får växa sig högt till hö åt djuren.`, 'world', [p.id]);
    return;
  }
  if (hageBlirLedig(s)) return;
  const n = angSida(s), at = faltSite(s, n, n * n, true, 0, 0);
  if (!at) return;
  const y = faltRiktning(s, at.y) > 0 ? at.y : at.y - (n - 1);
  (s.angar ??= []).push({ id: nyttId(angarOf(s)), x: at.x, y, w: n, h: n });
  s.byggV = (s.byggV ?? 0) + 1; count(s, 'angar');
  log(s, `${p.name} märkte ut en slåtteräng, där gräset får växa sig högt till hö åt djuren i istiden.`, 'world', [p.id]);
}
// ängen ligger utanför byns område och där inga gångstråk går, och den stoppar aldrig ett stråk (steg 10.10.28). Växer byn över
// den eller går ett stråk över den flyttas den: den gamla blir vanlig mark där gräset plockas som annat hö, och projektet ang
// märker ut en ny längre ut när ängarna inte räcker. En i timmen, som lagerplatsen i stråket (en rad i TAKTER)
export function angIVagen(s: State) {
  const a = angarOf(s).find(a => angRutor(a).some(i => iVagen(s, i)));
  if (!a) return;
  const iby = angRutor(a).some(i => iByn(s, i % W, Math.floor(i / W)));
  s.angar = angarOf(s).filter(q => q !== a); s.byggV = (s.byggV ?? 0) + 1;
  count(s, 'angFlyttad'); count(s, iby ? 'angFlyttad byn' : 'angFlyttad strak');
  log(s, iby ? 'Byn har vuxit över slåtterängen. Den blir vanlig mark, och en ny äng märks ut längre ut.' : 'Ett gångstråk går över slåtterängen. Den blir vanlig mark, och en ny äng märks ut längre ut.', 'world');
}
// ängens rutor i marken (g.ang), som vägsökningen frågar: räknas om när ängarna ändras (raden kartan i TAKTER, varje slag)
const angNyckel = new WeakMap<object, string>();
export function angMark(s: State) {
  const g = groundOf(s), l = angarOf(s), key = l.map(a => `${a.x},${a.y},${a.w},${a.h}`).join(';');
  if (angNyckel.get(g) === key) return;
  angNyckel.set(g, key);
  if (!l.length) { g.ang = undefined; return; }
  const m = new Uint8Array(W * H); for (const a of l) for (const i of angRutor(a)) m[i] = 1; g.ang = m;
}
// slåttern: på sensommaren och hösten, i dagsljus, med skäran
const slattertid = (s: State) => { const ai = kalender(s).ai; return ai === SOMMAR || ai === HOST; };
// timmarna kvar av slåttertiden (steg 10.11.21): det gräs som inte slagits när istiden kommer går förlorat
export function slatterKvar(s: State) { const k = kalender(s); return k.ai === HOST ? (k.slut - s.now) / HOUR : k.ai === SOMMAR ? (k.slut - s.now) / HOUR + 7 * 24 : Infinity; }
// nästa ruta högt gräs på ängen som p kan slå, eller undefined
export function slaVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen || !slattertid(s) || !isLight(s.now) || getable(s, p, 'skara') < 1) return undefined;
  const g = groundOf(s), t = getMap(s.seed).tiles;
  for (const a of angarOf(s)) for (const i of angRutor(a)) {
    if (t[i] === T.Vatten || g.cover[i] < HIGH) continue;
    if (upptagen(s, p, 'slatter', i)) continue;
    return i;
  }
  return undefined;
}
export function slaKlar(s: State, p: Person, i?: number) {
  const g = groundOf(s);
  if (i === undefined || g.cover[i] < HIGH || getable(s, p, 'skara') < 1) return;
  g.cover[i] = BAR + 0.05; // stubben står kvar och växer upp igen till nästa år
  const a = angAt(s, i % W, Math.floor(i / W)); if (a) a.slagen = s.now; // den slagna ängen kan bli hage (steg 16.3.115)
  gain(s, p, 'torrgras', VINTER.ho);
  ovaArbete(s, p, 'slatter', VINTER.slaMin); gjort(s, p, 'slagit'); count(s, 'angSlagen');
  if (forstaGang(s, 'slatter')) log(s, `${p.name} slog byns första äng med skäran och bar hem höet åt djuren.`, 'world', [p.id]);
}

// ---------- fähuset ----------
// fähusen: husen som byggts till fähus (fahusHus, Byggplanen) och de som har ett rum med en krubba, med taggen Fähus (steg 10.2.88).
// Djuren står bara där det finns en krubba
export const fahusHus = (s: State) => housesOf(s).filter(h => h.fn === 'fahus' && h.klar);
export const fahusOf = (s: State) => housesOf(s).filter(h => h.klar && gridOf(s).rooms.some(r => r.hus === h.id && rumTaggar(s, r).has('fahus')));
const golv = (h: Hus) => Math.max(1, husInne(h));
export const fahusPlats = (s: State) => fahusHus(s).reduce((n, h) => n + golv(h) * VINTER.perRuta, 0); // det Byggplanen räknar med
// hur akut ett fähus är (raden fahus i BYGGNADER): djuren som inte får plats, inför och under istiden
export function fahusAkut(s: State) {
  const n = betesdjurOf(s).length, saknas = n - fahusPlats(s), ai = kalender(s).ai;
  if (saknas <= 0 || !(ai === HOST || iIstiden(ai))) return { v: 0, plats: 0 };
  return { v: VINTER.akut, plats: Math.ceil(saknas / VINTER.perRuta) };
}
// djuret ställs in i ett fähus med plats, eller undefined
function stallIn(s: State, d: Tamdjur, inne: Map<number, number>) {
  for (const h of fahusOf(s)) {
    const n = inne.get(h.id) ?? 0;
    if (n >= golv(h) * VINTER.perRuta) continue;
    inne.set(h.id, n + 1);
    const golvR = husRutor(h).filter(i => inneIHus(h, i % W, Math.floor(i / W))), i = golvR[n % golvR.length] ?? (h.y + 1) * W + h.x + 1; // golvrutorna i husets rektanglar (steg 16.3.4)
    d.x = i % W + 0.5; d.y = Math.floor(i / W) + 0.5;
    return h;
  }
  return undefined;
}

// en timme: byn märker ut ängen; i istiden står djuren i fähuset (och ger gödsel), och de som inte får plats fryser
// dt: sekunderna sedan sist (steg 12.1.107)
export function stepVinter(s: State, dt = 3600) {
  const tim = dt / 3600;
  glomHamlade(s);
  const istid = iIstiden(kalender(s).ai), inne = new Map<number, number>();
  let godsel = 0;
  for (const d of betesdjurOf(s)) {
    if (!istid) { d.fahus = undefined; d.kyla = 0; continue; }
    if (halls(s, d)) continue; // djuret någon arbetar med ställs in efteråt (steg 16.3.449)
    const h = stallIn(s, d, inne);
    d.fahus = h?.id;
    if (h) { d.kyla = 0; godsel += VINTER.godsel * tim; continue; }
    const forst = !d.kyla;
    d.kyla = (d.kyla ?? 0) + tim;
    d.hunger = Math.min(1, d.hunger + VINTER.kylaHunger * tim);
    if (d.kyla >= VINTER.frysTim * tamEg(d).talighet) tamDor(s, d, 'kyla'); // det tåliga tål kylan längre (steg 10.10.29)
    else if (forst) count(s, 'tamFryser');
  }
  if (godsel > 0) {
    s.godsel = (s.godsel ?? 0) + godsel;
    const ko = komposten(s), n = Math.floor(s.godsel);
    if (ko && n >= 1) { ko.kompost = { rest: (ko.kompost?.rest ?? 0) + n, mogna: ko.kompost?.mogna ?? 0 }; s.godsel -= n; count(s, 'godselKompost', n); }
  }
}
// hö som räcker åt djuren över istiden? Lövkärvarna räknas som hö (steg 9.8.16). Annars slaktar byn på hösten (slaktOrsak i boskap.ts)
export const hoAv = (s: State) => amountOf(s, 'torrgras') + amountOf(s, 'lovkarve');
export const hoRacker = (s: State) => hoAv(s) >= betesTal(s) * VINTER.hoPerDjur; // kon äter som två får (steg 10.10.1)

// ---------- lövtäkten: de hamlade träden (steg 9.8.16) ----------
// I handlingen hamla kapas grenarna på en björk nära byn en bit upp på stammen, och trädet skjuter nya skott. Vart tredje
// dygn (VINTER.lovDygn) skärs skotten med lövet till lövkärvar, som djuren äter som hö. Byn hamlar en ny björk när höet inte
// räcker åt betesdjuren och inget hamlat träd har skott att skära. Det hamlade trädet fälls inte för ved (skog.ts) och har
// ett eget utseende (ui/terrang.ts). Står trädet inte längre (en brand, en storm) glöms det.
export interface Hamlat { i: number; t: number } // rutan och när skotten skars senast
export const hamladeOf = (s: State) => s.hamlade ?? [];
export const hamlatPa = (s: State, i: number) => hamladeOf(s).some(h => h.i === i);
const lovtid = (s: State) => !iIstiden(kalender(s).ai); // i istiden har björken inga löv
const moget = (s: State, h: Hamlat) => s.now - h.t >= VINTER.lovDygn * DAY;
const iArbete = (s: State, p: Person, i: number) => upptagen(s, p, 'hamla', i);
// trädet p ska hamla eller skära skotten på: ett hamlat träd med skott först, annars en ny björk när höet inte räcker
export function hamlaVal(s: State, p: Person): number | undefined {
  if (ageOf(p, s.now) < ALDER.vuxen || !isLight(s.now) || !lovtid(s) || !betesdjurOf(s).length) return undefined;
  for (const h of hamladeOf(s)) if (moget(s, h) && !iArbete(s, p, h.i)) return h.i;
  // en ny björk när höet och lövet som de hamlade träden ger nästa gång inte räcker åt djuren: antalet följer höbristen (steg 10.2.44)
  if (hoAv(s) + hamladeOf(s).length * VINTER.lov >= betesTal(s) * VINTER.hoPerDjur) return undefined;
  const i = nyBjork(s);
  return i !== undefined && !iArbete(s, p, i) ? i : undefined;
}
// björken som hamlas härnäst: den närmaste vuxna björken nära byn. Samma för alla under timmen (regel 4), så att inte varje vuxen
// söker igenom hela kartan i sitt val
const bjorkCache = fragMinne<{ key: string; i?: number }>();
function nyBjork(s: State): number | undefined {
  const key = `${Math.floor(s.now / HOUR)}|${hamladeOf(s).length}`, c = bjorkCache.get(s);
  if (c && c.key === key) return c.i;
  const g = groundOf(s), t = getMap(s.seed).tiles; let bast: number | undefined, bd = Infinity;
  for (let i = 0; i < g.trees.length; i++) {
    if (g.trees[i] < 1 || tradArt(g, i).id !== 'bjork' || hamlatPa(s, i) || t[i] === T.Vatten) continue;
    const st = stadium(g, i), x = i % W, y = Math.floor(i / W);
    if (st !== 'vuxet' && st !== 'gammalt') continue;
    const d = utanforByn(s, x, y);
    if (d > VINTER.hamlaR || heligRuta(s, x, y) || s.halvfallt?.[i] !== undefined) continue;
    if (d < bd) { bd = d; bast = i; }
  }
  bjorkCache.set(s, { key, i: bast });
  return bast;
}
// den som hamlar är klar (KLAR i steg.ts): första gången kapas grenarna, sedan skärs skotten till lövkärvar
export function hamlaKlar(s: State, p: Person, i?: number) {
  const g = groundOf(s);
  if (i === undefined || g.trees[i] < 1) return;
  const h = hamladeOf(s).find(q => q.i === i);
  if (!h) {
    (s.hamlade ??= []).push({ i, t: s.now }); s.byggV = (s.byggV ?? 0) + 1;
    gain(s, p, 'grenar', VINTER.hamlaGrenar);
    if (forstaGang(s, 'hamlat')) log(s, `${p.name} hamlade byns första björk. Om några år har den nya skott med löv åt djuren.`, 'world', [p.id]);
  } else {
    if (!moget(s, h)) return;
    h.t = s.now;
    gain(s, p, 'lovkarve', VINTER.lov); count(s, 'lovkarvar', VINTER.lov);
    if (forstaGang(s, 'lovtakt')) log(s, `${p.name} skar de första lövkärvarna av den hamlade björken.`, 'world', [p.id]);
  }
  ovaArbete(s, p, 'hamla', VINTER.hamlaMin); gjort(s, p, 'hamlat');
}
// varje timme (stepVinter): ett hamlat träd som inte står kvar glöms
function glomHamlade(s: State) {
  if (!s.hamlade?.length) return;
  const g = groundOf(s), kvar = s.hamlade.filter(h => g.trees[h.i] >= 1);
  if (kvar.length !== s.hamlade.length) { s.hamlade = kvar; s.byggV = (s.byggV ?? 0) + 1; }
}
