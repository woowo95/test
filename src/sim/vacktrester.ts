// ---------- ruinen och karavanresten på den lilla kartan (steg 11.13.26, Flera samhällen: Uppdragen i tal) ----------
// Resterna är rader i registret PLATSRESTER: det som står kvar av ett hus (den rasade muren) och av en vagn. När den lilla kartan
// för en ruin skapas (vacktplats.ts) står byns hus kvar som murar med luckor där de rasat, så många som byn hade (minnesbilden, annars värdet VarldRad.hus delat med VACKTRESTER.husVarde,
// inom VACKTRESTER.husMin–husMax), runt mitten av kartan. Det som finns kvar i ruinen (ruinKvar i uppdrag.ts, i hela saker,
// efter vittringen och det andra redan tagit) ligger inne i husen, där det lämnades. Karavanresten har sina trasiga vagnar
// med det rövarna lämnat och ingen tagit (VarldPlats.inne) runt dem, och rövarlägret det stulna vid mitten. laggUt lägger ut sakerna.
// Vad en plats får på sin karta står på dess rad i LANDMARKEN (karta), och hur det läggs ut i registret PLATSKARTOR (steg 16.3.365):
// runstenen och den heliga platsen har sin sten vid mitten, rastplatsen en eldstad, och platsens innehåll ligger alltid framme
// (gömman, fyndplatsen), utom i gravhögen där det är dolt.
// Allt räknas ur platsens frö med hash3, så att samma plats ser likadan ut vid varje besök
import { balans } from './balans';
import { changed } from './lager';
import { eldPlats, getMap } from './karta';
import { LANDMARKEN, type LandmarkDef, type LandmarkId, type PlatsKarta, type VarldPlats } from './landmarken';
import { radNr } from './radtal';
import { rutaOf } from './saker';
import { hash3 } from './slump';
import { ruinKvar } from './uppdrag';
import { State, T, W, H } from './typer';
import { fyndInne } from './utpost';
import { varldMark, type Varlden } from './varlden';

export interface PlatsRestDef { namn: string }
export const PLATSRESTER = {
  mur: { namn: 'Rasad mur' }, // en ruta av ett hus som står kvar
  vagn: { namn: 'Trasig vagn' }, // en vagn som lämnats
  hog: { namn: 'Gravhög' }, // en ruta av en gravhög (steg 11.13.28)
  runsten: { namn: 'Runsten' }, // stenen på en runstens plats (steg 16.3.365)
  helig: { namn: 'Helig sten' }, // stenen på en helig plats
} as const satisfies Record<string, PlatsRestDef>;
export type PlatsRestId = keyof typeof PLATSRESTER;
export interface PlatsRest { x: number; y: number; k: PlatsRestId; m?: 1 /* högens mitt */ }

export const VACKTRESTER = balans('vacktrester', {
  husMin: 2, husMax: 6, // så många hus som minst och mest står kvar i en ruin
  kvar: 0.6, // så stor del av murarna står kvar; resten har rasat
  vagnar: 2, // så många vagnar ligger vid en karavanrest
  husVarde: 400, // ett hus värde i radens rikedom (VarldRad.hus är värdet av husen, inte antalet), när byn inte har en minnesbild
});
const HUS_B = 5, HUS_H = 4; // husets storlek i rutor (som ett litet hus, byggnader.ts)

export const resterOf = (b: State) => b.rester ?? [];

// sakerna som är kvar på platsen läggs i hela saker på rutorna, i den ordning rutorna står: en stack per ruta så stor som rutan rymmer
function laggUt(b: State, saker: Record<string, number>, rutor: { x: number; y: number }[]) {
  const stackar = (b.stackar ??= []);
  let i = 0;
  for (const [k, m0] of Object.entries(saker).sort((a, c) => a[0].localeCompare(c[0]))) {
    for (let m = m0; m >= 1 && i < rutor.length; i++) { const q = rutor[i]!, n = Math.min(m, rutaOf(k)); stackar.push({ k, n, c: 1, x: q.x, y: q.y }); m -= n; }
  }
  if (!stackar.length) delete b.stackar;
  changed(b);
}

type Ruta = { x: number; y: number };
interface Kartan { b: State; vl: Varlden; p: VarldPlats; fro: number; mitt: Ruta; land: (x: number, y: number) => boolean; rester: PlatsRest[] }
const avst = (q: Ruta, r: Ruta) => Math.hypot(q.x - r.x, q.y - r.y);
const landRutor = (o: Kartan) => { const ut: Ruta[] = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (o.land(x, y)) ut.push({ x, y }); return ut; };
// landrutorna närmast någon av rutorna vid, den närmaste först
const narmast = (rutor: Ruta[], vid: Ruta[]) => rutor.map(q => ({ ...q, d: Math.min(...vid.map(v => avst(q, v))) })).sort((a, c) => a.d - c.d || a.y - c.y || a.x - c.x);
// landrutorna närmast kartans mitt, utom den där eldplatsen är
const vidMitten = (o: Kartan) => { const e = eldPlats(o.b); return narmast(landRutor(o), [o.mitt]).filter(q => q.x !== e.x || q.y !== e.y); };

// det som läggs ut på den lilla kartan, en rad per slag (karta i LANDMARKEN, steg 16.3.365): gor lägger resterna och ger rutorna
// där platsens innehåll ligger, i den ordning de fylls. dolt: innehållet ligger i jorden och syns inte
const PLATSKARTOR: Record<PlatsKarta, { gor: (o: Kartan) => Ruta[]; dolt?: true }> = {
  ruin: { gor: ruinHus },
  vagnar: { gor: o => { // vagnarna på land närmast sin plats vid mitten, och sakerna på rutorna närmast vagnarna
    const lediga = landRutor(o), vagnar: PlatsRest[] = [];
    for (let i = 0; i < VACKTRESTER.vagnar && lediga.length; i++) {
      const vid = { x: o.mitt.x - 2 + i * 3 + Math.floor(hash3(o.fro, i, 1, 0x7a61) * 2), y: o.mitt.y + Math.floor(hash3(o.fro, i, 2, 0x7a61) * 3) - 1 };
      const q = lediga.reduce((a, c) => avst(c, vid) < avst(a, vid) ? c : a);
      lediga.splice(lediga.indexOf(q), 1);
      vagnar.push({ ...q, k: 'vagn' });
    }
    o.rester.push(...vagnar);
    return narmast(lediga, vagnar);
  } },
  hog: { dolt: true, gor: ({ mitt, land, rester }) => { // högen vid mitten, 3 × 2 rutor; gåvorna ligger i den (steg 11.13.28)
    for (let y = mitt.y - 1; y <= mitt.y; y++) for (let x = mitt.x - 1; x <= mitt.x + 1; x++) if (land(x, y)) rester.push({ x, y, k: 'hog', ...(x === mitt.x ? { m: 1 as const } : {}) });
    return [];
  } },
  lager: { gor: ({ mitt, land }) => Array.from({ length: 40 }, (_, i) => ({ x: mitt.x - 3 + (i % 7), y: mitt.y - 1 + Math.floor(i / 7) })).filter(q => land(q.x, q.y)) }, // vid lägrets mitt (steg 11.13.27)
  sten: { gor: o => { // stenen på rutan närmast mitten, och det som ligger där runt den
    const [q, ...runt] = vidMitten(o), k = (LANDMARKEN[o.p.k] as LandmarkDef).sten;
    if (q && k) o.rester.push({ x: q.x, y: q.y, k });
    return runt;
  } },
  eldstad: { gor: o => { // kartans egen eldplats, på land vid mitten, med ringen av stenar som de som rastat här lagt
    const q = narmast(landRutor(o), [o.mitt])[0];
    if (q && !o.land(o.mitt.x, o.mitt.y)) o.b.fire.at = { x: q.x, y: q.y };
    o.b.fire.ring = true;
    return vidMitten(o);
  } },
  innehall: { gor: vidMitten },
};
// platsens innehåll i hela saker, där det inte bara är VarldPlats.inne
const PLATSINNE: Partial<Record<LandmarkId, (b: State, vl: Varlden, p: VarldPlats) => Record<string, number> | undefined>> = {
  ruin: (b, vl, p) => { const r = p.by !== undefined ? radNr(vl, p.by) : undefined; return r && ruinKvar(vl, r, b.now); },
  rovarlager: (_b, vl, p) => p.by !== undefined ? radNr(vl, p.by)?.stulet : undefined, // det stulna
  fyndplats: (b, _vl, p) => fyndInne(varldMark(b), p), // räknas ur platsens frö första gången
};

// resterna och innehållet på den lilla kartan b för platsen p (vacktplats.ts)
export function byggRester(b: State, p: VarldPlats) {
  const vl = b.varld, slag = (LANDMARKEN[p.k] as LandmarkDef).karta;
  if (!vl || !slag) return;
  const tiles = getMap(b.seed).tiles, d = PLATSKARTOR[slag];
  const land = (x: number, y: number) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && tiles[y * W + x] !== T.Vatten && tiles[y * W + x] !== T.Sten;
  const rutor = d.gor({ b, vl, p, fro: b.seed, mitt: { x: W >> 1, y: H >> 1 }, land, rester: (b.rester ??= []) });
  laggUt(b, d.dolt ? {} : PLATSINNE[p.k]?.(b, vl, p) ?? p.inne ?? {}, rutor);
}

// ruinens hus som murar; det som är kvar ligger inne i dem
function ruinHus({ vl, p, fro, mitt, land, rester }: Kartan): Ruta[] {
  const r = p.by !== undefined ? radNr(vl, p.by) : undefined;
  const n = Math.max(VACKTRESTER.husMin, Math.min(VACKTRESTER.husMax, r?.minne?.hus.length ?? Math.round((r?.hus ?? 0) / VACKTRESTER.husVarde)));
  // husen på land närmast mitten, med en ruta mellan sig (lite spridda ur platsens frö)
  const inne: { x: number; y: number }[] = [], tagen = new Set<number>(), kand: { x: number; y: number; d: number }[] = [];
  for (let y0 = 1; y0 + HUS_H < H; y0++) for (let x0 = 1; x0 + HUS_B < W; x0++) kand.push({ x: x0, y: y0, d: Math.hypot(x0 + HUS_B / 2 - mitt.x, (y0 + HUS_H / 2 - mitt.y) * 1.4) + hash3(fro, x0, y0, 0x7a61) * 4 });
  kand.sort((a, c) => a.d - c.d || a.y - c.y || a.x - c.x);
  let lagda = 0;
  for (const { x: x0, y: y0 } of kand) {
    if (lagda >= n) break;
    let ok = true;
    for (let y = y0 - 1; y <= y0 + HUS_H && ok; y++) for (let x = x0 - 1; x <= x0 + HUS_B; x++) if (!land(x, y) || tagen.has(y * W + x)) { ok = false; break; }
    if (!ok) continue;
    for (let y = y0 - 1; y <= y0 + HUS_H; y++) for (let x = x0 - 1; x <= x0 + HUS_B; x++) tagen.add(y * W + x);
    lagda++;
    for (let y = y0; y < y0 + HUS_H; y++) for (let x = x0; x < x0 + HUS_B; x++) {
      const kant = x === x0 || y === y0 || x === x0 + HUS_B - 1 || y === y0 + HUS_H - 1;
      if (!kant) inne.push({ x, y });
      else if (hash3(fro, x, y, 0x7a62) < VACKTRESTER.kvar) rester.push({ x, y, k: 'mur' });
    }
  }
  return inne;
}
