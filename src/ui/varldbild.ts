// ---------- världskartans bild (steg 11.2.16, Flera samhällen: Vad spelaren ser och vad byn vet; Världen och det visuella: Två kartlägen) ----------
// Världskartan ritas som en enkel bild: varje världsruta är 16 × 16 punkter i marksortens färg (VARLDMARK), floderna som
// streck längs vattnets väg (smala i det övre loppet, breda i det nedre), marksortens tecken (träd, granar, tuvor, berg) på en
// del av rutorna och platsernas tecken (LANDMARKEN) på sina rutor; huvudbyn får en ljus ram. Allt tar sina färger ur paletten.
// Här finns bara det som går att räkna utan webbläsaren: bilden som punkter, tecknen (platshållare i 16 punkter tills Björn
// valt i bildstilen) och vyns matematik för att dra och zooma. Knappen och rutan som visar kartan är ui/varldskarta.ts.
//
// Ur den långa kodkartan (steg 16.1.47):
// `rutaText` säger vad som finns på en ruta, `namnPaKartan` vilka platsnamn som skrivs (huvudbyn och det byn känner,
// steg 11.9.3; ui/varldskarta.ts skriver dem i bläck när zoomen är minst `NAMNZOOM`; scenariot `kartnamn`), och `Vy`,
// `dra`, `zooma`, `begransa`, `helaKartan` och `rutaVid` är matematiken för att dra och zooma. Scenariot `varldskarta`.
import { ByTecken, BynsKarta, FLOD_NEDRE, LANDMARKEN, LEDER, LedId, ledKlass, MARK_IDS, O_KANT, syns, VARLDMARK, Varlden, VarldMark, VarldPlats } from '../sim';
import { hash3 } from '../sim/slump';
import { farg } from '../palett';
import { rgb255 } from './pixel';

export const VK = 16; // punkter per världsruta

// tecknens färger, en bokstav per ton ur paletten (punkt = genomskinligt)
export const TECKENPAL: Record<string, string> = {
  k: farg('kol', 0), K: farg('kol', 3),
  E: farg('jord', 0), j: farg('jord', 1), J: farg('jord', 2), l: farg('jord', 3),
  y: farg('senap', 3), Y: farg('senap', 1),
  r: farg('rost', 2), R: farg('rost', 1),
  g: farg('oliv', 1), G: farg('oliv', 3),
  b: farg('barr', 1), B: farg('barr', 3),
  d: farg('skiffer', 1), s: farg('skiffer', 2), S: farg('skiffer', 3),
  w: farg('ben', 3), W: farg('ben', 1), v: farg('ben', 2),
};
// raderna fylls ut till 16 × 16 (det som saknas är genomskinligt)
const t = (...r: string[]) => Array.from({ length: VK }, (_, i) => (r[i] ?? '').padEnd(VK, '.').slice(0, VK));

// tecknen på världskartan (platshållare; vagnen, gömman, korset, uppdraget, kartknappen och järngruvan är Björns val, steg 12.6.1): marksorternas (VARLDMARK.tecken) och platsernas (LANDMARKEN.tecken), och knappen
export const TECKEN: Record<string, string[]> = {
  trad: t('', '', '', '......GGG', '....GGGGGgg', '...GGGGGgggg', '...GGGGgggggg', '....GGgggggg', '.....gggggg', '.......jj', '.......jj', '......kjjk'),
  gran: t('', '.......B', '......Bbb', '.....Bbbbb', '......bbb', '.....Bbbbbb', '....Bbbbbbbb', '......bbbb', '....Bbbbbbbbb', '...Bbbbbbbbbbb', '.......jj', '.......jj'),
  tuva: t('', '', '', '', '', '....y', '...yYy....y', '...YYY...yYy', '..........Y', '', '.......y', '......yYy', '......YYY'),
  berg: t('', '', '.......kk', '......kwwk', '.....kwwSdk', '....kSSSSddk', '...kSSSSdddk', '...kSSSdddddk', '..kSSSSddddddk', '..kSSSddddddddk', '.kkkkkkkkkkkkkk'),
  hus: t('', '', '', '.......k', '......kJk', '.....kJJJk', '....kJJJJJk', '...kJJJJJJJk', '..kkkkkkkkkkk', '...kwwwwwwwk', '...kwwjjwwwk', '...kwwjjwwwk', '...kkkkkkkkk'),
  talt: t('', '', '', '.......k', '......kwk', '.....kwrwk', '....kwwrWWk', '...kwwwrWWWk', '..kwwwwrWWWWk', '..kwwwkkkWWWk', '..kkkkkkkkkkk'),
  eldstad: t('', '', '', '', '.......y', '......yry', '......rYr', '.....yrRry', '....d.rRr.d', '...dSd.R.dSd', '....dSddSd'),
  torn: t('', '', '.....k.k.k', '.....kJJJk', '.....kJJJk', '.....kkkkk', '......kJk', '......kJk', '......kJk', '.....kJJJk', '....kJJJJJk', '....kkkkkkk'),
  ruin: t('', '', '', '', '...kk......kk', '...kSk....kSk', '...kSk.kk.kdk', '...kSkkSkkkdk', '...kSSSddddk', '...kkkkkkkkk'),
  sten: t('', '', '......y', '......kk', '.....kSSk', '.....kSdk', '.....kSdk', '.....kSdk', '.....kSdk', '....kkkkkk'),
  hog: t('', '', '', '', '', '.......kk', '.....kkGGkk', '....kGGGgggk', '...kGGGggggk', '..kGGgggggggk', '..kkkkkkkkkkk'),
  runsten: t('', '', '.....kkk', '....kSSSk', '....kSrSk', '....krSrk', '....kSrSk', '....kSrdk', '....kSSdk', '...kkkkkkk'),
  kors: t('......EEEE', '......EllE', '......EJjE', '...EEEEJjEEEE', '...ElllllllJE', '...EJlJJJJJjE', '...EEEEJjEEEE', '......EJjE', '......EJjE', '......EJjE', '......EJjE', '......EJjE', '....EJlJjjJE', '...EJJjJjJjjE', '....EEEEEEEE'),
  vagn: t('', '', '', '', '', '....kkk.kkk', '...kwwWkwwWk', '...kWWWkWWWk', '.kkkkkkkkkkkkkkk', '.kJlJJJJJlJJk', '.kkkkkkkkkkk', '....kjJjk', '...kjJkJjk', '....kjJjk', '.....kkk'),
  packning: t('', '', '', '', '', '.EEEEEEEEEEEEE', '.EllJlllJllJJE', '.ElJllJlJllJJE', '.ElJlJlJlJlJJE', '.EEEEElJJEEEEE', '.EJJjEJvJEjJjE', '.EjJjjEEEjJjjE', '.EJjjJjjjJjjjE', '.EjjjjjjjjjjjE', '.EEEEEEEEEEEEE'),
  bro: t('', '', '', '', '', '..kkkkkkkkkkkk', '..kJJJJJJJJJJk', '..kJkkkkkkkkJk', '..kJk......kJk', '..kk........kk'),
  spang: t('', '', '', '', '', '', '...kkkkkkkkkk', '...kJlJlJlJlk', '...kkkkkkkkkk'),
  stubbe: t('', '', '', '', '', '', '.....kkkk', '....klJlJk', '....kJJJJk', '....kjJJjk', '...kjkkkkjk'),
  // silvergruvan (steg 11.10.1, platshållare): ett mörkt hål i berget med en timrad öppning och silver som glimmar
  gruva: t('', '', '', '......kkkk', '.....kSSSSk', '....kSjjjjSk', '...kSjkkkkjSk', '...kSjkKKkjSk', '..kSSjkKwkjSSk', '..kSSjkkkkjSSk', '.kkkkkkkkkkkkkk'),
  // järngruvan (steg 12.2.13, platshållare): samma hål i berget, med rostbrun malm
  jarngruva: t('', '', '', '......kkkk', '.....kSSSSk', '....kSSSdSSk', '...kSSddSSdSk', '..kSSdJJJJJdSk', '..kSdJkkkkJddk', '.kSSdJkkkkJdSdk', '.kSddJkkkkJddkk', 'kSSddJkkkkJdkrrk', 'kSdddJkkkkJkrRrk', 'kkkkkkkkkkkrRrRk', '...........kkkk'),
  eld: t('', '', '', '', '', '.......y', '......yry', '......rYr', '.....yrRry', '.....jkkkj'),
  // sällskapet på vägen (steg 11.5.12, platshållare): två vandrare åt höger, den första med en packning på ryggen
  sallskap: t('', '', '.....kk.....kk', '....kwwk...kwwk', '....kwwk...kwwk', '..jj.kk.....kk', '.jJJkrrk...krrk', '.jJlkrrk...krrk', '.jJJkrrk...krrk', '..jjkrrk...krrk', '.....kjk....kjk', '.....k.k....k.k', '.....k.k....k.k', '....kk.kk..kk.kk'),
  // karavanen (steg 11.11.6, platshållare): en vagn med last, ett dragdjur framför och en vandrare
  karavan: t('', '', '...kk', '..kwwk', '..kwwk..kkkkkkk', '...kk..kJJJJJJk', '..kJJk.kJJJJJJk', '..kJJk.kjjjjjjk..kk', '..kJJkkkkkkkkkkkkJJk', '..kJJk.k.kk..kk.kJJk', '..kjjk..kWWk.kWWkkk', '..k.k....kk...kk.k.k', '..k.k............k.k'),
  // byarna i tre storlekar (steg 15.1.80, platshållare): två och tre hus
  hus2: t('', '', '', '...k', '..kJk.....k', '.kJJJk...kJk', 'kkkkkkk.kJJJk', '.kwjwk.kkkkkkk', '.kwjwk..kwwjk', '.kkkkk..kwwjk', '........kkkkk'),
  hus3: t('', '', '.......k', '......kJk', '..k..kJJJk...k', '.kJk.kkkkkk.kJk', 'kJJJk.kwjwk.kJJJk', 'kkkkkkkwjwkkkkkkk', '.kwjk.kkkkk.kwjk', '.kwjk.......kwjk', '.kkkk.......kkkk'),
  // märkena (steg 15.1.80, platshållare) i rutans övre vänstra hörn: vänlig (grön), ovänlig (röd) och krig (korsade svärd)
  van: t('kkkk', 'kGGk', 'kGGk', 'kkkk'),
  ovan: t('kkkk', 'kRRk', 'kRRk', 'kkkk'),
  krig: t('', '', '', '', '', '', '', '', '', '', '', 'k...k', '.kSk', '..k', '.kSk', 'k...k'),
  // röset (steg 15.1.82, platshållare): graven där någon dött på en färd, en hög av gråa stenar med en rest sten, så att den
  // skiljer sig från gravhögen (hog) och fyndplatsens kors
  rose: t('', '', '', '', '.......kk', '......kwSk', '......kSdk', '.....kkSdkk', '....kSdkkSdk', '...kSSdkSSdk', '..kSdkkSdkSdk', '..kkkkkkkkkkk'),
  // flocken (steg 15.1.79, platshållare): tre i rad åt höger, med spjut över axlarna
  flock: t('', '..........k', '.kk..kk..kk', 'kwwkkwwkkwwk', 'kwwkkwwkkwwk', '.kkk.kkk.kk.', 'krrkkrrkkrrk', 'krrkkrrkkrrk', 'krrkkrrkkrrk', '.kjk.kjk.kjk', '.k.k.k.k.k.k', '.k.k.k.k.k.k'),
  // packdjuret (steg 15.1.79, platshållare): en vandrare som leder ett djur med packning på ryggen
  packdjur: t('', '', '..kk', '.kwwk', '.kwwk.....kkkkk', '..kk.....kJlJlJk', '.krrk..kkkJJJJJkk', '.krrk.kjjjjjjjjjjk', '.krrkkjjjjjjjjjjk', '..kjk.kjjjjjjjjk', '..k.k..kjk...kjk', '..k.k..k.k...k.k'),
  // uppdragets märke (steg 11.8.16, platshållare): en liten rulle med ett rött sigill i rutans övre högra hörn, över platsens tecken
  uppdrag: t('', '', '....kk', '....kJkkkkk', '....kJRRRRrk', '....kJRRRrrrk', '....kJRRRRrk', '....kJkkkkk', '....kJk', '....kJk', '....kJk', '....kJk', '...kkJkk', '..kjjjjjk', '...kkkkk'),
  karta: t('', '', '', '', '', '.kkk........kkk', 'kwWWkkkkkkkkWWwk', 'kWwkwwwwwwwwkwWk', 'kWwkwGGwwsswkwWk', 'kWwkwwGwJssWkwWk', 'kWwkwwwJJwwWkwWk', 'kWwkwSwwwGGWkwWk', 'kWwkwwwwwGGWkwWk', 'kwWWkkkkkkkkWWwk', '.kkk........kkk'),
};

// färdernas tecken (steg 15.1.79): färdsättet och om sällskapet är beväpnat. Den första raden som passar ritas; flocken bär vapen.
// ritas: tecknet ur TECKEN (platshållare tills Björn valt i bildstilen)
export interface FardTeckenDef { namn: string; tecken: string; beväpnad: boolean; nar: (f: FardSatt) => boolean }
export interface FardSatt { anfall?: boolean; vagn?: boolean; djur?: boolean }
export const FARDTECKEN = {
  flock: { namn: 'Flocken', tecken: 'flock', beväpnad: true, nar: f => !!f.anfall },
  karavan: { namn: 'Karavanen', tecken: 'karavan', beväpnad: false, nar: f => !!f.vagn },
  packdjur: { namn: 'Med packdjur', tecken: 'packdjur', beväpnad: false, nar: f => !!f.djur },
  fots: { namn: 'Till fots', tecken: 'sallskap', beväpnad: false, nar: () => true },
} as const satisfies Record<string, FardTeckenDef>;
export type FardTeckenId = keyof typeof FARDTECKEN;
export const fardTecken = (f: FardSatt): FardTeckenDef => (Object.values(FARDTECKEN) as FardTeckenDef[]).find(d => d.nar(f))!;
// världsrutorna byn känner (lagret kant): de platser byn känner och närområdet (en färd i okänt land ritas inte)
export function kandaRutor(vl: Varlden, v: VarldMark, kn: BynsKarta): (x: number, y: number) => boolean {
  const kand = new Set((vl.platser ?? []).filter(p => (kn.niva(p.nr) ?? -1) >= O_KANT).map(p => p.y * v.w + p.x));
  return (x, y) => lager(kn, kand, v.w, x, y) === 'kant';
}

// RGBA ur en färg i paletten
const rgb = rgb255;
const RGB: Record<string, number[]> = Object.fromEntries(Object.entries(TECKENPAL).map(([k, h]) => [k, rgb(h)]));
const MARKRGB = MARK_IDS.map(k => { const [r, n] = VARLDMARK[k].farg; return rgb(farg(r, n)); });
export const FLODFARG = farg('skiffer', 2);
export const RAMFARG = farg('ben', 3);
// lagren (steg 11.4.7): det byn inte känner täcks av ett mönster ur paletten, så att färgerna stannar i paletten: ryktena tätt
// i grått och resten glest i ljust (en punkt i varannan rad och kolumn)
export const RYKTFARG = farg('skiffer', 3);
export const BLEKFARG = farg('ben', 2);
export const TECKENANDEL = 0.45; // så stor del av rutorna med ett marktecken visar det (en hash per ruta, samma varje gång)

export interface VarldBild { w: number; h: number; data: Uint8ClampedArray }
function punkt(b: VarldBild, x: number, y: number, c: number[]) {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return;
  const i = (y * b.w + x) * 4;
  b.data[i] = c[0]; b.data[i + 1] = c[1]; b.data[i + 2] = c[2]; b.data[i + 3] = 255;
}
export function ritaTecken(b: VarldBild, namn: string, rx: number, ry: number) {
  const r = TECKEN[namn];
  if (!r) return;
  for (let y = 0; y < VK; y++) for (let x = 0; x < VK; x++) { const c = r[y][x]; if (c !== '.') punkt(b, rx * VK + x, ry * VK + y, RGB[c]); }
}
// ett streck med en fyrkantig pensel från mitten av en ruta till mitten av en annan
function streck(b: VarldBild, x0: number, y0: number, x1: number, y1: number, bredd: number, c: number[], streckad = false) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), h = Math.floor(bredd / 2);
  for (let i = 0; i <= n; i++) {
    if (streckad && i % 4 >= 2) continue; // som bläck på pergamentet (steg 16.1.117)
    const x = Math.round(x0 + (x1 - x0) * i / (n || 1)), y = Math.round(y0 + (y1 - y0) * i / (n || 1));
    for (let dy = -h; dy < bredd - h; dy++) for (let dx = -h; dx < bredd - h; dx++) punkt(b, x + dx, y + dy, c);
  }
}
export const huvudbynsPlats = (vl: Varlden) => vl.huvud === undefined ? undefined : vl.platser?.find(p => p.by === vl.huvud);
export const visarMarktecken = (v: VarldMark, x: number, y: number) => hash3(v.fro, x, y, 0x7ec4e7) < TECKENANDEL;

// hela världskartan som punkter: marken, floderna, marktecknen, platserna och huvudbynsramen
// vilket lager en världsruta hör till: känd (närområdet eller en känd plats), inom ett rykte eller blek
export function lager(kn: BynsKarta, kand: Set<number>, w: number, x: number, y: number): 'kant' | 'rykte' | 'blek' {
  if (kn.nara(x, y) || kand.has(y * w + x)) return 'kant';
  return kn.rykten.some(o => Math.hypot(x + 0.5 - o.x, y + 0.5 - o.y) < o.r) ? 'rykte' : 'blek';
}
// marken = platserna (världsplatsens nummer) där byn känner till ett uppdrag eller ett fynd (steg 11.8.16)
// byar: byarnas tecken (steg 15.1.80) per platsens nummer, ur det byn tror (byTecken i sim/ort.ts)
export function ritaVarld(vl: Varlden, v: VarldMark, kn?: BynsKarta, marken?: number[], byar?: Map<number, ByTecken>): VarldBild {
  const b: VarldBild = { w: v.w * VK, h: v.h * VK, data: new Uint8ClampedArray(v.w * VK * v.h * VK * 4) };
  for (let ry = 0; ry < v.h; ry++) for (let rx = 0; rx < v.w; rx++) {
    const c = MARKRGB[v.mark[ry * v.w + rx]];
    for (let y = 0; y < VK; y++) for (let x = 0; x < VK; x++) punkt(b, rx * VK + x, ry * VK + y, c);
  }
  const fc = rgb(FLODFARG), m = VK / 2;
  for (let i = 0; i < v.w * v.h; i++) {
    if (!v.flod[i] || v.ned[i] < 0) continue;
    const x0 = (i % v.w) * VK + m, y0 = Math.floor(i / v.w) * VK + m, j = v.ned[i];
    streck(b, x0, y0, (j % v.w) * VK + m, Math.floor(j / v.w) * VK + m, v.flod[i] === FLOD_NEDRE ? 5 : 3, fc);
  }
  ritaLeder(b, vl, v);
  const upptagen = new Set((vl.platser ?? []).map(p => p.y * v.w + p.x));
  for (let ry = 0; ry < v.h; ry++) for (let rx = 0; rx < v.w; rx++) {
    const tk = (VARLDMARK[MARK_IDS[v.mark[ry * v.w + rx]]] as { tecken?: string }).tecken;
    if (tk && !upptagen.has(ry * v.w + rx) && !v.flod[ry * v.w + rx] && visarMarktecken(v, rx, ry)) ritaTecken(b, tk, rx, ry);
  }
  for (const p of vl.platser ?? []) if (syns(kn, p)) {
    const bt = byar?.get(p.nr);
    ritaTecken(b, bt?.tecken ?? LANDMARKEN[p.k].tecken, p.x, p.y);
    if (bt?.hallning) ritaTecken(b, bt.hallning, p.x, p.y);
    if (bt?.krig) ritaTecken(b, 'krig', p.x, p.y);
  }
  if (kn) {
    const kand = new Set((vl.platser ?? []).filter(p => (kn.niva(p.nr) ?? -1) >= O_KANT).map(p => p.y * v.w + p.x)), rc = rgb(RYKTFARG), bc = rgb(BLEKFARG);
    for (let ry = 0; ry < v.h; ry++) for (let rx = 0; rx < v.w; rx++) {
      const l = lager(kn, kand, v.w, rx, ry);
      if (l === 'kant') continue;
      for (let y = 0; y < VK; y++) for (let x = 0; x < VK; x++)
        if (l === 'rykte' ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0) punkt(b, rx * VK + x, ry * VK + y, l === 'rykte' ? rc : bc);
    }
  }
  for (const nr of marken ?? []) { const p = vl.platser?.find(q => q.nr === nr); if (p) ritaTecken(b, 'uppdrag', p.x, p.y); }
  const hb = huvudbynsPlats(vl);
  if (hb) {
    const rc = rgb(RAMFARG);
    for (let i = 0; i < VK; i++) for (const [x, y] of [[i, 0], [i, VK - 1], [0, i], [VK - 1, i]]) punkt(b, hb.x * VK + x, hb.y * VK + y, rc);
  }
  return b;
}

// platsernas namn på kartan (steg 11.9.3): huvudbyn och de platser byn känner (minst känd, inte bara ett rykte), med
// namnet under tecknet; ui/varldskarta.ts skriver dem i bläck med en ljus kant när kartan är så inzoomad att de går att läsa
export const NAMNZOOM = 0.75; // namnen syns när en bildpunkt är minst så många skärmpunkter
export interface KartNamn { x: number; y: number; namn: string; egen: boolean }
export function namnPaKartan(vl: Varlden, kn?: BynsKarta): KartNamn[] {
  const hb = huvudbynsPlats(vl), ut: KartNamn[] = [];
  for (const pl of vl.platser ?? []) {
    if (!pl.namn || !syns(kn, pl)) continue;
    const egen = pl === hb;
    if (!egen && kn && (kn.niva(pl.nr) ?? -1) < O_KANT) continue;
    ut.push({ x: pl.x, y: pl.y, namn: pl.namn, egen });
  }
  return ut;
}

// namnen som ritas utan att krocka (steg 15.1.81): huvudbyns först, sedan i platsernas ordning; ett namn vars ruta på skärmen
// (bredden ur bredd, NAMNHOJD hög, under tecknet) går in i ett namn som redan står hoppas över. z är skärmpunkter per bildpunkt
export const NAMNHOJD = 13;
export function namnUtanKrock(namn: KartNamn[], z: number, bredd: (n: KartNamn) => number): KartNamn[] {
  const stod: { x0: number; x1: number; y0: number; y1: number }[] = [], ut: KartNamn[] = [];
  for (const n of [...namn.filter(x => x.egen), ...namn.filter(x => !x.egen)]) {
    const cx = (n.x + 0.5) * VK * z, y0 = (n.y + 1) * VK * z + 1, w = bredd(n);
    const r = { x0: cx - w / 2, x1: cx + w / 2, y0, y1: y0 + NAMNHOJD };
    if (stod.some(q => r.x0 < q.x1 && q.x0 < r.x1 && r.y0 < q.y1 && q.y0 < r.y1)) continue;
    stod.push(r); ut.push(n);
  }
  return ut;
}

// lederna (steg 11.5.1): en trampad ruta binds ihop med de trampade grannarna med ett streck, tunt för en stig och bredare
// för en led och en väg; platshållare i paletten tills bildstilen ritat lederna. Strecken går bara rakt (steg 12.1.29), så att
// ingen ruta får ett kryss: två trampade rutor snett intill varandra binds ihop genom hörnet bara när ingen rak granne redan gör det
export const LEDFARG: Record<LedId, string> = { obanad: '', stig: farg('jord', 2), led: farg('jord', 3), vag: farg('ben', 2) };
const LEDBREDD: Record<LedId, number> = { obanad: 0, stig: 1, led: 2, vag: 3 };
// streckad: pergamentets leder, med samma bredd och färg men streckade som bläck (steg 16.1.117)
export function ritaLeder(b: VarldBild, vl: Varlden, v: VarldMark, streckad = false) {
  const l = vl.leder;
  if (!l) return;
  const m = VK / 2;
  const klass = (x: number, y: number): LedId => x < 0 || y < 0 || x >= v.w || y >= v.h ? 'obanad' : ledKlass(vl, y * v.w + x);
  const smal = (a: LedId, c: LedId) => LEDBREDD[c] < LEDBREDD[a] ? c : a; // strecket är den smalare rutans
  const rak = (x: number, y: number, nx: number, ny: number, k: LedId) => streck(b, x * VK + m, y * VK + m, nx * VK + m, ny * VK + m, LEDBREDD[k], rgb(LEDFARG[k]), streckad);
  for (const k of Object.keys(l)) {
    const i = +k, ki = ledKlass(vl, i);
    if (ki === 'obanad') continue;
    const x = i % v.w, y = Math.floor(i / v.w);
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const kj = klass(x + dx, y + dy); if (kj !== 'obanad') rak(x, y, x + dx, y + dy, smal(ki, kj)); }
    for (const dy of [1, -1]) {
      const kj = klass(x + 1, y + dy);
      if (kj === 'obanad' || klass(x + 1, y) !== 'obanad' || klass(x, y + dy) !== 'obanad') continue;
      const k2 = smal(ki, kj); rak(x, y, x + 1, y, k2); rak(x + 1, y, x + 1, y + dy, k2); // genom hörnet, rakt
    }
  }
}

// texten för en ruta (när musen är över eller man trycker): marken och platserna där
export function rutaText(vl: Varlden, v: VarldMark, x: number, y: number, kn?: BynsKarta): string {
  if (x < 0 || y < 0 || x >= v.w || y >= v.h) return '';
  const i = y * v.w + x, mk = VARLDMARK[MARK_IDS[v.mark[i]]].namn;
  const pl = (vl.platser ?? []).filter((p: VarldPlats) => p.x === x && p.y === y && syns(kn, p)), hb = huvudbynsPlats(vl);
  const delar = pl.map(p => `${p === hb ? 'Er by' : LANDMARKEN[p.k].namn} ${p.namn}`);
  if (v.flod[i]) delar.push(v.flod[i] === FLOD_NEDRE ? 'en bred flod' : 'en å');
  const led = ledKlass(vl, i);
  if (led !== 'obanad') delar.push(LEDER[led].namn.toLowerCase());
  return [mk, ...delar].join(' · ');
}

// ---------- vyn: dra och zooma ----------
// x och y är den punkt i bilden som står i rutans övre vänstra hörn, z hur många skärmpunkter en bildpunkt är
export interface Vy { x: number; y: number; z: number }
export const ZOOM_MAX = 4;
export const zoomMin = (bw: number, bh: number, sw: number, sh: number) => Math.min(sw / bw, sh / bh);
// hela kartan i rutan, mitt i
export function helaKartan(bw: number, bh: number, sw: number, sh: number): Vy {
  const z = zoomMin(bw, bh, sw, sh);
  return begransa({ x: 0, y: 0, z }, bw, bh, sw, sh);
}
// kartan står kvar i rutan: är den mindre än rutan ligger den mitt i, annars går den inte att dra bort
export function begransa(vy: Vy, bw: number, bh: number, sw: number, sh: number): Vy {
  const z = Math.min(ZOOM_MAX, Math.max(zoomMin(bw, bh, sw, sh), vy.z));
  const ax = (bw * z <= sw) ? -(sw / z - bw) / 2 : Math.min(bw - sw / z, Math.max(0, vy.x));
  const ay = (bh * z <= sh) ? -(sh / z - bh) / 2 : Math.min(bh - sh / z, Math.max(0, vy.y));
  return { x: ax, y: ay, z };
}
// dra: skärmpunkterna blir bildpunkter
export const dra = (vy: Vy, dx: number, dy: number): Vy => ({ x: vy.x - dx / vy.z, y: vy.y - dy / vy.z, z: vy.z });
// zooma kring en punkt på skärmen: punkten i bilden under den står kvar
export function zooma(vy: Vy, f: number, sx: number, sy: number): Vy {
  const z = vy.z * f, bx = vy.x + sx / vy.z, by = vy.y + sy / vy.z;
  return { x: bx - sx / z, y: by - sy / z, z };
}
// vilken världsruta en punkt på skärmen är
export const rutaVid = (vy: Vy, sx: number, sy: number) => ({ x: Math.floor((vy.x + sx / vy.z) / VK), y: Math.floor((vy.y + sy / vy.z) / VK) });
