// Vätskor och behållare (steg 9.4.14, Arbetsstationer och möbler: Vätskor och behållare). En vätska finns bara i en behållare:
// vattensäcken, lerkrukorna och näveraskan är ting med ett innehåll (t.inne: vilken vätska och hur mycket, i hela delar). Vätskorna
// är rader i registret VATSKOR med färgen i paletten och de behållare den passar i. Salvan och benlimmet är inga vätskor men är
// kladdiga och förvaras på samma sätt. Ett recept som ger något av dem behöver en ledig behållare som passar (tillverka.ts), och
// när det används blir den tomma behållaren kvar där den stod. Bilden: behållaren med en yta i vätskans färg (ui/foremal.ts)
import { fragaAndrad } from './fraga';
import { RECEPTVATTEN, forstAv, rank, tingOf, Ting, ingenHar, innehallAv, innehallKrok, tingLedigt, urHanden } from './agande';
import { BYN } from './egendom';
import { krukSlagKrok, krukaAv, krukaMotEld, krukorFran, rutaVidEld, slappKruka, vatskaVidEld, vidBrinnande } from './kruka';
import { DAY, HOUR, KrukBehov, Person, SEC, State, Task } from './typer';
import { balans } from './balans';
import { ALDER, KROPP, ageOf, count, forstaGang, living, log, upptagen } from './folk';
import { isSick, SJUK } from './sjukdom';
import { HALSA, hemma, teKrok, vardVatska, vattenKrok } from './halsa';
import { teVarme, varm } from './varme';
import { KATEGORIER } from './ratter';
import { gruppOf, karRymmerAv } from './saker';
import { krukGrund, vatskeKrukKrok } from './forradsmal';

// örtteet (steg 9.5.8, Hälsosystemet i detalj: Teet och salvan): den som fryser eller är sjuk och är i byn dricker en del ur en
// kruka med te. Det värmer, och den sjuke står emot bättre en stund (SJUK.lakeort i sjukdom.ts), mer ju bättre teet är, men
// mindre än salvan på såret (9.5.10)
export const TE = balans('te', {
  varm: 0.15, // så mycket varmare blir den som fryser
  tim: 6, // så länge teet hjälper den sjuke
  verkan: [0.3, 0.4, 0.5, 0.6, 0.7, 0.9], // hur mycket av läkeörtens verkan teet har, per kvalitet (usel till ★)
});
// vill p ha örtte: sjuk, fryser eller har ett infekterat sår (steg 9.5.25), är hemma och har inte druckit nyss (steg 10.2.34: ett val, valet i val.ts)
// teet är en rad i vårdregistret (VARD.te i halsa.ts) för den som är sjuk eller har ett infekterat sår, och ett av sätten att bli
// varm (VARMA i varme.ts) för den som fryser (steg 13.8.1)
const kanTe = (s: State, p: Person) => (p.te?.till ?? 0) <= s.now && hemma(s, p) && !!medVatska(s, 'te');
teKrok.vill = (s, p) => kanTe(s, p) && (isSick(p, s.now) || (p.skador ?? []).some(w => w.inf !== undefined));
teKrok.drick = (s, p) => drickTe(s, p);
teKrok.faktor = (s, p) => teFaktor(s, p, SJUK.lakeort); // teet ger motståndet mot infektionen ett tillskott (steg 15.1.106)
teVarme.kan = kanTe; teVarme.varm = TE.varm; KATEGORIER.soppa.varm = TE.varm; // soppan värmer som teet (steg 15.1.206)
export function drickTe(s: State, p: Person) {
  const k = medVatska(s, 'te');
  if (!k) return;
  const q = k.inne!.q ?? 2;
  taVatska(s, 'te', 1);
  p.te = { till: s.now + TE.tim * HOUR, q };
  drack(s, p, 'te', VATSKOR.te.dryck);
}
// vätskan till vården (VardDef.vatska i halsa.ts, steg 9.5.10 och 16.3.106): läkesalvan finns i näveraskarna och de små krukorna
vardVatska.har = (s, k) => k in VATSKOR ? vatskaAv(s, k as VatskaId) : 0;
vardVatska.ta = (s, k) => { if (!(k in VATSKOR)) return undefined; const v = k as VatskaId, t = medVatska(s, v); if (!t) return undefined; const q = t.inne!.q ?? 2; taVatska(s, v, 1); return q; };
// vattnet till sköljningen av ett sår (steg 9.5.25, halsa.ts): kokt vatten först, annars vanligt vatten i en behållare; det tas
// såret tvättas med det som håller det rent längst av det byn har (steg 10.7.27); en hel del går åt och krukan blir kvar
vattenKrok.ta = s => {
  let bast: VatskaId | undefined;
  for (const v of Object.keys(VATSKOR) as VatskaId[]) { const k = (VATSKOR[v] as VatskaDef).sar; if (k && vatskaAv(s, v) >= 1 && (!bast || HALSA[k] > HALSA[(VATSKOR[bast] as VatskaDef).sar!])) bast = v; }
  if (!bast) return undefined;
  taVatska(s, bast, 1); count(s, 'sar_' + bast);
  return HALSA[(VATSKOR[bast] as VatskaDef).sar!];
};
// hur mycket teet hjälper motståndet just nu (1 = inget)
export const teFaktor = (s: State, p: Person, lakeort: number) => (p.te?.till ?? 0) > s.now ? 1 + (lakeort - 1) * TE.verkan[p.te!.q] : 1;

// drycken (steg 9.6.9–9.6.10, 10.7.23): balanstalen för dryckerna i VATSKOR
export const DRYCK = balans('dryck', {
  slacker: 0.5, // så mycket av törsten en del saft eller mjölk släcker
  olSlacker: 0.5, vinSlacker: 0.25, // ... och en del öl och vin (steg 10.7.23)
  saftGlad: 0.03, saftTim: 4, // tanken av att dricka saft, och hur länge
  mjolkProtein: 0.15, mjolkFett: 0.1, // mjölken (steg 9.8.8) fyller protein och fett så här mycket per del
  mjolkVarde: 1.2, saftVarde: 1.1, koktVarde: 1, vattenVarde: 0.9, smak: 0.5, // hur gärna man dricker mjölk, saft och kokt vatten, och hur mycket smaken (−1 till 1) drar (steg 10.2.34)
  vinKvall: 1.1, olKvall: 1, // hur gärna man tar vin och öl på kvällen (steg 10.7.23)
  spritKvall: 0.8, spritSlacker: 0.1, // spriten är minst eftertraktad på kvällen och släcker nästan ingen törst (steg 10.7.26)
  mjodKvall: 1.1, // mjödet är på kvällen lika eftertraktat som vinet (steg 10.7.25)
  vinVarde: 0.6, olVarde: 0.7, // vin och öl mot törsten (steg 15.1.229): lägre än vattnet, så att de dricks när vattnet saknas eller smaken drar
  svagVarde: 1.05, buljongVarde: 0.95, buljongSlacker: 0.5, // svagdrickan och buljongen (steg 10.7.24)
  teVarde: 0.65, teSlacker: 0.5, // örtteet (steg 16.3.504): lägre än vattnet, men med varmDrar högre än det, så att det mest tas av den som fryser eller när inget annat finns
  varmDrar: 0.3, // så mycket mer man vill ha en dryck som värmer när man fryser
  barnStark: 0.1, // ett barn värderar en dryck med alkohol så här mycket mot törsten (steg 16.1.87): barnen tar vatten och mjölk
});
// en dryck (steg 10.7.23, Mat, matlagning och dryck: Dryck): slacker = så stor del av törsten en del släcker (1 = all), ren =
// rent att dricka (det kokta), varm = så mycket varmare den som fryser blir, torst = hur gärna den dricks mot törsten hemma,
// kvall = hur gärna den tas på kvällen, alkohol = hur mycket rus en del ger (rus.ts), mat = näringen en del fyller, tanke = tanken
// av att dricka den och hur länge (timmar), stat = det som räknas, forsta = raden i loggen första gången ({namn} dricker)
export interface DryckDef { slacker: number; ren?: true; varm?: number; torst?: number; kvall?: number; alkohol?: number; syn?: number; synAv?: string; /* raden i RUSMEDEL vars syner drycken ger (steg 16.1.86) */ mat?: { protein?: number; fett?: number }; tanke?: [string, number, number]; stat: string; forsta?: string }
export interface VatskaDef { namn: string; farg: number; i: string[]; haller?: number; vidEld?: { blir: string; min: () => number }; /* den smälter i en kruka som står vid en eld som brinner och är efter så många minuter där vätskan blir (steg 16.3.211); krukan slits där (iElden i kruka.ts, steg 16.3.208) */ dryck?: DryckDef; sar?: 'kokt' | 'vatten' | 'sprit' } // sar = balanstalet i HALSA för hur länge ett sår tvättat med den håller sig rent // haller = så många dygn den håller i krukan; sedan hälls den ut (saften blir sur)
export const VATSKOR = {
  vatten: { namn: 'Vatten', farg: 0x3b6ea5, i: ['vattensack', 'lerkruka_liten', 'lerkruka_mellan', 'lerkruka_stor', 'tunna'], dryck: { slacker: 1, torst: DRYCK.vattenVarde, stat: 'krukvattenDrucket' }, sar: 'vatten' }, // som dryck bara i en lerkruka (dryckKarl)
  tjara: { namn: 'Tjära', farg: 0x24201d, i: ['lerkruka_liten', 'lerkruka_mellan', 'lerkruka_stor'] },
  malarfarg: { namn: 'Målarfärg', farg: 0xdad0bb, i: ['lerkruka_mellan'] }, // steg 16.3.17: färgen står i Ting.inne.f
  salva: { namn: 'Salva', farg: 0x647025, i: ['naverask', 'lerkruka_liten'] },
  benlim: { namn: 'Benlim', farg: 0xbdb39b, i: ['naverask', 'lerkruka_liten'] },
  kokt: { namn: 'Kokat vatten', farg: 0x8a9c9e, i: ['lerkruka_liten', 'lerkruka_mellan', 'lerkruka_stor'], dryck: { slacker: 1, ren: true, torst: DRYCK.koktVarde, stat: 'koktDrucket' }, sar: 'kokt' }, // kokat i en lerkruka (steg 9.5.25): rent, till såren och att dricka
  vin: { namn: 'Vin', farg: 0x521100, i: ['lerkruka_stor', 'tunna'], haller: 40, dryck: { slacker: DRYCK.vinSlacker, torst: DRYCK.vinVarde, kvall: DRYCK.vinKvall, alkohol: 0.35, stat: 'drack_vin' } }, // vinet (steg 9.6.12, brygg.ts): i stora krukor, blir bättre med tiden
  ol: { namn: 'Öl', farg: 0x906f0f, i: ['lerkruka_stor', 'tunna'], haller: 6, dryck: { slacker: DRYCK.olSlacker, torst: DRYCK.olVarde, kvall: DRYCK.olKvall, alkohol: 0.25, stat: 'drack_ol' } }, // ölet (steg 9.6.13, brygg.ts): i stora krukor, håller sex dygn
  saft: { namn: 'Saft', farg: 0x742a01, i: ['lerkruka_mellan'], haller: 2, dryck: { slacker: DRYCK.slacker, torst: DRYCK.saftVarde, tanke: ['Drack saft', DRYCK.saftGlad, DRYCK.saftTim], stat: 'saftDrucken', forsta: '{namn} drack byns första saft.' } }, // bär krossade i en mellanstor kruka (steg 9.6.9): den första drycken, håller två dygn
  mjolk: { namn: 'Mjölk', farg: 0xbdb39b, i: ['lerkruka_liten', 'lerkruka_mellan'], haller: 1, dryck: { slacker: DRYCK.slacker, torst: DRYCK.mjolkVarde, mat: { protein: DRYCK.mjolkProtein, fett: DRYCK.mjolkFett }, stat: 'mjolkDrucken', forsta: '{namn} drack byns första getmjölk.' } }, // getmjölken (steg 9.8.8, boskap.ts): håller ett dygn
  black: { namn: 'Bläck', farg: 0x24201d, i: ['lerkruka_liten'] }, // sot av kol och vatten (steg 10.6.4): en liten kruka räcker till 2 blad
  te: { namn: 'Örtte', farg: 0x906f0f, i: ['lerkruka_liten'], dryck: { slacker: DRYCK.teSlacker, ren: true, varm: TE.varm, torst: DRYCK.teVarde, stat: 'teDrucket', forsta: '{namn} drack ett örtte av rölleka.' } }, // örtteet av rölleka (steg 9.5.8 och 16.3.504): kokas och står kvar i den lilla krukan; mot törsten som de andra dryckerna, och den som är sjuk eller fryser dricker det också utan att vara törstig (kanTe)
  buljong: { namn: 'Buljong', farg: 0x7d5b40, i: ['lerkruka_mellan'], haller: 2, dryck: { slacker: DRYCK.buljongSlacker, ren: true, varm: TE.varm, torst: DRYCK.buljongVarde, stat: 'buljongDrucken', forsta: '{namn} drack byns första buljong.' } }, // ben och svamp eller kål som sjudit i krukan på elden (steg 10.7.24, tillverka.ts)
  svagdricka: { namn: 'Svagdricka', farg: 0xb2921b, i: ['lerkruka_stor', 'tunna'], haller: 4, dryck: { slacker: 1, ren: true, torst: DRYCK.svagVarde, alkohol: 0.05, stat: 'drack_svagdricka' } }, // bryggs av malt i karet (steg 10.7.24, brygg.ts): mot törsten på dagen
  cider: { namn: 'Cider', farg: 0x898b4c, i: ['lerkruka_stor', 'tunna'], haller: 6, dryck: { slacker: DRYCK.olSlacker, kvall: DRYCK.olKvall, alkohol: 0.2, stat: 'drack_cider' } }, // äpplen som jäst i karet (steg 13.6.3, brygg.ts): håller sex dygn och mognar inte
  mjod: { namn: 'Mjöd', farg: 0xd8b25f, i: ['lerkruka_stor', 'tunna'], haller: 20, dryck: { slacker: DRYCK.vinSlacker, kvall: DRYCK.mjodKvall, alkohol: 0.3, stat: 'drack_mjod' } }, // honungen som jäst i karet (steg 10.7.25, brygg.ts)
  sprit: { namn: 'Sprit', farg: 0xdad0bb, i: ['lerkruka_liten'], dryck: { slacker: DRYCK.spritSlacker, kvall: DRYCK.spritKvall, alkohol: 0.7, stat: 'drack_sprit' }, sar: 'sprit' }, // bränd i brännpannan (steg 10.7.26, brygg.ts): håller hur länge som helst
  bolmortsdryck: { namn: 'Bolmörtsdryck', farg: 0x647025, i: ['lerkruka_liten'], haller: 10 }, // bolmörtens frön kokta i örtköket (steg 15.6.2, syner.ts): ett rusmedel, ingen dryck mot törsten
  bolmortsol: { namn: 'Bolmörtsöl', farg: 0x6f6a20, i: ['lerkruka_stor', 'tunna'], haller: 6, dryck: { slacker: DRYCK.olSlacker, torst: DRYCK.olVarde, kvall: DRYCK.olKvall, alkohol: 0.25, syn: 0.25, synAv: 'bolmort', stat: 'drack_bolmortsol' } }, // ölet med bolmört (steg 15.6.2): ger syner utöver ruset
  brannolja: { namn: 'Brännolja', farg: 0xd8b25f, i: ['oljelampa', 'lerkruka_liten'] }, // kokas i örtköket (steg 12.4.2, ljus.ts): står i oljelampan eller i en liten kruka
  latrin: { namn: 'Latrin', farg: 0x5a4a2a, i: ['lerkruka_stor'] }, // fångens kruka i fängelset (steg 16.1.155): töms i latrinen eller komposten
  sno: { namn: 'Snö', farg: 0xdad0bb, i: ['lerkruka_liten', 'lerkruka_mellan', 'lerkruka_stor'], haller: 1, vidEld: { blir: 'vatten', min: () => TORST.snoMin } }, // snön som smälts i en kruka vid elden (steg 10.2.50 och 16.3.211): blir vatten; den som ingen bär till en eld hälls ut efter ett dygn, så att krukan blir ledig
} satisfies Record<string, VatskaDef>;
export type VatskaId = keyof typeof VATSKOR;
innehallKrok.namn = v => VATSKOR[v as VatskaId].namn.toLowerCase();
export const ar_vatska = (k: string): k is VatskaId => k in VATSKOR;
// en sak är en behållare när den står i något VATSKOR[v].i (steg 16.3.140), och hur mycket den rymmer står i fältet kar på dess
// rad i SAKER (karRymmerAv i saker.ts; en del när fältet saknas)
export const arBehallare = (k: string) => (Object.values(VATSKOR) as VatskaDef[]).some(v => v.i.includes(k));
export const karRymmer = (t: Ting) => karRymmerAv(t.k);
// behållarna vätskan v ryms i (steg 16.3.210): listan i dess rad säger den minsta lerkruka som passar, och alla som är större går
// också (krukorFran i kruka.ts), minst först; det andra (säcken, asken, tunnan) som i listan
export const passande = new Map<VatskaId, readonly string[]>();
export function passarI(v: VatskaId): readonly string[] {
  let r = passande.get(v);
  if (!r) {
    const i = VATSKOR[v].i as string[], minst = i.filter(k => krukaAv(k)).sort((a, b) => karRymmerAv(a) - karRymmerAv(b))[0];
    passande.set(v, r = [...i.filter(k => !krukaAv(k)), ...(minst ? krukorFran(minst) : [])]);
  }
  return r;
}
// en ledig behållare som passar vätskan v, den minsta först: tom, färdig (inte en kruka som torkar) och
// ingen använder den (tingLedigt i agande.ts; p tar den, också ur handen den blivit kvar i, steg 16.3.446)
export const ledigaFor = (s: State, v: VatskaId, p?: Person) => tingOf(s).filter(t => !t.inne && !t.vaxt && !t.kok && t.ler === undefined && passarI(v).includes(t.k) && tingLedigt(s, t, p)).sort((a, b) => mognarI(v, b.k) - mognarI(v, a.k) || karRymmer(a) - karRymmer(b) || rank(p, a) - rank(p, b) || a.id - b.id); // där drycken mognar först (tunnan, steg 12.4.6), sedan minst först, och bland lika stora i ordningen redskapen tas (rank i agande.ts: eget, byns, lånat)
export const ledigFor = (s: State, v: VatskaId, p?: Person) => ledigaFor(s, v, p)[0];
// ... och de vattnet till ett recept ryms i (steg 16.3.456, stationsvarde.ts)
export const karFor = passarI;
export const receptKarl = () => karFor('vatten').filter(k => karRymmerAv(k) >= RECEPTVATTEN);
// hur mycket av vätskan byn har, i alla behållare
// det som är kyrkans (steg 10.3.23): ingen annan dricker det
const kyrkans = (t: Ting) => innehallAv(t) < 0;
export const vatskaAv = (s: State, v: VatskaId) => tingOf(s).reduce((n, t) => n + (t.inne?.v === v && !kyrkans(t) && tingNas(s, t) ? t.inne.n : 0), 0); // det som går att ta: inte under vattnet
// kärlen med minst en hel del av vätskan v där vätskan är ag:s (innehallAv, steg 16.3.443; utan ägare: byns) och som står någonstans: det ägaren kan sälja (kassa.ts, foretag.ts)
export const karlAv = (s: State, ag: number, v: string): Ting[] => tingOf(s).filter(t => t.inne?.v === v && t.inne.n >= 1 && (innehallAv(t) ?? BYN) === ag && t.hos === undefined && t.bar === undefined && tingNas(s, t));
// den första behållaren med vätskan v
export const medVatska = (s: State, v: VatskaId) => tingOf(s).find(t => t.inne?.v === v && t.inne.n > 0 && !kyrkans(t) && tingNas(s, t));
// n av vätskan v hälls i en ledig behållare (fylls till det den rymmer). Ger behållaren, eller undefined om ingen fanns.
// ag = vems vätskan är (steg 16.3.443): krukan är kvar hos sin ägare. Utan ag är den krukans ägares
export function fyllVatska(s: State, v: VatskaId, n: number, t = ledigFor(s, v), ag?: number) {
  if (!t || n <= 0) return undefined;
  urHanden(t);
  t.inne = { v, n: Math.min(karRymmer(t), n), t: s.now }; // t = när den gjordes (saften håller två dygn)
  if (ag !== undefined) { if (ag !== t.agare) t.inne.ag = ag; }
  else if (kyrkans(t)) t.agare = BYN; // kyrkans tomma kruka som fylls igen blir byns (steg 10.3.23)
  return t;
}
// n av vätskan v tas ur behållarna; en tömd behållare blir kvar där den stod. Ger hur mycket som togs
// det som tas ur krukorna räknas som förbrukat (val.ts sätter kroken, eftersom förrådsmålen läses efter den här filen)
export const vatskaKrok = { tagen: (_s: State, _v: string, _n: number) => undefined as void };
export function taVatska(s: State, v: VatskaId, n: number) {
  vatskaKrok.tagen(s, v, n); // dryckerna följer förbrukningen (steg 10.2.12, forradsmal.ts)
  let kvar = n;
  for (const t of tingOf(s)) {
    if (kvar <= 0) break;
    if (t.inne?.v !== v || kyrkans(t) || !tingNas(s, t)) continue; // samma behållare som vatskaAv räknar
    const d = Math.min(kvar, t.inne.n);
    t.inne.n -= d; kvar -= d;
    if (t.inne.n <= 0) t.inne = undefined;
  }
  return n - kvar;
}

// en gång i timmen (steg.ts): en vätska som har en hållbarhet (saften) och är äldre än den hälls ut, och krukan blir tom
export function vatskorTimme(s: State) {
  for (const t of tingOf(s)) {
    const v = t.inne?.v, h = v ? (VATSKOR[v] as VatskaDef).haller : undefined;
    if (h === undefined || t.inne!.t === undefined || s.now - t.inne!.t < h * DAY) continue;
    count(s, v === 'saft' ? 'saftSur' : 'vatskaUthalld', t.inne!.n); t.inne = undefined;
  }
}
// drycken hemma (steg 10.2.34, 10.7.23): den som valt att dricka (handlingen dryck, torst.ts och val.ts) dricker det hen helst vill
// ha av det byn har (dryckFor), eller drycken k hen valt. Allt drycken gör står i dess rad i VATSKOR: törsten, värmen, näringen,
// ruset och tanken
export const DRYCKER = (Object.keys(VATSKOR) as VatskaId[]).filter(k => (VATSKOR[k] as VatskaDef).dryck);
export const dryckAv = (v: string) => (VATSKOR[v as VatskaId] as VatskaDef | undefined)?.dryck;
// krukan att dricka ur: vattnet bara ur en lerkruka (vattnet i säckarna bärs till fälten och till den som inte kan gå, torst.ts)
const dryckKarl = (s: State, v: VatskaId) => v === 'vatten' ? vattenKruka(s) : medVatska(s, v);
export function drickHemma(s: State, p: Person, k?: string) {
  const v = (k ?? dryckFor(s, p)) as VatskaId | undefined, d = v && dryckAv(v);
  if (!v || !d) return;
  if (v === 'te') return drickTe(s, p); // teet hjälper också mot sjukdomen (TE)
  if (d.alkohol) { if (drickAlkohol(s, p, v)) { p.torst = Math.min(1, p.torst + d.slacker); specialTanke(s, p, { [v]: 1 }); } return; }
  const t = dryckKarl(s, v);
  if (!t?.inne) return;
  if (v === 'vatten') { t.inne.n -= 1; if (t.inne.n <= 0) t.inne = undefined; } else taVatska(s, v, 1);
  drack(s, p, v, d);
}
// det en del av drycken gör med den som dricker
function drack(s: State, p: Person, v: VatskaId, d: DryckDef) {
  p.torst = Math.min(1, p.torst + d.slacker);
  varm(p, d.varm);
  if (d.mat) { const n = naringOf(p); n.protein = Math.min(1, n.protein + (d.mat.protein ?? 0)); n.fett = Math.min(1, n.fett + (d.mat.fett ?? 0)); p.hunger = mattnad(n); }
  if (d.tanke) tanke(p, 'dryck', s.now, { text: d.tanke[0], v: d.tanke[1], tid: d.tanke[2] * HOUR });
  count(s, d.stat); specialTanke(s, p, { [v]: 1 }); // byns egen dryck (steg 10.7.29)
  if (d.forsta && forstaGang(s, v + 'Forsta')) log(s, d.forsta.replace('{namn}', p.name), 'world', [p.id]);
}
// den dryck p helst vill ha mot törsten av det byn har: värdet i raden och smaken (smakOf) avgör, aldrig radernas ordning. Den
// som fryser vill hellre ha det som värmer (DRYCK.varmDrar), och den som följer budet Inget rus tar ingen dryck med alkohol
export function dryckFor(s: State, p: Person): string | undefined {
  let bast: string | undefined, bv = -Infinity, bud: boolean | undefined;
  const barn = ageOf(p, s.now) < ALDER.vuxen;
  for (const k of DRYCKER) {
    const d = dryckAv(k)!, t = d.torst;
    if (t === undefined || !dryckKarl(s, k)) continue;
    if (d.alkohol && (bud ??= ingetRus(s, p))) continue;
    const v = t * (d.alkohol && barn ? DRYCK.barnStark : 1) + DRYCK.smak * (p.smak?.['m:' + k] ?? 0) + (d.varm && p.warm < KROPP.fryser ? DRYCK.varmDrar : 0); // en stark dryck är mindre värd för ett barn (steg 16.1.87)
    if (v > bv || v === bv && bast !== undefined && k < bast) { bv = v; bast = k; }
  }
  return bast;
}
// den dryck med alkohol p helst tar på kvällen (rus.ts): kvällens värde och smaken
export function kvallsVal(s: State, p: Person): VatskaId | undefined {
  let bast: VatskaId | undefined, bv = -Infinity;
  for (const k of DRYCKER) {
    const d = dryckAv(k)!;
    if (d.kvall === undefined || !d.alkohol || !medVatska(s, k)) continue;
    const v = d.kvall + DRYCK.smak * (p.smak?.['m:' + k] ?? 0);
    if (v > bv || v === bv && bast !== undefined && k < bast) { bv = v; bast = k; }
  }
  return bast;
}
// vattnet i en lerkruka (av snön, steg 10.2.50); vattnet i säckarna bärs till fälten och till den som inte kan gå (torst.ts)
const vattenKruka = (s: State) => tingOf(s).find(t => t.inne?.v === 'vatten' && t.inne.n > 0 && !!krukaAv(t.k) && tingNas(s, t));
// en vätska med fältet vidEld (snön) smälter medan krukan står vid en eld som brinner (KRUKA.nara), inte när det brinner någon annanstans
// i byn (steg 16.3.211). Tiden där räknas varje minut (eldTid i kruka.ts), så att den står still när elden slocknat
const smalter = (t: Ting) => t.inne && (VATSKOR[t.inne.v] as VatskaDef).vidEld;
vatskaVidEld.f = (s, t) => !!smalter(t) && vidBrinnande(s, t);
vatskaVidEld.tid = (s, t, dt) => { if (smalter(t)) { t.inne!.eld = (t.inne!.eld ?? 0) + dt; snoSmalt(s, t); } };
torstDryck.finns = s => DRYCKER.some(k => dryckAv(k)!.torst !== undefined && !!dryckKarl(s, k));
torstDryck.drick = (s, p, k) => drickHemma(s, p, k);
// snön smälts i en lerkruka vid elden (steg 10.2.50 och 16.3.211): den törstige går till krukan, fyller den med snö och bär den till den
// närmaste elden som brinner, där den ställs på en fri ruta. När snön stått där så länge det tar att smälta den (TORST.snoMin) är den
// vatten. Den som väntat vid krukan dricker, och resten av vattnet blir kvar i krukan
// krukan p tar: en med snö i som ingen annan är på väg till eller väntar vid (den som avbröts ställde den där hen var), annars den
// minsta lediga; hen ska kunna gå till den, och vid elden ska det finnas en fri ruta att ställa den på
torstDryck.snoKruka = (s, p) => {
  const f = ELDARBETEN.smalta!.eld(s, p);
  if (!f) return undefined;
  for (const t of [...tingOf(s).filter(q => smalter(q) && !!krukaAv(q.k) && tingLedigt(s, q, p)).sort((a, b) => rank(p, a) - rank(p, b)), ...ledigaFor(s, 'sno', p)]) {
    if (upptagen(s, p, 'smalta', t.id)) continue;
    const at = ledigRuta(s, t);
    if (nasTill(s, p, at.x, at.y) && (vidBrinnande(s, t) || rutaVidEld(s, f, at.x, at.y))) return { id: t.id, x: at.x, y: at.y };
  }
  return undefined;
};
torstDryck.krukSaknas = s => krukSaknas(s);
// krukan p kom till, om den står kvar där
const krukaVid = (s: State, p: Person, id?: number) => { const t = tingOf(s).find(q => q.id === id); return t && ingenHar(t) && t.x !== undefined && tingNas(s, t) && Math.hypot(t.x + 0.5 - p.x, t.y! + 0.5 - p.y) <= 2 ? t : undefined; };
torstDryck.snoIn = (s, p, id) => {
  const h = tingOf(s).find(q => q.id === id && q.hos !== undefined);
  if (h && (smalter(h) || ledigaFor(s, 'sno', p).includes(h)) && tingLedigt(s, h, p)) { const at = ledigRuta(s, h); urHanden(h); h.x = at.x; h.y = at.y; } // krukan blev kvar i någons hand: hen får den där hen gick för att ta den (snoKruka, steg 16.3.446)
  const t = krukaVid(s, p, id);
  if (t && ledigaFor(s, 'sno', p).includes(t)) {
    fyllVatska(s, 'sno', karRymmer(t), t);
    if (forstaGang(s, 'snoKruka')) log(s, `${p.name} fyllde en lerkruka med snö för att smälta den vid elden.`, 'world', [p.id]);
  }
  return t?.inne && (smalter(t) || t.inne.v === VATSKOR.sno.vidEld.blir) ? t.id : undefined;
};
torstDryck.snoDrick = (s, id) => { const t = tingOf(s).find(q => q.id === id); if (t?.inne?.v !== VATSKOR.sno.vidEld.blir || !ingenHar(t) || !tingNas(s, t)) return false; t.inne.n -= 1; if (t.inne.n <= 0) t.inne = undefined; return true; };
// det i krukan t har smält: den har stått så länge det tar vid en eld som brinner
function snoSmalt(s: State, t: Ting) {
  const d = smalter(t);
  if (!d || (t.inne!.eld ?? 0) < d.min() * 60) return;
  t.inne = { v: d.blir as VatskaId, n: t.inne!.n, t: s.now }; count(s, 'snoSmalt');
}
// p väntar vid krukan t tills det i den har smält
function vantaVid(s: State, tk: Task, t: Ting) {
  tk.phase = 'do'; tk.until = s.now + Math.max(1, smalter(t)!.min() * 60 - (t.inne!.eld ?? 0)) * SEC;
  tk.why = 'Är törstig och smälter snö i en kruka vid elden';
}
// framme vid krukan (START i steg.ts): den fylls med snö
export function snoStart(s: State, p: Person, tk: Task) { tk.ref = torstDryck.snoIn(s, p, tk.ref); return TORST.fyllSek * SEC; }
// krukan är fylld, eller tiden vid elden är slut (KLAR i steg.ts): står den inte vid en eld som brinner bärs den dit, är snön kvar
// väntar hen, och är den vatten dricker hen. Brinner ingen eld väljer hen på nytt, och tänder den då först (eldForst i eld.ts)
export function snoKlar(s: State, p: Person, tk: Task) {
  const t = krukaVid(s, p, tk.ref);
  if (t && smalter(t)) {
    if (vidBrinnande(s, t)) return vantaVid(s, tk, t);
    if (ELDARBETEN.smalta!.eld(s, p)?.lit && krukaMotEld(s, p, tk, t, 'Bär en kruka med snö till elden')) return;
  }
  drick(s, p, tk);
}
// framme vid elden med krukan (LAMNA i steg.ts): den ställs där, och hen väntar medan snön smälter
export function snoFram(s: State, p: Person, tk: Task) {
  slappKruka(s, tk, p, tk.tx, tk.ty);
  const t = krukaVid(s, p, tk.ref);
  if (t && smalter(t) && vidBrinnande(s, t)) vantaVid(s, tk, t); else p.task = undefined;
}
import { TORST, drick, dryckKrok as torstDryck, nasTill, karKrok, villSmalta } from './torst';
import { ELDARBETEN } from './eldarbeten';
import { tingNas, ledigRuta } from './lager';
karKrok.rymmer = karRymmer; // kärlet vattnet hämtas i till recepten fylls upp till det det rymmer (steg 16.3.100)
import { mattnad, naringOf } from './naring';
// vinet och ölet för berusningen (rus.ts, steg 9.6.14)
alkoholKrok.finns = (s, v) => !!medVatska(s, v);
alkoholKrok.ta = (s, v) => taVatska(s, v, 1) > 0;
alkoholKrok.kv = (s, v) => medVatska(s, v)?.inne?.q ?? 2; // kvaliteten i behållaren som det tas ur först (mognaden, tunna.ts)
alkoholKrok.alkohol = v => dryckAv(v)?.alkohol ?? 0;
alkoholKrok.syn = v => dryckAv(v)?.syn ?? 0;
alkoholKrok.synAv = v => dryckAv(v)?.synAv as import('./syner').RusmedelId | undefined;
synVatska.av = vatskaAv; synVatska.ta = (s, v) => { taVatska(s, v, 1); }; synVatska.kar = medVatska; // bolmörtsdrycken (steg 15.6.2, syner.ts) // bolmörtsölet ger syner (steg 15.6.2, syner.ts)
alkoholKrok.namn = v => VATSKOR[v].namn;
alkoholKrok.drycker = () => DRYCKER.filter(k => dryckAv(k)!.alkohol);
alkoholKrok.kvall = kvallsVal;
import { alkoholKrok, drickAlkohol, ingetRus } from './rus';
import { specialTanke } from './special';
// oljelampan på bordet fylls med en brännolja (steg 12.4.2, ljus.ts), när arbetet är klart (KLAR.fyll_lampa i steg.ts): lampan på möbeln task.ref
export function fyllLampa(s: State, p: Person, tk: { ref?: number }) {
  const l = (s.ljus ?? []).find(x => x.st === tk.ref), b = l && LJUSSORTER[ljusSort(l)]?.bransle;
  if (!l || !b || l.c > 1e-9 || taVatska(s, b, 1) < 1) return;
  l.c = 1; count(s, 'lampaFylld');
  if (forstaGang(s, 'lampaFylldForsta')) log(s, `${p.name} fyllde oljelampan med brännolja igen.`, 'world', [p.id]);
}
import { LJUSSORTER, ljusSort } from './ljus';
import { mognarI } from './tunna';
// ---------- lerkrukorna byn vill ha (steg 16.3.209, Arbetsstationer och möbler: En kruka till allt) ----------
// En vätska hör till den behållare som står först i dess rad (i): salvan till näveraskan, vinet till lerkrukan. slagFor ger det
// minsta slaget av den behållaren som rymmer n av vätskan, annars det största
export function slagFor(v: VatskaId, n = 1) {
  const hem = passarI(v).filter(k => gruppOf(k) === gruppOf(VATSKOR[v].i[0])).sort((a, b) => karRymmerAv(a) - karRymmerAv(b));
  return hem.find(k => karRymmerAv(k) >= n) ?? hem[hem.length - 1];
}
// vätskorna byn gör, en rad per vätska i VATSKOR som den fyller i en behållare åt gången: per = så mycket en omgång ger, vill = så
// mycket byn vill ha i förrådet (0 när ingen kan göra den). Raderna sätts där vätskan görs (TILLVERKA i projekt.ts, bryggden i brygg.ts)
export const VATSKEMAL: Partial<Record<VatskaId, { per: number; vill: (s: State) => number }>> = {};
// lerkrukorna till vätskorna byn vill ha i förrådet, en rad per vätska med slaget (slagFor): en per omgång, eller fler när omgången
// inte ryms i en. Det som redan ligger i andra behållare (vinet i tunnan) behöver ingen kruka
function vatskeKrukor(s: State) {
  const r: { v: VatskaId; k: string; n: number }[] = [];
  for (const v of Object.keys(VATSKEMAL) as VatskaId[]) {
    const m = VATSKEMAL[v]!, k = slagFor(v, m.per), mal = krukaAv(k) ? m.vill(s) : 0;
    if (mal <= 0) continue;
    const annat = tingOf(s).reduce((a, t) => a + (t.inne?.v === v && !krukaAv(t.k) && tingNas(s, t) ? t.inne.n : 0), 0);
    const n = Math.ceil((mal - annat) / Math.min(m.per, karRymmerAv(k)) - 1e-9);
    if (n > 0) r.push({ v, k, n });
  }
  return r;
}
vatskeKrukKrok.krukor = s => vatskeKrukor(s).reduce((n, r) => n + r.n, 0);
const krukorTill = (v: VatskaId) => passarI(v).filter(k => krukaAv(k)); // lerkrukorna vätskan ryms i, den minsta först
// slaget byn har för få av mot de vätskorna: varje vätska räknar krukorna den redan ligger i och sedan de tomma som passar den
// (också de som torkar och bränns), den som passar i minst antal slag först, i den minsta som finns; en mindre kruka än den minsta som
// passar kan inte ta emot den
export function vatskeSlag(s: State) {
  const passar = krukorTill, brist: Record<string, number> = {};
  const krukor = tingOf(s).filter(t => krukaAv(t.k) && !kyrkans(t) && tingNas(s, t)), tomma: Record<string, number> = {};
  for (const t of krukor) if (!t.inne && !t.vaxt && !t.kok) tomma[t.k] = (tomma[t.k] ?? 0) + 1;
  for (const { v, k, n } of vatskeKrukor(s).sort((a, b) => passar(a.v).length - passar(b.v).length)) {
    let kvar = Math.max(0, n - krukor.filter(t => t.inne?.v === v).length);
    for (const q of passar(v)) { const d = Math.min(kvar, tomma[q] ?? 0); if (d > 0) { tomma[q] -= d; kvar -= d; } }
    if (kvar > 0) brist[k] = (brist[k] ?? 0) + kvar;
  }
  return flestAv(brist);
}
const flestAv = (n: Record<string, number>): string | undefined => Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1))[0];
// arbetena som väntar just nu bara för att ingen behållare är ledig, en rad per sorts arbete: slaget som fattas, hur många arbeten
// och vätskan, om vilken behållare som helst som passar den duger (recepten i projekt.ts, mjölkningen i boskap.ts, tappningen i
// brygg.ts och snön här)
export interface KarArbete { k: string; n: number; v?: VatskaId }
export const KARARBETEN: Record<string, (s: State) => KarArbete[]> = {
  sno: s => { const n = ledigFor(s, 'sno') ? 0 : living(s).filter(p => !p.gast && villSmalta(s, p)).length; return n ? [{ k: slagFor('sno'), n, v: 'sno' }] : []; },
};
// krukorna som arbetena väntar på, per slag: hur många som fattas, eller 0 när nog många är på väg. En kruka som är formad men torkar
// eller bränns är på väg: varje sådan täcker ett arbete som den passar, och det som passar i minst antal slag får sin först
function krukVantas(s: State) {
  const pa: Record<string, number> = {}, fattas: Record<string, number> = {}, passar = (a: KarArbete) => a.v ? krukorTill(a.v) : [a.k];
  for (const t of tingOf(s)) if (krukaAv(t.k) && t.ler !== undefined && tingNas(s, t)) pa[t.k] = (pa[t.k] ?? 0) + 1;
  for (const a of Object.values(KARARBETEN).flatMap(f => f(s)).filter(a => krukaAv(a.k)).sort((a, b) => passar(a).length - passar(b).length)) {
    let kvar = a.n;
    for (const q of [a.k, ...passar(a)]) { const d = Math.min(kvar, pa[q] ?? 0); if (d > 0) { pa[q] -= d; kvar -= d; fattas[q] ??= 0; } }
    if (kvar > 0) fattas[a.k] = (fattas[a.k] ?? 0) + kvar;
  }
  return fattas;
}
const krukorAv = (s: State, k: string, raknas?: (t: Ting) => boolean) => tingOf(s).reduce((n, t) => n + (t.k === k && tingNas(s, t) && (!raknas || raknas(t)) ? 1 : 0), 0);
// byn minns behovet när ett arbete inte hittar någon ledig kruka, som facklorna (facklaSaknas i ljus.ts): så många krukor som byn då
// behövde, de den har (eller vill ha i alla fall, krukGrund) och de som fattas, och så många av varje slag. Är nog många på väg fattas
// ingen: behovet är då det det var, inte större för att krukorna blivit fler, och byn minns det tills arbetet fått sin kruka. Räknas
// en gång i timmen (TAKTER) och när någon som är törstig inte har någon kruka att smälta snö i (drickVal i torst.ts)
export function krukSaknas(s: State) {
  const gamla = s.krukBehov ?? [];
  if (gamla.some(b => b[0] === s.now)) return; // räknat i samma ögonblick
  const fattas = krukVantas(s), slag = Object.keys(fattas), n = slag.reduce((a, k) => a + fattas[k], 0);
  if (!slag.length) return;
  const antal = n && Math.max(tingOf(s).filter(t => krukaAv(t.k) && tingNas(s, t)).length, krukGrund(s)) + n;
  const nya = slag.map((k): KrukBehov => [s.now, fattas[k] ? antal : gamla.filter(b => b[2] === k).pop()?.[1] ?? 0, k, krukorAv(s, k) + fattas[k]]);
  // det som är äldre än ett dygn, eller där det nya behovet av samma slag är minst lika stort, tas bort
  s.krukBehov = [...gamla.filter(b => b[0] > s.now - DAY && !nya.some(q => q[2] === b[2] && q[1] >= b[1] && q[3] >= b[3])), ...nya];
  fragaAndrad(s); // byn vill ha fler krukor: valet som pågår frågar om
  if (n) count(s, 'krukaSaknad', n);
}
// hur stor del av krukorna av slaget k byn saknar av dem arbetena behövde det senaste dygnet: bara de som raknas godtar,
// för den som bränner en (de färdiga och de som är på väg till elden), eller alla, också de som torkar (n: antalet)
const slagBrist = (s: State, k: string, raknas?: (t: Ting) => boolean) => { let n = 0; for (const b of s.krukBehov ?? []) if (b[2] === k && b[0] > s.now - DAY) n = Math.max(n, b[3]); const d = n - krukorAv(s, k, raknas); return d > 0 ? { n: d, del: d / n } : { n: 0, del: 0 }; };
krukSlagKrok.brist = (s, k, raknas) => slagBrist(s, k, raknas).del;
// slaget byn saknar (SLAGVILL i redskap.ts): det som har störst brist, samma brist som den som formar och den som bränner krukan väger
// (krukaBrist i kruka.ts, steg 16.3.445), och av två lika det som flest fattas av, eller det som står först i behoven: det äldsta, eller
// det vars arbete passar i minst antal slag (krukVantas). Krukorna som torkar och bränns räknas med. Annars det som vätskorna byn
// vill ha i förrådet har för få av
export function krukSlag(s: State) {
  const n: Record<string, number> = {}, del: Record<string, number> = {};
  for (const [, , k] of s.krukBehov ?? []) { const d = slagBrist(s, k); if (d.n > 0) { n[k] = d.n; del[k] = d.del; } }
  return Object.keys(n).sort((a, b) => del[b] - del[a] || n[b] - n[a])[0] ?? vatskeSlag(s);
}
// ---------- osten (steg 12.4.7) ----------
// mjölken som annars skulle surna: den del av en vätska med hållbarhet som stått mer än OSTEN.surnar av sin tid
export const OSTEN = balans('osten', { surnar: 0.5 });
export const surnarSnart = (s: State, v: VatskaId) => { const h = (VATSKOR[v] as VatskaDef).haller; return h === undefined ? 0 : tingOf(s).reduce((n, t) => n + (t.inne?.v === v && !kyrkans(t) && tingNas(s, t) && t.inne.t !== undefined && s.now - t.inne.t >= OSTEN.surnar * h * DAY ? t.inne.n : 0), 0); };
// en behållare av sorten k som blir ledig när n av vätskan v tas: tom, eller med högst n av v i
export const karSomBlirLedig = (s: State, k: string, v?: string, n = 0, p?: Person) => forstAv(p, tingOf(s).filter(t => t.k === k && !t.vaxt && !t.kok && t.ler === undefined && !kyrkans(t) && (!t.inne || t.inne.v === v && t.inne.n <= n) && tingLedigt(s, t, p)));
// n av vätskan v tas, ur behållaren forst först
export function taVatskaFran(s: State, v: VatskaId, n: number, forst?: Ting) {
  let kvar = n;
  if (forst?.inne?.v === v) { const d = Math.min(kvar, forst.inne.n); forst.inne.n -= d; kvar -= d; vatskaKrok.tagen(s, v, d); if (forst.inne.n <= 0) forst.inne = undefined; }
  return n - kvar + (kvar > 0 ? taVatska(s, v, kvar) : 0);
}
import { tanke } from './tankar';
import { synVatska } from './syner';
