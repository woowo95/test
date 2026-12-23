// Gränssnittets bilder till spelet (fas 5): läser gui.json, kör gui.js och skriver src/guibilder.ts.
// - Hörnet på panelerna (steg 5.3.1.4) är Björns val Ormen (bildstil v121): det övre vänstra hörnet ur ramen i grundens
//   färger, utskuret (HORN_RUTA), med panelens insida ('c' innanför ramen) genomskinlig. Spelet speglar det till de andra
//   tre hörnen. De andra hörnen (Ring med blad och Dubbel ögla) ligger kvar i gui.json om Björn ångrar sig.
// - Runstenarna och banden (steg 5.3.3.1) är Björns val g_runsten, g_band, q_tro, q_person och q_grannar: varje flik har
//   en sten i tre lägen (stängd, öppen, blek) och ett band överst i panelen. Stenarna och banden för Tro, Person och Grannar
//   ritas med bildstilens egna funktioner i gui.js (runsten, nyttBand), så att de blir exakt som de godkända bilderna.
// Kör från repots rot: node bildstil/guitillspelet.cjs.
const fs = require('fs'), path = require('path'), vm = require('vm');
const BS = __dirname, GUI = JSON.parse(fs.readFileSync(path.join(BS, 'gui.json'), 'utf8'));
const HORN_VAL = 'ormen', HORN_RUTA = { w: 48, h: 22 }, INSIDAN = 'c';
// ramens yttre kant i bilden: panelens vänstra kant ligger i kolumn 10 och den övre i rad 10
const KANT = { x: 10, y: 10 };
const g = GUI.horn[HORN_VAL].grund;
// insidan är genomskinlig bara innanför ramen (benfärgen är också ögat på ormen utanför)
const inne = (x, y) => x > KANT.x + 3 && y > KANT.y + 1;
const rader = g.rader.slice(0, HORN_RUTA.h).map((r, y) => r.slice(0, HORN_RUTA.w).split('').map((c, x) => c === INSIDAN && inne(x, y) ? '.' : c).join(''));
const pal = Object.fromEntries(Object.entries(g.pal).filter(([k]) => rader.some(r => r.includes(k))));

// ---------- runstenarna och banden ----------
// paletten som spelet (src/palett.ts): P.i(ramp, ton) och P.av(hex) ger färgen som hex
const PAL = fs.readFileSync(path.join(BS, '..', 'src', 'palett.ts'), 'utf8');
const RAMPER = Object.fromEntries([...PAL.matchAll(/id: '(\w+)'[^\n]*toner: \[([^\]]+)\]/g)].map(m => [m[1], m[2].match(/#[0-9a-f]{6}/g)]));
const P = { i: (r, t) => RAMPER[r][t], av: hex => hex.toLowerCase() };
const sb = { window: {}, VAL: [], GUI, Math, console };
vm.runInNewContext(fs.readFileSync(path.join(BS, 'gui.js'), 'utf8'), sb);
const R = sb.window.GUIRITA;
// en bild ritad med satt(x, y, hex) som rader och palett (genomskinligt där inget ritats)
function bild(w, h, rita) {
  const g = Array.from({ length: h }, () => Array(w).fill(null));
  rita({ w, h, P, satt: (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; } });
  const farger = [...new Set(g.flat().filter(Boolean))], tecken = 'abcdefghijklmnopqrstuvwxyz';
  return { w, h, rader: g.map(r => r.map(c => c ? tecken[farger.indexOf(c)] : '.').join('')), pal: Object.fromEntries(farger.map((c, i) => [tecken[i], c])) };
}
// flikarna: id, huvudfärg, andrafärg, emblem och bandets mönster (för de tre som ritas här)
const NYA = { tro: ['barr', 'senap', 'ranka', R.EMB.tro || GUI.emblem.tro], person: ['rost', 'ben', 'parlor', R.EMB.hand], grannar: ['oliv', 'rost', 'hyddor', R.EMB.hus], tal: ['skiffer', 'senap', 'stenar', R.EMB.graf] }; // tal: platshållare för Byns tal (steg 9.3.2) tills Björn valt i bildstilen (f9_tal)
const FLIKAR = [...R.FLIK.map(f => [f[0], f[2], f[3]]), ...Object.entries(NYA).filter(([id]) => !R.FLIK.some(f => f[0] === id)).map(([id, [hu, an]]) => [id, hu, an])];
const runsten = {}, band = {};
for (const [id, hu, an] of FLIKAR) {
  const E = NYA[id]?.[3] || GUI.emblem[id], f = [id, '', hu, an, E];
  runsten[id] = Object.fromEntries(['stangd', 'oppen', 'blek'].map(l => [l, bild(R.SW, R.SH, B => R.runsten(B, 0, 0, f, l))]));
  if (GUI.band[id]) band[id] = GUI.band[id];
  else if (NYA[id]) {
    // nyttBand ritar en panel på 152 × 36 med bandet (140 × 26) i mitten; panelens bakgrund (de första 152 × 36 punkterna) hoppas över
    let n = 0;
    band[id] = bild(140, 26, B => R.nyttBand({ ...B, satt: (x, y, c) => { if (n++ >= 152 * 36) B.satt(x - 6, y - 5, c); } }, 0, 0, NYA[id][0], NYA[id][1], NYA[id][2], NYA[id][3]));
  }
}
// banden täcker hela panelens bredd, 180 punkter (360 i dubbel storlek), steg 9.9.1 (Björns val f6_band). Sedernas och Krönikans band är
// ritade så (gui.json); de andra breddas genom att ett stycke av stavens mönster upprepas på båda sidor om medaljongen
const BANDBREDD = 180;
// stavens mönster upprepas med en period (kolumner): den period där en kolumn mest liknar den en period bort. Stycket som läggs in är
// ett helt antal perioder (så nära 20 kolumner som går), så att mönstret fortsätter utan skarv
const period = b => {
  let bast = 8, minst = 1e9;
  for (let p = 8; p <= 45; p++) { let fel = 0; for (let i = 14; i < 14 + 50; i++) for (const r of b.rader) if (r[i] !== r[i + p]) fel++; if (fel < minst) { minst = fel; bast = p; } }
  return bast;
};
const bredda = b => {
  if (b.w >= BANDBREDD) return b;
  const p = period(b), h = Math.max(1, Math.round((BANDBREDD - b.w) / 2 / p)) * p, w = b.w, S = 14, kol = [];
  for (let i = 0; i < S + h; i++) kol.push(i);
  for (let i = S; i < S + h; i++) kol.push(i);
  for (let i = S + h; i < w - S - h; i++) kol.push(i);
  for (let i = w - S - h; i < w - S; i++) kol.push(i);
  for (let i = w - S - h; i < w; i++) kol.push(i);
  return { ...b, w: kol.length, rader: b.rader.map(r => kol.map(i => r[i]).join('')) };
};
for (const id of Object.keys(band)) band[id] = bredda(band[id]);
// bandet överst i Seder (Björns val f12_sederband, steg 12.6.1): flätan från kant till kant, ritad 240 punkter bred; mitten tas, 180 punkter
{ const s = require('./sederband.json'), w = s.rader[0].length, x0 = Math.floor((w - BANDBREDD) / 2);
  band.seder = { w: BANDBREDD, h: s.rader.length, rader: s.rader.map(r => r.slice(x0, x0 + BANDBREDD)), pal: s.pal }; }
// skylten med flikens namn (Björns val f12_fliknamn, version 3, steg 16.3.414): den hänger i två kedjor under bandet. Krönikans, Seders
// och Förrådets skyltar är ritningarna på kortet. De andra flikarna har samma skylt i sin huvudfärg (FORLAGA: den ritade skylten med den
// färgen, annars Seders med tonerna bytta) och namnet i samma bokstäver, 3 × 5 punkter. Ett längre namn ger en bredare skylt
const SKYLTRITNING = Object.fromEntries(require('./forslag/f12_fliknamn.json').versioner[2].bilder.map(b => [b.namn.slice('f12_fliknamn_'.length), b.rader]));
const SKYLTNAMN = { kronika: null, seder: null, forrad: null, styre: 'STYRE', tro: 'TRO', teknik: 'TEKNIK', tal: 'BYNS TAL', grannar: 'OMVÄRLDEN', person: 'PERSON' };
const RITAD = { kronika: 'kronika', seder: 'seder', forrad: 'forradet' }, FORLAGA = { kol: 'kronika', skiffer: 'seder', oliv: 'forrad' };
const BOKST = {
  A: '.#.#.#####.##.#', B: '##.#.###.#.###.', D: '##.#.##.##.###.', E: '####..##.#..###', I: '###.#..#..#.###', K: '#.###.#..##.#.#', L: '#..#..#..#..###', M: '#...###.###.#.##...##...#', N: '#..###.##.###..##..#',
  O: '.#.#.##.##.#.#.', P: '##.#.###.#..#..', R: '##.#.###.#.##.#', S: '.###...#...###.', T: '###.#..#..#..#.', V: '#.##.##.##.#.#.', Y: '#.##.#.#..#..#.', ' ': '..........',
};
const TECKEN = JSON.parse(fs.readFileSync(path.join(BS, 'portratt.json'), 'utf8')).tecken, hexAv = c => { const v = TECKEN[c]; return v ? RAMPER[v.slice(0, -1)][+v.slice(-1)] : null; };
const HUVUD = Object.fromEntries(FLIKAR.map(([id, hu]) => [id, hu])), YTA = 11, TEXT = YTA + 2; // rad 11 är skyltens överkant, och bokstäverna börjar två rader ner
function skylten(id) {
  const namn = SKYLTNAMN[id], hu = HUVUD[id], fran = namn ? FORLAGA[hu] ?? 'seder' : id;
  let g = SKYLTRITNING[RITAD[fran]].map(r => [...r].map(hexAv));
  if (namn) {
    const L = g[0].length, yta = g[TEXT][2], ljus = g[YTA + 1][2], text = { kronika: RAMPER.ben[2], seder: RAMPER.ben[2], forrad: RAMPER.kol[1] }[fran];
    for (let y = YTA + 1; y < TEXT + 5; y++) for (let x = 2; x < L - 2; x++) g[y][x] = y === YTA + 1 ? ljus : yta; // skylten utan sitt namn
    const bas = c => c.normalize('NFD')[0], w = c => BOKST[bas(c)].length / 5, bredd = [...namn].reduce((n, c) => n + w(c) + 1, -1);
    const extra = Math.max(0, bredd + 6 - L), M = L >> 1; if (extra) g = g.map(r => [...r.slice(0, M), ...Array(extra).fill(r[M]), ...r.slice(M)]);
    let x = Math.floor((g[0].length - bredd) / 2);
    for (const c of namn) {
      [...BOKST[bas(c)]].forEach((k, i) => { if (k === '#') g[TEXT + Math.floor(i / w(c))][x + i % w(c)] = text; });
      if (c !== bas(c)) for (const dx of [0, 2]) g[TEXT - 1][x + dx] = text; // prickarna över Ä och Ö
      x += w(c) + 1;
    }
    if (!FORLAGA[hu]) g = g.map(r => r.map(c => { const t = RAMPER.skiffer.indexOf(c); return t < 0 ? c : RAMPER[hu][t]; }));
  }
  const b = bild(g[0].length, g.length, B => g.forEach((r, y) => r.forEach((c, x) => { if (c) B.satt(x, y, c); })));
  // kedjorna börjar mot bandets underkant, där de möter det (kedjornas mitt: kolumn 3 från var sida)
  const B = band[id], x0 = Math.floor((B.w - b.w) / 2), under = x => { for (let y = B.h - 1; y >= 0; y--) if ([-1, 0, 1].some(d => (B.rader[y][x + d] ?? '.') !== '.')) return y + 1; return B.h; };
  return { ...b, y: Math.min(under(x0 + 3), under(x0 + b.w - 4)) };
}
const skylt = Object.fromEntries(Object.keys(SKYLTNAMN).map(id => [id, skylten(id)]));
const farg = Object.fromEntries(FLIKAR.map(([id, hu, an]) => [id, { hu: RAMPER[hu], an: RAMPER[an] }]));

// vågbandet längst ner i raden överst (steg 5.3.1.2): Björns ja till g_vag, en ruta som upprepas över hela bredden, och grunden bakom
const vag = { ...GUI.vag, bg: GUI.vagbg };
const ut = { horn: { val: HORN_VAL, w: HORN_RUTA.w, h: HORN_RUTA.h, kant: KANT, rader, pal }, runsten, band, skylt, farg, vag };
const text = `// GENERERAD av bildstil/guitillspelet.cjs ur bildstil/gui.json och gui.js (steg 5.3.1.4, 5.3.3.1 och 5.3.1.2). Ändra inte här:
// ändra i bildstilen och kör skriptet. Gränssnittets bilder: hörnet på panelerna (det övre vänstra; ui/ram.ts speglar det
// till de andra), flikarnas runstenar i tre lägen och banden överst i flikarna (ui/runstenar.ts), med skylten som bär flikens namn (y: raden i bandet där kedjorna börjar), och flikarnas färger
// (huvudfärgen och andrafärgen, fyra toner var), och vågbandet under raden överst (ui/raden.ts).
export interface GuiBild { w: number; h: number; rader: string[]; pal: Record<string, string> }
export type StenLage = 'stangd' | 'oppen' | 'blek';
export const GUI: {
  horn: GuiBild & { val: string; kant: { x: number; y: number } };
  runsten: Record<string, Record<StenLage, GuiBild>>;
  band: Record<string, GuiBild>;
  skylt: Record<string, GuiBild & { y: number }>;
  farg: Record<string, { hu: string[]; an: string[] }>;
  vag: GuiBild & { bg: string };
} = ${JSON.stringify(ut)};
`;
fs.writeFileSync(path.join(BS, '..', 'src', 'guibilder.ts'), text);
console.log(`src/guibilder.ts: hörnet ${HORN_VAL} ${HORN_RUTA.w} × ${HORN_RUTA.h}, runstenar ${Object.keys(runsten).join(' ')}, band ${Object.keys(band).join(' ')}, vågbandet ${vag.w} × ${vag.h}, ${Math.round(text.length / 1024)} KB`);
