import { agareFor, arbetarAt } from './tjanst';
import { MIN, State, Person } from './typer';
import { REDSKAPSGRUPPER, SAKER, gruppOf, iSlag } from './saker';
import { ACTS, usesTool } from './handlingar';
import { alive, byId } from './folk';
import { kvHaller } from './kvalitet';

// ---------- ägande och handplatsen ----------
// Varje redskap är ett eget ting (s.ting) med skick (c, 1 = nytt), ägare och, om någon har det i handen, vem (hos).
// Den som gör ett redskap äger det. Redskap från före ägandet, och redskap vars ägare dött eller flyttat, är byns (BYN).
// Förrådet, maten och husen är byns. Det som samlas, fiskas och jagas tillhör den som skaffade det, men byn är generös
// och allt läggs genast i byns förråd.
// Handplatsen: var och en har en hand och kan ha ett redskap i den, utöver bördan. Den som arbetar med ett redskap har det
// i handen. Ett eget redskap behåller man i handen när arbetet är slut; byns och lånade redskap läggs tillbaka i förrådet.
// Man tar sitt eget redskap först, sedan byns, och lånar annars av någon som inte använder sitt. Lån, gåvor och byten går
// genom behovsstegen (behov.ts).
// Tinget är det enda som finns om ett redskap: hur många byn har räknas på tingen (lager.ts: amountOf). Ett redskap är
// i någons hand (hos), i någons börda (lass, när det bärs mellan lagerplatser) eller ligger på en ruta (x, y). Det som
// ännu inte har någon ruta (nygjort, tillbakalagt) får en plats i förrådet av lager.ts.
//
// Ur den långa kodkartan (steg 16.1.47):
// Den som gör ett redskap äger det (`addTool`). `take` lägger redskapet i handen när en uppgift börjar (eget först,
// sedan byns, sedan lånat av släkt eller någon som inte är osams); `usesTool` säger vilket redskap en uppgift använder.
// `wearTool` sliter det som är i handen; det som ligger slits i `wearStore` (lager.ts). Äldre sparfiler (före v40) görs
// om av `toolsFromItems` (redskapen i `s.items` blir ting, före stackarna i varld.ts) och `migrateTools`. Visas under
// Utrustning i personfliken
import { BYN, lends } from './egendom';
import { tingNas } from './lager';
import { tjarFaktor } from './tjarlatt';
// halv = ett påbörjat redskap (paborjat.ts): vad det ska bli, materialet som tagits till det, hur länge arbetet har kvar och vem som började
interface Halv { gor: string; av: Record<string, number>; kvar: number; ag: number }
// vid = stationen tinget hör till och ligger vid när ingen använder det (kniven vid slaktbänken, stationer.ts), bar = den
// som har plagget på sig (utrustning.ts, steg 2.3.2)
export interface Ting { bokad?: number; /* ett vapen eller en fackla som någon är på väg att hämta (steg 15.5.2, vakt.ts, och 16.3.206, ljus.ts) */ flagga?: import('./flagga').Flagga; /* banrets flagga som den vävdes (steg 15.5.12, baner.ts) */ fargMal?: import('./farg').FargId[]; /* färgbaden banret väntar på, i flaggans ordning (steg 16.1.83, farg.ts) */ trofe?: number; /* banret är ett byte från byn med det numret (steg 15.5.14) */ farg?: string; /* plaggets färg (farg.ts, steg 13.3.2) */ regn?: number; /* regnet mot nästa hela vatten i en tunna ute (tunna.ts, steg 12.4.6) */ djur?: number; vaxt?: { g: string; v: number }; kok?: { r: string; n: number; kvar: number; ag: Record<string, number>; h?: number; q?: number; vatska?: 1; syr?: 1 /* syras utan eld (steg 13.6.2) */; eld?: number /* elden krukan står i, dess id (ingen = den första, eldById); den kokar bara när den brinner (steg 16.3.99) */; klar?: 1 /* syrat och ligger kvar i krukan tills det är uppätet (steg 13.10.44) */; av?: string[] /* råvarorna rätten lagas av (steg 16.3.101) */ }; pa?: number; inne?: { v: import('./vatskor').VatskaId; n: number; q?: number; t?: number; f?: string /* målarfärgens färg, en rad i FARGER (steg 16.3.17) */; ag?: number /* vems innehållet är när det inte är krukans ägares (innehallAv, steg 16.3.443) */; eld?: number /* sekunderna den stått vid en eld som brinner, för det som smälter där (vidEld i VATSKOR, steg 16.3.211) */ }; ler?: number; eldT?: number; /* sekunderna lerkrukan stått i en eld som brinner sedan slitaget där räknades (steg 16.3.208, kruka.ts) */ sl?: 1; /* elden slocknade medan lerkrukan brändes (steg 16.3.294, kruka.ts) */ id: number; k: string; c: number; agare: number; hos?: number; lass?: number; x?: number; y?: number; fhus?: number; /* krukan hör till fängelset i det huset (steg 16.1.155) */ halv?: Halv; vid?: number; bar?: number; av?: number; gjord?: number; kopt?: number; q?: number; ber?: import('./berattelser').SakMinne; tand?: number; tandT?: number; krok?: number; fylld?: 1; helig?: number; tj?: number; /* tjärat till (steg 13.5.1) */ skrift?: import('./skrift').Skrift; delar?: import('./skrift').Skrift[] } // delar = bokens delar (steg 10.6.6) // skrift = det som står på ett skrivet blad (steg 10.6.5, skrift.ts) // kok = rätten som står på elden i krukan, hur många portioner, den passiva tiden kvar och vems den blir (steg 9.6.3, matlagning.ts) // pa = protesen sitter på personen med det id:t (steg 9.5.11, protes.ts); inne = vätskan i behållaren och hur mycket (steg 9.4.14, vatskor.ts; fylld är det gamla: en fylld vattensäck) // helig = tinget är heligt i tron med det id:t och står på altaret (steg 10.3.20, kyrka.ts) // ler = lerkrukan torkar (0–1) och bränns sedan; utan ler är den färdig (steg 9.4.11, kruka.ts); av, gjord: vem som gjorde det och när (steg 2.3.5), kopt: när det köptes av en handlare (steg 5.3.5.3), q = kvaliteten (kvalitet.ts), ber = berättelsen om ett mästerverk eller en usel sak (steg 3.9.4), tand = den som bär facklan tänd och tandT = när den senast räknades (ljus.ts, steg 6.3.6), krok = den i vars bälte redskapet hänger medan hen arbetar med ett annat (steg 7.1.1)
// ingen har tinget: inte i handen, inte i en börda och inte buret (steg 12.1.90)
export const ingenHar = (t: Ting) => t.hos === undefined && t.lass === undefined && t.bar === undefined;
export const tingOf = (s: State) => (s.ting ??= []);
// vems innehållet i behållaren t är (steg 16.3.443): den som står på innehållet, annars krukans ägare. Ägaren står bara på innehållet
// när den är en annan än krukans, så att det följer med krukan när den ges bort, säljs eller ärvs
export const innehallAv = (t: Ting) => t.inne?.ag ?? t.agare;
// vad innehållet heter mitt i en mening (vatskor.ts sätter kroken)
export const innehallKrok = { namn: (v: string) => v };
// någon annan än krukans ägare har något i den: den är upptagen, och krukans ägare lämnar den inte ifrån sig så länge
export const annansI = (t: Ting) => !!t.inne && innehallAv(t) !== t.agare;
// behållarna där id har något i en annans
export const iAndras = (s: State, id: number) => tingOf(s).filter(t => annansI(t) && innehallAv(t) === id);
// hur nära ägaren ag tinget är när hen tar ett: sitt eget, sedan byns, sedan en annans (redskapen, och kärlen en vätska hälls upp i)
export const narmast = (ag: number, t: Ting) => t.agare === ag ? 0 : t.agare === BYN ? 1 : 2;
// är dragdjuret med id:t spänt för en släde som är ute på en tur (steg 10.10.3, fordon.ts)?
export const spand = (s: State, djur: number) => tingOf(s).some(g => g.djur === djur && g.lass !== undefined);
// byns ting och det gästerna bär (steg 10.1.8): för frågor om vad en viss person har på sig, i handen eller äger
export const allaTing = (s: State) => s.gastTing?.length ? tingOf(s).concat(s.gastTing) : tingOf(s);
// det p har på kroppen, som saken och färgen: den döda ritas i sina kläder också när de ärvts (Kvarleva.klader, steg 16.3.413)
export const paKroppen = (s: State, p: { id: number }) => allaTing(s).filter(t => t.bar === p.id).map(t => (t.farg ? [t.k, t.farg] : [t.k]) as [string, string?]);
// hur stor del av arbetet med ett påbörjat redskap som är gjort (0 till 1), för framstegscirkeln på kartan och i panelerna
export const halvKlar = (h: Halv) => Math.min(1, Math.max(0, 1 - h.kvar / ((SAKER[h.gor]?.skaffa?.min ?? 1) * MIN)));
export const toolsOf = (s: State, k: string) => tingOf(s).filter(t => iSlag(t.k, k)); // en grupp (yxa, kniv, skara): alla i gruppen (steg 12.2.5)
// en vattensäck som står fylld (steg 7.6.6): örtköket tar vattnet ur den, och säcken töms men finns kvar
const harVatten = (t: Ting) => t.inne?.v === 'vatten' && t.inne.n > 0;
// så mycket vatten som står i kärlet t (0 utan vatten, eller med något annat i), steg 16.3.100
export const vattenI = (t: Ting) => harVatten(t) ? t.inne!.n : 0;
export const fylldSack = (s: State) => tingOf(s).find(t => harVatten(t) && tingNas(s, t)); // en behållare med vatten i (steg 9.4.14)
// vattnet ett recept tar (steg 12.1.251): en fast mängd, så mycket som en vattensäck rymmer, ur byns behållare (inte kyrkans); det
// som blir över står kvar i behållaren, så en tunna regnvatten räcker till många recept
export const RECEPTVATTEN = 1;
const vattenKar = (s: State) => tingOf(s).filter(t => harVatten(t) && tingNas(s, t) && !(t.agare !== undefined && t.agare < 0));
// vattnet i byns behållare, och om det räcker till ett recept som tar n (soppan och grytan tar efter kategorin, steg 16.3.100)
export const vattenIByn = (s: State) => vattenKar(s).reduce((a, t) => a + t.inne!.n, 0);
export const harReceptVatten = (s: State, n = RECEPTVATTEN) => vattenIByn(s) >= n;
// forst: kärlet vattnet tas ur först (krukan rätten kokas i, steg 16.3.100)
export function taReceptVatten(s: State, n = RECEPTVATTEN, forst?: Ting) {
  if (!harReceptVatten(s, n)) return false;
  let kvar = n;
  for (const t of vattenKar(s).sort((a, b) => (a === forst ? 0 : 1) - (b === forst ? 0 : 1))) { const d = Math.min(kvar, t.inne!.n); t.inne!.n -= d; kvar -= d; if (t.inne!.n <= 0) t.inne = undefined; if (kvar <= 0) break; }
  return true;
}
// så många redskap av slaget k som går att ta: inte de som ligger i en översvämning eller bakom den (tingNas i lager.ts)
export const nTools = (s: State, k: string) => tingOf(s).reduce((n, t) => n + (iSlag(t.k, k) && tingNas(s, t) ? 1 : 0), 0);
// det redskap av slagen ks som p har påbörjat (paborjat.ts), åt den hen arbetar åt nu (tjanst.ts)
export const halvOf = (s: State, p: Person, ks: readonly string[]) => tingOf(s).find(t => t.halv?.ag === p.id && t.agare === agareFor(p) && ks.includes(t.halv.gor) && tingNas(s, t));
export const heldBy = (s: State, p: Person) => allaTing(s).find(t => t.hos === p.id);
// redskapen som hänger i p:s bälte medan hen arbetar med ett annat (steg 7.1.1)
export const iKroken = (s: State, p: Person) => tingOf(s).filter(t => t.krok === p.id);
// har p tinget med sig: i handen eller i bältet
export const harMed = (p: Person, t: Ting) => t.hos === p.id || t.krok === p.id;
// hur många krokar p:s bälte har (0 utan bälte)
const krokar = (s: State, p: Person) => { let n = 0; for (const t of tingOf(s)) if (t.bar === p.id) n = Math.max(n, SAKER[t.k]?.klad?.krok ?? 0); return n; };
// kan tinget t hänga i p:s bälte när hen tar ett annat redskap i handen (steg 7.1.1)? Det är hens eget, hänger i bältet
// enligt sakregistret, och bältet har en ledig krok utöver den som redskapet i handen hänger i när hen bär
const kanHanga = (s: State, p: Person, t: Ting) => t.agare === p.id && SAKER[t.k]?.hanger === 'balte' && !t.halv && iKroken(s, p).filter(x => x !== t).length < krokar(s, p) - 1;
// redskapet av slaget k som p har i handen
export const redskapIHanden = (s: State, p: Person, k: string) => tingOf(s).find(t => t.hos === p.id && iSlag(t.k, k));

export function newTing(s: State, k: string, c: number, agare: number): Ting {
  const t = { id: s.nextTing = (s.nextTing ?? 0) + 1, k, c, agare };
  tingOf(s).push(t);
  return t;
}
// p gjorde ett redskap: det läggs i förrådet och är hens, eller den hens hen arbetar åt (tjanst.ts)
export function addTool(s: State, k: string, p: Person) { return newTing(s, k, 1, agareFor(p)); }

// q bär just det här tinget i sitt arbete: krukan som bärs till elden eller rummet (bar i ACTS), offret till myren (steg 12.1.240)
// eller fängelsets kruka som töms (steg 16.1.155)
const barTinget = (s: State, q: Person, t: Ting) => !!(q.task?.ref === t.id && ACTS[q.task.act].bar) || !!(s.ritual?.offer?.ting === t.id && s.ritual.barare === q.id) || t.fhus !== undefined && q.task?.act === 'tomma_latrin';
// använder någon (utom p) tinget nu (steg 16.3.446)? Det ligger i ett lass, är på någon eller i ett bälte, eller i handen på en som
// arbetar med det eller är borta från byn. Det som bara blivit kvar i någons hand är ledigt. Redskapen (usable) och kärlen till
// vätskorna, maten och stationerna (tingLedigt) frågar båda här
export function anvandsNu(s: State, t: Ting, p?: Person) {
  const annan = (id?: number) => id !== undefined && id !== p?.id;
  if (t.lass !== undefined || annan(t.bar) || annan(t.krok)) return true;
  const q = annan(t.hos) ? byId(s, t.hos!) : undefined;
  return !!q && (q.ute !== undefined || alive(q) && (iSlag(t.k, usesTool(q.task) ?? '') || barTinget(s, q, t))); // den som är borta har det med sig (steg 11.2.3)
}
// ägaren lånar ut tinget t till p. Den som arbetar åt ägaren (tjanst.ts) tar hens redskap till arbetet, som hens material, vad de
// än tycker om varandra (steg 16.3.239)
const lanar = (s: State, p: Person, t: Ting) => t.agare === arbetarAt(p) || lends(s, t.agare, p);
// ett kärl är ledigt när ingen använder det och det går att nå (tingNas i lager.ts: inte i en översvämning). Den som tar det ur en annans hand (p) lånar det av ägaren, som ett redskap (lanar)
export const tingLedigt = (s: State, t: Ting, p?: Person) => !anvandsNu(s, t, p) && tingNas(s, t) && (t.hos === undefined || !p || t.hos === p.id || lanar(s, p, t));
// kärlet tas ur handen det blivit kvar i och används: det ställs i förrådet (placeTools i lager.ts), som redskapen efter arbetet
export const urHanden = (t: Ting) => { t.hos = undefined; };
// var p går för att ta tinget t: hos den som har det i handen, annars till rutan det ligger på (undefined = det har ingen plats än)
export const tingPlats = (s: State, t: Ting) => {
  const q = t.hos === undefined ? undefined : byId(s, t.hos);
  return q ? { x: q.x, y: q.y } : t.x === undefined || t.y === undefined ? undefined : { x: t.x + 0.5, y: t.y + 0.5 };
};

// är redskapet ledigt för p (utan p: för vem som helst)? Inte om någon annan använder det, eller om det ligger i en översvämning eller bakom den (tingNas i lager.ts)
function ledigt(s: State, t: Ting, p?: Person) {
  if (t.ler !== undefined || t.vaxt || t.helig !== undefined) return false; // ett heligt ting står på altaret och används inte (steg 10.3.20), en ört växer i krukan (steg 9.7.16) // en lerkruka som torkar eller ska brännas är inte färdig (steg 9.4.11)
  if (t.inne && t.inne.n > 0 && t.inne.v !== 'vatten') return false; // ett kärl med något annat än vatten i (målarfärg, tjära, saft) bärs inte som ett tomt kärl
  return !anvandsNu(s, t, p) && tingNas(s, t);
}
// kan p ta redskapet? Det är ledigt, och ägaren lånar ut det
const usable = (s: State, p: Person, t: Ting) => ledigt(s, t, p) && lanar(s, p, t);
// finns ett ledigt redskap av slaget k som alla som arbetar åt ag får ta: ag:s eller byns (redskapen till varorna i forradsmal.ts, steg 16.3.239)
export const finnsLedigtAt = (s: State, ag: number, k: string) => toolsOf(s, k).some(t => (t.agare === ag || t.agare === BYN) && ledigt(s, t));
// i vilken ordning p tar: det hen har i handen, sitt eget, byns, och sist lånat (det som ligger före det i en annans hand). Redskapen
// (ledigtTing) och kärlen som passar lika bra (forstAv: vätskorna, maten, stationerna och fängelset) tas i samma ordning
export const rank = (p: Person | undefined, t: Ting) => { if (p && harMed(p, t)) return 0; const n = narmast(p?.id ?? BYN, t); return n < 2 ? (p ? 1 + n : 2) : t.hos === undefined ? 3 : 4; };
export const forstAv = (p: Person | undefined, ts: Ting[]): Ting | undefined => ts.sort((a, b) => rank(p, a) - rank(p, b) || a.id - b.id)[0];
const freeOf = (s: State, p: Person, k: string) => toolsOf(s, k).filter(t => usable(s, p, t));
// gravgodset (steg 13.1.4): den som saknar ett redskap och tar av andras tar det ur en grav, med samma stöld som annars
// (grav.ts sätter kroken; n = hur många hen kan ta, ta = tar det bästa och ger tinget)
export const gravRedskap = { n: (_s: State, _p: Person, _k: string) => 0, ta: (_s: State, _p: Person, _k: string): Ting | undefined => undefined };
// lediga redskap utan gravgodset: där redskapet bara gör arbetet snabbare eller bättre tar ingen det ur en grav
export const ledigaRedskap = (s: State, p: Person, k: string) => freeOf(s, p, k).length;
// finns ett ledigt ting av slaget k för p som uppfyller f (ett kärl med plats för mer vatten, torst.ts, steg 16.3.100)
export const ledigtSom = (s: State, p: Person, k: string, f: (t: Ting) => boolean) => freeOf(s, p, k).some(f);
export const freeTools = (s: State, p: Person, k: string) => freeOf(s, p, k).length || gravRedskap.n(s, p, k);
// det lediga tinget av slaget k som p helst tar (sitt eget, byns, sist lånat), eller undefined (kälken, fordon.ts)
export const ledigaTing = (s: State, p: Person, k: string) => freeOf(s, p, k).sort((a, b) => bast(a.k) - bast(b.k) || rank(p, a) - rank(p, b) || b.c - a.c);
export const ledigtTing = (s: State, p: Person, k: string) => ledigaTing(s, p, k)[0];
// i en grupp (yxa, kniv, skara) tas den bästa saken först (rang i SAKER); utan grupp 0 (steg 12.2.5)
const bast = (k: string) => REDSKAPSGRUPPER.includes(gruppOf(k)) ? -(SAKER[k]?.rang ?? 0) : 0;
export const ownsFree = (s: State, p: Person, k: string) => freeOf(s, p, k).some(t => t.agare === p.id);
// p tar ett redskap av slaget k i handen, ur bältet om det hänger där. Det hen hade i handen hängs i bältet om det får
// plats där (steg 7.1.1), annars läggs det i förrådet
export function take(s: State, p: Person, k: string): Ting | undefined {
  const c = ledigtTing(s, p, k) ?? gravRedskap.ta(s, p, k); // den bästa saken i gruppen först (steg 12.2.5), och sist ur en grav (steg 13.1.4)
  if (!c) return;
  c.krok = undefined;
  for (const t of tingOf(s)) if (t.hos === p.id && t !== c) { t.hos = undefined; if (kanHanga(s, p, t)) t.krok = p.id; }
  c.hos = p.id; c.x = c.y = c.lass = undefined;
  return c;
}
// ett redskap som slitits sönder räknas som förbrukat (steg 10.11.9): i s.forbruk under '@' och gruppen, samma glidande medel som
// materialen (forradsmal.ts), så att byn vill ha så många extra som går åt
export function redskapSlitet(s: State, k: string) { const f = s.forbruk ??= {}, g = '@' + gruppOf(k); f[g] = (f[g] ?? 0) + 1; skrotKrok.f(s, k); }
// en järnsak som gick sönder lämnar järnskrot (steg 12.2.7): kroken sätts av jarnsaker.ts
export const skrotKrok = { f: (_s: State, _k: string) => {} };
// slitage på redskapet p arbetar med (i handen, annars hens eget, annars det sämsta). true = det gick sönder
export function wearTool(s: State, p: Person, k: string, v: number) {
  const ts = toolsOf(s, k).filter(t => tingNas(s, t)); // samma redskap som nTools räknar
  const t = ts.find(x => x.hos === p.id) ?? ts.find(x => x.agare === p.id) ?? ts.sort((a, b) => a.c - b.c)[0];
  return t ? slitTing(s, t, v) : false;
}
// slitage på tinget t. true = det gick sönder
export function slitTing(s: State, t: Ting, v: number) {
  t.c -= v / kvHaller(t) * tjarFaktor(s, t.tj); // ett bättre redskap håller längre (kvalitet.ts), och det tjärade (steg 13.5.1)
  if (t.c > 1e-9) return false;
  s.ting = tingOf(s).filter(x => x !== t);
  redskapSlitet(s, t.k); // det utslitna räknas som förbrukat (steg 10.11.9)
  return true;
}
// i slutet av varje steg: ägare som dött eller flyttat gör tinget till byns. Den som inte längre arbetar med ett redskap
// lägger tillbaka det som inte är hens eget; ett eget redskap behålls i handen. En börda som inte bärs längre (den som bar
// den dog eller fick annat att göra) hamnar i förrådet
export function tidyTools(s: State) {
  for (const t of tingOf(s)) {
    if (t.agare > BYN) { const o = byId(s, t.agare); if (!o || !alive(o)) t.agare = BYN; } // en död persons ting blir byns; kyrkan (ett id under noll, kyrkaId) är ingen person (steg 12.1.240)
    if (t.inne?.ag !== undefined && t.inne.ag > BYN) { const o = byId(s, t.inne.ag); if (!o || !alive(o)) t.inne.ag = BYN; } // och det hen hade i en annans kruka (steg 16.3.443)
    if (t.bar !== undefined) { const q = byId(s, t.bar); if (!q || !alive(q)) t.bar = undefined; } // den döde har inte plagget på sig
    if (t.krok !== undefined) { const q = byId(s, t.krok); if (!q || !alive(q) || t.hos !== undefined || !kanHanga(s, q, t)) t.krok = undefined; } // bältet har slitits ut, eller tinget har bytt ägare
    if (t.lass !== undefined) { const q = byId(s, t.lass); if (!q || !alive(q) || !q.task?.ting?.includes(t.id)) t.lass = undefined; }
    if (t.hos === undefined) continue;
    const q = byId(s, t.hos);
    if (!q || !alive(q)) t.hos = undefined;
    else if (usesTool(q.task) !== t.k && t.agare !== q.id && !(q.task && ACTS[q.task.act].vapen) && !barTinget(s, q, t)) t.hos = undefined; // vakten har byns vapen i handen hela natten (vakt.ts), och den som väntar på vargarna (varg.ts)
  }
}
// vad p äger
export const ownedBy = (s: State, p: Person) => allaTing(s).filter(t => t.agare === p.id);
