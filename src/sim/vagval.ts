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
// ett mål, som en annan by på floden mitt på vägen, betalar rutans kostnad k[j] med vadet
// Sökningens listor återanvänds mellan sökningarna (steg 16.3.415): g är Infinity för ett läge ingen nått och -Infinity för ett som
// är klart, och lägena som nåtts (nadda) ställs tillbaka när sökningen är slut. Högen är binär med (f, läge)
let bG = new Float64Array(0), bFran = new Int32Array(0), bNadda = new Int32Array(0), hF = new Float64Array(4096), hI = new Int32Array(4096);
// det som är lika för alla sökningar med samma kostnader: riktningarna man kan gå åt från varje ruta (inte ut ur världen och inte
// snett förbi ett hörn), och hur mycket torrare vägen blir av ett steg in på rutan, rakt och snett
interface Stegnat { at: Uint8Array; rakt: Uint8Array; snett: Uint8Array }
const stegnat = new WeakMap<Float32Array, Stegnat>();
const torrare = (c: number) => Math.min(255, Math.max(1, Math.round(c)));
function stegnatFor(k: Float32Array, w: number, h: number): Stegnat {
  let r = stegnat.get(k);
  if (r) return r;
  const n = w * h, at = new Uint8Array(n), rakt = new Uint8Array(n), snett = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i - x) / w, o = x < w - 1, v = x > 0, s = y < h - 1, u = y > 0;
    rakt[i] = torrare(k[i]); snett[i] = torrare(k[i] * S2);
    const ko = o && k[i + 1] !== Infinity, kv = v && k[i - 1] !== Infinity, ks = s && k[i + w] !== Infinity, ku = u && k[i - w] !== Infinity; // riktningarna i GRANNAR:s ordning
    at[i] = +o | +v << 1 | +s << 2 | +u << 3 | +(ko && ks) << 4 | +(ko && ku) << 5 | +(kv && ks) << 6 | +(kv && ku) << 7;
  }
  stegnat.set(k, r = { at, rakt, snett });
  return r;
}
// uppskattningen: fågelvägen på den snabbaste leden (mf), som en tabell över avståndet i sidled och höjdled från målet i mitten;
// ingen ruta kostar under 1 delat med den snabbaste leden
let fagel = { w: 0, h: 0, mf: 0, tab: new Float64Array(0), noll: new Float64Array(0) };
function fagelvag(w: number, h: number) {
  const mf = maxFart(); // en gång per sökning (steg 12.1.104)
  if (fagel.w === w && fagel.h === h && fagel.mf === mf) return fagel;
  const tab = new Float64Array(4 * w * h);
  for (let i = 0; i < tab.length; i++) { const dx = Math.abs(i % (2 * w) - w), dy = Math.abs(Math.floor(i / (2 * w)) - h); tab[i] = (Math.max(dx, dy) + (S2 - 1) * Math.min(dx, dy)) / mf; }
  return fagel = { w, h, mf, tab, noll: new Float64Array(4 * w * h) };
}
// mot: rutan sökningen siktar mot, eller -1 när flera mål söks (då utan uppskattning)
function sok(k: Float32Array, vat: Uint8Array, w: number, h: number, a: number, mot: number, klar: (i: number, li: number) => boolean, km: Map<number, number>) {
  const NB = torrSteg(), sist = NB - 1, extra = 1 + VAGVAL.vatten, S = NB + 1, n0 = w * h * S; // S: lägena per ruta, torrheten och ankomsten
  if (bG.length < n0) { bG = new Float64Array(n0).fill(Infinity); bFran = new Int32Array(n0); bNadda = new Int32Array(n0); }
  const g = bG, fran = bFran, nadda = bNadda, { at, rakt, snett } = stegnatFor(k, w, h), W2 = 2 * w, f0 = fagelvag(w, h), est = mot < 0 ? f0.noll : f0.tab;
  const bx = mot < 0 ? 0 : mot % w, by = mot < 0 ? 0 : Math.floor(mot / w), dj = Int32Array.from(GRANNAR, ([dx, dy]) => dy * w + dx), de = Int32Array.from(GRANNAR, ([dx, dy]) => dy * W2 + dx);
  let fH = hF, iH = hI, antal = 1, nr = 1, mal = -1;
  const a0 = a * S;
  g[a0] = 0; fran[a0] = -1; nadda[0] = a0; fH[0] = 0; iH[0] = a0; // ensam i högen: uppskattningen spelar ingen roll
  while (antal) {
    const li = iH[0];
    if (--antal) { // det sista flyttas till toppen: hålet sjunker till botten längs de minsta, och det sista stiger dit det hör hemma
      const lf = fH[antal], l = iH[antal];
      let n = 0, c = 1;
      while (c + 1 < antal) { if (fH[c + 1] < fH[c]) c++; fH[n] = fH[c]; iH[n] = iH[c]; n = c; c = 2 * n + 1; }
      if (c < antal) { fH[n] = fH[c]; iH[n] = iH[c]; n = c; }
      while (n > 0) { const p = (n - 1) >> 1; if (fH[p] < lf) break; fH[n] = fH[p]; iH[n] = iH[p]; n = p; }
      fH[n] = lf; iH[n] = l;
    }
    const gi = g[li];
    if (gi === -Infinity) continue; // redan klart
    g[li] = -Infinity;
    const i = (li / S) | 0, b = li - i * S;
    if (b === NB) { if (klar(i, li)) { mal = li; break; } continue; } // vägen slutade här
    if (antal + 16 > fH.length) { hF = new Float64Array(2 * fH.length); hF.set(fH); hI = new Int32Array(2 * iH.length); hI.set(iH); fH = hF; iH = hI; }
    const m = at[i], y0 = (i / w) | 0, e0 = mot < 0 ? W2 + 1 : (y0 - by + h) * W2 + i - y0 * w - bx + w;
    for (let q = 0; q < 8; q++) {
      if (!(m & (1 << q))) continue;
      const j = i + dj[q], kj = k[j];
      if (kj !== Infinity) { // steget in på rutan
        let nb = vat[j] ? 0 : b + (q > 3 ? snett[j] : rakt[j]), c = q > 3 ? kj * S2 : kj;
        if (nb >= sist) { nb = sist; c *= extra; }
        const lj = j * S + nb, ng = gi + c, go = g[lj];
        if (ng < go) {
          if (go === Infinity) nadda[nr++] = lj;
          g[lj] = ng; fran[lj] = li;
          const f = ng + est[e0 + de[q]];
          let n = antal++;
          while (n > 0) { const p = (n - 1) >> 1; if (fH[p] <= f) break; fH[n] = fH[p]; iH[n] = iH[p]; n = p; }
          fH[n] = f; iH[n] = lj;
        }
      }
      if (mot >= 0 && mot !== j) continue;
      const mk = km.get(j);
      if (mk === undefined || mk === Infinity) continue;
      let c = q > 3 ? mk * S2 : mk; // ankomsten till målet, med målets kostnad
      if (!vat[j] && b + torrare(c) >= sist) c *= extra;
      const lj = j * S + NB, ng = gi + c, go = g[lj];
      if (ng >= go) continue;
      if (go === Infinity) nadda[nr++] = lj;
      g[lj] = ng; fran[lj] = li;
      const f = ng + est[e0 + de[q]];
      let n = antal++;
      while (n > 0) { const p = (n - 1) >> 1; if (fH[p] <= f) break; fH[n] = fH[p]; iH[n] = iH[p]; n = p; }
      fH[n] = f; iH[n] = lj;
    }
  }
  for (let x = 0; x < nr; x++) g[nadda[x]] = Infinity;
  return { fran, NB: S, mal };
}
const spara = (fran: Int32Array, b: number, NB: number) => { const r: number[] = []; for (let i = b; i !== -1; i = fran[i]) r.push(Math.floor(i / NB)); return r.reverse(); };

// den billigaste vägen från ruta a till ruta b (index i rutnätet), eller undefined om färdsättet inte kommer fram
// Vägen söks en gång så länge kostnaderna är desamma (steg 16.3.415): svaret, också att ingen väg finns, sparas med kostnaderna,
// som byts när en plats eller en led ändras (kostnader). Målets kostnad (malKostnad) jämförs, och vattnet med dess tabell
interface Vagsvar { mal: number; vat: Uint8Array; svar: { rutor: number[]; kostnad: number } | undefined }
const sokta = new WeakMap<Float32Array, Map<number, Vagsvar>>();
// scenariot varldtid: sok räknar sökningarna, och utan räknar vägsvaren, resans timmar, temperaturen och de färder som inte kan bli valda på nytt varje gång, så att det sparade går att jämföra med det
export const VAGPROV: { sok?: (vl: Varlden, fs: Fardsatt, a: number, b: number) => void; utan?: boolean } = {};
export function billigasteVag(vl: Varlden, v: VarldMark, a: number, b: number, fs: Fardsatt): { rutor: number[]; kostnad: number } | undefined {
  const k = kostnader(vl, v, fs);
  if (a === b) return { rutor: [a], kostnad: 0 };
  const km = malKarta(vl, v, fs, [b]), mk = km.get(b)!, vat = vattenVid(v);
  if (!isFinite(mk)) return undefined;
  let m = sokta.get(k);
  if (!m) sokta.set(k, m = new Map());
  const nyckel = a * k.length + b, fanns = m.get(nyckel);
  if (fanns && fanns.mal === mk && fanns.vat === vat && !VAGPROV.utan) return fanns.svar;
  VAGPROV.sok?.(vl, fs, a, b);
  const svar = sokVag(k, v, vat, a, b, km);
  m.set(nyckel, { mal: mk, vat, svar });
  return svar;
}
function sokVag(k: Float32Array, v: VarldMark, vat: Uint8Array, a: number, b: number, km: Map<number, number>) {
  const w = v.w;
  const { fran, NB, mal } = sok(k, vat, w, v.h, a, b, () => true, km);
  if (mal < 0) return undefined;
  const rutor = spara(fran, mal, NB);
  return { rutor, kostnad: gangKostnad(k, rutor, w, km) };
}
// de närmaste av målen räknat i vägens kostnad, högst antal, med vägarna (Dijkstra från a)
export function narmasteMal(vl: Varlden, v: VarldMark, a: number, mal: Set<number>, antal: number, fs: Fardsatt): { till: number; rutor: number[]; kostnad: number }[] {
  const k = kostnader(vl, v, fs), funna: [number, number][] = [], sedda = new Set<number>(), km = malKarta(vl, v, fs, mal); // målet och läget där det nåddes först
  const { fran, NB } = sok(k, vattenVid(v), v.w, v.h, a, -1, (i, li) => { if (i !== a && mal.has(i) && !sedda.has(i)) { sedda.add(i); funna.push([i, li]); } return funna.length >= antal; }, km); // de närmaste i vägvalets kostnad (med vattnet)
  return funna.map(([i, li]) => { const rutor = spara(fran, li, NB); return { till: i, rutor, kostnad: gangKostnad(k, rutor, v.w, km) }; }).sort((x, y) => x.kostnad - y.kostnad || x.till - y.till); // i ordning efter vägens kostnad (restiden)
}

// en väg sparas som startrutan och en riktning per steg (en siffra 0–7 i GRANNAR), så att den tar lite plats i sparfilen
export function packaVag(rutor: number[], w: number): string {
  let s = '';
  for (let n = 1; n < rutor.length; n++) { const dx = rutor[n] % w - rutor[n - 1] % w, dy = Math.floor(rutor[n] / w) - Math.floor(rutor[n - 1] / w); s += GRANNAR.findIndex(([x, y]) => x === dx && y === dy); }
  return s;
}
// rutorna packas upp en gång per väg och riktning (steg 16.3.415), eftersom gången frågar efter dem var tionde minut; listan delas
// och får inte ändras
const uppackade = new WeakMap<object, { fran: number; steg: string; w: number; r: number[] }>();
export function vagRutor(vag: Pick<VarldVag, 'fran' | 'steg'>, w: number): readonly number[] {
  const fanns = uppackade.get(vag);
  if (fanns && fanns.steg === vag.steg && fanns.fran === vag.fran && fanns.w === w) return fanns.r;
  const r = [vag.fran];
  uppackade.set(vag, { fran: vag.fran, steg: vag.steg, w, r });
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
