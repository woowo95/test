// Hirden (steg 15.5.5, Striden i detalj: Hirden). Hirden är de som har svurit hersiren trohet. Hersirens påbud Ta upp i hirden
// (Ingen, Liten, Stor) säger hur mycket av matens överskott byn vill lägga på hirden: överskottet är byns del av maten i förrådet
// över målet för påbudet Matlager. Inget tal säger hur många hirden får vara. Maten väger i stället in i allas värde: överskottet
// gånger påbudet, jämfört med det hirden redan äter på HIRD.horisont dygn, är hur gott det är att ta upp en till och att vara med.
// När hirden växer krymper det, så hirden slutar växa av sig själv. Hersiren frågar de vuxna hen värderar högst som kämpar, och
// den tillfrågade går med när hens eget värde är över noll. I hirden väger eden till, och den vars värde går under noll lämnar.
// Värdet räknas om en gång per dygn, efter kvällens omröstning (raden hirden i TAKTER). Plikten (HIRD.plikt) är en faktor i
// poängen för att träna och vakta, och i en strid om makten väljer varje hirdman sida (hirdSida, rost.ts)
import { honom } from './ord';
import { balans } from './balans';
import { ALDER, ageOf, count, getRel, isParent, living, log, stat } from './folk';
import { handelse } from './rykten';
import { tanke } from './tankar';
import { RELT, narmare } from './relationer';
import { hirdKnapp, pabud } from './styre';
import { hersirNu } from './trana';
import { hirdStridKrok } from './rost';
import { habitShare } from './seder';
import { Act, Person, State } from './typer';
import { kronikaBer } from './berattelser';

export const HIRD = balans('hird', {
  horisont: 30, // överskottet jämförs med det hirden äter på så här många dygn (30 år i spelet, drygt fyra veckor i verkligheten)
  mat: 1, // värdet av maten: överskottet gånger påbudet delat med hirdens mat på horisonten, minus 1, gånger detta
  ans: 0.2, // anseendet av att vara hirdman, och lika mycket till med seden Fejd
  op: 0.6, // vad den tillfrågade tycker om hersiren (relationen / 100 gånger detta)
  ed: 0.5, // eden väger så här mycket för den som har svurit den nuvarande hersiren trohet
  hunger: 0.6, // den hungriga går lättare med: (1 − mättnaden) gånger detta
  arbete: 0.6, // den som trivs med sitt arbete förlorar så här mycket gånger den största andelen av tiden i ett arbete
  barn: 0.25, // så mycket förlorar den som har små barn att försörja, per barn
  plikt: 1, // hirdmannens plikt: poängen för att träna är 1 + plikt gånger så stor, och vakten väljs före de andra
  vakt: 6, // ... med så mycket mer i valet av nattens vakter (som modet, 1–20)
  kamp: 20, // hersiren värderar stridsvanan så här mycket mot färdigheterna
});
// hur stor del av överskottet byn vill lägga på hirden: påbudet Ta upp i hirden (0 Ingen, ½ Liten, 1 Stor)
// byns del av maten och målet Matlager i dygn (val.ts sätter kroken: matTal)
export const hirdMatKrok = { tal: (_s: State) => ({ fdBy: 0, malBy: 0 }) };
export const hirdAndel = (s: State) => Math.max(0, pabud(s, 'hird'));
// byns mat över målet Matlager, i persondygn
export function hirdOverskott(s: State) {
  const n = living(s).filter(p => !p.gast).length, { fdBy, malBy } = hirdMatKrok.tal(s);
  return Math.max(0, fdBy - malBy) * n;
}
// hur knapp maten är (påbudet Ta upp i hirden, styre.ts): byns del av maten under målet Matlager
hirdKnapp.f = s => { const { fdBy, malBy } = hirdMatKrok.tal(s); return malBy > 0 ? Math.max(0, 1 - fdBy / malBy) : 0; };
export const hirdmannen = (s: State) => living(s).filter(p => !!p.hird);
// matens värde för den som är med (eller den som tas upp som en till): överskottet gånger påbudet mot det hirden äter på horisonten
export function matVarde(s: State, antal: number) {
  const foder = hirdOverskott(s) * hirdAndel(s);
  return foder > 0 ? HIRD.mat * (foder / (Math.max(1, antal) * HIRD.horisont) - 1) : -HIRD.mat;
}
const smaBarn = (s: State, p: Person) => living(s).filter(q => isParent(p, q) && ageOf(q, s.now) < ALDER.vuxen / 2).length;
// trivs med sitt arbete: den största andelen av tiden i en enda handling (vanorna)
const trivs = (p: Person) => Math.max(0, ...Object.keys(p.habit ?? {}).map(k => habitShare(p, [k as Act])));
// p:s eget värde av att vara med i hirden (eller gå med), med hersiren h. med = p är redan med. Utan hersir finns ingen ed och
// ingen relation till hersiren (steg 16.1.82)
export function hirdVarde(s: State, p: Person, h: Person | undefined, antal: number, med: boolean) {
  const fejd = Math.max(0, s.seder.v.fejd ?? 0), op = h ? (getRel(s, p, h).op ?? 0) / 100 : 0;
  const ed = h && med && p.hird?.ed === h.id ? HIRD.ed : 0;
  return matVarde(s, antal) + HIRD.ans * (1 + fejd) + HIRD.op * op + HIRD.hunger * Math.max(0, 1 - p.hunger) + ed
    - HIRD.arbete * (med ? 0 : trivs(p)) - HIRD.barn * smaBarn(s, p);
}
// hur hersiren värderar p som kämpe: närstriden, träffsäkerheten, stridsvanan, modet och vad hen tycker om p
const kampVarde = (s: State, h: Person, p: Person) => p.skill.narstrid + p.skill.traff + HIRD.kamp * (p.vana ?? 0) + stat(p, 'mod', s.now) + (getRel(s, h, p).op ?? 0) / 10;
const kanVara = (s: State, p: Person) => !p.gast && !p.fange && ageOf(p, s.now) >= ALDER.vuxen && ageOf(p, s.now) < ALDER.trottGammal;

// raden hirden i TAKTER, en gång per dygn efter kvällens omröstning: den som har värde under noll lämnar, och hersiren frågar
// de vuxna hen värderar högst så länge maten räcker till en till
export function hirdDygn(s: State) {
  const h = hersirNu(s);
  for (const p of hirdmannen(s)) {
    if (p.hird!.ed !== undefined && p.hird!.ed !== h?.id) p.hird!.ed = undefined; // hersiren är borta: ingen ed kvar
    // utan hersir räknas värdet utan ed och relation: den som stannar står kvar till nästa hersir (steg 16.1.82)
    if (p === h || hirdVarde(s, p, h, hirdmannen(s).length, true) < 0 || !kanVara(s, p)) lamnar(s, p, h);
  }
  if (!h || hirdAndel(s) <= 0) return;
  const fraga = living(s).filter(p => p !== h && !p.hird && kanVara(s, p)).sort((a, b) => kampVarde(s, h, b) - kampVarde(s, h, a) || a.id - b.id);
  for (const p of fraga) {
    const n = hirdmannen(s).length + 1;
    if (matVarde(s, n) <= 0) break; // maten räcker inte till en till: hersiren frågar inte fler
    count(s, 'hirdFragad');
    if (hirdVarde(s, p, h, n, false) <= 0) { count(s, 'hirdNej'); continue; }
    p.hird = { ed: h.id, t: s.now };
    count(s, 'hirdMed');
    handelse(s, p, 'svorEd', h); tanke(p, 'svorEd', s.now, { namn: h.name }); // och blir stolt (steg 16.1.131)
    for (const q of hirdmannen(s)) if (q !== p && q.hird?.ed === h.id) narmare(s, p, q, 'ed', RELT.edOp); // samma ed binder ihop (steg 16.1.132)
    log(s, `${p.name} svor ${h.name} trohet och gick med i hirden.`, 'rel', [p.id, h.id]);
  }
}
function lamnar(s: State, p: Person, h: Person | undefined) {
  p.hird = undefined;
  count(s, 'hirdLamnar');
  log(s, `${p.name} lämnade hirden.`, 'rel', h ? [p.id, h.id] : [p.id]);
}
// i en strid om makten (rost.ts): hirdmannen står med hersiren när eden och det hen tycker om hersiren väger mer än det hen tycker
// om ledaren l. Svarar true om hen står med hersiren
export function hirdMedHersir(s: State, p: Person, h: Person, l: Person) {
  const ed = p.hird?.ed === h.id ? HIRD.ed : 0;
  return ed + (getRel(s, p, h).op ?? 0) / 100 > (getRel(s, p, l).op ?? 0) / 100;
}
// den som går emot sin hersir får intrycket edsbrytare
export function brytEd(s: State, p: Person, h: Person) { handelse(s, p, 'brotEd', h); count(s, 'edsbrott'); p.hird = undefined; kronikaBer(s, 'k_edsbrott', p.id, { namn: p.name, hersir: h.name, honom2: honom(h) }); } // står i krönikan under Styre (steg 16.1.131)

hirdStridKrok.hersir = hersirNu; hirdStridKrok.med = hirdMedHersir; hirdStridKrok.bryt = brytEd;
