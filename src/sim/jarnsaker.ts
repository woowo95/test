// Järnredskapen (steg 12.2.6, Landskapet och järnet: Järnet: Järnsakerna, Vad en järnyxa kostar). Järnyxan, järnkniven och lien
// är rader i redskapens grupper (yxa, kniv, skara; steg 12.2.5) med högre rang än stensaken, så att de tas före den. De smids i
// smedjan och bara där (handlingen smida, smedja.ts): ett projekt per sak, vars brist är hur stor del av det byn vill ha av
// gruppen som ännu inte är av järn, så att järnet ersätter stenen. Ett järnredskap arbetar tre gånger så fort (redskapets rad
// i arbetet: fart, eller ger där arbetet ger saker), håller fyra till fem gånger så länge (haller) och ger oftare bra kvalitet
// där det som görs har kvalitet (kvalitet). En järnsak kräver också stensakens teknik
//
// Ur den långa kodkartan (steg 16.1.47):
// Järnredskapen (steg 12.2.6, Järnet: Järnsakerna): registret `JARNSAKER` (järnyxan, järnkniven och lien: gruppen,
// stensakens teknik och texterna) och blocket `JARNSAK`. Sakerna står i SAKER med `grupp` och `rang: 1`, recepten i
// RECEPT, och raderna i arbetena (falla `fart: 3`, hugga och klyva `ger: 3`, slakta `fart: 3`) i handlingar.ts, med
// `haller` fyra till fem gånger stensakens. De smids som projekt (en rad per sak med `laggTillProjekt`, bristen
// `jarnBrist`: det byn vill ha av gruppen som ännu inte är av järn) med handlingen `smida` vid städet (HAMTAS.smida
// `smidaHamtas`, KLAR `smidaKlar`). När ett redskap tas i valet (val.ts) blir uppgiftens redskap den sak som togs, om
// arbetet har en rad för den, så att arbetet följer järnsakens tal; fällningens tid delas med `fart` (paborjat.ts),
// slakten med kniven (`bearbeta` och hämtningen), och slåttern med lien (`LIE_FART`). Det som täljs och skärs med kniven
// (receptets verktyg kniv eller `kniv`) får ett tillägg i kvaliteten med järnkniven (`knivKv` i redskap.ts: knivens
// `kvalitet` i slaktens rad gånger `REDSKAP.kvRedskap`). Järnskrotet (steg 12.2.7): `redskapSlitet` (agande.ts) anropar
// `skrotKrok`, som lägger 1 järnskrot per järn i receptet i förrådet; omsmidet (2 skrot till 1 järn, handlingen smida
// med redskapet `jarn`) görs av projektet jarn (brann.ts) före blåsningen när skrotet räcker (`kanSmidaOm`,
// `omsmidUppgift`). Järnvapnen (steg 12.2.8): järnspjutet är en rad i JARNSAKER (gruppen spjut, raderna i jakten och
// fisket), järnskölden en sak i gruppen skold (REDSKAPSGRUPPER) som görs vid snickarbänken som träskölden men före den
// (GORS sorteras på `rang`); i striden ger den `skoldJarn` och `STRID.jarnSkoldSlag` och `jarnSkoldPil`. VAPEN har
// raderna jarnspjut, jarnyxa och jarnkniv. Vapnets kvalitet gör skadan större eller mindre i striden (`Kampe.kv`,
// `STRID.kvSkada`: från 0,6 för ett uselt vapen till 1,8 för ett perfekt, i personKampe och traffa i strid.ts). `harAv`
// (redskap.ts) räknar alla ting i gruppen, också järnsakerna. Vapensmidet (steg 12.2.9): tekniken `vapensmide`, svärdet
// (en rad i JARNSAKER och VAPEN, gruppen svard i REDSKAPMAL), och plaggen `jarnhjalm` och `ringbrynja` av materialet
// `jarn` (slaget metall i klader.ts) med `PlaggDef.station: 'smedja'`; smedjans `gor` och `bara` tar plaggen vars
// station är smedja (`plaggVid` i stationer.ts). Smycket (steg 12.2.10): plagget `spanne` av järn (smycke, i smedjan,
// REDSKAPMAL som halsbandet); silversmycken fanns inga att gå igenom. Isborren (steg 12.2.11): en rad i JARNSAKER
// (smids), den första raden i ISHAL (is.ts, 0,1 minut per cm genom all is); yxan, spjutet och spaden tar sig bara genom
// is upp till `IS.halMax` (30 cm); `halGjort` (fisket i steg.ts, vattnet och att dricka i paborjat.ts) sliter borren,
// som håller `IS.borrHal` hål. Eldstålet (steg 12.2.12): en rad i JARNSAKER och raden eldstal i IGNITERS (typer.ts) med
// fälten `tek` (smedja), `med` (flintan, som kan spricka) och `slits` (400 försök), som `igniterOf` och `tryLight`
// (eld.ts) läser. Sågen (steg 12.5.1): en rad i JARNSAKER (gruppen sag) som ligger vid klyvplatsen (`vid: { sag: 1 }` i
// STATIONER; smeden lägger den där med `nyttVid`, och REDSKAPMAL vill ha en till varje tom plats). Klyvningen har en rad
// för den i ACTS (`fart: 3`, `haller: 300` plankor) utan `tar`, så den tas aldrig med; `redskapVidAct` (stationer.ts)
// ger det redskap vid stationen som går fortast, uppgiften i tillverk (projekt.ts) delar tiden med dess fart och KLAR
// (steg.ts) sliter det med `slitRedskapVid`. Amputationen tar redskapet med det minsta såret ur fälten redskap och stump
// (halsa.ts: sågen, järnkniven, kniven, yxan; raden amputera i VARD). Ullsaxen (steg 12.5.2): en rad i JARNSAKER och i klippningen
// (ACTS.klippa: `fart: 3`, `haller: 400`, slits per får); raden klippa i ARBETEN (val.ts) tar en ledig sax före kniven
// och delar tiden med dess fart, `klippVal` (boskap.ts) godtar kniven eller saxen, och REDSKAPMAL vill ha en när byn har
// får och någon kan smida. Järnnålen (steg 12.5.3): en rad i JARNSAKER i bennålens grupp `nal` (i REDSKAPSGRUPPER, så
// att såret sys och märket görs med den som med bennålen), receptets `ger: 2` ger två nålar i `smidaKlar`, och den slits
// en fjärdedel så fort. Den som syr ett plagg som inte smids och har en ledig järnnål syr `REDSKAP.nalFart` gånger så
// fort (`nalFart` i redskap.ts, som paborjat.ts multiplicerar med stationens fart) och med tillägget `nalKv` i
// kvaliteten, som järnkniven. Järnhackan (steg 12.5.4): en rad i JARNSAKER (stensakens teknik är Byggsten) och i
// brytandet (ACTS.bryta: `fart: 3`, `haller: 150`, slits per sten); projektet byggsten (projekt.ts) tar en ledig hacka
// och delar tiden med dess fart, KLAR.bryta sliter den, och REDSKAPMAL vill ha en när byn planerat något av sten och
// någon kan smida. Järngrytan (steg 12.5.5): en rad i JARNSAKER (stensakens teknik är Lerkruka) och i registret
// `KOKKARL` (matlagning.ts: `satser`, järngrytan 2 och den mellanstora lerkrukan 1). `ledigKruka` tar det kärl som tar
// mest, `kokRecept` ger så många satser som råvarorna räcker till (`KokRecept.satser`), och `kokaKlar` och
// HAMTAS.koka_mat tar råvarorna och ger portionerna gånger satserna. Den slits en femtedel så fort som lerkrukan. Låset
// och den låsta dörren (steg 12.5.6): tekniken `las` (krav Smide och Trädörr, prövas fram i smedjan), låset en rad i
// JARNSAKER med `forrad: true` (en sak i förrådet och inget redskap: `smidaKlar` lägger det där, `jarnBrist` är 0 och
// dörrprojektet ärver bristen till smidet, arv i projekt.ts), och `lasdorr` nästa rad i DORRAR (byggnad.ts) med `last:
// true`. `bommad` (rader.ts) är sann för en låst dörr också när huset är tomt, så att anfallarna och rövarna hugger
// dubbelt så länge, och fången (fangelse.ts) behöver `FANG.lasGanger` gånger trädörrens tid.
import { agareFor } from './tjanst';
import { balans } from './balans';
import { getable, takeMaterial } from './behov';
import { ALDER, ageOf, count, forstaGang, livet, log } from './folk';
import { kronikaBer, personFalt } from './berattelser';
import { Person, State, Task } from './typer';
import { addTool, nTools, skrotKrok } from './agande';
import { addTo, put } from './lager';
import { SAKER } from './saker';
import { actsOf } from './handlingar';
import { knows } from './teknik';
import { kunnaVikt } from './kunna';
import { isKlar, kvVid, nyttVid, stationerOf, vidStation } from './stationer';
import { eldKan } from './stationseld';
import { laggTillProjekt, vapenSpel } from './projekt';
import { villAv } from './forradsmal';
import { satKo } from './stationfalt';
import { amountOf } from './lager';
import { grundvarde } from './varde';
import { FIN, MASTERVERK, kvOf, nyKvalitet } from './kvalitet';
import { gudHandelse, tecken } from './religion';
import { enEtt } from './ord';
import { handelse, vittnen } from './rykten';
import { clamp } from './slump';

export const JARNSAK = balans('jarnsak', {
  ersatt: 0.6, // en järnsak som inte används i något arbete (ACTS.redskap) är värd så här mycket av det som saknas i gruppen (projektets vikt); de andra väger den tid de sparar (redskapVikt i projekt.ts, steg 16.3.314)
  lieFart: 3, // lien slår ängen så här många gånger fortare än skäran (slåttern har ingen redskapsrad)
  omSkrot: 2, // så många järnskrot smids om till ett järn (steg 12.2.7) ...
  omMin: 3, // ... på så här många minuter
});
export const LIE_FART = JARNSAK.lieFart;
// sakerna som smids, gruppen de hör till, stensakens teknik och texten när den smids
export interface JarnsakDef { grupp: string; tek: string; text: string; forsta: string; forrad?: true } // forrad = en sak i förrådet och inget redskap (låset, steg 12.5.6): det smids för det som kräver det (arv i projekt.ts)
export const JARNSAKER: Record<string, JarnsakDef> = {
  jarnyxa: { grupp: 'yxa', tek: 'yxa', text: 'Smider en järnyxa på städet.', forsta: '{namn} smidde byns första järnyxa. Den fäller ett träd på en tredjedel av tiden.' },
  jarnkniv: { grupp: 'kniv', tek: 'kniv', text: 'Smider en järnkniv på städet.', forsta: '{namn} smidde byns första järnkniv.' },
  lie: { grupp: 'skara', tek: 'kniv', text: 'Smider en lie på städet.', forsta: '{namn} smidde byns första lie. Med den slås ängen tre gånger så fort som med skäran.' },
  isborr: { grupp: 'isborr', tek: 'smedja', text: 'Smider en isborr.', forsta: '{namn} smidde byns första isborr. Den borrar genom den tjockaste isen.' }, // steg 12.2.11
  eldstal: { grupp: 'eldstal', tek: 'smedja', text: 'Smider ett eldstål.', forsta: '{namn} smidde byns första eldstål. Mot en flinta ger det gnistor som tänder på ett par försök.' }, // steg 12.2.12
  svard: { grupp: 'svard', tek: 'vapensmide', text: 'Smider ett svärd.', forsta: '{namn} smidde byns första svärd, det första som bara är ett vapen.' }, // steg 12.2.9
  sag: { grupp: 'sag', tek: 'klyvplats', text: 'Smider en såg.', forsta: '{namn} smidde byns första såg. Vid klyvplatsen blir en planka klar på en tredjedel av tiden.' }, // steg 12.5.1
  ullsax: { grupp: 'ullsax', tek: 'kniv', text: 'Smider en ullsax.', forsta: '{namn} smidde byns första ullsax. Med den klipps ett får på en tredjedel av tiden.' }, // steg 12.5.2
  jarnnal: { grupp: 'nal', tek: 'bensyl', text: 'Smider två järnnålar.', forsta: '{namn} smidde byns första järnnålar. Med dem sys kläderna tre gånger så fort.' }, // steg 12.5.3
  jarnhacka: { grupp: 'jarnhacka', tek: 'byggsten', text: 'Smider en järnhacka.', forsta: '{namn} smidde byns första järnhacka. Med den bryts en byggsten på en tredjedel av tiden.' }, // steg 12.5.4
  jarngryta: { grupp: 'jarngryta', tek: 'kruka', text: 'Smider en järngryta.', forsta: '{namn} smidde byns första järngryta. I den kokas dubbelt så mycket mat som i en lerkruka.' }, // steg 12.5.5
  las: { grupp: 'las', tek: 'las', forrad: true, text: 'Smider ett lås.', forsta: '{namn} smidde byns första lås.' }, // steg 12.5.6: till den låsta dörren
  jarnspjut: { grupp: 'spjut', tek: 'flintspjut', text: 'Smider en spets av järn och surrar den på ett skaft.', forsta: '{namn} smidde byns första järnspjut.' }, // steg 12.2.8
};
// smedjan som p kan smida vid nu: färdig, och ässjan brinner eller det finns kol att tända den med
const smedjan = (s: State, p: Person) => stationerOf(s).find(t => t.k === 'smedja' && isKlar(t) && eldKan(s, p, t));
const receptAv = (k: string) => SAKER[k]?.skaffa?.av ?? {};
// p kan smida k: kan smide och stensakens teknik, har en smedja och materialet
export const kanSmida = (s: State, p: Person, k: string) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'smedja') && knows(p, JARNSAKER[k].tek) && !!smedjan(s, p) && Object.entries(receptAv(k)).every(([m, n]) => getable(s, p, m) >= n);
// hur stor del av det byn vill ha av gruppen som ännu inte är av järn
export const jarnBrist = (s: State, k: string) => { if (JARNSAKER[k].forrad) return 0; const g = JARNSAKER[k].grupp, v = villAv(s, g); return v > 0 ? clamp((v - nTools(s, k)) / v, 0, 1) : 0; };
// det som hämtas till städet (HAMTAS i hamtning.ts): materialet i receptet
export const smidaHamtas = (tk: Task) => tk.tool === 'jarn' ? { jarnskrot: JARNSAK.omSkrot } : tk.tool && JARNSAKER[tk.tool] ? { ...receptAv(tk.tool) } : undefined;
const en = (k: string) => `${enEtt(k)} ${SAKER[k]!.namn.toLowerCase()}`; // "en järnyxa"
// smidet är klart (KLAR i steg.ts): materialet tas, och saken blir p:s, med en kvalitet efter smedjan
export function smidaKlar(s: State, p: Person, tk: Task) {
  if (tk.tool === 'jarn') { omsmidKlar(s, p); return; }
  const k = tk.tool, d = k ? JARNSAKER[k] : undefined;
  if (!k || !d || !Object.entries(receptAv(k)).every(([m, n]) => getable(s, p, m) >= n)) return;
  for (const [m, n] of Object.entries(receptAv(k))) takeMaterial(s, p, m, n);
  if (d.forrad) put(s, k, SAKER[k]!.skaffa!.ger ?? 1, { [agareFor(p)]: SAKER[k]!.skaffa!.ger ?? 1 }); // låset läggs i förrådet (steg 12.5.6)
  const q = kvVid(s, p, 'smida');
  for (let i = 0; i < (d.forrad ? 0 : SAKER[k]!.skaffa!.ger ?? 1); i++) { // 1 järn ger 2 järnnålar (steg 12.5.3)
    const t = addTool(s, k, p); t.av = p.id; t.gjord = s.now;
    nyKvalitet(s, p, t, q, SAKER[k]!.namn.toLowerCase(), 'smide', kunnaVikt(p.task?.act ?? 'smida', k)); // det smidda med smidet (steg 13.9.7, 13.9.8)
    if (kvOf(t) >= MASTERVERK) for (const m of [p, ...vittnen(s, p)]) tecken(s, m, 'jarnsak', en(k)); // järnsaken av högsta kvalitet är ett tecken (steg 15.3.7)
    if (kvOf(t) >= FIN) { const ett = !!SAKER[k]!.ett, n = SAKER[k]!.namn.toLowerCase(); handelse(s, p, 'smidde', undefined, kvOf(t) === FIN ? (ett ? 'ett fint ' : 'en fin ') + n : `ett mästerverk, ${ett ? 'ett' : 'en'} ${n}`); } // de som ser det: en smed (steg 15.3.16)
    nyttVid(s, t); // sågen läggs vid klyvplatsen om dess plats står tom, och blir byns (steg 12.5.1)
  }
  livet(s, p, 'jarn', true); // hen har något nytt av järn att tala om (steg 15.2.1)
  if (forstaGang(s, 'smittForsta')) gudHandelse(s, ['hantverk', 'elden'], `${en(k)} som ${p.name} smidde, den första i byn`); // den första smidda saken bekräftar hantverkets eller eldens gud (steg 15.3.7)
  if (forstaGang(s, 'smitt_' + k)) {
    log(s, d.forsta.replace('{namn}', p.name), 'world', [p.id]);
    if (k === 'jarnyxa') kronikaBer(s, 'k_forstaJarnyxa', p.id, personFalt(p)); // byns första järnyxa står i krönikan (steg 15.2.2)
  }
}
// ett projekt per järnsak (projekt.ts): vid städet i smedjan
laggTillProjekt(Object.fromEntries(Object.entries(JARNSAKER).map(([k, d]) => [k, {
  namn: SAKER[k]!.namn, vikt: JARNSAK.ersatt, sparar: actsOf(k).length ? [k] : undefined, // ett järnredskap i ett arbete väger den tid det sparar (redskapVikt, steg 16.3.314)
  spel: vapenSpel(k), // ... och ett järnvapen det som står på spel (steg 16.3.419)
  brist: (s: State) => jarnBrist(s, k),
  kostnad: () => grundvarde(k),
  kan: (s: State, p: Person) => kanSmida(s, p, k),
  recept: (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'smedja') && knows(p, d.tek) && stationerOf(s).some(t => t.k === 'smedja' && isKlar(t)) ? { av: { ...receptAv(k) } } : undefined,
  uppgift: (s: State, p: Person) => { const t = smedjan(s, p); return t && { act: 'smida' as const, text: d.text, min: SAKER[k]!.skaffa!.min!, tool: k, spot: vidStation(t), ref: t.id }; },
  // kön vid smedjan (koKrok.vid, steg 16.3.159): järnsakerna som saknas mot det byn vill ha av gruppen, gånger receptets minuter
  ko: { act: 'smida' as const, get min() { return SAKER[k]!.skaffa!.min!; }, saknas: (s: State) => Math.max(0, Math.ceil(villAv(s, d.grupp) - nTools(s, k) - 1e-9)) },
}])));

// ---------- järnskrotet (steg 12.2.7, Järnet: Järnskrotet) ----------
// En järnsak som går sönder lämnar 1 järnskrot för varje järn i receptet som går på en sak (skrotAv) (redskapSlitet i agande.ts), och 2 järnskrot smids om
// till 1 järn i smedjan på 3 minuter. Omsmidet är ett sätt att få järn: projektet jarn (brann.ts) smider om när skrotet räcker,
// och blåser annars
// Skrotet räknas per sak (steg 12.1.238): receptets järn delat med så många saker receptet ger, avrundat nedåt till hela
// resurser, så att två järnnålar av ett järn inte lämnar två skrot
export const skrotAv = (k: string) => Math.floor((receptAv(k).jarn ?? 0) / Math.max(1, SAKER[k]?.skaffa?.ger ?? 1));
skrotKrok.f = (s, k) => { const n = skrotAv(k); if (n > 0 && SAKER[k]?.redskap) { addTo(s, 'jarnskrot', n); count(s, 'jarnskrot', n); } };
export const kanSmidaOm = (s: State, p: Person) => ageOf(p, s.now) >= ALDER.vuxen && knows(p, 'smedja') && !!smedjan(s, p) && getable(s, p, 'jarnskrot') >= JARNSAK.omSkrot;
export const omsmidUppgift = (s: State, p: Person) => { const t = smedjan(s, p); return t && { act: 'smida' as const, text: 'Smider om järnskrot till järn.', min: JARNSAK.omMin, tool: 'jarn', spot: vidStation(t), ref: t.id }; };
function omsmidKlar(s: State, p: Person) {
  if (getable(s, p, 'jarnskrot') < JARNSAK.omSkrot) return;
  const ag = takeMaterial(s, p, 'jarnskrot', JARNSAK.omSkrot), agare = Object.keys(ag).sort((a, b) => ag[b] - ag[a])[0];
  put(s, 'jarn', 1, agare !== undefined ? { [agare]: 1 } : undefined);
  count(s, 'jarnOmsmitt'); // järnet som smitts om, i historikens tal för järnet byn gjort (steg 15.2.6)
  if (forstaGang(s, 'omsmitt')) log(s, `${p.name} smidde om järnskrot till nytt järn.`, 'world', [p.id]);
}
// skrotets värde (steg 15.1.35, varde.ts): järnet det smids om till minus arbetet att smida om det, delat på skrotet som går åt.
// Skrotet görs inte med någon teknik (nivå 0): det är det som blir kvar
export const skrotUr = (k: string): Ur | undefined => k === 'jarnskrot' ? { av: { jarn: 1 }, min: -JARNSAK.omMin, ger: JARNSAK.omSkrot, niva: 0 } : undefined;
import type { Ur } from './varde';
// kön vid smedjan för omsmidet (KO, steg 16.3.159): omgångarna som skrotet räcker till och som järnet saknas (det byns projekt
// saknar av järnet när förrådet dragits av, projektSaknar; järnet har ingen egen buffert), gånger minuterna för en omgång
satKo({ smida: s => Math.max(0, Math.min(Math.floor(amountOf(s, 'jarnskrot') / JARNSAK.omSkrot), Math.ceil((s.projektSaknar?.jarn?.n ?? 0) - 1e-9))) * JARNSAK.omMin });
