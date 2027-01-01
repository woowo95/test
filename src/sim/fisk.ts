import { balans } from './balans';
import { forstaGang, count, living, log } from './folk';
import { Lager, richness, takeFrom } from './fynd';
import { stallTing, tingNas, isStored, laggPaRutan } from './lager';
import { ingenHar, newTing, tingOf, type Ting } from './agande';
import { BYN } from './egendom';
import { laggRedskap, usesTool } from './handlingar';
import { isTool } from './saker';
import type { SakMinne } from './berattelser';
import { ageIndex } from './tid';
import { chansPer, rnd } from './slump';
import { H, Person, State, T, Task, W, inMap } from './typer';
import { gridOf } from './byggnad';
import { getMap } from './karta';
import { iByn } from './omrade';
import { kvHaller } from './kvalitet';
import { iVattnetNu, strandNu } from './sjo';
import { djurDodat } from './seder';
import { type VildArt, taVilt, viltInom, viltNara, viltVag } from './djur';
import { DJUR, type Djurart } from './redskap';
import { rymsDjuret, styckaFallt } from './styckning';

// ---------- fiskarterna (steg 7.4.3) ----------
// Varje art är en rad: hur gärna den nappar under varje årstid (Istid, Vårtid, Sommartid, Hösttid) och hur mycket den sliter på
// redskapet per fisk. Abborren nappar bäst på sommaren och genom isen, gäddan på våren och hösten. Mörten fångas i mjärden.
//
// Ur den långa kodkartan (steg 16.1.47):
// Fisken (steg 7.4): registret `FISKAR` med arterna och årstiderna, mjärden (`MJARDE`, sätts ut och vittjas) och
// fällorna (`FALLOR`, snaran och gropen).
export interface FiskDef { namn: string; sak: string; sasong: [number, number, number, number]; slit: number; ute: number; mjarde?: true; nat?: number } // nat = så här många gånger oftare i nätet än annars (steg 9.6.17)
// ute = så här många gånger så gärna nappar arten MJARDE.uteRutor rutor eller längre från land som vid stranden (steg 16.3.292); däremellan jämnt
export const FISKAR: Record<string, FiskDef> = {
  abborre: { namn: 'Abborre', sak: 'abborre', sasong: [1, 0.6, 1, 0.6], slit: 1, ute: 1 },
  gadda: { namn: 'Gädda', sak: 'gadda', sasong: [0.1, 0.6, 0.15, 0.6], slit: 2, ute: 0.5 },
  mort: { namn: 'Mört', sak: 'mort', sasong: [0.2, 1, 1, 0.8], slit: 1, ute: 0.5, mjarde: true },
  braxen: { namn: 'Braxen', sak: 'braxen', sasong: [0.05, 0.08, 0.1, 0.06], slit: 1, ute: 2, nat: 12 }, // steg 9.6.17: nästan bara i nätet
  sik: { namn: 'Sik', sak: 'sik', sasong: [0.08, 0.05, 0.04, 0.1], slit: 1, ute: 2, nat: 12 },
};
export const MJARDE = balans('mjarde', {
  viltR: 5, // så nära (rutor) fällan ett djur ska vara för att kunna gå i den (steg 16.3.514)
  snaraFangst: 0.0037, snaraSlit: 0.25, // snaran: chansen per timme för varje hare och fågel inom viltR rutor (steg 16.3.514), och hur mycket den slits per fångst (steg 7.5.10)
  gropFangst: 0.05, // fångstgropen (steg 7.5.11): chansen per timme för varje stort djur (arterna på gropens rad i FALLOR) inom viltR rutor (steg 13.4.3 och 16.3.516)
  burFangst: 0.002, // buren (steg 10.10.13): chansen per timme att en kulting går in, för varje vildsvin inom viltR rutor (steg 16.3.514)
  sattMin: 2, // minuter att sätta ut en färdig fälla på platsen (steg 16.3.195)
  sattUtR: 40, // så långt bort letar man högst efter en plats för fällan
  vagNara: 4, // djuren där en grop eller bur sätts räknas delat med 1 + avståndet dit (rutor) delat med detta: som bytet i jakten (JAKT.bytesNara), så att hen går lite längre dit fler djur går (steg 16.3.518)
  skogUt: 8, // snaror och gropar sätts minst så här många rutor från den som gjort dem, utanför byn
  fangst: 0.04, // chansen per timme att en fisk simmar in i en mjärde, gånger hur rikt vattnet är
  max: 6, // så många fiskar ryms i en mjärde
  andel: 0.1, // byn vill ha så många mjärdar att de ger så här stor del av maten den äter (steg 10.2.12)
  rikMax: 1.5, // rikare vatten än så här räknas inte
  beteNapp: 1.33, // den som har en mört med sig får så här många gånger fler napp (steg 7.4.4), och en mört går åt per fisketur
  uteRutor: 2, // så här många rutor från land nappar arterna fullt ut så som FISKAR.ute säger (steg 16.3.292)
});
// hur många rutor rutan (x, y) ligger från land, högst MJARDE.uteRutor (steg 16.3.292): land är det som inte är vatten nu,
// och bryggan räknas inte som land, så den som fiskar längst ut på bryggan eller genom isen fiskar långt ut
export function franLand(s: State, x: number, y: number) {
  const fx = Math.floor(x), fy = Math.floor(y), br = gridOf(s).brygga;
  for (let r = 0; r < MJARDE.uteRutor; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const nx = fx + dx, ny = fy + dy, i = ny * W + nx;
    if (inMap(nx, ny) && !iVattnetNu(s, i) && !br[i]) return r;
  }
  return MJARDE.uteRutor;
}
// vilken fisk det blev på platsen (x, y): med metspö, spjut, nät eller händerna efter årstiden och avståndet från land; mörten bara i mjärden
export function valjFisk(s: State, p: Person, x: number, y: number, iMjarde = false, nat = false) {
  const ai = ageIndex(s), kand = Object.keys(FISKAR).filter(k => iMjarde ? FISKAR[k].mjarde : !FISKAR[k].mjarde), ut = franLand(s, x, y) / MJARDE.uteRutor;
  const v = (k: string) => FISKAR[k].sasong[ai] * (nat ? FISKAR[k].nat ?? 1 : 1) * (1 + (FISKAR[k].ute - 1) * ut); // braxen och sik nästan bara i nätet (steg 9.6.17), och arterna nappar olika gärna långt ut (steg 16.3.292)
  let sum = 0;
  for (const k of kand) sum += v(k);
  let r = rnd(s, 'arbete', p) * sum;
  for (const k of kand) { r -= v(k); if (r <= 0) return k; }
  return kand[0];
}
// ---------- fällorna (steg 7.4.2, 7.5.10 och 7.5.11) ----------
// En fälla görs vid fångstbänken och sätts ut, och fångstgropen grävs där den ska ligga (steg 10.2.84). Den fångar medan ingen är där och vittjas av den som går förbi (arbetet vittja). Varje
// sort är en rad: var den sätts (vid vattnet eller i skogen), vad den fångar och chansen per timme gånger hur rikt det är där
// En fälla för vilda djur säger vilka arter den tar (arter, steg 16.3.514): chansen gäller varje sådant djur inom MJARDE.viltR rutor,
// vilket det blir följer vilka som är där, och djuret är borta ur sin grupp. Det ger det fällda djuret (DJUR), om raden inte säger
// något annat (ger). lager = lagret i värmekartan som ger chansen (utan arter) och platsen. En fälla för arter utan lager sätts där
// arterna går. En art till i en fälla är ett namn till på raden (steg 16.3.516). gravs: grävs där den ska ligga, med benspaden (fångstgropen, steg 10.2.84)
export interface FallaDef { namn: string; namnDen: string; plats: 'strand' | 'skog'; lager?: Lager; arter?: readonly VildArt[]; fangst: number; ger?: (s: State, p: Person, x: number, y: number) => string; slits: number; gravs?: true; }
export const FALLOR: Record<string, FallaDef> = {
  mjarde: { namn: 'Mjärde', namnDen: 'Mjärden', plats: 'strand', lager: 'fiske', fangst: MJARDE.fangst, ger: (s, p, x, y) => valjFisk(s, p, x, y, true), slits: 0 },
  snara: { namn: 'Snara', namnDen: 'Snaran', plats: 'skog', lager: 'jakt', arter: ['kanin', 'fagel'], fangst: MJARDE.snaraFangst, slits: MJARDE.snaraSlit },
  bur: { namn: 'Bur', namnDen: 'Buren', plats: 'skog', arter: ['vildsvin'], fangst: MJARDE.burFangst, ger: () => 'kulting', slits: MJARDE.snaraSlit }, // där vildsvinen går; kultingen bärs hem levande och blir byns gris (steg 10.10.13)
  grop: { namn: 'Fångstgrop', namnDen: 'Fångstgropen', plats: 'skog', arter: ['radjur', 'vildsvin'], fangst: MJARDE.gropFangst, slits: 0, gravs: true }, // där de stora djuren går (steg 13.4.3 och 16.3.516)
};
export interface Mjarde { id: number; k?: string; x: number; y: number; ag: number; fisk: Record<string, number>; n: number; c?: number; q?: number; ber?: SakMinne } // q: kvaliteten (kvalitet.ts), som delar slitaget per fångst (steg 16.2.3)
export const mjardarOf = (s: State) => (s.mjardar ??= []);
export const fallorAv = (s: State, k: string) => mjardarOf(s).filter(m => (m.k ?? 'mjarde') === k);
export const kanVittja = (s: State) => mjardarOf(s).filter(m => m.n > 0);
// en utsliten fälla fångar inget mer, men det som sitter i den är kvar tills den vittjas, och då är den borta
export const trasig = (m: Mjarde) => (m.c ?? 1) <= 1e-9;
// slitaget per fångst: fällans eget delat med hur länge en sak av dess kvalitet håller, som för alla saker (steg 16.2.3)
export const slitPer = (m: Mjarde) => FALLOR[m.k ?? 'mjarde'].slits / kvHaller(m);
// det som kan fångas i fällan nu: djuren av fällans arter kring den, och hur mycket fångstens chans per timme gångras med
function bytenNara(s: State, d: FallaDef, m: Mjarde) {
  const djur = d.arter && viltNara(s, d.arter, m.x, m.y, MJARDE.viltR);
  return { djur, rik: djur ? djur.length : Math.min(MJARDE.rikMax, richness(s, d.lager!, m.x, m.y)) };
}
// dt: sekunderna sedan sist, och fångsten är en chans per timme (steg 12.1.107)
export function stepMjardar(s: State, dt = 3600) {
  if (!s.mjardar?.length) return;
  for (const m of [...s.mjardar]) {
    const d = FALLOR[m.k ?? 'mjarde'];
    if (m.n >= MJARDE.max || trasig(m)) continue;
    const p = living(s).find(q => q.id === m.ag) ?? living(s)[0];
    if (!p) return;
    const { djur, rik } = bytenNara(s, d, m);
    if (!chansPer(s, d.fangst * rik, 3600, dt, 'arbete', p)) continue;
    // ett av djuren kring fällan: arten följer vilka som är där, och ett helt djur ger lika mycket som när det fälls (steg 16.3.514)
    const art = djur?.[Math.floor(rnd(s, 'arbete', p) * djur.length)]?.art, hel = art && (DJUR as Record<string, Djurart>)[art];
    const k = d.ger ? d.ger(s, p, m.x, m.y) : hel!.sak;
    m.fisk[k] = (m.fisk[k] ?? 0) + (d.ger ? 1 : hel!.mat); m.n++;
    if (art) taVilt(s, djur, art, m.x, m.y); else takeFrom(s, d.lager!, m.x + 0.5, m.y + 0.5, 1); // det fångade är borta ur sin grupp, eller ur lagret (steg 15.1.129)
    djurDodat(s, [p], k); // den som drar åt Värna (steg 16.3.322)
    if (forstaGang(s, 'fallaFangst_' + (m.k ?? 'mjarde'))) log(s, `Byns första ${d.namn.toLowerCase()} fångade något.`, 'world');
    if (d.slits) m.c = (m.c ?? 1) - slitPer(m);
  }
}
// timmarna tills fällan är full med den fångst platsen ger nu, som stepMjardar räknar (steg 13.8.3)
export function timTillFull(s: State, m: Mjarde) {
  const d = FALLOR[m.k ?? 'mjarde'], { rik } = bytenNara(s, d, m);
  const n = Math.min(MJARDE.max - m.n, d.slits ? Math.ceil((m.c ?? 1) / slitPer(m) - 1e-9) : Infinity); // den fångar inget mer när den är full eller utsliten
  return n <= 0 ? 0 : n / Math.max(1e-6, d.fangst * rik);
}
// sätter ut en fälla nära den som gjort den: en mjärde på stranden, en snara en bit bort där marken är fri
export function sattUt(s: State, p: Person, k: string) {
  const at = fallPlats(s, p, k);
  return at && sattVid(s, p, k, at.x, at.y);
}
// fällan läggs på rutan (x, y): fångstgropen där den grävdes (steg 10.2.84). ting = den färdiga fällan som sätts ut igen: den
// behåller sitt skick, sin kvalitet, sitt minne och sin ägare (steg 16.3.195)
export function sattVid(s: State, p: Person, k: string, x: number, y: number, ting?: Ting) {
  const m: Mjarde = { id: (s.nextBit ??= 1), k, x, y, ag: ting ? ting.agare : p.id, fisk: {}, n: 0 };
  if (ting) { m.c = ting.c; if (ting.q !== undefined) m.q = ting.q; if (ting.ber) m.ber = ting.ber; s.ting = tingOf(s).filter(t => t !== ting); }
  s.nextBit++; mjardarOf(s).push(m); count(s, 'fallaUt_' + k); return m;
}
// rutan där en fälla av sorten k sätts, från p: närmaste fria strand för mjärden, och i skogen (snaran, gropen) den ruta på
// avståndet MJARDE.skogUt eller längre där det finns mest vilt (buren och gropen: där flest av deras arters djur håller till under
// dygnet, vägt mot vägen dit, steg 16.3.514, 16.3.516 och 16.3.518)
export function fallPlats(s: State, p: { x: number; y: number }, k: string): { x: number; y: number } | undefined {
  const d = FALLOR[k], sh = strandNu(s), m0 = getMap(s.seed).tiles, skog = d.plats === 'skog';
  const satt = (x: number, y: number) => ({ x, y });
  let forsta: { x: number; y: number } | undefined;
  if (d.arter && !d.lager && !viltInom(s, d.arter, p.x, p.y, MJARDE.sattUtR + MJARDE.viltR)) return undefined; // arterna går inte inom räckhåll nu
  const vag = d.arter && !d.lager ? viltVag(s, d.arter, MJARDE.viltR) : undefined;
  let bast: { x: number; y: number } | undefined, br = 0;
  for (let r = skog ? MJARDE.skogUt : 1; r < MJARDE.sattUtR; r++) {
    const nara = 1 + r / MJARDE.vagNara;
    if (vag && vag.mest(Math.floor(p.x), Math.floor(p.y), r) / nara <= br) continue; // ingen ruta så långt bort är bättre
    // i skogen den ruta på avståndet där det finns mest vilt: på en ruta utan vilt skulle fällan aldrig fånga något
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = Math.floor(p.x) + dx, y = Math.floor(p.y) + dy, i = y * W + x;
      if (i < 0 || i >= W * H || !inMap(x, y) || (!skog && !sh[i]) || gridOf(s).at.has(i) || mjardarOf(s).some(m => m.x === x && m.y === y)) continue;
      if (!skog) return satt(x, y);
      if (m0[i] === T.Vatten || m0[i] === T.Sten || iByn(s, x, y)) continue;
      forsta ??= { x, y };
      const v = vag ? vag.at(x, y) / nara : richness(s, d.lager!, x, y);
      if (v > br) { br = v; bast = { x, y }; }
    }
    if (bast && !vag) break;
  }
  if (bast) return satt(bast.x, bast.y);
  return !vag && forsta ? satt(forsta.x, forsta.y) : undefined; // gropen grävs och buren sätts inte förrän djuren går inom räckhåll (steg 13.4.3 och 16.3.514)
}
export const sattUtMjarde = (s: State, p: Person) => sattUt(s, p, 'mjarde');
// så mycket av slaget k ger en fångst i fällan: ett helt djur är lika mycket som när det fälls (stepMjardar)
const perFangst = (d: FallaDef, k: string) => d.ger ? 1 : Object.values(DJUR as Record<string, Djurart>).find(a => a.sak === k)?.mat ?? 1;
// den som vittjar (uppgiften t) tar det som finns i fällan i sin börda och bär hem det, som jägaren det fällda djuret (steg 16.3.516):
// en fångst i taget så länge den ryms, och djuret som är för tungt att bära styckas där (styckaFallt). Det som inte ryms är
// kvar i fällan till nästa tur
export function vittja(s: State, p: Person, m: Mjarde, t: Task) {
  const d = FALLOR[m.k ?? 'mjarde'];
  m.n = 0;
  for (const k in m.fisk) {
    const per = perFangst(d, k);
    while (m.fisk[k] > 0) {
      const n = Math.min(per, m.fisk[k]);
      if (!rymsDjuret(s, p, t, k, n)) break;
      t.items = { ...(t.items ?? {}), [k]: (t.items?.[k] ?? 0) + n }; m.fisk[k] -= n;
      styckaFallt(s, p, t, k);
    }
    if (m.fisk[k] > 0) m.n += Math.ceil(m.fisk[k] / per); else delete m.fisk[k];
  }
  t.ag = Object.fromEntries(Object.entries(t.items ?? {}).map(([k, n]) => [k, { [p.id]: n }])); // fångsten är hens som vittjade (kultingen: steg 10.10.13)
  if (trasig(m) && !m.n) s.mjardar = s.mjardar?.filter(q => q !== m);
  count(s, 'mjardeVittjad');
}
// fällorna på rutorna slits loss och tas ur sina platser, och svaret är de som togs. En grävd fälla är ett hål i marken och
// kan inte slitas loss (steg 16.3.195, tornado.ts)
export function slitLossFallor(s: State, rutor: Set<number>): Mjarde[] {
  const los = (s.mjardar ?? []).filter(m => !FALLOR[m.k ?? 'mjarde'].gravs && rutor.has(m.y * W + m.x));
  if (los.length) s.mjardar = mjardarOf(s).filter(m => !los.includes(m));
  return los;
}
// en fälla som slitits loss blir sin sak igen (SAKER, ett ting) och ligger lös på rutan, med skicket, kvaliteten och ägaren den hade,
// och det som satt i den blir högar bredvid, som ingen hunnit ta. En utsliten fälla är ingen sak längre: bara det som satt i den är kvar
export function fallaTillSak(s: State, m: Mjarde) {
  if (!trasig(m)) {
    const t = newTing(s, m.k ?? 'mjarde', m.c ?? 1, living(s).some(p => p.id === m.ag) ? m.ag : BYN);
    stallTing(s, t, m.x, m.y); if (m.q !== undefined) t.q = m.q; if (m.ber) t.ber = m.ber;
  }
  for (const k in m.fisk) laggPaRutan(s, k, m.fisk[k], m.x, m.y);
}
// ---------- en färdig fälla sätts ut igen (steg 16.3.195) ----------
// Fällorna som går att bära är redskap (ting): den som sätter ut en tar den efter samma regler som andra redskap (take i agande.ts:
// sin egen, byns, sist lånad) och bär den till platsen (fallPlats). En grävd fälla är ingen sak och ligger aldrig i förrådet
const FALLOR_BAR = Object.keys(FALLOR).filter(isTool);
for (const k of FALLOR_BAR) { const den = FALLOR[k].namnDen.toLowerCase(); laggRedskap('satt_falla', k, { namn: `Sätter ut ${den}`, tar: `Tar ${den}.` }); }
// de färdiga fällorna av sorten k som ligger i förrådet
export const fallorHemma = (s: State, k: string) => tingOf(s).filter(t => t.k === k && !t.halv && ingenHar(t) && t.helig === undefined && (t.x === undefined || isStored(s, t.x, t.y!)) && tingNas(s, t)).length;
// fällorna av sorten k som är ute eller på väg ut
export const fallorUte = (s: State, k: string) => fallorAv(s, k).length + living(s).reduce((n, p) => n + (usesTool(p.task) === k ? 1 : 0), 0);
// framme på platsen: fällan i handen sätts ut där. Har någon satt en fälla på rutan under tiden tas den bästa platsen härifrån
export function sattFallaKlar(s: State, p: Person, t: { tool?: string; tx: number; ty: number }) {
  const ting = tingOf(s).find(q => q.hos === p.id && q.k === t.tool);
  if (!ting) return;
  const x = Math.floor(t.tx), y = Math.floor(t.ty), at = mjardarOf(s).some(m => m.x === x && m.y === y) ? fallPlats(s, p, ting.k) : { x, y };
  if (at) sattVid(s, p, ting.k, at.x, at.y, ting);
}
// så många fällor av varje sort byn vill ha: några för varje som fångar
// så många fällor av varje sort byn vill ha (steg 10.2.12): så att de ger andelen MJARDE.andel av den mat byn äter (matPerDygn),
// med det en fälla fångar per dygn i ett medelrikt vatten (fangst × 24, en fisk är ungefär en mat)
export const mjardarVill = (s: State) => living(s).length ? Math.ceil(matKrok.perDygn(s) * MJARDE.andel / (MJARDE.fangst * 24)) : 0;
// det byn äter per dygn (matPerDygn i ekonomi.ts sätter kroken: filen läses före ekonomi.ts)
export const matKrok = { perDygn: (s: State) => living(s).length * 1.6 };
