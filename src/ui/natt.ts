// Skymningen och natten (steg 5.1.1.4, "Bildstil" under Gränssnitt i designdokumentet): i stället för en mörk, halvgenomskinlig
// ruta över kartan byts varje färg på marken, i naturen, i husen och på folket mot samma färg ett steg mörkare i paletten i
// skymningen och två steg mörkare på natten (MORKARE i palett.ts). Mellan stegen väljer ett rastermönster (Bayer 4 × 4, en ruta
// per punkt i bilderna) vilket steg punkten får, så att övergången blir jämn utan nya färger. Elden lyser: nära en brinnande
// eld (eller glöd) är mörkret mindre, och det minskar i steg utåt. Mitt i natten (steg 5.1.7.2) är det tre steg mörkare, så
// att nästan allt är kolsvart och bara elden lyser. Bara utseende; filtret gör inget alls på dagen.
// Mörkret ligger i hela steg över kartan (steg 6.8.17): rastret används bara i en smal rand (RAND, en del av kartans bredd) som
// sveper över kartan från öster till väster under SVEP_MS (datorns tid) när mörkret går ett steg. I ljusets kant (eldarna,
// facklorna, ljusen, eldens skuggor och cirkeln kring människorna) blandas färgen steglöst mellan stegen (steg 12.1.170).
//
// Ur den långa kodkartan (steg 16.1.47):
// `stallNatt` anropas från `drawNight` i terrang.ts. Shadern räknar bara så många eldar och människor som finns
// (`uAntalEldar`, `uAntalFolk`) och hoppar över det som inte ändrar punkten (steg 12.1.183) Eldens skuggor (steg
// 12.3.2): strålarna ur `ui/eldskugga.ts` ligger i en liten textur (`uSkugga`, en rad per eld), och bakom en vägg eller
// en stam är eldens ljus svagare
import * as PIXI from 'pixi.js';
import { MAX_ELDAR, MAX_FOLK } from './ljusvy';
import { DJUPNATT, FARGER, MITT_BORJAR, MITT_SLUTAR, MORKARE, heltSteg } from '../palett';
import { MORKER, W, hourOf, lightLevel } from '../sim';
import { platt } from './pixel';
import { SKUGGA, skrivsOm } from './eldskugga';

const RAND = 0.03, SVEP_MS = 60000, SVEP_X = 0.85, SVEP_Y = 0.15; // randens bredd som del av kartan, svepets tid och hur mycket svepet följer kartans bredd och höjd

// MAX_ELDAR, MAX_FOLK och urvalet av ljuskällorna och människorna på skärmen står i ui/ljusvy.ts (steg 16.1.13 och 16.3.398)
const kartBredd = () => W * 16; // kartans bredd i världens punkter; W följer byn som visas, så den frågas varje gång
const SKEN_BORJAR = 1 / 3; // skenet börjar tona ut så här långt ut, som del av räckvidden (steg 12.1.172)
const SKUGGA_LJUS = '0.5'; // så stor del av mörkret eldens ljus inte tar bort i skuggan: ett och ett halvt steg av tre mitt i natten (steg 16.3.397)
// strålarna från eldarna (ui/eldskugga.ts): en rad per eld, längden åt varje håll i åttondels rutor, i röd kanal
const skuggData = new Uint8Array(SKUGGA.hall * MAX_ELDAR * 4).fill(255);
let skuggTex: PIXI.Texture | undefined, filter: PIXI.Filter | undefined; // görs först i webbläsaren (testerna läser filtrets text utan att rita)
// Räkningen per punkt (steg 12.1.183): ljusslingorna slutar vid antalet eldar och människor (uAntalEldar, uAntalFolk), ljuset
// kring människorna räknas inte där elden redan tar bort ett steg eller mer, en punkt utan mörker får bara den närmaste palettfärgen,
// sökningen i paletten slutar vid en exakt träff (palettens färger ligger långt isär) och de mörkare stegen hämtas först när
// punkten har mörker, och Bayer-talet räknas i stället för att slås upp. Bilden blir punkt för punkt densamma som förut (färgerna
// kommer ur samma tal; en palettbild med 8 bitar per färg gav enstaka punkter ett steg av 255 fel i övergången)
// Hela paletten (steg 16.3.386): platserna och varven är lika många som FARGER har färger, så att en ny ramp följer med. Det tredje
// steget av mörker ligger i den fjärde kanalen på de tre andra listorna (uPal.a = rött, uM1.a = grönt, uM2.a = blått), så att
// filtret ryms i de 224 platser som en del grafikkort har för uniforms
export const NATT_FRAG = `
precision highp float;
varying vec2 vTextureCoord;
uniform sampler2D uSampler;
uniform vec4 inputSize;
uniform vec4 outputFrame;
uniform vec4 uPal[${FARGER.length}];
uniform vec4 uM1[${FARGER.length}];
uniform vec4 uM2[${FARGER.length}];
uniform vec2 uPos;
uniform float uSkala;
uniform vec4 uEld[${MAX_ELDAR}];
uniform vec3 uFolk[${MAX_FOLK}];
uniform float uAntalEldar;
uniform float uAntalFolk;
uniform sampler2D uSkugga;
uniform float uHarSkugga[${MAX_ELDAR}];
uniform float uBorjar;
uniform float uKart;
uniform float uRand;
uniform float uFran;
uniform float uTill;
uniform float uSvep;
void main() {
  vec4 c = texture2D(uSampler, vTextureCoord);
  if (c.a < 0.004) { gl_FragColor = c; return; }
  vec3 col = c.rgb / c.a;
  vec2 w = (vTextureCoord * inputSize.xy + outputFrame.xy - uPos) / uSkala;
  // mörkret på kartan i hela steg; öster om randen har det redan gått till det nya steget, och i randen går det jämnt
  float u = 1.0 - (w.x * ${SVEP_X} + w.y * ${SVEP_Y}) / uKart;
  float bas = uFran + (uTill - uFran) * clamp((uSvep * (1.0 + uRand) - u) / uRand, 0.0, 1.0);
  vec2 px = floor(w);
  vec2 q1 = mod(px, 2.0), q2 = mod(floor(px / 2.0), 2.0);
  float bay = 4.0 * (2.0 * q1.x + 3.0 * q1.y - 4.0 * q1.x * q1.y) + 2.0 * q2.x + 3.0 * q2.y - 4.0 * q2.x * q2.y; // Bayer 4 × 4
  // mörkret i hela steg, med raster bara i randen som sveper när mörkret byter steg (steg 6.8.17)
  float lag = floor(min(bas, 2.0));
  float sb = lag + ((min(bas, 3.0) - lag) * 16.0 > bay + 0.5 ? 1.0 : 0.0);
  float ljus = 0.0;
  if (sb > 0.0) for (int i = 0; i < ${MAX_ELDAR}; i++) {
    if (float(i) >= uAntalEldar) break;
    vec4 e = uEld[i];
    float d = length(w - e.xy) / max(e.z, 1.0);
    float li = e.w < 0.0 ? -e.w * (1.0 - smoothstep(uBorjar, 1.0, d)) : e.w * clamp(1.0 - d, 0.0, 1.0);
    // eldens skuggor (steg 12.3.2, ui/eldskugga.ts): bakom en vägg eller en stam är ljuset ett eller två steg svagare, och kanten
    // blandas steglöst som ljusets kant (steg 12.1.170)
    if (e.z > 0.0 && uHarSkugga[i] > 0.5) {
      vec2 dv = w - e.xy;
      float a = fract(atan(dv.y, dv.x) / 6.2831853 + 1.0);
      float r = texture2D(uSkugga, vec2((floor(a * ${SKUGGA.hall}.0) + 0.5) / ${SKUGGA.hall}.0, (float(i) + 0.5) / ${MAX_ELDAR}.0)).r * 255.0;
      if (r < 254.5) li = max(0.0, li - ${SKUGGA_LJUS} * smoothstep(r * ${16 / SKUGGA.per}.0, r * ${16 / SKUGGA.per}.0 + 3.0, length(dv)));
    }
    if (e.z > 0.0) ljus = max(ljus, li);
  }
  // ljuset kring människorna (steg 9.2.69): ett steg ljusare än mörkret i en liten cirkel, som tonar ut i kanten. Där elden
  // redan tar bort ett steg eller mer spelar det ingen roll (folk är högst 1)
  float folk = 0.0;
  if (sb * ljus < 1.0) for (int i = 0; i < ${MAX_FOLK}; i++) {
    if (float(i) >= uAntalFolk) break;
    vec3 f = uFolk[i];
    if (f.z > 0.0) folk = max(folk, clamp(1.6 * (1.0 - length(w - f.xy) / f.z), 0.0, 1.0));
  }
  // ljuset tar bort en andel av mörkret (steg 16.3.397, samma räkning som morkerKvar), så att skenet når lika långt i skymningen
  // som mitt i natten, och i övergången blandas färgen steglöst mellan palettens steg av mörker, utan raster och utan
  // ringar (steg 12.1.170): det enda stället där kartan ritar färger mellan palettens
  float m = clamp(sb - max(sb * ljus, folk), 0.0, 3.0);
  float bd = 1e9;
  vec3 b0 = col, b1 = col, b2 = col, b3 = col;
  if (m <= 0.0) {
    for (int i = 0; i < ${FARGER.length}; i++) { vec3 d = uPal[i].rgb - col; float dd = dot(d, d); if (dd < bd) { bd = dd; b0 = uPal[i].rgb; if (dd < 1e-5) break; } }
    gl_FragColor = vec4(b0 * c.a, c.a); return;
  }
  for (int i = 0; i < ${FARGER.length}; i++) {
    vec3 d = uPal[i].rgb - col;
    float dd = dot(d, d);
    if (dd < bd) { bd = dd; b0 = uPal[i].rgb; b1 = uM1[i].rgb; b2 = uM2[i].rgb; b3 = vec3(uPal[i].a, uM1[i].a, uM2[i].a); if (dd < 1e-5) break; }
  }
  float lo = min(floor(m), 2.0), fr = m - lo;
  vec3 c0 = lo < 0.5 ? b0 : (lo < 1.5 ? b1 : b2), c1 = lo < 0.5 ? b1 : (lo < 1.5 ? b2 : b3);
  vec3 o = mix(c0, c1, fr);
  gl_FragColor = vec4(o * c.a, c.a);
}`;


// färgerna som fyrtal: färgen själv och kanalen k av det tredje steget av mörker (se NATT_FRAG)
const medDjup = (fs: readonly string[], k: number) => { const f = platt(fs), d = platt(MORKARE[3]!); return Float32Array.from({ length: fs.length * 4 }, (_, i) => i % 4 < 3 ? f[(i >> 2) * 3 + i % 4]! : d[(i >> 2) * 3 + k]!); };
export const nattPalett = () => ({ uPal: medDjup(FARGER, 0), uM1: medDjup(MORKARE[1]!, 1), uM2: medDjup(MORKARE[2]!, 2) });
const nattFilter = () => filter ??= new PIXI.Filter(undefined, NATT_FRAG, {
  ...nattPalett(), uAntalEldar: 0, uAntalFolk: 0,
  uFran: 0, uTill: 0, uSvep: 1, uPos: new Float32Array(2), uSkala: 1, uEld: new Float32Array(MAX_ELDAR * 4), uSkugga: skuggTex ??= PIXI.Texture.fromBuffer(skuggData, SKUGGA.hall, MAX_ELDAR, { scaleMode: PIXI.SCALE_MODES.NEAREST, mipmap: PIXI.MIPMAP_MODES.OFF }), uHarSkugga: new Float32Array(MAX_ELDAR), uBorjar: 0.27, uFolk: new Float32Array(MAX_FOLK * 3), uKart: 0, uRand: RAND,
});

// mörkret m (0 dag, 1 skymning, 2 natt, 3 djup natt, och tal emellan) och eldarna (x och y i världens punkter, hur långt ljuset
// når, styrkan 0–1). En negativ styrka är elden (steg 6.8.15): fullt ljus ut till ungefär en tredjedel av räckvidden och sedan en mjuk kurva, steglöst utan raster, som fortsätter svagt en bit utanför räckvidden (steg 12.1.169, 12.1.170 och 12.1.172); de andra
// avtar jämnt. Mörkret avrundas till hela steg; när steget byts sveper randen över kartan (steg 6.8.17)
const svep = { fran: -1, till: -1, t0: 0, del: 1 }; // del: hur långt svepet hunnit i den här bildrutan (0–1)
const skuggSkrivet: { rader?: Uint8Array[] } = {}; // strålarna som står i skuggbilden (skrivsOm i ui/eldskugga.ts)
// folk: människorna (x och y i världens punkter, cirkelns radie), som var och en har en liten, svag ljuscirkel (steg 9.2.69). Den
// finns bara i bilden och är ingen ljuskälla i simuleringen
// skuggor: strålarna för de första eldarna (ui/eldskugga.ts, steg 12.3.2), och ny = om de räknats om sedan förra bilden
// hur mörk kartan är efter klockan, i steg i paletten (steg 16.3.391): två steg gånger mörkret ur lightLevel (ett steg mitt i
// skymningen), och ett steg till mitt i natten. Vädret läggs till i drawNight (terrang.ts), högst till DJUPNATT
export function morkerSteg(t: number) {
  const h = hourOf(t);
  return (DJUPNATT - 1) * (1 - lightLevel(t)) + (h >= MITT_BORJAR || h < MITT_SLUTAR ? 1 : 0);
}
// kartans mörker m vid tiden nu (datorns tid): ett nytt helt steg börjar svepa över kartan, och svepet går vidare. Ger falskt när
// kartan är ljus överallt
export function sattMorker(m: number, nu: number) {
  const mal = Math.round(m);
  if (svep.till < 0) { svep.fran = svep.till = mal; svep.t0 = nu - SVEP_MS; } // första bilden: inget svep
  else if (mal !== svep.till) { svep.fran = svep.till; svep.till = mal; svep.t0 = nu; } // ett nytt steg mitt i ett svep: det förra gäller hela kartan
  svep.del = Math.min(1, (nu - svep.t0) / SVEP_MS);
  if (svep.del >= 1) svep.fran = svep.till;
  return svep.fran > 0 || svep.till > 0;
}
// hur mörk kartan är just nu på en plats (världens punkter), i hela steg och med svepet (steg 16.3.393): samma räkning som filtrets bas
// och sb (NATT_FRAG), utan eldarnas ljus. Regnet och snön frågar den (ui/nederbord.ts)
export function morkerPa(x: number, y: number) {
  const u = 1 - (x * SVEP_X + y * SVEP_Y) / kartBredd();
  return heltSteg(svep.fran + (svep.till - svep.fran) * Math.max(0, Math.min(1, (svep.del * (1 + RAND) - u) / RAND)), Math.floor(x), Math.floor(y));
}
// skenets räkning som funktioner (steg 16.3.397), samma som filtrets li och m (NATT_FRAG). Ljusets styrka på avståndet d, som del av
// ljuskällans räckvidd: 1 ut till SKEN_BORJAR, sedan en mjuk kurva till noll vid skenets kant (MORKER.skenUt utanför räckvidden)
export function skenLjus(d: number) {
  const x = Math.max(0, Math.min(1, (d - SKEN_BORJAR) / (1 + MORKER.skenUt - SKEN_BORJAR)));
  return 1 - x * x * (3 - 2 * x);
}
// mörkret som är kvar i steg: ljuset tar bort en andel av mörkret, och cirkeln kring en människa (folk, 0–1) högst ett steg
export const morkerKvar = (steg: number, ljus: number, folk = 0) => Math.max(0, steg - Math.max(steg * ljus, folk));
export function stallNatt(lager: PIXI.Container, varld: PIXI.Container, m: number, eldar: { x: number; y: number; r: number; k: number }[], folk: { x: number; y: number; r: number }[] = [], skuggor?: { rader: Uint8Array[]; ny: boolean }) {
  if (!sattMorker(m, performance.now())) { if (lager.filters) lager.filters = null; return; }
  if (!lager.filters) lager.filters = [nattFilter()];
  const u = nattFilter().uniforms;
  u.uFran = svep.fran; u.uTill = svep.till; u.uSvep = svep.del; u.uKart = kartBredd(); u.uPos[0] = varld.position.x; u.uPos[1] = varld.position.y; u.uSkala = varld.scale.x;
  const e = u.uEld as Float32Array; e.fill(0);
  eldar.slice(0, MAX_ELDAR).forEach((f, i) => e.set([f.x, f.y, f.r, f.k], i * 4));
  u.uAntalEldar = Math.min(eldar.length, MAX_ELDAR);
  // övergången börjar vid ungefär en tredjedel av räckvidden (steg 12.1.172), räknat i skenets radie, som är räckvidden och
  // MORKER.skenUt till (ui/terrang.ts)
  u.uBorjar = SKEN_BORJAR / (1 + MORKER.skenUt);
  const hs = u.uHarSkugga as Float32Array; hs.fill(0);
  if (skuggor) {
    skuggor.rader.slice(0, MAX_ELDAR).forEach((_, i) => { hs[i] = 1; });
    if (skrivsOm(skuggSkrivet, skuggor.rader)) {
      skuggData.fill(255);
      skuggor.rader.slice(0, MAX_ELDAR).forEach((r, i) => { for (let a = 0; a < SKUGGA.hall; a++) skuggData[(i * SKUGGA.hall + a) * 4] = r[a]; });
      skuggTex!.baseTexture.update();
    }
  }
  const fo = u.uFolk as Float32Array; fo.fill(0);
  folk.slice(0, MAX_FOLK).forEach((f, i) => fo.set([f.x, f.y, f.r], i * 3));
  u.uAntalFolk = Math.min(folk.length, MAX_FOLK);
}
