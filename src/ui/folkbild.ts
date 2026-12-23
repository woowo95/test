// Folket i bild (steg 5.2.3.2): porträttet (64 × 64) och kartfiguren (14 × 20) ur porträttgeneratorn (ui/utseende.ts och
// src/portrattkarna.ts), så att samma person ser likadan ut i porträttraden, i panelen, på personkortet och på kartan.
// Ersätter figurerna ur Porträttstilar (5.1.3.3). Bara palettens färger; konturen är kolets mörkaste ton, och benets
// ljusaste för den man valt. Bilderna sparas efter hur personen ser ut, så att de bara ritas om när något ändrats.
//
// Ur den långa kodkartan (steg 16.1.47):
// Folket i bild (steg 5.2.3.2): porträttet (64 × 64, `portrattUrl`, `portrattImg`) och kartfiguren (14 × 20, liggande 20
// × 14, `figurTex`) och samma kartfigur i panelerna som svg (`figurSvg`, steg 5.3.4.3: i Kropp utan kläder med de
// skadade delarna i färg ur porträttgeneratorns zoner, i Saker med kläderna på, och på personkortet) ur
// porträttgeneratorn (`KARNA` i src/portrattkarna.ts, personen ur ui/utseende.ts), så att samma person ser likadan ut i
// porträttraden, panelen, personkortet, folkfliken och på kartan. Läget (`Lage`: riktning, ben, armar, liggande, täcke)
// väljs i ui/manniskor.ts. Den valda får ljus kontur.
import * as PIXI from 'pixi.js';
import { FARGER, farg } from '../palett';
import { KARNA } from '../portrattkarna';
import type { Skapad } from './utseende';
import { tommaRader } from './symbolplats';

export type Rikt = 'fram' | 'bak' | 'sida' | 'vast';
export type Ben = 'sta' | 'gang1' | 'gang2' | 'sitta';
export type Arm = 'hanga' | 'gang1' | 'gang2' | 'bara' | 'lyfta' | 'sla' | 'framfor';
// kartfigurens läge (Kartfigurens lägen): riktningen, benen och armarna, och om hen ligger (med täcke när hen sover i en bädd)
export interface Lage { rikt: Rikt; ben: Ben; arm: Arm; ligga?: boolean; tacke?: boolean; smabarn?: boolean } // smabarn: småbarnets egen mall i hel skala (steg 5.5.5)
interface Bild { w: number; h: number; px: Int16Array; ox?: number; oy?: number } // ox, oy: figurens övre vänstra hörn, när det hen bär når utanför figuren (kartUt i porträttgeneratorn)
const RGBA = FARGER.map(h => parseInt(h.slice(1), 16));
function canvasAv(B: Bild) {
  const c = document.createElement('canvas'); c.width = B.w; c.height = B.h;
  const g = c.getContext('2d')!, img = g.createImageData(B.w, B.h), d = img.data;
  for (let i = 0; i < B.px.length; i++) {
    const v = B.px[i]; if (v < 0) continue;
    const n = RGBA[v]; d[i * 4] = n >> 16; d[i * 4 + 1] = (n >> 8) & 255; d[i * 4 + 2] = n & 255; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
// den valda: konturen (kolets mörkaste ton mot det tomma) blir benets ljusaste
const BEN_LJUS = FARGER.indexOf(farg('ben', 3));
function ljusKontur(B: Bild) {
  const px = B.px.slice(), tom = (x: number, y: number) => x < 0 || y < 0 || x >= B.w || y >= B.h || B.px[y * B.w + x] < 0;
  for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) if (B.px[y * B.w + x] === 0 && (tom(x - 1, y) || tom(x + 1, y) || tom(x, y - 1) || tom(x, y + 1))) px[y * B.w + x] = BEN_LJUS;
  return { ...B, px };
}
// spjälan på figuren (steg B.36, Björns val 3 i bildstilen, steg 15.7.1): en enda bred pinne av skalad gren framför benet eller
// armen, bunden med två mörka läderremmar; bakifrån syns bara remmarna. Delen letas upp i figurens bild: den yttersta punkten
// innanför konturen på delens sida, och benet är två punkter brett. Den som ligger under täcket visar ingen
const SPJAL = { ljus: FARGER.indexOf(farg('senap', 3)), mork: FARGER.indexOf(farg('senap', 2)), rem: FARGER.indexOf(farg('jord', 0)), ben: [15, 18], arm: [10, 13] };
function ritaSpjalor(B: Bild, delar: NonNullable<Skapad['spjala']>, l: Lage) {
  if (l.tacke || l.smabarn || l.ben === 'sitta') return;
  const at = (x: number, y: number) => l.ligga ? [y, x] as const : [x, y] as const, bredd = l.ligga ? B.h : B.w;
  const hojd = l.ligga ? B.w : B.h, v = (x: number, y: number) => { const [a, b] = at(x, y); return a < 0 || b < 0 || a >= B.w || b >= B.h ? -1 : B.px[b * B.w + a]; };
  const satt = (x: number, y: number, c: number) => { if (v(x, y) < 0) return; const [a, b] = at(x, y); B.px[b * B.w + a] = c; };
  for (const d of delar) {
    const ben = d.startsWith('ben'), hoger = l.rikt === 'bak' ? d.endsWith('H') : d.endsWith('V'), inat = hoger ? -1 : 1;
    const [y0, y1] = ben ? SPJAL.ben : SPJAL.arm;
    for (let y = y0; y <= Math.min(y1, hojd - 2); y++) {
      let x = -1;
      for (let i = 0; i < bredd; i++) { const q = hoger ? bredd - 1 - i : i; if (v(q, y) > 0) { x = q; break; } }
      if (x < 0) continue;
      const inre = ben && v(x + inat, y) > 0 ? x + inat : x;
      if (y === y0 || y === y1) { for (let q = Math.min(x, inre) - 1; q <= Math.max(x, inre) + 1; q++) satt(q, y, SPJAL.rem); continue; } // remmarna
      if (l.rikt === 'bak') continue; // pinnen sitter framför
      satt(x, y, SPJAL.ljus); if (inre !== x) satt(inre, y, SPJAL.mork);
    }
  }
}
// blodet på figuren (steg B.67; Björns val i bildstilen, steg 15.7.1): en punkt här och där i steg 1 och versionens mönster i steg 2
// och 3 (KARNA.blodKarta, samma som i bildstilen). Den som ligger under täcket visar bara det som sticker upp
const BLODFARG = [0, 1, 2].map(t => FARGER.indexOf(farg('rost', t as 0 | 1 | 2)));
function ritaBlodig(B: Bild, niva: number, v: number, l: Lage) {
  KARNA.blodKarta(B, niva, v, l.rikt, { ligga: !!l.ligga, tacke: !!l.tacke }, (t: number) => BLODFARG[t]);
}
// figuren utan det som sticker ut runt den: blodet och spjälan räknar i figurens egna punkter
const FIGUR = { w: 14, h: 20 };
function iFiguren(B: Bild, ligga: boolean, f: (F: Bild) => void) {
  const [ox, oy] = ligga ? [B.oy ?? 0, B.ox ?? 0] : [B.ox ?? 0, B.oy ?? 0], [w, h] = ligga ? [FIGUR.h, FIGUR.w] : [FIGUR.w, FIGUR.h];
  if (!ox && !oy) return f(B);
  const F: Bild = { w, h, px: new Int16Array(w * h) }, i = (x: number, y: number) => (y + oy) * B.w + x + ox;
  for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) F.px[y * F.w + x] = B.px[i(x, y)];
  f(F);
  for (let y = 0; y < F.h; y++) for (let x = 0; x < F.w; x++) B.px[i(x, y)] = F.px[y * F.w + x];
}
const MAX = 3000; // så många bilder sparas; sedan börjar det om (personerna åldras och byter läge)
const figurer = new Map<string, PIXI.Texture>(), portratt = new Map<string, string>();
// handen i figurens bild (punkter från övre vänstra hörnet), till redskapen i arbetena (steg 5.1.9.4, ui/arbetsbild.ts)
const hander = new WeakMap<PIXI.Texture, [number, number]>();
export const figurHand = (t: PIXI.Texture) => hander.get(t);
// de tomma raderna överst i bilden: barnen fyller inte sin mall, och symbolen över huvudet står efter håret (steg 16.3.392)
const tomma = new WeakMap<PIXI.Texture, number>();
export const figurTomt = (t: PIXI.Texture) => tomma.get(t) ?? 0;
export function figurTex(q: Skapad, l: Lage, vald: boolean, qNyckel = JSON.stringify(q)) { // qNyckel: utseendet som text, när den redan finns
  const k = qNyckel + JSON.stringify(l) + vald;
  let t = figurer.get(k);
  if (!t) {
    if (figurer.size > MAX) figurer.clear();
    const B: Bild = KARNA.kartFigur(q, l.rikt, l.ben, l.arm, { ligga: l.ligga, tacke: l.tacke, smabarn: l.smabarn });
    iFiguren(B, !!l.ligga, F => { if (q.blod) ritaBlodig(F, q.blod, q.blodV ?? 0, l); if (q.spjala) ritaSpjalor(F, q.spjala, l); });
    t = PIXI.Texture.from(canvasAv(vald ? ljusKontur(B) : B), { scaleMode: PIXI.SCALE_MODES.NEAREST });
    figurer.set(k, t); tomma.set(t, tommaRader(B));
    const h = (B as Bild & { hand?: [number, number] | null }).hand; if (h) hander.set(t, h);
  }
  return t;
}
// den döda på marken (steg 16.3.413, Björns val f8_kropp): personens egen figur, lagd ner och blekare
const doda = new Map<string, HTMLCanvasElement>();
function dodBild(q: Skapad) {
  const k = JSON.stringify(q);
  let c = doda.get(k);
  if (!c) { if (doda.size > 200) doda.clear(); doda.set(k, c = canvasAv(KARNA.dodKropp(q))); }
  return c;
}
const dodTexturer = new WeakMap<HTMLCanvasElement, PIXI.Texture>();
export function dodTex(q: Skapad) {
  const c = dodBild(q);
  let t = dodTexturer.get(c);
  if (!t) dodTexturer.set(c, t = PIXI.Texture.from(c, { scaleMode: PIXI.SCALE_MODES.NEAREST }));
  return t;
}
export const dodUrl = (q: Skapad) => dodBild(q).toDataURL();
// porträttet som bildadress, till raden, panelen och personkortet
export function portrattUrl(q: Skapad) {
  const k = JSON.stringify(q);
  let u = portratt.get(k);
  if (!u) {
    if (portratt.size > MAX) portratt.clear();
    u = canvasAv(KARNA.portratt(q)).toDataURL();
    portratt.set(k, u);
  }
  return u;
}
// en bild i HTML: porträttet i punkter, utan utjämning
export const portrattImg = (q: Skapad, cls: string) => `<img class="pf ${cls}" src="${portrattUrl(q)}" alt="" width="64" height="64">`;

// kartfiguren i panelen (steg 5.3.4.3): samma figur som på kartan, framifrån och stående, som rutor i en svg. Med delar
// får varje kroppsdel (ur porträttgeneratorns zoner: huvud, bål, armar, händer, ben, fötter) sin egen grupp med egen färg
// och egna attribut, så att Kropp kan färga de skadade delarna och visa vad som är fel när man trycker
export interface FigurDelar { del(zon: string, x: number): string | undefined; farg(del: string, ton: number): string; attr(del: string): string; titel(del: string): string }
export function figurSvg(q: Skapad, cls: string, namn: string, delar?: FigurDelar) {
  const B: Bild & { zon?: (string | null)[] } = KARNA.kartFigur(q, 'fram', 'sta', 'hanga', { zoner: !!delar });
  const grupper = new Map<string, string>();
  for (let i = 0; i < B.px.length; i++) {
    const v = B.px[i]; if (v < 0) continue;
    const x = i % B.w, y = (i / B.w) | 0, z = B.zon?.[i], d = z && delar ? delar.del(z, x) : undefined;
    grupper.set(d ?? '', (grupper.get(d ?? '') ?? '') + `<rect x="${x}" y="${y}" width="1" height="1" fill="${d ? delar!.farg(d, v) : FARGER[v]}"/>`);
  }
  const inne = [...grupper].map(([d, r]) => d ? `<g ${delar!.attr(d)}><title>${delar!.titel(d)}</title>${r}</g>` : r).join('');
  return `<svg class="${cls}" viewBox="0 0 ${B.w} ${B.h}" shape-rendering="crispEdges" role="img" aria-label="${namn}">${inne}</svg>`;
}
