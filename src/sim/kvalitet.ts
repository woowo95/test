import { balans } from './balans';
import { alive, byId, count, franMitt, livet, log } from './folk';
import { UPPV, upplev } from './uppvaxt';
import { gauss } from './slump';
import { HOUR, Person, Skill, State } from './typer';
import { handelse } from './rykten';
import { SakMinne, sakMinne, verkFalt } from './berattelser';
import { kronikaBer } from './historik';
import { gudHandelse } from './religion';
import { SAKER } from './saker';
import { STATIONER } from './stationer';
import { notis } from './notiser';
import { tanke } from './tankar';
// skicklighetens tal (steg 13.9.8, kunna.ts): de ligger här så att kvaliteten inte behöver läsa kunna.ts
//
// Ur den långa kodkartan (steg 16.1.47):
// Kvalitet (sedan v103, steg 2.2.2). `rullaKvalitet(s, p, bank)` efter hantverk, den egna slumpföljden `kvalitet` och
// bänken; `nyKvalitet` sätter `q` på tinget eller möbeln när den blir klar (`toolDone` i redskap.ts, `finishStation` för
// möbler, inte stationer), ger görarens tanke och loggar mästerverken. `kvOf`/`kvHaller`/`kvVarde`/`kvEffekt`: utan `q`
// är saken normal (äldre sparfiler). Slitaget delas med `kvHaller` (`wearTool`, `wearStore`, `slitageNu`), värdet gånger
// `kvVarde` (`tingVarde`, byten i behov.ts), och `kvEffekt` gäller det redskapet i handen ger i arbetet (`workStep`),
// kläders värme (`kladVarme`), vilan i bädden och glädjen vid bordet (`bordVid`). Märket (`kvSvg` i ikoner.ts,
// `kvMark`/`kvText` i ui/hjalp.ts) syns i utrustningen, förrådslistan och inforutorna; på kartan bara en gnista på
// mästerverken (`glans` i ui/foremal.ts). Scenariot `kvalitet`
export const KUNTAL = balans('kunna', {
  mitt: 5, // den vanliga skickligheten: den som har så här mycket arbetar i receptets tid och gör normala saker
  fartSteg: 10, // så här mycket mer skicklighet än mitt ger dubbelt så fort, när kunnandet är 1 ...
  fartMin: 0.4, fartMax: 2.5, // ... och farten stannar mellan de här
});
// ett-ord (ett rep, ett bord) bland sakerna och möblerna
const arEtt = (k: string) => !!(SAKER[k]?.ett ?? (STATIONER as Record<string, { ett?: true }>)[k]?.ett);

// ---------- kvaliteten (steg 2.2.2) ----------
// Det någon gör blir olika bra: usel, slarvig, normal, fin, mästerverk eller ett perfekt mästerverk (★). Kvaliteten följer
// görarens färdighet i hantverk och lite slump; vid slöjdbänken blir det lite bättre. Den sätts en gång, när saken blir
// klar, och står i tinget eller möbeln som q (index i KVALITET; utan q är saken normal, som allt från före v103).
// Kvalitet har redskap och vapen, kläder och utrustning (bälte, vattensäck, korg) och möbler (mobel i stationer.ts).
// Stationerna (slaktbänk, slöjdbänk, grill, tork, latrin, brasa) har ingen kvalitet (Björn efter v102: det påverkar för
// mycket), inte heller råvaror; husen och maten kan få det senare.
// Vad den gör: hur länge saken håller (haller delar slitaget), vad den är värd (varde, i byten och arv), hur bra den
// fungerar (effekt: vad redskapet ger i arbetet, hur varma kläderna är, hur gott man sover i bädden och hur glad man blir
// av bordet) och görarens humör. Skillnaden mellan slarvig och mästerverk är liten; usel håller mycket kort tid och är
// nästan inget värd, och det perfekta mästerverket har en extra stor bonus som inte följer de andra.
// Senare (3.4.3): byn minns mästerverken och skrattar åt de usla.
export const KV = balans('kvalitet', {
  kunnig: 12, // färdigheten i hantverk delas med detta: 0 = ingen färdighet, 1 = kunnig
  brus: 0.3, // slumpen: högst så här mycket upp eller ner (oftast mycket mindre)
  smid: 0.1, // den smidiga gör finare arbete: så här mycket gånger (smidigheten − 10) / 10 (steg 3.7.6)
  grans: [0, 0.25, 0.85, 1.3, 1.9], // gränserna mellan nivåerna: under den första usel, sedan slarvig, normal, fin, mästerverk och ★
  haller: [0.3, 0.85, 1, 1.15, 1.3, 2], // hur länge saken håller (slitaget delas med detta), per nivå
  varde: [0.25, 0.8, 1, 1.3, 1.8, 4], // vad den är värd
  effekt: [0.85, 0.95, 1, 1.05, 1.1, 1.3], // hur bra den fungerar
  glad: [-0.04, -0.01, 0, 0.03, 0.06, 0.12], // görarens humör av det hen gjort ...
  gladTim: 24, // ... i så många timmar
});
// nivåerna: namnet, orden för arbetet i en mening (beskrivningen av kläderna, steg 16.3.284) och tanken hos den som gjorde saken. Symbolerna ritas i gränssnittet (kvSvg i ikoner.ts)
export const KVALITET = [
  { namn: 'Usel', arbete: 'ett uselt arbete', tanke: 'Skäms över sitt usla arbete' },
  { namn: 'Slarvig', arbete: 'ett slarvigt arbete', tanke: 'Slarvade med arbetet' },
  { namn: 'Normal', arbete: 'ett vanligt arbete', tanke: '' },
  { namn: 'Fin', arbete: 'ett fint arbete', tanke: 'Nöjd med sitt fina arbete' },
  { namn: 'Mästerverk', arbete: 'ett mästerverk', tanke: 'Stolt över sitt mästerverk' },
  { namn: 'Perfekt mästerverk', arbete: 'ett perfekt mästerverk', tanke: 'Gjorde ett perfekt mästerverk' },
] as const;
export const NORMAL = 2, FIN = 3, MASTERVERK = 4, PERFEKT = 5;

// saken (ett ting eller en möbel) har kvaliteten q; utan q är den normal
export const kvOf = (t?: { q?: number }) => t?.q ?? NORMAL;
export const kvHaller = (t?: { q?: number }) => KV.haller[kvOf(t)];
export const kvVarde = (t?: { q?: number }) => KV.varde[kvOf(t)];
export const kvEffekt = (t?: { q?: number }) => KV.effekt[kvOf(t)];
export const kvNamn = (t?: { q?: number }) => KVALITET[kvOf(t)].namn;

// hur bra det blir som p gör nu: färdigheten, slumpen (kvalitetens egen följd) och stationen (dess tal kv i STATIONER, steg
// 9.4.9: för hand och vid elden 0, en bättre station mer)
// skill = färdigheten som gör det (skriften, steg 10.6.7: berättandet eller skaldskapet), annars hantverket
// vikt = hur mycket skickligheten betyder för saken (kunnaVikt i kunna.ts, steg 13.9.8): vid 0 gör alla som den vanliga
export function rullaKvalitet(s: State, p: Person, station: number, skill: Skill = 'hantverk', vikt = 1) {
  const v = (KUNTAL.mitt + vikt * ((p.skill[skill] ?? 0) - KUNTAL.mitt)) / KV.kunnig + gauss(s, 'kvalitet', p) * KV.brus + station + KV.smid * franMitt(p, 'smidighet', s.now);
  let q = 0;
  while (q < KV.grans.length && v >= KV.grans[q]) q++;
  return q;
}
// saken t blev klar och fick sin kvalitet: görarens humör, byns statistik, loggen och krönikan för mästerverken och berättelsen.
// namn = så som det står mitt i en mening: en sak med gemener, en skrifts titel med sina egennamn (boken om Ygkels by, titelIMening i skrift.ts, steg 16.3.663).
// text = det är texten i en skrift som får kvaliteten, inte ett ting: den har titeln som namn och inget sakminne (ingen ristad bild)
export function nyKvalitet(s: State, p: Person, t: { id: number; k: string; q?: number; ber?: SakMinne; text?: true }, station: number, namn: string, skill: Skill = 'hantverk', vikt = 1) {
  const q = t.q = rullaKvalitet(s, p, station, skill, vikt), k = KVALITET[q];
  if (!t.text && (q >= MASTERVERK || q === 0 || (q >= FIN && SAKER[t.k]?.bildyta))) sakMinne(s, p, t); // det berättelsen om saken behöver (steg 3.9.4); en bildyta målas från fin (steg 10.7.1)
  count(s, 'kv_' + q);
  if (KV.glad[q]) tanke(p, 'kvalitet', s.now, { text: k.tanke, v: KV.glad[q], tid: KV.gladTim * HOUR });
  if (q >= MASTERVERK) {
    const ett = q === PERFEKT ? 'ett perfekt mästerverk' : 'ett mästerverk';
    notis(s, 'masterverk', `${p.name} gjorde ${ett}: ${namn}.`, [p.id]);
    log(s, `${p.name} gjorde ${ett}: ${namn}${t.ber?.namn ? `, som byn kallar ${t.ber.namn}` : ''}.`, 'world', [p.id]);
    kronikaBer(s, 'k_masterverk', t.id, verkFalt(s, p, t, namn)); // byn minns det för alltid (steg 16.3.288)
    // de som ser det blir imponerade (eller avundsjuka) och skrattar åt det usla (steg 3.3.1, 3.4.3), och gudarna märker det (steg 4.1.5)
    handelse(s, p, q === PERFEKT ? 'perfekt' : 'masterverk', undefined, namn); gudHandelse(s, 'hantverk', `mästerverket som ${p.name} gjorde`);
  }
  // många usla eller fina saker, eller ett mästerverk, formar den som gjorde dem (steg 4.1.1.2)
  if (q === 0) { livet(s, p, 'usla'); if (p.liv!.usla >= UPPV.manga) upplev(s, p, 'usla'); }
  if (q >= MASTERVERK) upplev(s, p, 'perfekta', q === PERFEKT ? 'ett perfekt mästerverk' : 'ett mästerverk');
  else if (q > NORMAL) { livet(s, p, 'fina'); if (p.liv!.fina >= UPPV.manga) upplev(s, p, 'perfekta', 'många fina saker'); }
  else if (q === 0) handelse(s, p, 'usel', undefined, (arEtt(t.k) ? 'ett uselt ' : 'en usel ') + namn); // rätt genus (steg 4.5.1.2)
}
// ett mästerverk vars görare är död blir en klenod: byn minns hen genom saken (steg 3.4.3). Ger den döda göraren, annars inget
export function klenod(s: State, t: { q?: number; av?: number }) {
  if (kvOf(t) < MASTERVERK || t.av === undefined) return;
  const p = byId(s, t.av);
  return p && !alive(p) ? p : undefined;
}
