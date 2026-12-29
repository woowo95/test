import { type Bit, FARGER, FIN, type FargId, MASTERVERK, MATERIAL, type State, W, bitAt, housesOf, kvOf, maladNu, roomAt } from '../sim';
import { KARTBILDER } from '../kartbilder';
import { hash3 } from '../sim/slump';
import { farg } from '../palett';
import { aldradFarg, alderSteg, smutsGrad, smutsigFarg, tjaradFarg } from './slitbild';

// ---------- timmerväggens punkter (husets bild i husbild.ts) ----------
// Utan grafik, så att testerna kan rita dem. Muren är spelets timmervägg (samma mall och grannar som husen) med mossa, lav och
// gräs som ett lager ovanpå (Björn valde version 1 av f11_ruinmur). En del av rutorna har rasat: där fattas en bit av stocken
const VAGG = KARTBILDER.timmervagg!;
const mod = (a: number, n: number) => ((a % n) + n) % n;
const mallPx = (x: number, y: number) => VAGG.pal[VAGG.rader[y]![x]!] ?? '';
export // väggpunkten (lx, ly) på rutan gx0, gy0 ur mallen: n = grannarnas slag i ordningen vänster, höger, upp, ner. Tomt = ingen stock
function vagg(n: string, lx: number, ly: number, gx: number, gy: number) {
  const [l, r, u, d] = [...n].map(c => c === 'W'), o = [...n].map(c => c === 'O' || c === 'P');
  let h = l || r, v = u || d;
  if (!h && !v) h = o[0] || o[1] || !(o[2] || o[3]); // ensam vägg: stocken ligger längs öppningen
  const inne = (a: number) => a >= 2 && a <= 13;
  // hörnet: stockändarna (mallens hörn uppe till vänster) när väggen går åt två håll, också när en dörröppning ligger på ena
  // sidan om hörnet (steg 3.6.7)
  const horn = (h || o[0] || o[1]) && (v || o[2] || o[3]) && (h || v);
  if (horn && inne(lx) && inne(ly)) return mallPx(lx, ly);
  // mot en öppning slutar stocken rakt avsågad (Björn valde version 1 efter v245, steg 4.5.2): en mörk såglinje och den ljusa
  // ändytan mot öppningen, som i mallens nedre vägg. Inte i ett hörn. Räknat som om öppningen ligger till höger: uu = längs
  // väggen mot öppningen, vv = tvärs över väggen
  const uv = horn ? null : o[1] ? [lx, ly] : o[0] ? [15 - lx, ly] : o[3] ? [ly, lx] : o[2] ? [15 - ly, lx] : null;
  if (uv && inne(uv[1]!)) {
    const [uu, vv] = uv as [number, number];
    if (uu >= 14) return vv >= 3 && vv <= 12 ? mallPx(32, 51) : '';
    if (uu === 13) return mallPx(34, 50);
  }
  // stocken: mallens övre vägg (vågrät) och vänstra vägg (lodrät), två rutor långa så att mönstret inte upprepas på varje ruta
  if (h && inne(ly) && lx >= (l ? 0 : 2) && lx <= (r ? 15 : 13)) return mallPx(16 + mod(gx, 32), ly);
  if (v && inne(lx) && ly >= (u ? 0 : 2) && ly <= (d ? 15 : 13)) return mallPx(lx, 16 + mod(gy, 32));
  return '';
}

// ---------- stenväggens punkter (Björns val, kallmuren av ojämna stenar, steg 16.3.410) ----------
// Mallen är den valda bilden: ett rum på fyra gånger fyra rutor med fyra hörn, en övre, en nedre, en vänster och en höger vägg.
// Varje väggruta tar punkterna ur den del av mallen som den liknar: hörnet när väggen svänger, den övre eller nedre väggen efter
// vilken sida golvet ligger på, och en ände där väggen slutar. Mönstret upprepas var sextonde punkt, som i mallen
const STEN = KARTBILDER.stenvagg!;
const STENFARG = new Set([farg('skiffer', 0), farg('skiffer', 1), farg('skiffer', 2), farg('skiffer', 3)]); // golvet och dörren i mallen hör inte till väggen
const stenPx = (x: number, y: number) => { const c = STEN.pal[STEN.rader[y]![x]!] ?? ''; return STENFARG.has(c) ? c : ''; };
export function stenvagg(n: string, lx: number, ly: number) {
  const W = [...n].map(c => c === 'W'), G = [...n].map(c => c === 'G' || c === 'P');
  // en öppning räknas som väggens fortsättning, utom tvärs mot en vägg som redan går åt två håll
  const med = (a: number, b: number, c: number, d: number) => W[a]! || ('OP'.includes(n[a]!) && (W[b]! || !(W[c] && W[d])));
  const l = med(0, 1, 2, 3), r = med(1, 0, 2, 3), u = med(2, 3, 0, 1), d = med(3, 2, 0, 1);
  const h = l || r || !(u || d), v = u || d;
  if ((l !== r) && (u !== d)) return stenPx((l ? 48 : 0) + lx, (u ? 48 : 0) + ly); // hörnet
  if (h && ly >= 2 && ly <= 13) {
    const nere = G[2] && !G[3], x = l && r ? (nere && lx >= 8 ? lx : 16 + lx) : r ? lx : l ? 48 + lx : lx >= 2 && lx <= 13 ? 16 + lx : -1; // den nedre väggen i mallen har dörren mitt i rutan: där tas rutan bredvid
    const px = x < 0 || (!nere && ly === 13) ? '' : stenPx(x, (nere ? 48 : 0) + ly);
    if (px) return px;
  }
  if (v && (!h || (ly < 8 ? u : d)) && ly >= (u ? 0 : 2) && ly <= (d ? 15 : 13)) return stenPx((G[0] && !G[1] ? 48 : 0) + lx, 16 + ly);
  return '';
}

// ---------- husets rutor: väggen, golvet och öppningen (husbild.ts) ----------
// väggens punkter efter materialet (Björns val: timmerväggen, och kallmuren i steg 16.3.410); risväggen ritas i foremal.ts
export const VAGGBILD: Record<string, typeof vagg> = { timmer: vagg, stenfot: vagg, sten: stenvagg };
const GOLV: Record<string, string> = { tra: 'golv_tra', ho: 'golv_jord', lera: 'golv_lera' }; // jordgolvet är en stig inne (steg 7.3.2): marken syns, inget golv ritas
// platshållare för lergolvet och stengolvet (steg 16.3.13) tills Björn valt i bildstilen: 16 punkter per ruta, 4 × 4, i palettens färger
const GOLV_PLATS: Record<string, { pal: string[]; rader: string[] }> = {
  lergolv: { pal: ['#a0947d', '#987e62', '#bdb39b'], rader: ['0010', '0200', '1002', '0020'] },
  stengolv: { pal: ['#a0947d', '#7e7362', '#bdb39b'], rader: ['0001', '2201', '1111', '0122'] },
};
// rot = plankorna ligger längs rummets långa sida, som här är höjden: bilden vänds (steg 16.3.15)
const golvPx = (m: string | undefined, gx: number, gy: number, rot = false) => {
  if (!m || m === 'jord') return '';
  if (rot) [gx, gy] = [gy, gx];
  const pl = GOLV_PLATS[m];
  if (pl) return pl.pal[+pl.rader[mod(Math.floor(gy / 2), 4)]![mod(Math.floor(gx / 2), 4)]!]!;
  const b = KARTBILDER[GOLV[m] ?? 'golv_jord']!;
  return b.pal[b.rader[mod(gy, b.h)]![mod(gx, b.w)]!] ?? '';
};
// golvet i mönster (steg 16.3.15, platshållare tills Björn valt i bildstilen): ett fint trägolv har en mörk ram längs väggarna,
// ett mästerverk fiskben, och ett fint stengolv rutor av två slags sten. Ger färgen, eller undefined för golvets vanliga punkt
function monsterPx(m: string, q: number, n8: string, lx: number, ly: number, gx: number, gy: number, rot: boolean): string | undefined {
  if (m === 'tra' && q >= MASTERVERK) {
    const [a, c] = rot ? [gy, gx] : [gx, gy], band = Math.floor(c / 4) % 2;
    return (band ? a + c : a - c + 64) % 8 === 0 ? '#5e3c24' : undefined;
  }
  if (m === 'tra') return (lx <= 1 && n8[0] === 'W') || (lx >= 14 && n8[1] === 'W') || (ly <= 1 && n8[2] === 'W') || (ly >= 14 && n8[3] === 'W') ? '#5e3c24' : undefined;
  if (m === 'stengolv') { if (gx % 8 === 0 || gy % 8 === 0) return '#7e7362'; return (Math.floor(gx / 8) + Math.floor(gy / 8)) % 2 ? '#8a9c9e' : undefined; }
  return undefined;
}
// vad som står på rutan, som en bokstav: W = vägg, G = golv, O = öppning, P = öppning med golv (golvet ligger bredvid), . = inget
const N4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const N8 = [...N4, [-1, -1], [1, -1], [-1, 1], [1, 1]];
const granne = (ax: number, ay: number) => N8.findIndex(([x, y]) => x === ax && y === ay);
// golvet på rutan q: dess eget, eller för en öppning golvet bredvid (trägolvet först)
function golvM(s: State, q?: Bit): string | undefined {
  if (!q) return undefined;
  if (q.k === 'golv') return q.m;
  if (q.k !== 'oppning') return undefined;
  let m: string | undefined;
  for (const [dx, dy] of N4) { const r = bitAt(s, q.x + dx!, q.y + dy!); if (r?.k === 'golv' && (!m || r.m === 'tra')) m = r.m; }
  return m;
}
const slag = (s: State, b?: Bit) => !b ? '.' : b.k === 'vagg' ? 'W' : b.k === 'oppning' ? (golvM(s, b) ? 'P' : 'O') : 'G';
// en stock är hela den raka sträckan av husets väggrutor åt ett håll (dx, dy), mellan hörnen och öppningarna. Den har en enda ton
// (steg 16.3.638), så att en lagad eller tjärad ruta inte blir en ljus fläck: åldern är rutornas medel, räknad från när huset
// blev färdigt (klar) eller rutan byggdes upp igen eller lagades efter det, och tjärad är den när mer än hälften av rutorna är det
export function stockTon(s: State, b: Bit, dx: number, dy: number, klar: number | undefined) {
  const med = (q?: Bit) => !!q && q.k === 'vagg' && q.hus === b.hus && !!MATERIAL[q.m]?.tjaras;
  let n = 0, fran = 0, tj = 0;
  const rakna = (q: Bit) => { n++; fran += Math.max(klar ?? 0, q.ny ?? -Infinity); if ((q.tj ?? 0) > s.now) tj++; };
  rakna(b);
  for (const d of [-1, 1]) for (let i = d; ; i += d) { const q = bitAt(s, b.x + dx * i, b.y + dy * i); if (!med(q)) break; rakna(q!); }
  return { ald: alderSteg(s.now, klar === undefined ? undefined : fran / n), tj: tj * 2 > n };
}
// färgen på en målad vägg eller prydnad (steg 16.3.18 och 16.3.21): färgens ton, ljusare i tre steg när den bleknar
const malFarg = (s: State, m?: { f: string; t: number }) => { const n = m && FARGER[m.f as FargId] ? maladNu(s, m) : 0; return n > 0 ? farg(FARGER[m!.f as FargId].ramp, n > 2 / 3 ? 1 : n > 1 / 3 ? 2 : 3) : ''; };
// dörrposterna och gavelhuvudet (steg 16.3.20, platshållare): post = grannarna (0 vänster, 1 höger, 2 upp, 3 ner) som är öppningar med
// dörrposter, och posten står på väggens kant mot öppningen; gavelhuvudet är ett djurhuvud mitt på rutan
function prydPx(post: string, gavel: boolean, lx: number, ly: number, pm = '') {
  const sn = (a: number) => a % 3 === 0 ? '#3f2415' : pm || '#987e62';
  for (const c of post) { const i = +c; if ((i === 0 && lx <= 2) || (i === 1 && lx >= 13)) return lx === 0 || lx === 15 || lx === 2 || lx === 13 ? '#3f2415' : sn(ly); if ((i === 2 && ly <= 2) || (i === 3 && ly >= 13)) return ly === 0 || ly === 15 || ly === 2 || ly === 13 ? '#3f2415' : sn(lx); }
  if (gavel && ly >= 2 && ly <= 9 && lx >= 4 + Math.max(0, 5 - ly) && lx <= 11) return ly === 2 || lx === 11 || (lx === 9 && ly === 4) ? '#3f2415' : pm || '#7d5b40';
  return '';
}
// randen av färg på den målade väggens sida mot rummet (steg 16.3.18, platshållare): ett band mitt på sidan
const malSida = (n8: string, lx: number, ly: number) => ((lx <= 5 && 'GP'.includes(n8[0])) || (lx >= 10 && 'GP'.includes(n8[1]))) && ly >= 4 && ly <= 11 || ((ly <= 5 && 'GP'.includes(n8[2])) || (ly >= 10 && 'GP'.includes(n8[3]))) && lx >= 4 && lx <= 11;
// bilden för rutan b: n8 = grannarnas slag runt om (vänster, höger, upp, ner, och hörnen uppe till vänster, uppe till höger,
// nere till vänster, nere till höger), m8 = golvet hos dem. Ger nyckeln (samma nyckel = samma bild) och punkterna, rad för rad:
// färgen ('' = marken syns) och om punkten hör till väggen
export function rutBild(s: State, b: Bit) {
  const nb = N8.map(([dx, dy]) => bitAt(s, b.x + dx!, b.y + dy!));
  const n8 = nb.map(q => slag(s, q)).join(''), m8 = nb.map(q => golvM(s, q) ?? '-');
  const egen = slag(s, b), em = golvM(s, b);
  if (egen !== 'W' && !em) return undefined;
  // golvet blir smutsigare ju längre huset stått färdigt (steg 5.1.7.3), och öppningen, där alla går, ett steg till
  const hus = b.hus !== undefined ? housesOf(s).find(h => h.id === b.hus) : undefined;
  const klar = hus?.varKlar ?? hus?.klar, sg = klar !== undefined ? smutsGrad(s.now, klar) : 0, extra = egen === 'P' ? 1 : 0;
  // timret mörknar med åldern (steg 16.3.22) och när det är tjärat (steg 13.5.1), en ton för varje hel stock: den vågräta och den
  // lodräta. I hörnet ligger stockändarna, med den mörkaste av de två
  const tra = egen === 'W' && !!MATERIAL[b.m]?.tjaras, langs = [n8[0] === 'W' || n8[1] === 'W', n8[2] === 'W' || n8[3] === 'W'];
  const ton = (dx: number, dy: number) => stockTon(s, b, dx, dy, klar);
  const vag = tra ? ton(1, 0) : undefined, lod = tra ? ton(0, 1) : undefined;
  const andar = vag && lod && (langs[0] === langs[1] ? { ald: Math.max(vag.ald, lod.ald), tj: vag.tj || lod.tj } : langs[0] ? vag : lod);
  const tonNyckel = [vag, lod, andar].map(t => t ? `${t.ald}${t.tj ? 't' : ''}` : '').join('.');
  const r = egen === 'G' ? roomAt(s, b.x, b.y) : undefined;
  let rot = false;
  if (r?.tiles.length) { const xs = r.tiles.map(i => i % W), ys = r.tiles.map(i => Math.floor(i / W)); rot = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs); }
  // den målade väggen (steg 16.3.18): färgens ton, ljusare i tre steg när den bleknar (maladNu under 2/3 och 1/3)
  const mal = egen === 'W' ? malFarg(s, b.mal) : '';
  // prydnaderna (steg 16.3.20, platshållare): dörrposterna på väggrutorna bredvid en öppning med dem, gavelhuvudet på sin ruta
  const post = egen === 'W' ? [0, 1, 2, 3].filter(i => nb[i]?.pryd?.k === 'dorrpost').join('') : '', gavel = egen === 'W' && b.pryd?.k === 'gavel';
  const pm = egen !== 'W' ? '' : gavel ? malFarg(s, b.pryd!.mal) : malFarg(s, [0, 1, 2, 3].map(i => nb[i]?.pryd?.k === 'dorrpost' ? nb[i]!.pryd!.mal : undefined).find(m => m)); // den målade prydnaden (steg 16.3.21)
  const q = egen === 'G' && MATERIAL[b.m]?.monster && kvOf(b) >= FIN ? kvOf(b) : 0; // golvet i mönster (steg 16.3.15)
  const key = `${b.x},${b.y},${egen}${egen === 'W' ? b.m : ''},${em},${n8},${m8.join('')},${sg},${rot},${q},${mal},${post},${gavel},${pm},${tonNyckel}`;
  return { key, punkter: () => {
    const ut: { col: string; vagg: boolean }[] = [];
    for (let ly = 0; ly < 16; ly++) for (let lx = 0; lx < 16; lx++) {
      const gx = b.x * 16 + lx, gy = b.y * 16 + ly;
      const kx = lx <= 1 ? -1 : lx >= 14 ? 1 : 0, ky = ly <= 1 ? -1 : ly >= 14 ? 1 : 0; // rutans kant, utanför stocken
      // golvet i en öppning slutar vid väggens yttersida (steg 16.3.637): utanför den syns marken, eller golvet som ligger där
      const ute = egen === 'P' ? [kx ? granne(kx, 0) : -1, ky ? granne(0, ky) : -1].filter(i => i >= 0 && '.G'.includes(n8[i]!)) : [];
      if (ute.some(i => n8[i] === '.')) { ut.push({ col: '', vagg: false }); continue; }
      let col = egen === 'W' ? VAGGBILD[b.m]!(n8, lx, ly, gx, gy) : (q && monsterPx(em!, q, n8, lx, ly, gx, gy, rot)) || golvPx(ute.length ? m8[ute[0]!] : em, gx, gy, rot), golv = egen !== 'W';
      const stock = !!col && !golv;
      if (!col) {
        golv = true;
        // där stocken inte täcker rutan: golvet om grannen åt det hållet har golv, annars syns marken (genomskinligt). Golvet
        // i öppningen bredvid räcker bara till väggens sida, och där tar golvet på andra sidan (snett bort) vid
        for (const [ax, ay] of [[kx, 0], [0, ky], [kx, ky]]) {
          if (!ax && !ay) continue;
          let i = granne(ax!, ay!);
          if (n8[i] === 'P' && kx && ky) { if (ax && ay) continue; i = granne(kx, ky); }
          if (m8[i] !== '-') { col = golvPx(m8[i], gx, gy); break; }
        }
      }
      if (col && golv && sg) col = smutsigFarg(col, gx, gy, sg, 0, extra);
      if (stock && andar) { // stockens ton: rutans kant hör till stocken som går ut där, mitten till stocken eller stockändarna
        const st = kx ? vag! : ky ? lod! : andar;
        col = aldradFarg(col, st.ald); if (st.tj) col = tjaradFarg(col);
      }
      if (!golv || !col) { const pc = prydPx(post, gavel, lx, ly, pm); if (pc) { col = pc; golv = false; } }
      if (col && !golv && mal && malSida(n8, lx, ly)) col = mal; // platshållare: en rand i färgens ton på sidan mot rummet
      ut.push({ col, vagg: stock });
    }
    return ut;
  } };
}

// ---------- den rasade muren på en liten karta (steg 13.1.2) ----------
const MOSSA = [farg('oliv', 1), farg('oliv', 2), farg('oliv', 3)], LAV = farg('senap', 3), GRAS = farg('oliv', 2);
// murrutan x, y: murar = de andra murrutorna ("x,y"); 256 färger, rad för rad ('' = marken syns)
export const ruinGrannar = (murar: Set<string>, x: number, y: number) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => murar.has(`${x + dx!},${y + dy!}`) ? 'W' : '.').join('') + '....';
export function ruinPunkter(n: string, x: number, y: number) {
  const rasat = hash3(x, y, 71) < 0.35, ras0 = 3 + Math.floor(hash3(x, y, 72) * 7), ras1 = ras0 + 3 + Math.floor(hash3(x, y, 73) * 4);
  const vagrat = n[0] === 'W' || n[1] === 'W' || (n[2] !== 'W' && n[3] !== 'W');
  const px: string[] = [];
  for (let ly = 0; ly < 16; ly++) for (let lx = 0; lx < 16; lx++) {
    const gx = x * 16 + lx, gy = y * 16 + ly, langs = vagrat ? lx : ly;
    let col = vagg(n, lx, ly, gx, gy);
    if (col && rasat && langs >= ras0 && langs <= ras1 && hash3(gx, gy, 74) < 0.85) col = '';
    if (col) { // mossan växer i fläckar på stocken, laven i enstaka punkter
      if (hash3(gx >> 1, gy >> 1, 75) < 0.28) col = MOSSA[Math.floor(hash3(gx, gy, 76) * 3)]!;
      else if (hash3(gx, gy, 77) < 0.02) col = LAV;
    } else if (hash3(gx, gy, 78) < 0.05) col = GRAS; // grässtrån där marken syns
    px.push(col);
  }
  return px;
}
