// ---------- vägvalet (steg 11.2.20, Flera samhällen: Lederna i tal) ----------
// En resa väljer den billigaste vägen på världens rutnät för sitt färdsätt (till fots, med packdjur eller med vagn). Att gå in
// på en ruta kostar det rutKostnad säger (marken, platserna där och floden, landmarken.ts); snett kostar det √2 gånger så mycket,
// och man går inte snett förbi ett hörn man inte kommer fram genom. Vägen räknas med A* och sparas som en del av världen
// (vl.vagar), så att samma resa inte räknas om; när en ruta byter klass räknas den om (leder.ts, steg 11.5.1).
//
// Ur den långa kodkartan (steg 16.1.47):
// `vagMellan` ger den sparade vägen eller räknar och sparar den i `vl.vagar` (typen `VarldVag`); vägen sparas som
// startrutan och en riktning per steg (`packaVag`, `vagRutor` packar upp). Scenariot `vagval`.
import { Fardsatt, MARK_IDS, VARLDMARK, VarldMark } from './varldmark';
import { Varlden } from './varlden';
import { rutKostnad } from './landmarken';
import { LEDER, LED_IDS, ledFart } from './leder';
import { balans } from './balans';
import { DAY } from './typer';
import { VARLD } from './varldmark';

export const VAGVAL = balans('vagval', {
  glomDygn: 10, // en sparad väg som ingen gått på så länge glöms (steg 12.1.11; tio dygn, tio år i spelet), och räknas igen när någon går den
  // vattnet längs vägen (steg 15.1.217): när vägen gått längre än vätskan räcker sedan det senaste vattnet (VATTENKROK) väger
  // varje ruta så här mycket mer i vägvalet (inte i gången)
  vatten: 0.5,
});
// hur länge vätskan räcker utan säck, i klocktid (dygn): kroppens törst på dagen och den långsammare i nattens sömn (resa.ts sätter
// den, så att vägvalet inte importerar törsten)
export const VATTENKROK: { dygn?: () => number } = {};
// vattnets version i vägvalet: när den ändras räknas de sparade vägarna om en gång (vattenOm)
const VATTEN_VER = 2; // 2: målets strand (steg 16.1.118)
// steg: vagRutor packar upp; b: när vägen senast gicks (saknas den: t, när den räknades)
export interface VarldVag { fran: number; till: number; fs: Fardsatt; steg: string; kostnad: number; t: number; b?: number }

// kostnaden för varje ruta med ett färdsätt, räknad när platserna eller lederna ändrats (steg 16.3.415): markens kostnad ändras
// inte och räknas en gång per värld (grundKostnad), och ovanpå den läggs bara rutorna med en plats eller en led
interface Kostrad { nasta: number; antal: number; led: number; k: Float32Array }
const cache = new WeakMap<Varlden, Map<Fardsatt, (Kostrad | undefined)[]>>();
const grundCache = new WeakMap<VarldMark, Map<string, Float64Array>>();
const UTAN_PLATSER = {} as Varlden;
function grundKostnad(v: VarldMark, fs: Fardsatt, frusen: boolean): Float64Array {
  let m = grundCache.get(v);
  if (!m) grundCache.set(v, m = new Map());
  const nyckel = `${fs}:${frusen}`;
  let g = m.get(nyckel);
  if (!g) { g = new Float64Array(v.w * v.h); for (let i = 0; i < g.length; i++) g[i] = rutKostnad(UTAN_PLATSER, v, i, fs, undefined, frusen); m.set(nyckel, g); }
  return g;
}
// frusen: kostnaderna med den frusna marken eller utan, som de blir när någon går där (kostnaderVid i resa.ts, steg 15.2.14)
export function kostnader(vl: Varlden, v: VarldMark, fs: Fardsatt, frusen = !!vl.frusen): Float32Array {
  let m = cache.get(vl);
  if (!m) cache.set(vl, m = new Map());
  let par = m.get(fs);
  if (!par) m.set(fs, par = [undefined, undefined]);
  const fr = frusen ? 1 : 0, nasta = vl.nastaPlats ?? 0, antal = vl.platser?.length ?? 0, led = vl.ledVer ?? 0, e = par[fr];
  if (e && e.nasta === nasta && e.antal === antal && e.led === led) return e.k;
  const k = Float32Array.from(grundKostnad(v, fs, frusen)), om = (i: number) => { if (i >= 0 && i < k.length) k[i] = rutKostnad(vl, v, i, fs, undefined, frusen) / ledFart(vl, i); }; // ledens fart delar kostnaden (steg 11.5.1)
  for (const p of vl.platser ?? []) if (p.x >= 0 && p.x < v.w) om(p.y * v.w + p.x);
  for (const i in vl.leder) om(+i);
  par[fr] = { nasta, antal, led, k };
  return k;
}

// vägvalets kostnad (steg 15.1.217, Flera samhällen: Lederna): sökningen minns hur länge vägen gått sedan det senaste vattnet
// (en ruta vid en flod, en sjö eller en myr; havet är salt), i steg om en ruta på slätten, och när det är längre än
// vätskan räcker (VATTENKROK, i klocktid) kostar varje ruta 1 + VAGVAL.vatten gånger sin gångkostnad. Vägen går då hellre förbi vatten när en sträcka
// annars blir för torr, och gör bara små omvägar. Vägens kostnad, som restiden räknas ur, är gångens (gangKostnad)
// Samma vatten gäller för alla resor (resa.ts dricker där: rutaVid och vattenVid där), så att vägen som valts förbi vattnet
// också är den där resenärerna dricker
const vattenCache = new WeakMap<VarldMark, Uint8Array>();
// marken i världen ändras inte i spelet; ett prov som ändrar den säger det, så att vattnet räknas om
export const markAndrad = (v: VarldMark) => { vattenCache.delete(v); grundCache.delete(v); };
export function vattenVid(v: VarldMark): Uint8Array {
  let t = vattenCache.get(v);
  if (t) return t;
  const n = v.w * v.h, vat = (i: number) => !!v.flod[i] || VARLDMARK[MARK_IDS[v.mark[i]]].vatten;
  t = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = i % v.w, y = Math.floor(i / v.w);
    if (vat(i) || GRANNAR.some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < v.w && ny < v.h && vat(ny * v.w + nx); })) t[i] = 1;
  }
  vattenCache.set(v, t);
  return t;
}
// torrhetens steg: 0 vid vatten, och sista steget är torrare än vätskan räcker. Rutornas kostnad delad med VARLD.gangPerDygn är
// klocktid, eftersom gången per dygn är det en resenär går på dagen med nattens rast
const torrSteg = () => Math.max(1, Math.ceil((VATTENKROK.dygn?.() ?? 0.5) * VARLD.gangPerDygn)) + 1;
// gångens kostnad längs rutorna (snett √2)
function gangKostnad(k: Float32Array, rutor: number[], w: number, km?: Map<number, number>) {
  let c = 0;
  for (let n = 1; n < rutor.length; n++) { const a = rutor[n - 1], b = rutor[n]; c += (n === rutor.length - 1 ? km?.get(b) ?? k[b] : k[b]) * (a % w !== b % w && Math.floor(a / w) !== Math.floor(b / w) ? S2 : 1); }
  return c;
}
const S2 = Math.SQRT2;
const maxFart = () => Math.max(...LED_IDS.map(id => LEDER[id].fart));
const GRANNAR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]] as const;

// sökningen på rutnätet (A* med en uppskattning, Dijkstra utan): ett tryck för varje ruta när den är klar, som kan stoppa. Ett
// läge är en ruta och hur torr vägen dit är (torrSteg steg, vattenVid), så att en torr sträcka kostar mer (steg 15.1.217)
// målets kostnad (steg 16.1.118): rutans kostnad när den är vägens mål, där en plats med strand inte kostar vadet
export const malKostnad = (vl: Varlden, v: VarldMark, i: number, fs: Fardsatt, frusen = !!vl.frusen) => rutKostnad(vl, v, i, fs, undefined, frusen, true) / ledFart(vl, i);
const malKarta = (vl: Varlden, v: VarldMark, fs: Fardsatt, mal: Iterable<number>) => { const m = new Map<number, number>(); for (const i of mal) m.set(i, malKostnad(vl, v, i, fs)); return m; };
// km: målens kostnad (malKostnad), som gäller bara när vägen slutar där (steg 16.3.45): att komma fram till ett mål är ett eget
// läge (det sista lagret, NB), som sökningen stannar i och inte går vidare från, och klar frågas bara där. Den som går förbi
// ett mål, som en annan by på floden mitt på vägen, betalar rutans kostnad k[j] med vadet. Utan km är varje läge en ankomst
// Sökningens listor återanvänds mellan sökningarna (steg 16.3.415): last säger vilken sökning som skrev läget (2 gånger numret, och
// ett till när läget är klart), så att de inte töms varje gång
const DX = GRANNAR.map(q => q[0]), DY = GRANNAR.map(q => q[1]), DF = GRANNAR.map(q => q[2]);
let bG = new Float64Array(0), bFran = new Int32Array(0), bLast = new Int32Array(0), sokNr = 0;
const hf: number[] = [], hi: number[] = []; // en binär hög med (f, läge)
function hogUpp(f: number, i: number) {
  let n = hf.length; hf.push(f); hi.push(i);
  while (n > 0) { const p = (n - 1) >> 1; if (hf[p] <= f) break; hf[n] = hf[p]; hi[n] = hi[p]; n = p; }
  hf[n] = f; hi[n] = i;
}
function hogTa() {
  const i = hi[0], lf = hf.pop()!, li = hi.pop()!, m = hf.length;
  if (m) {
    let n = 0;
    for (;;) { let c = 2 * n + 1; if (c >= m) break; if (c + 1 < m && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hf[n] = hf[c]; hi[n] = hi[c]; n = c; }
    hf[n] = lf; hi[n] = li;
  }
  return i;
}
function sok(k: Float32Array, vat: Uint8Array, w: number, h: number, a: number, est: (x: number, y: number) => number, klar: (i: number, li: number) => boolean, km: Map<number, number>) {
  const NB = torrSteg(), sist = NB - 1, extra = 1 + VAGVAL.vatten, S = NB + 1; // S: lägena per ruta, torrheten och ankomsten
  if (bG.length < w * h * S) { bG = new Float64Array(w * h * S); bFran = new Int32Array(w * h * S); bLast = new Int32Array(w * h * S); sokNr = 0; }
  if (++sokNr > 1e9) { bLast.fill(0); sokNr = 1; }
  const g = bG, fran = bFran, last = bLast, oppen = 2 * sokNr, stangd = oppen + 1;
  hf.length = hi.length = 0;
  // ett steg till läget lj med kostnaden ng från läget li
  const in_ = (li: number, lj: number, ng: number, x: number, y: number) => {
    if (last[lj] >= oppen && ng >= g[lj]) return;
    g[lj] = ng; fran[lj] = li; last[lj] = oppen; hogUpp(ng + est(x, y), lj);
  };
  const a0 = a * S; g[a0] = 0; fran[a0] = -1; last[a0] = oppen; hogUpp(est(a % w, Math.floor(a / w)), a0);
  let mal = -1;
  while (hf.length) {
    const li = hogTa();
    if (last[li] === stangd) continue;
    last[li] = stangd;
    const i = Math.floor(li / S), b = li - i * S;
    if (b === NB) { if (klar(i, li)) { mal = li; break; } continue; } // vägen slutade här
    const x = i % w, y = Math.floor(i / w), gi = g[li];
    for (let q = 0; q < 8; q++) {
      const dx = DX[q], dy = DY[q], nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (dx && dy && (k[y * w + nx] === Infinity || k[ny * w + x] === Infinity)) continue; // inte snett förbi ett hörn
      const kj = k[j], vj = vat[j];
      if (kj !== Infinity) {
        const c = kj * DF[q], nb = vj ? 0 : Math.min(sist, b + Math.max(1, Math.round(c))), lj = j * S + nb;
        if (last[lj] !== stangd) in_(li, lj, gi + c * (nb === sist ? extra : 1), nx, ny);
      }
      const mj = km.get(j);
      if (mj !== undefined && mj !== Infinity) { // ankomsten till ett mål
        const c = mj * DF[q], nb = vj ? 0 : Math.min(sist, b + Math.max(1, Math.round(c))), lj = j * S + NB;
        if (last[lj] !== stangd) in_(li, lj, gi + c * (nb === sist ? extra : 1), nx, ny);
      }
    }
  }
  return { fran, NB: S, mal };
}
const spara = (fran: Int32Array, b: number, NB: number) => { const r: number[] = []; for (let i = b; i !== -1; i = fran[i]) r.push(Math.floor(i / NB)); return r.reverse(); };

// den billigaste vägen från ruta a till ruta b (index i rutnätet), eller undefined om färdsättet inte kommer fram
// Vägen söks en gång så länge kostnaderna är desamma (steg 16.3.415): svaret, också att ingen väg finns, sparas med kostnaderna,
// som byts när en plats eller en led ändras (kostnader). Målets kostnad (malKostnad) jämförs, och vattnet med dess tabell
interface Vagsvar { mal: number; vat: Uint8Array; svar: { rutor: number[]; kostnad: number } | undefined }
const sokta = new WeakMap<Float32Array, Map<number, Vagsvar>>();
export const VAGPROV: { sok?: (a: number, b: number, k: Float32Array) => void } = {}; // scenariot varldtid räknar sökningarna
export function billigasteVag(vl: Varlden, v: VarldMark, a: number, b: number, fs: Fardsatt): { rutor: number[]; kostnad: number } | undefined {
  const k = kostnader(vl, v, fs);
  if (a === b) return { rutor: [a], kostnad: 0 };
  const km = malKarta(vl, v, fs, [b]), mk = km.get(b)!, vat = vattenVid(v);
  if (!isFinite(mk)) return undefined;
  let m = sokta.get(k);
  if (!m) sokta.set(k, m = new Map());
  const nyckel = a * k.length + b, fanns = m.get(nyckel);
  if (fanns && fanns.mal === mk && fanns.vat === vat) return fanns.svar;
  const svar = sokVag(k, v, vat, a, b, km);
  m.set(nyckel, { mal: mk, vat, svar });
  return svar;
}
function sokVag(k: Float32Array, v: VarldMark, vat: Uint8Array, a: number, b: number, km: Map<number, number>) {
  VAGPROV.sok?.(a, b, k);
  const w = v.w;
  const bx = b % w, by = Math.floor(b / w);
  const mf = maxFart(); // en gång per sökning (steg 12.1.104)
  const est = (x: number, y: number) => { const dx = Math.abs(x - bx), dy = Math.abs(y - by); return (Math.max(dx, dy) + (S2 - 1) * Math.min(dx, dy)) / mf; }; // ingen ruta kostar under 1 delat med den snabbaste leden
  const { fran, NB, mal } = sok(k, vat, w, v.h, a, est, i => i === b, km);
  if (mal < 0) return undefined;
  const rutor = spara(fran, mal, NB);
  return { rutor, kostnad: gangKostnad(k, rutor, w, km) };
}
// de närmaste av målen räknat i vägens kostnad, högst antal, med vägarna (Dijkstra från a)
export function narmasteMal(vl: Varlden, v: VarldMark, a: number, mal: Set<number>, antal: number, fs: Fardsatt): { till: number; rutor: number[]; kostnad: number }[] {
  const k = kostnader(vl, v, fs), funna: [number, number][] = [], sedda = new Set<number>(), km = malKarta(vl, v, fs, mal); // målet och läget där det nåddes först
  const { fran, NB } = sok(k, vattenVid(v), v.w, v.h, a, () => 0, (i, li) => { if (i !== a && mal.has(i) && !sedda.has(i)) { sedda.add(i); funna.push([i, li]); } return funna.length >= antal; }, km); // de närmaste i vägvalets kostnad (med vattnet)
  return funna.map(([i, li]) => { const rutor = spara(fran, li, NB); return { till: i, rutor, kostnad: gangKostnad(k, rutor, v.w, km) }; }).sort((x, y) => x.kostnad - y.kostnad || x.till - y.till); // i ordning efter vägens kostnad (restiden)
}

// en väg sparas som startrutan och en riktning per steg (en siffra 0–7 i GRANNAR), så att den tar lite plats i sparfilen
export function packaVag(rutor: number[], w: number): string {
  let s = '';
  for (let n = 1; n < rutor.length; n++) { const dx = rutor[n] % w - rutor[n - 1] % w, dy = Math.floor(rutor[n] / w) - Math.floor(rutor[n - 1] / w); s += GRANNAR.findIndex(([x, y]) => x === dx && y === dy); }
  return s;
}
export function vagRutor(vag: VarldVag, w: number): number[] {
  const r = [vag.fran];
  for (const c of vag.steg) { const [dx, dy] = GRANNAR[+c], i = r[r.length - 1]; r.push(i + dy * w + dx); }
  return r;
}

// de sparade vägarna slås upp per par (steg 12.1.11): ett index per lista, som byggs om när listan fått nya vägar. Den första
// vägen för ett par gäller, som när listan letades igenom
const vagIndex = new WeakMap<VarldVag[], { n: number; m: Map<string, VarldVag> }>();
export function sparadVag(vl: Varlden, fs: Fardsatt, a: number, b: number): VarldVag | undefined {
  const l = vl.vagar;
  if (!l?.length) return undefined;
  let ix = vagIndex.get(l);
  if (!ix) vagIndex.set(l, ix = { n: 0, m: new Map() });
  for (; ix.n < l.length; ix.n++) { const x = l[ix.n], k = `${x.fs}:${x.fran}:${x.till}`; if (!ix.m.has(k)) ix.m.set(k, x); }
  return ix.m.get(`${fs}:${a}:${b}`);
}

// vägen mellan två rutor med ett färdsätt: den sparade, annars räknas den och sparas i världen
export function vagMellan(vl: Varlden, v: VarldMark, a: number, b: number, fs: Fardsatt, nu: number): VarldVag | undefined {
  vattenOm(vl, v);
  const sparad = sparadVag(vl, fs, a, b);
  if (sparad) { if (nu > (sparad.b ?? sparad.t)) sparad.b = nu; return sparad; }
  const r = billigasteVag(vl, v, a, b, fs);
  if (!r) return undefined;
  const vag: VarldVag = { fran: a, till: b, fs, steg: packaVag(r.rutor, v.w), kostnad: Math.round(r.kostnad * 1000) / 1000, t: nu };
  (vl.vagar ??= []).push(vag);
  return vag;
}

// de sparade vägarna räknas om en gång när vattnets vikt i vägvalet ändrats (en värld som sparats före steg 15.1.217)
export function vattenOm(vl: Varlden, v: VarldMark) {
  if (vl.vagVatten === VATTEN_VER) return;
  vl.vagVatten = VATTEN_VER;
  for (const vag of vl.vagar ?? []) { const r = billigasteVag(vl, v, vag.fran, vag.till, vag.fs); if (r) { vag.steg = packaVag(r.rutor, v.w); vag.kostnad = Math.round(r.kostnad * 1000) / 1000; } }
}
// vägarna som ingen gått på sedan VAGVAL.glomDygn glöms (steg 12.1.11): världen minns bara de vägar som används. En glömd väg
// räknas med fågelvägen i valet av resa tills någon går den igen. Listan byts mot en ny, så att uppslagningen per par byggs om
export function glomVagar(vl: Varlden, t: number) {
  const l = vl.vagar, grans = t - VAGVAL.glomDygn * DAY;
  if (!l?.some(x => (x.b ?? x.t) < grans)) return;
  vl.vagar = l.filter(x => (x.b ?? x.t) >= grans);
}
