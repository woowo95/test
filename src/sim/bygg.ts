import { husNytt } from './byggnad';
import { kvHaller, rullaKvalitet } from './kvalitet';
import { omtankeOm } from './omtanke';
import { bojd, gen, hans, husIMening, iMening, och, stor, tal } from './ord';
import { upplev } from './uppvaxt';
import { ALDER, ageOf, byId, count, andraGor, forstaGang, livet, living, log, minnasFor } from './folk';
import { berattelse, kronikaBer, personFalt } from './berattelser';
import { bitAt, klarDirekt, vagBort, Bit, DORRAR, KLINA, DorrDef, DorrSlag, Hus, MATERIAL, bitById, dorrDef, dorrRang, bitsOf, blocked, freeNear, isWall, housesOf, husById, inneIHus, setRek, touch } from './byggnad';
import { vaderSlit } from './vader';
import { groundOf, nyttVatten } from './mark';
import { kunnighet, rivalFlit } from './ekonomi';
import { eldReserv } from './forradsmal';
import { ARSTID, iIstiden } from './tid';
import { knows, tekStorlek } from './teknik';
import { amountOf, garAttNa, changed, enPerRuta, ingetIElden, ownMove, ownsAmount, ownsId, put, use, zonesOf } from './lager';
import { freeTools, nTools, tingOf } from './agande';
import { getable, Recept, takeMaterial } from './behov';
import { BYN, Del, arFamilj, kyrkaId, sumOf } from './egendom';
import { budgetAv, budgetFor, budgetId } from './budget';
import { fellingTiles, kronaOver, stockarNas } from './skog';
import { stubbeOn } from './stubbar';
import { arBuske } from './buskar';
import { FOREST } from './vag';
import { HUS, bedTile, familjOf, flyttRumFn, fnOf, husKlar, husSovPersoner } from './byggnader';
import { GRANNAR4, HOUR_S, Person, State, Task, W, inMap } from './typer';
import { iVattnetNu } from './sjo';
import { FLOD } from './flod';
import { balans } from './balans';
import { varnaVikt } from './seder';
import { vidElden } from './eldflytt';
import { notis } from './notiser';
import { tjarFaktor } from './tjarlatt';
import { framfor, skaBort, stationAt, stationerOf } from './stationer';
import { ambete } from './styre';
import { vittnen } from './rykten';
import { ARBETE, grundvarde } from './varde';

// ---------- balanstal (regel 8) ----------
// Planeringen (var ett nytt hus står) och arbetet (i vilken ordning och hur fort det byggs och lagas). Husens storlek och
// funktion står i HUS (byggnader.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// Att bygga: planen står i byggplan.ts (träden hindrar inte, men en plats med färre träd går före: `BYGG.tradVikt`;
// aldrig så att väggarna stänger in mark som nåddes från elden, `stangerIn` i stationer.ts, v135); här fäller man träden
// på platsen, hämtar material, bygger och lagar. Stammarna från platsen huggs till ved som andra stammar. Varje hus
// minns var materialet kom ifrån: byns, eget, familjens, gåvor, stöld (`noteKom`, `komOf`, steg 1.3.3). Balanstalen (var
// ett hus står, byggordningen, lagningen) står i blocket `BYGG` överst i filen En öppning får en bättre dörr när byn kan
// göra den (`dorrRang`, steg 3.7.21).
export const BYGG = balans('bygg', {
  racker: 2, // så långt räcker man när man bygger: från andra sidan en färdig vägg (rutor)
  maxInne: 72, // största hus: så många golvrutor inne (24 sovplatser med tre rutor per person, steg 9.2.36)
  husAvst: 5.5, // ett hus står helst minst så här långt från elden (rutor till husets närmaste vägg), för röken och gnistorna
  radieBas: 9, // ett hus planeras högst så här många rutor utanför det byn omsluter (tillHoljet i omrade.ts) ...
  radiePerPerson: 0.25, // ... plus så många per invånare
  utomVikt: 1, // en plats får så många poäng (färre är bättre) för varje ruta utanför det byn omsluter, så att byn håller ihop ...
  mittVikt: 0.2, // ... och så många för varje ruta från områdets mitt (bynsMitt), bland platserna innanför ...
  byggareInt: 4, // när byn väljer byggare väger intelligensen så här många gånger mindre än hantverket
  omforsok: 12, // timmar innan byn försöker planera ett hus igen när det inte fanns någon plats
  rutorPerByggare: 3, // en plats på bygget per så många rutor som går att bygga (steg B.74); fler än platserna väger en tredjedel (arbetarna, steg 6.1.13 i val.ts)
  laga: 0.5, // väggar under det skicket lagas
  prioJord: 100, // i vilken ordning man bygger: lagning först, sedan jordgolv, väggar och sist trägolv (plus rutor till platsen)
  prioVagg: 200,
  prioTra: 300,
  lagFart: 2, // lagning går så här många gånger fortare än att bygga ...
  lagMatDiv: 2, // ... och kräver materialet delat med så mycket
  ungFart: 0.6, // en ung byggare (yngre än ALDER.byggFullt) bygger med så här stor del av takten
});

// ---------- att bygga ----------
// var p sover: en egen ruta under tak om det finns, annars ingenstans (byggnader.ts)
export function bedFor(s: State, p: Person) {
  const i = bedTile(s, p);
  if (i === undefined) return undefined;
  return { x: i % W + 0.5, y: Math.floor(i / W) + 0.5 }; // mitt på sin ruta, så att ingen ligger över den i rutan intill (steg B.21)
}

// ---------- arbete ----------
// fell = ett träd står där biten ska byggas och måste fällas först
interface Job { bit: Bit; repair: boolean; item?: string; need: number; missing: boolean; fell?: boolean; hugg?: number } // hugg = stocken som ligger inne i huset (steg 8.1.13)
// det som finns att bygga med (av p: det p kan få, behov.ts, och till ett familjehus också familjens), utom det som sparas.
// Det p får ta av sin egen familj är med i getable, och den som stjäl (getable = allt i byn) har alla med: aldrig mer än allt
// Ett bygge i en del av budgeten (steg 10.5.7) får också det delen fått
export const avail = (s: State, k: string, p?: Person, hus?: number, b?: Bit) => husTro(s, hus) !== undefined ? Math.floor(ownsId(s, kyrkaId(husTro(s, hus)!), k) + 1e-9) : (p ? Math.min(amountOf(s, k), getable(s, p, k) + famOwn(s, p, k, hus) + budgetAv(s, b, k)) : amountOf(s, k)) - eldReserv(s, k);
// trons hus (steg 10.3.19): byggs bara av det kyrkan äger
const husTro = (s: State, hus?: number) => hus === undefined ? undefined : husById(s, hus)?.tro;
const famHus = (s: State, hus?: number) => { const h = husById(s, hus); return h?.ag !== undefined ? h : undefined; };
const famOwn = (s: State, p: Person, k: string, hus?: number) => { const h = famHus(s, hus); return h ? familjOf(s, h.ag).filter(q => q !== p && !arFamilj(s, q, p)).reduce((a, q) => a + ownsAmount(s, q, k), 0) : 0; };
// p tar n av slaget k till ett hus. Till byns hus tas byns först; till ett familjehus familjens eget först (ägaren, partnern,
// barnen), sedan efter behovsstegen som till ett eget arbete. Ger vems det var. Bara hela saker tas, som när annat material hämtas
// (Uttag.hela, hamtat i hamtning.ts): ägarnas påbörjade delar ligger kvar
export function takeForHouse(s: State, p: Person, hus: number | undefined, k: string, n: number, kom: Record<string, number>, b?: Bit): Del {
  const tro = husTro(s, hus), ut = { blot: 0, hela: true };
  if (tro !== undefined) { const ag = use(s, p, k, n, true, kyrkaId(tro), ut), v = sumOf(ag); if (v > 0) kom[`kyrka:${tro}:${k}`] = (kom[`kyrka:${tro}:${k}`] ?? 0) + v; return ag; }
  // det budgetens del fått först (steg 10.5.7); det räknas som byns
  const del = budgetFor(s, b), bd = del ? Math.min(n, budgetAv(s, b, k)) : 0;
  if (bd >= 1) {
    const v = sumOf(use(s, p, k, Math.floor(bd + 1e-9), true, budgetId(del!), ut));
    if (v > 0) { kom[`byn:${BYN}:${k}`] = (kom[`byn:${BYN}:${k}`] ?? 0) + v; n -= v; }
    const rest = n > 1e-9 ? takeForHouse(s, p, hus, k, n, kom) : {};
    rest[BYN] = (rest[BYN] ?? 0) + v;
    return rest;
  }
  const h = famHus(s, hus);
  if (!h) return takeMaterial(s, p, k, n, true, kom, ut);
  const ag: Del = {};
  let rest = n;
  for (const q of familjOf(s, h.ag).sort((a, b) => (b.id === h.ag ? 1 : 0) - (a.id === h.ag ? 1 : 0) || a.id - b.id)) {
    if (rest <= 1e-9) break;
    const v = Math.min(rest, ownsAmount(s, q, k));
    if (v <= 1e-9) continue;
    if (q !== p) ownMove(s, k, v, q.id, p.id);
    use(s, p, k, v, false, p.id, ut);
    ag[q.id] = (ag[q.id] ?? 0) + v; rest -= v;
    const key = `${q === p ? 'eget' : 'familj'}:${q.id}:${k}`; kom[key] = (kom[key] ?? 0) + v;
  }
  if (rest > 1e-9) for (const [o, v] of Object.entries(takeMaterial(s, p, k, rest, false, kom, ut))) ag[+o] = (ag[+o] ?? 0) + v;
  return ag;
}
// huset står på en gammal lagerplats (steg 8.1.15): bitarna väntar tills det som låg där är utburet, men inte i det oändliga
const lagerIVagen = (s: State, b: Bit) => { const h = husById(s, b.hus); return !!h?.barUt && s.now < h.barUt && b.b < 1 && (s.stackar ?? []).some(a => a.x === b.x && a.y === b.y); };
export const treeOn = (s: State, b: Bit) => groundOf(s).trees[b.y * W + b.x] >= FOREST;
// bitarna folket är på väg till eller bygger
const bitarna = (folk: Person[]) => new Set(folk.filter(q => q.task?.act === 'bygga').map(q => q.task!.ref));
// det p kan bygga härnäst: lagning av slitna väggar först, sedan jordgolv, väggar och sist trägolv. Det andra redan bygger tas inte.
// forb: bara bitarna i Byggplanens förbättring (nivån Förbättra, steg 7.2.10), annars bara de andra. Förbättringen vägs för sig, så ett
// hus som byggs eller ett träd på en annan tomt gömmer den inte (steg 16.3.595)
export function buildJob(s: State, p: Person, forb = false): Job | undefined {
  if (ageOf(p, s.now) < ALDER.bygger) return;
  const others = living(s).filter(q => q !== p);
  const taken = bitarna(others);
  // först fälls träden där huset ska stå, även inne i huset, av den som har en ledig yxa
  if (freeTools(s, p, 'yxa') > 0) {
    const felling = fellingTiles(s, p);
    let fb: Bit | undefined, fs = Infinity;
    if (varnaVikt(s, p, 'falla') > 0) for (const b of bitsOf(s)) { // (den som aldrig fäller bygger på det som är fritt, steg 16.3.323)
      if ((b.b >= 1 && b.k !== 'oppning') || forb && !b.forb || !treeOn(s, b) || felling.has(b.y * W + b.x) || s.flod && iVattnetNu(s, b.y * W + b.x)) continue;
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < fs) { fs = d; fb = b; }
    }
    if (fb) return { bit: fb, repair: false, need: 0, missing: false, fell: true };
    // sedan huggs de fällda träden inne i huset (steg 8.1.13), av den som har en ledig yxa: veden och virket bärs ut
    const hugger = new Set(others.filter(q => q.task?.act === 'hugga').map(q => q.task!.ref));
    for (const k of stockarNas(s)) {
      const b = bitAt(s, Math.floor(k.x), Math.floor(k.y)), h = b && husById(s, b.hus);
      if (b && h && !h.klar && (!forb || b.forb) && !hugger.has(k.id)) return { bit: b, repair: false, need: 0, missing: false, hugg: k.id };
    }
  }
  const fram = new Set(stationerOf(s).filter(skaBort).flatMap(framfor).map(q => q.y * W + q.x)); // där man står för att tömma en station som ska bort (steg 16.3.450)
  let best: Job | undefined, bs = Infinity;
  const omMinne = new Map<number | undefined, number>();
  for (const b of bitsOf(s)) {
    if (!!b.forb !== forb) continue; // en förbättring väntar till nivån Förbättra (steg 7.2.10), och där tas bara den
    if (b.hus !== undefined && husById(s, b.hus)?.flyttas !== undefined) continue; // huset byggs upp på en ny plats (steg 9.4.6): det gamla lagas inte
    if (lagerIVagen(s, b)) continue; // sakerna i den gamla lagerplatsen bärs ut först (steg 8.1.15)
    if (s.flod && iVattnetNu(s, b.y * W + b.x)) continue; // där vattnet står byggs och lagas inget förrän det sjunkit undan (flod.ts)
    if (taken.has(b.id) || b.k === 'oppning' || !bitFri(s, b)) continue;
    { const st = stationAt(s, b.x, b.y); if (st && skaBort(st) || b.b < 1 && fram.has(b.y * W + b.x)) continue; } // en station som ska bäras undan står kvar på rutan (steg 16.1.159), och rutan framför den är fri tills den är borta
    const M = MATERIAL[b.m], repair = b.b >= 1, kli = klinas(b), item = bitItem(b);
    if (repair && b.c >= BYGG.laga && !kli) continue;
    if (M.tek && !knows(p, M.tek)) continue;
    if (kli && !knows(p, M.klina!)) continue; // klinan läggs av den som kan tekniken (steg 16.3.11)
    const need = needOf(b), tro = husTro(s, b.hus);
    // trons hus (steg 10.3.19): bara de troende bygger, och en bit vars material kyrkan inte äger väntar (det hämtas inte)
    if (tro !== undefined && (p.tro !== tro || need > 0 && avail(s, item!, p, b.hus, b) < need)) continue;
    // omtanken (steg 10.5.2): man bygger hellre på det egna och en väns hus än på en oväns; byns hus efter omtanken om byn
    const vems = tro !== undefined ? kyrkaId(tro) : b.hus !== undefined ? husById(s, b.hus)?.ag : undefined;
    let om = omMinne.get(vems); if (om === undefined) omMinne.set(vems, om = omtankeOm(s, p, vems)); // en gång per ägare
    if (om <= 0) continue;
    const sc = ((repair ? 0 : b.k === 'golv' ? (M.item ? BYGG.prioTra : BYGG.prioJord) : BYGG.prioVagg) + Math.hypot(b.x - p.x, b.y - p.y)) / om;
    if (sc < bs && byggStalle(s, b)) { bs = sc; best = { bit: b, repair, item, need, missing: need > 0 && avail(s, item!, p, b.hus, b) < need }; } // en bit ingen når nu väljs inte: annars väljs den om och om igen
  }
  return best;
}
// materialet en lagning kräver: en del av det nya, i hela saker och minst en (steg 3.6.13: inga resurser i decimaler)
export const lagKostnad = (M: { n: number }) => M.n > 0 ? Math.max(1, Math.floor(M.n / BYGG.lagMatDiv)) : 0;
// är platsen fri att bygga på (steg 13.10.28): inget träd, ingen buske (den röjs först, steg 16.3.202), ingen stubbe, ingen eld (den flyttas, eldflytt.ts) och för en vägg
// ingen stock (steg 8.1.13)
export const bitFri = (s: State, b: Bit) => b.b >= 1 || !(treeOn(s, b) || arBuske(groundOf(s), b.y * W + b.x) || stubbeOn(s, b.x, b.y) || vidElden(s, b.x, b.y) || (b.k === 'vagg' && (s.stockar ?? []).some(k => Math.floor(k.x) === b.x && Math.floor(k.y) === b.y)));
// material som fattas på bygget eller lagningen
export function needOf(b: Bit) {
  const M = MATERIAL[b.m];
  if (klinas(b)) return Math.max(0, KLINA.lera - (b.klm ?? 0));
  if (fotas(b)) return Math.max(0, M.fot!.n - (b.fm ?? 0));
  if (!M.item) return 0;
  return Math.max(0, b.b >= 1 ? lagKostnad(M) - (b.lm ?? 0) : M.n - b.mat);
}
export const lacks = (b: Bit) => needOf(b) > 1e-9;
// var man står när man bygger: på golvet, eller bredvid väggen (helst inne i huset). Bara där det går att gå (garAttNa i lager.ts): är rutorna
// intill stängda av färdiga väggar räcker man över dem, från den närmaste rutan inom BYGG.racker. undefined: ingen når dit
export function byggStalle(s: State, b: Bit) {
  const pa = b.k !== 'vagg' && !(MATERIAL[b.m].brygga && b.b < 1);
  if (pa && garAttNa(s, b.x, b.y)) return { x: b.x + 0.5, y: b.y + 0.5 };
  const hus = husById(s, b.hus), duger = (o: { x: number; y: number }) => inMap(o.x, o.y) && !blocked(s, o.x, o.y) && garAttNa(s, o.x, o.y);
  const intill = GRANNAR4.map(([dx, dy]) => ({ x: b.x + dx, y: b.y + dy })).filter(duger).sort((a, c) => inHus(hus, c) - inHus(hus, a))[0];
  if (intill) return { x: intill.x + 0.5, y: intill.y + 0.5 };
  let o: { x: number; y: number } | undefined, d = BYGG.racker + 1e-9;
  const r = Math.floor(BYGG.racker); for (let y = b.y - r; y <= b.y + r; y++) for (let x = b.x - r; x <= b.x + r; x++) { const l = Math.hypot(x - b.x, y - b.y); if (l > 0 && l < d && duger({ x, y })) { d = l; o = { x, y }; } }
  return o && { x: o.x + 0.5, y: o.y + 0.5 };
}
export function siteOf(s: State, b: Bit) {
  const at = byggStalle(s, b);
  if (at) return at;
  const o = freeNear(s, b.x, b.y, true); // aldrig på väggen själv: då står man i den när den är klar
  return { x: o.x + 0.5, y: o.y + 0.5 };
}
const inHus = (h: Hus | undefined, o: { x: number; y: number }) => h && inneIHus(h, o.x, o.y) ? 1 : 0;
// lägg material på bygget
export function deliver(b: Bit, n: number, repair: boolean) { if (klinas(b)) b.klm = (b.klm ?? 0) + n; else if (fotas(b)) b.fm = (b.fm ?? 0) + n; else if (repair) b.lm = (b.lm ?? 0) + n; else b.mat += n; }
// den klinade väggen (steg 16.3.11): en färdig och hel vägg vars material klinas och vars klina är planerad (kl = 0) eller sliten
export const klinas = (b: Bit) => b.b >= 1 && b.c >= BYGG.laga && !!MATERIAL[b.m].klina && b.kl !== undefined && b.kl < BYGG.laga;
// stenfoten (steg 16.3.16): en obyggd vägg vars material har en fot som inte är lagd än
export const fotas = (b: Bit) => b.b < 1 && !!MATERIAL[b.m]?.fot && (b.fot ?? 0) < 1;
// en förbättring som inte är klar (steg 7.2.10): biten är inte byggd, eller klinan på den färdiga väggen inte lagd. En öppning är klar
// direkt (klarDirekt) och ingen bygger på den, så märket forb blir kvar på den utan att något väntar
export const forbKvar = (b: Bit) => !!b.forb && (b.b < 1 || (b.kl ?? 1) < 1);
// förbättringen som väntar är bara en plan så länge ingen lagt något i den eller är på väg att bygga den (steg 16.3.595): den hindrar
// inget, utan vägs om mot det andra som går att göra (bynsVal i byggplan.ts), och går att släppa när varje ruta kan bli som den var.
// En utbyggnad hör ihop med husets form och byggs klar
export function baraPlan(s: State, kvar: Bit[]) {
  const byggs = bitarna(living(s));
  return kvar.every(b => {
    const h = husById(s, b.hus), orord = !b.mat && !b.b && !b.fot && !b.fm, klina = b.b >= 1 && b.kl === 0 && !b.klp && !b.klm;
    return (orord && (b.fore || MATERIAL[b.m].vag) || klina) && !h?.ut && !byggs.has(b.id);
  });
}
// en planerad förbättring släpps: rutan blir som den var, rummet bakom en inre vägg får ingen ny funktion, och en ny väg eller brygga
// försvinner (steg 16.3.595)
export function slappForb(s: State, kvar: Bit[]) {
  for (const b of [...kvar, ...bitsOf(s).filter(q => q.fore && q.b >= 1 && kvar.some(b => b.hus === q.hus && b.fore))]) { // och öppningen i den nya väggen, som är klar direkt
    if (b.fore) { const f = b.fore; for (const k of BYTS) (b as unknown as Record<string, unknown>)[k] = f[k]; b.forb = b.fore = undefined; const h = husById(s, b.hus); if (h?.klar !== undefined) h.rumNy = undefined; }
    else if (b.b >= 1) b.kl = b.forb = undefined; // klinan som inte börjats
    else s.byggen = bitsOf(s).filter(q => q !== b); // en väg eller brygga som aldrig byggts: inget står på den (vagBort)
  }
  if (kvar.length) { touch(s); count(s, 'forbSlappt'); }
}
// svaret på f som byn vore utan planen kvar (steg 16.3.595): planen vägs om på samma sätt som när den gjordes. Inget ändras
export function utanPlan<T>(s: State, kvar: Bit[], f: () => T): T {
  const alla = [...bitsOf(s)], som = alla.map(b => ({ ...b })), rum = housesOf(s).map(h => h.rumNy), n = s.stat?.forbSlappt;
  slappForb(s, kvar);
  try { return f(); } finally {
    alla.forEach((b, i) => { for (const k of Object.keys(b)) if (!(k in som[i]!)) delete (b as unknown as Record<string, unknown>)[k]; Object.assign(b, som[i]); });
    s.byggen = alla; housesOf(s).forEach((h, i) => { if (rum[i]) h.rumNy = rum[i]; });
    if (s.stat) { if (n === undefined) delete s.stat.forbSlappt; else s.stat.forbSlappt = n; }
    touch(s);
  }
}
// det som byts när biten byter material (bytMaterial i byggplan.ts), och som den får tillbaka när bytet släpps
export const BYTS = ['m', 'k', 'b', 'mat', 'c', 'kl', 'klp', 'klm', 'q', 'fot', 'fm', 'mal', 'pryd'] as const;
// biten är byggd utan arbete (den väckta byns hus, byggFardigt i vackt.ts, och provens): allt material ligger i den och foten är
// lagd. Med andel under 1 återstår resten av arbetet på väggen eller golvet, så att en bybo gör det sista som vanligt (workOn)
export function bitFardig(b: Bit, andel = 1) {
  const M = MATERIAL[b.m];
  b.mat = M?.n ?? 0; b.b = andel;
  if (M?.fot) { b.fot = 1; b.fm = undefined; }
}
// det som bärs till biten: leran till klinan, stenen till foten, annars väggens eller golvets material
export const bitItem = (b: Bit) => klinas(b) ? 'lera' : fotas(b) ? MATERIAL[b.m].fot!.item : MATERIAL[b.m].item;
// allt biten saknar innan den är klar, per material: för en vägg vars fot inte är lagd än både foten och väggen på den
export function bitSaknar(b: Bit): [string, number][] {
  const M = MATERIAL[b.m], k = bitItem(b), ut: [string, number][] = k ? [[k, needOf(b)]] : [];
  if (fotas(b) && M.item) ut.push([M.item, Math.max(0, M.n - b.mat)]);
  return ut;
}
// det som är kvar att lägga på biten, i arbetstimmar (steg 16.3.650): materialet den saknar och arbetet, som Byggplanens ritningKostnad
export function bitKostnad(b: Bit) {
  const M = MATERIAL[b.m], tim = klinas(b) ? KLINA.min / 60 * (1 - (b.klp ?? 0)) : M.tim * (1 - b.b) + (fotas(b) ? M.fot!.min / 60 : 0);
  return bitSaknar(b).reduce((a, [k, n]) => a + n * grundvarde(k), tim * ARBETE);
}
// det bitarna väntar på av ett material (förrådsmålet för leran, steg 16.3.11, och stenen till fötterna, steg 16.3.404): det som fattas i varje obyggd bit av det materialet,
// och för lera det som fattas i varje vägg som klinas
export function byggVantar(s: State, k: string) {
  let n = 0;
  for (const b of bitsOf(s)) {
    if (klinas(b)) { if (k === 'lera') n += Math.max(0, KLINA.lera - (b.klm ?? 0)); continue; }
    const M = MATERIAL[b.m];
    if (fotas(b)) { if (M.fot!.item === k) n += Math.max(0, M.fot!.n - (b.fm ?? 0)); continue; }
    if (b.b < 1 && M.item === k) n += Math.max(0, M.n - b.mat);
  }
  return n;
}
// ---------- var materialet kom ifrån ----------
// Varje hus minns var materialet till det kom ifrån, så att det kan visas när man trycker på huset. Nycklarna är
// `hur:vem:slag`: byn (byns förråd), eget (byggarens), familj (familjens, som man får ta), gava (skänkt av vem),
// stold (taget utan lov av vem). Ändrar inget i spelet
export const KOM = ['byn', 'eget', 'familj', 'gava', 'stold', 'kyrka'] as const;
export function noteKom(s: State, husId: number | undefined, kom: Record<string, number>) {
  const h = husById(s, husId);
  if (!h) return;
  const m = (h.kom ??= {});
  for (const key in kom) m[key] = (m[key] ?? 0) + kom[key];
}
export function komOf(h: Hus) {
  return Object.entries(h.kom ?? {}).map(([key, n]) => { const [hur, vem, k] = key.split(':'); return { hur: hur as typeof KOM[number], vem: +vem, k, n }; });
}
// en stunds arbete på en ruta. Ger true när rutan är klar
// har = materialet som byggaren håller i händerna (steg 3.6.5): det läggs i bygget först när biten är klar
export function workOn(s: State, p: Person, b: Bit, dtSec: number, har = 0) {
  const M = MATERIAL[b.m], repair = b.b >= 1, fart = kunnighet(p.skill.hantverk) * rivalFlit(p, 'bygga') * (ageOf(p, s.now) < ALDER.byggFullt ? BYGG.ungFart : 1);
  const rate = dtSec / HOUR_S / (M.tim || 0.01) * fart;
  if (klinas(b)) { // leran läggs på insidan av väggen (steg 16.3.11)
    if ((b.klm ?? 0) + har < KLINA.lera - 1e-9) return false;
    b.klp = (b.klp ?? 0) + dtSec / HOUR_S / (KLINA.min / 60) * fart;
    if (b.klp < 1) return false;
    deliver(b, har, true);
    b.kl = 1; b.klp = b.klm = b.forb = undefined; count(s, 'klinat'); touch(s);
    return true;
  }
  if (repair) {
    if (M.item && (b.lm ?? 0) + har < lagKostnad(M) - 1e-9) return false;
    b.lp = (b.lp ?? 0) + rate * BYGG.lagFart;
    if (b.lp < 1) return false;
    deliver(b, har, true);
    b.c = 1; b.lp = b.lm = undefined; b.ny = s.now; // den lagade väggen är ljusare tills den åldrats (steg 16.3.22)
    if (forstaGang(s, 'lagat')) log(s, `${p.name} lagade ${b.k === 'golv' ? 'ett slitet golv' : 'en sliten vägg'} för första gången.`, 'world', [p.id]);
    return true;
  }
  if (fotas(b)) { // stenfoten läggs innan timret (steg 16.3.16)
    if ((b.fm ?? 0) + har < M.fot!.n - 1e-9) return false;
    b.fot = (b.fot ?? 0) + dtSec / HOUR_S / (M.fot!.min / 60) * fart;
    if (b.fot < 1) return false;
    b.fot = 1; b.fm = undefined; count(s, 'stenfot'); touch(s);
    return true;
  }
  if (M.item && b.mat + har < M.n - 1e-9) return false;
  b.b = Math.min(1, b.b + rate);
  if (b.b < 1) return false;
  deliver(b, har, false);
  const fore = b.fore, hos = husById(s, b.hus), gml = fore?.m && MATERIAL[fore.m]?.item;
  if (hos && gml && fore.mat && b.k === 'golv') tillbaka(s, hos, { [gml]: fore.mat }); // hälften av det gamla golvet kommer tillbaka när det nya läggs, som när något rivs
  b.c = 1; b.forb = b.fore = undefined; b.ny = s.now; count(s, 'byggt_' + b.m); touch(s);
  if (fore && hos && !bitsOf(s).some(q => q.hus === hos.id && forbKvar(q))) for (const q of bitsOf(s)) if (q.hus === hos.id) q.fore = undefined; // hela förbättringen är klar: öppningen i den går inte tillbaka
  if (b.k === 'golv' && M.item && !M.vag) { b.q = rullaKvalitet(s, p, 0); count(s, 'golvKv_' + b.q); } // golvets kvalitet av byggarens skicklighet (steg 16.3.15)
  if (M.brygga) { s.bryggV = (s.bryggV ?? 0) + 1; nyttVatten(s); }
  if (b.m === 'jord') stigAv(s, b.x, b.y); // jordgolvet är en stig inne (steg 7.3.2): gräset är borta och marken är bar
  if (b.k === 'vagg') clearTile(s, b);
  const h = husById(s, b.hus);
  if (h && !h.klar && h.varKlar === undefined && !h.byggare?.includes(p.id)) (h.byggare ??= []).push(p.id); // de som byggde (steg 4.5.4.9)
  if (h?.ut && bitsOf(s).every(q => q.hus !== h.id || q.b >= 1)) slutUt(s, h, p);
  // huset är färdigt först när alla dess bitar är byggda: väggarna, öppningen och golvet (inte bara väggarna). Första gången
  // loggas det och skrivs i krönikan, och husKlar körs; efter en rasad vägg (varKlar) blir det bara klart igen
  if (h) { husKlart(s, h, p); rumNyKlar(s, h); }
  return true;
}
// ett fällt träd ligger inne i huset (steg 8.1.13); i en by utan yxa kan ingen hugga det, och då står huset ändå
const stockInne = (s: State, h: Hus) => nTools(s, 'yxa') > 0 && (s.stockar ?? []).some(k => bitAt(s, Math.floor(k.x), Math.floor(k.y))?.hus === h.id);
// en gång i timmen: det som ändå hamnat på en färdig vägg läggs bredvid (en lagerplats kan ha flyttat, steg 8.1.15)
export function vaggRensa(s: State) {
  // en lagerplats i ett hus som rivits finns inte längre: det som låg där bärs in som annat utanför lagret (annars kunde ett nytt hus
  // byggas över den, och sakerna låg kvar i väggen)
  if (zonesOf(s).some(z => z.hus !== undefined && !husById(s, z.hus))) { s.lagren = zonesOf(s).filter(z => z.hus === undefined || husById(s, z.hus)); changed(s); }
  for (const a of s.stackar ?? []) { if (isWall(s, a.x + 0.5, a.y + 0.5)) { const f = freeNear(s, a.x, a.y, true); a.x = Math.floor(f.x); a.y = Math.floor(f.y); changed(s); } }
  for (const t of tingOf(s)) { if (t.x === undefined || t.y === undefined || t.hos !== undefined || t.lass !== undefined) continue; if (isWall(s, t.x + 0.5, t.y + 0.5)) { const f = freeNear(s, t.x, t.y, true); t.x = Math.floor(f.x); t.y = Math.floor(f.y); t.vid = undefined; } }
  enPerRuta(s); ingetIElden(s); // inte heller i en eld bredvid väggen (steg B.54)
}
// huset är färdigt: alla bitar byggda och inga fällda träd kvar inne i det. Prövas när en bit blir klar och när en stock huggits slut
// en gång i timmen (stepByggnader): ett hus som väntade på att ett träd över det skulle fällas blir klart när det är borta
export function husKlaraTimme(s: State) { const p = living(s)[0]; if (p) for (const h of housesOf(s)) { if (!h.klar) husKlart(s, h, p, true); rumNyKlar(s, h); } } // ingen satte sista biten: huset blev klart när trädet över det fälldes (steg 15.1.118)
// rummen som bygget gav en funktion (köket, steg 16.3.5) får den när huset är klart, alla bitar är byggda och ingen utbyggnad pågår
export function rumNyKlar(s: State, h: Hus) {
  if (!h.rumNy || !h.klar || h.ut || bitsOf(s).some(q => q.hus === h.id && q.b < 1)) return;
  h.rumFn = { ...h.rumFn, ...h.rumNy }; h.rumNy = undefined; touch(s);
}
export function husKlart(s: State, h: Hus, p: Person, utanByggare = false) {
  if (!h.klar && bitsOf(s).every(q => q.hus !== h.id || q.b >= 1) && !stockInne(s, h) && !kronaOver(s, h).length) { // ett träd vars krona når över huset fälls först (steg 9.2.49)
    h.klar = s.now;
    if (h.flyttFran !== undefined) flyttKlar(s, h);
    if (h.varKlar !== undefined) return;
    ambete(s, 'byggmastare', 'husKlart', vittnen(s, p), undefined, husFalt(h.namn).hus); // byggmästarens ämbete (steg 15.4.9)
    if (!utanByggare) livet(s, p, 'hus'); // satte sista biten (steg 3.9.8)
    rumNyKlar(s, h); // köket är ett kök när huset är klart (steg 16.3.5), och sovplatserna räknas i rummen där man sover (steg 16.3.6)
    const sova = husSovPersoner(s, h);
    const hf = husFalt(h.namn);
    if (fnOf(h).sover) log(s, `${stor(hf.hus)} är ${hf.klart}. Nu kan ${tal(sova)} sova under tak.`, 'world', [p.id]); // golvrutorna räknas om till personer (steg 12.1.119)
    notis(s, 'hus', berattelse(s, 'n_hus', h.id, { namn: p.name, ...hf, utan: utanByggare, sova: fnOf(h).sover ? tal(sova) : undefined }), [p.id], { x: Math.floor(p.x), y: Math.floor(p.y) }); // notisens mall (steg 15.2.13)
    if (h.tro !== undefined && h.fn !== 'naringshus') kronikaBer(s, 'k_tro', h.id, { huset: true, ...hf }); // trons hus (steg 12.1.135)
    else { const hf = husFalt(h.namn), med = (h.byggare ?? []).filter(id => id !== p.id).map(id => byId(s, id)?.name).filter((x): x is string => !!x); kronikaBer(s, 'k_husKlar', h.id, { ...personFalt(p), ...hf, sova: fnOf(h).sover ? tal(sova) : undefined, byggare: med.length ? och(med) : undefined, forsta: (s.hus ?? []).filter(q => q.klar !== undefined && q.fn !== 'naringshus').length === 1, hus2: hf.hus.replace(new RegExp(`^${gen(p.name)} `), `${hans(p)} `), hus3: hf.hus.replace(new RegExp(`^${gen(p.name)} `), `${hf.sin} `) }); } husKlar(s, h); // hus3: när ägaren är subjektet ("gjorde klart sitt hus")
    if ((h.byggare?.length ?? 0) > 1) for (const q of living(s)) if (h.byggare!.includes(q.id)) upplev(s, q, 'byggdeHus', husFalt(h.namn).hus); // de byggde tillsammans (steg 4.5.4.9)
    h.byggare = undefined;
  }
}
// materialet i bitarna (det som burits dit), per sak: virke och plankor (timret är virke sedan steg 10.2.70, golvet plankor sedan 10.2.90)
export const tramat = (bs: Bit[]) => { const r: Record<string, number> = {}; for (const b of bs) { const k = MATERIAL[b.m].item; if (k === 'virke' || k === 'plankor') r[k] = (r[k] ?? 0) + b.mat; } return r; };
// HUS.rivTillbaka av träet i bitarna går till ägaren (eller byn), hela saker. Ger hur många saker det blev
export function tillbaka(s: State, h: Hus, mat: Record<string, number>) {
  let n = 0;
  for (const [k, v] of Object.entries(mat)) { const m = Math.floor(v * HUS.rivTillbaka + 1e-9); if (m > 0) { put(s, k, m, h.ag !== undefined ? { [h.ag]: m } : undefined); n += m; } }
  return n;
}
// ett hus rivs: bitarna och huset försvinner, och HUS.rivTillbaka av träet går till ägaren (eller byn). Ger hur mycket trä det blev
export function rivHus(s: State, h: Hus, tillByn = false) {
  const mat = tramat(bitsOf(s).filter(b => b.hus === h.id)); // virket och veden i väggarna (timret är virke, steg 10.2.70)
  s.byggen = bitsOf(s).filter(b => b.hus !== h.id); s.hus = housesOf(s).filter(q => q !== h);
  const ved = tillbaka(s, tillByn ? { ...h, ag: undefined } : h, mat); // till ägaren, eller till byn
  touch(s); changed(s); count(s, 'rivet');
  return ved;
}
// det skadade huset har byggts upp på den nya platsen (steg 9.4.6): det nya får det gamlas funktion och rummens funktioner, och
// det gamla rivs
function flyttKlar(s: State, h: Hus) {
  const g = husById(s, h.flyttFran);
  h.flyttFran = undefined;
  if (!g) return;
  h.fn = g.fn; h.ag = g.ag; h.tro = g.tro;
  // rummens funktioner flyttas med: nyckeln är rummets ruta, flyttad lika långt som huset (steg 16.3.7)
  const d = (h.y - g.y) * W + (h.x - g.x);
  if (g.rumFn) h.rumFn = Object.fromEntries(Object.entries(g.rumFn).map(([k, v]) => [String(+k + d), v]));
  touch(s);
  const ved = rivHus(s, g);
  count(s, 'husFlyttat');
  log(s, `${stor(iMening(h.namn))} står ${bojd('klar', h.namn)} närmare byns mitt, och ${husIMening(g.namn)} som skadades revs.${ved ? ` ${ved} trä kom tillbaka.` : ''}`, 'world');
}
// material som inte längre finns i huset (en vägg som rasat eller rivits) räknas inte till det
function glomKom(h: Hus, k: string, n: number) {
  for (const q of Object.keys(h.kom ?? {})) {
    if (n <= 1e-9) return;
    if (!q.endsWith(':' + k)) continue;
    const d = Math.min(n, h.kom![q]);
    h.kom![q] -= d; n -= d;
    if (h.kom![q] <= 1e-9) delete h.kom![q];
  }
}
// marken blir bar jord, som en upptrampad stig (jordgolvet, steg 7.3.2)
function stigAv(s: State, x: number, y: number) {
  groundOf(s).cover[y * W + x] = 0;
}
// utbyggnaden (steg 7.2.5): när den nya delen är byggd öppnas den gamla väggen, ruta för ruta med samma arbete: den blir golv.
// Väggens material kommer tillbaka till den som äger huset (HUS.rivTillbaka). När de också är klara är huset ett större hus.
function slutUt(s: State, h: Hus, p: Person) {
  const ut = h.ut!;
  if (ut.oppnas.length) {
    const gamla: Bit[] = [];
    for (const [x, y, m] of ut.oppnas) {
      const b = bitsOf(s).find(q => q.hus === h.id && q.x === x && q.y === y);
      if (!b) continue;
      gamla.push({ ...b });
      const M = MATERIAL[m];
      b.m = m; b.k = M.k; b.b = klarDirekt(m) ? 1 : 0; b.mat = 0; b.c = 1; b.dorr = undefined; b.lp = b.lm = b.kl = b.klp = b.klm = b.fot = b.fm = b.mal = b.pryd = undefined; // en öppning är klar direkt, som i bytMaterial (steg 16.3.8)
    }
    const bygga = ut.oppnas.some(([, , m]) => !klarDirekt(m));
    ut.oppnas = [];
    touch(s); flyttRumFn(s, h); // rummet som blev större behåller sin funktion (steg 16.3.5)
    // väggen finns inte längre: det materialet räknas inte till huset
    const mat = tramat(gamla);
    for (const [k, v] of Object.entries(mat)) glomKom(h, k, v);
    tillbaka(s, h, mat);
    touch(s); changed(s);
    if (bygga) return; // annars (en flygel med bara en öppning) är utbyggnaden klar direkt
  }
  setRek(h, ut.rek); h.ut = undefined; h.om = s.now; // husets rektanglar efter utbyggnaden (steg 16.3.4); byggt om nyss (steg 16.3.82)
  touch(s); flyttRumFn(s, h);
  if (fnOf(h).lager) for (const z of zonesOf(s)) if (z.hus === h.id) { const r = h.rek[0]; z.x = r.x + 1; z.y = r.y + 1; z.w = r.w - 2; z.h = r.h - 2; changed(s); } // förrådshusets lagerplats är dess enda rektangel
  if (fnOf(h).lager) enPerRuta(s); // det som låg på marken där huset växte blir en sak per ruta i lagret
  count(s, 'utbyggt'); touch(s); husNytt(s, h, 'ut', 'Nyss utbyggt.');
  log(s, `${stor(iMening(h.namn))} är ${bojd('utbyggd', h.namn)}.`, 'world', [p.id]);
}
// en vägg som just blivit klar: den som står där kliver åt sidan, och det som ligger där (stackar och redskap) flyttas
function clearTile(s: State, b: Bit) {
  const free = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => ({ x: b.x + dx, y: b.y + dy })).find(o => inMap(o.x, o.y) && !blocked(s, o.x, o.y)) ?? freeNear(s, b.x, b.y, true);
  for (const p of living(s)) if (Math.floor(p.x) === b.x && Math.floor(p.y) === b.y) { p.x = free.x + 0.5; p.y = free.y + 0.5; if (p.task) p.task.pk = undefined; }
  // den som var på väg dit, eller arbetar där med något annat, ställer sig bredvid i stället
  for (const p of living(s)) if (p.task && Math.floor(p.task.tx) === b.x && Math.floor(p.task.ty) === b.y) { p.task.tx = free.x + 0.5; p.task.ty = free.y + 0.5; p.task.pk = undefined; }
  // den som bär hem en börda och ska fortsätta där fortsätter bredvid
  for (const p of living(s)) { const r = p.task?.res; if (r && Math.floor(r.x) === b.x && Math.floor(r.y) === b.y) { r.x = free.x + 0.5; r.y = free.y + 0.5; } }
  // den som hämtar material och ska bygga härifrån får en ny byggplats bredvid sin bit (siteOf drar inga slumptal)
  for (const p of living(s)) { const st = p.task?.site; if (st && Math.floor(st.x) === b.x && Math.floor(st.y) === b.y) { const tb = bitById(s, p.task!.ref); p.task!.site = tb ? siteOf(s, tb) : { x: free.x + 0.5, y: free.y + 0.5 }; } }
  for (const a of s.stackar ?? []) if (a.x === b.x && a.y === b.y) { a.x = free.x; a.y = free.y; }
  // ett redskap som ligger på rutan (inte i handen eller en börda) läggs bredvid
  for (const t of tingOf(s)) if (t.x === b.x && t.y === b.y && t.hos === undefined && t.lass === undefined) { t.x = free.x; t.y = free.y; }
  enPerRuta(s); ingetIElden(s); // det som flyttats kan ha hamnat på en ruta där något redan låg, eller i en eld (steg B.54)
  changed(s); // summorna i förrådet räknas om (lager.ts)
}

// ---------- slitage ----------
// en gång i timmen: väggar och golv slits, mest i istiden. En helt sliten vägg rasar och måste byggas om;
// ett utslitet golv blir jordgolv
export function wearBuild(s: State, hours: number, ai: number) {
  for (const b of bitsOf(s)) {
    const M = MATERIAL[b.m];
    if (b.b >= 1 && b.kl) b.kl = Math.max(0, b.kl - KLINA.slit * hours); // klinan sitter inne och slits utan väder (steg 16.3.11)
    if (b.b < 1 || !M.slit) continue;
    b.c -= M.slit * hours / (b.k === 'golv' ? kvHaller(b) : 1) * tjarFaktor(s, b.tj) * (iIstiden(ai) ? ARSTID.slitIstid : 1) * (b.k === 'vagg' ? vaderSlit(s) * (s.flod && iVattnetNu(s, b.y * W + b.x) ? FLOD.vaggSlit : 1) : 1); // väggarna slits mer i regnet och snön (steg 2.11.2) och i en översvämnings vatten (steg 3.8.7, flod.ts)
    if (b.c > 0) continue;
    if (b.k === 'vagg') {
      const h = rasar(s, b);
      log(s, `En vägg i ${h ? husFalt(h.namn).hus : 'ett hus'} var så sliten att den rasade.`, 'world');
    } else if (M.vag) vagBort(s, b);
    else { b.m = 'jord'; b.c = 1; b.q = undefined; }
    touch(s);
  }
}
// väggens material när den byggs upp igen: Byggplanen sätter det (vaggFor i byggplan.ts, steg 10.10.7)
export const VAGGVAL: { f: (s: State, h?: Hus) => string | undefined } = { f: () => undefined };
// väggen b rasar (sliten, eller riven av tornadon i tornado.ts) och måste byggas om; huset är inte klart längre. Ger huset
export function rasar(s: State, b: Bit) {
  const h = husById(s, b.hus);
  if (h && MATERIAL[b.m].item) glomKom(h, MATERIAL[b.m].item!, b.mat);
  if (b.k === 'vagg') b.m = VAGGVAL.f(s, h) ?? b.m; // väggen byggs upp i det material byn valt (steg 10.10.7)
  if (!MATERIAL[b.m]?.fot) b.fot = b.fm = undefined; // stenfoten står kvar under en vägg av stenfot (steg 16.3.16)
  b.b = 0; b.mat = 0; b.c = 1; b.lp = b.lm = b.kl = b.klp = b.klm = b.mal = b.pryd = undefined; count(s, 'rasat');
  if (h) { if (h.klar !== undefined) ambete(s, 'byggmastare', 'husRasade', living(s), undefined, husFalt(h.namn).hus); h.varKlar ??= h.klar; h.klar = undefined; } // byggmästarens ämbete (steg 15.4.9)
  return h;
}

// ---------- dörrarna (steg 2.2.16) ----------
// En dörr (en rad i DORRAR, byggnad.ts) hängs i öppningen till ett färdigt hus där man bor eller umgås (inte i ett förrådshus),
// av den som har tid för handarbete när projektet säger att byn har öppningar utan dörr (projekt.ts). Materialet tas när
// arbetet är klart, så att inget går förlorat om det avbryts. Rivs huset försvinner dörren med öppningen.
export const dorrOppningar = (s: State) => bitsOf(s).filter(b => {
  if (b.k !== 'oppning') return false;
  const h = husById(s, b.hus);
  return !!h?.klar && !fnOf(h).lager;
});
// öppningarna som saknar dörren k eller en bättre (en skinndörr ersätter aldrig en trädörr), efter husets dörrvikt (fältet dorr
// i BYGGNADER, steg 16.3.156): öppningarna i huset med högst vikt först
const dorrVikt = (s: State, b: Bit) => { const h = husById(s, b.hus); return h ? fnOf(h).dorr ?? 0 : 0; };
export const utanDorr = (s: State, k: DorrSlag) => dorrOppningar(s).filter(b => dorrRang(b.dorr) < dorrRang(k)).sort((a, b) => dorrVikt(s, b) - dorrVikt(s, a));
// p kan hänga dörren: p kan tekniken, det finns fler öppningar utan den än de som redan hänger en, och p kan få tag i materialet
// receptet till en dörr av sorten k som någon öppning saknar, när p kunde hänga den om materialet fanns (steg 6.2.19)
export function receptDorr(s: State, p: Person, k: DorrSlag): Recept | undefined {
  const d: DorrDef = DORRAR[k];
  if (!d.tek.some(t => knows(p, t)) || utanDorr(s, k).length <= andraGor(s, 'dorr', p)) return undefined;
  return { av: d.av };
}
export function kanHangaDorr(s: State, p: Person, k: DorrSlag) {
  const d: DorrDef = DORRAR[k];
  if (!d.tek.some(t => knows(p, t))) return false;
  const gor = andraGor(s, 'dorr', p), utan = utanDorr(s, k).length;
  return utan > gor && Object.entries(d.av).every(([m, n]) => getable(s, p, m) >= n + eldReserv(s, m));
}
// platsen dit den som hänger dörren går: i den första öppningen som saknar den
export function dorrSpot(s: State, k: DorrSlag) {
  const b = utanDorr(s, k)[0];
  return b ? { x: b.x + 0.5, y: b.y + 0.5 } : undefined;
}
// klart: materialet tas och dörren hängs i den första öppningen som saknar den (har någon annan hunnit före blir det nästa,
// och saknar ingen den längre blir det inget). Byns statistik räknar dem (dorr_ + sorten), och den första står i loggen
export function finishDorr(s: State, p: Person, tk: Task) {
  const k = tk.tool as DorrSlag, d = dorrDef(k);
  if (!d) return;
  const b = utanDorr(s, k)[0];
  if (!b || !Object.entries(d.av).every(([m, n]) => getable(s, p, m) >= n)) return;
  for (const [m, n] of Object.entries(d.av)) takeMaterial(s, p, m, n);
  b.dorr = k; touch(s);
  if (forstaGang(s, 'dorr_' + k)) { log(s, d.forsta.replace('{namn}', p.name), 'world', [p.id]); minnasFor(p, `Hängde byns första ${d.namn.toLowerCase()}`, tekStorlek(d.tek)); }
}
// husets namn mitt i en mening ('långhuset', 'Stevids hus') och färdig eller färdigt efter genus (steg 4.5.1.4)
// huset i krönikan: "Förrådshus 2" blir "det andra förrådshuset" (inga siffror i texten, steg 6.7.4), "Hydda 3" "den tredje hyddan"
// orden böjs efter namnet (bojd i ord.ts): ett företags hus heter efter ägaren (steg 14.1.5) och kan vara flera ("Rages vattensäckar", steg 16.1.25)
export const husFalt = (namn: string) => ({ hus: / hus$/.test(namn) ? namn : husIMening(namn), klart: bojd('färdig', namn), det: bojd('den', namn), sin: bojd('sin', namn) });
