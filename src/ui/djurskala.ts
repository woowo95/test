// det gemensamma för djurens rutor och kartan: det vilda djurets bild och porträttet (steg 16.3.337), andelen av artens bästa för ett
// tamdjurs egenskaper (steg 16.1.27) och tamdjurets mättnad (steg 16.3.336), utan PixiJS så att scenarierna kan läsa dem.
import { DAY, type Djur, INDIVID, TAMDJUR, TamArtId, ageIndex, avst, iIstiden, tamArt } from '../sim';
import { type DjurHall, djurBild, fagelBild, hasIcon, iconCanvas, iconImg } from '../ikoner';
import { bar, condBar, esc } from './hjalp';
import { s, ui } from './lage';

// det levande vilda djurets bild från ett håll, på ett ställe för kartan (ritaDjur i vaxter.ts) och kortet (flikar/djur.ts): en rad
// per art, så att en ny art inte kan sakna bild. De flesta får ritning och päls ur sitt id (djurBild), fågeln platsens utseende
// (u, steg 6.6.3): orre, ripa eller skogsduva
type VildtDjur = Pick<Djur, 'art' | 'id' | 'u'>;
const urId = (art: Parameters<typeof djurBild>[0]) => (d: VildtDjur, hall: DjurHall, istid: boolean) => djurBild(art, d.id, hall, istid);
export const VILDBILD: Record<Djur['art'], (d: VildtDjur, hall: DjurHall, istid: boolean) => string> = {
  kanin: urId('kanin'), varg: urId('varg'), radjur: urId('radjur'), vildsvin: urId('vildsvin'), bjorn: urId('bjorn'), bjornunge: urId('bjornunge'),
  fagel: (d, hall) => fagelBild(d.u ?? 1, hall),
};
export const vildBild = (d: VildtDjur, hall: DjurHall) => VILDBILD[d.art](d, hall, iIstiden(ageIndex(s, ui.nu)));
// de tama djurens bilder (Björns val, steg 11.14.1): hunden (valpen tills den är vuxen), fåret och geten i tre utseenden efter id:t;
// de andra har en platshållare (TAMDJUR.ikon): ett djur utan egen bild (hasIcon) ritas med den
export function tamBild(d: { id: number; art: string; born: number }): (h: DjurHall) => string | undefined {
  const a = d.art;
  const ung = a === 'hund' && (ui.nu - d.born) / DAY < TAMDJUR.hund.vuxen, art = ung ? 'valp' : a, n = [4, 3, 2].find(k => hasIcon(`kb_tam_${art}_${k}_sida`)) ?? 3, v = 1 + Math.abs(d.id) % n; // kon har fyra utseenden (steg 12.6.1), hönan två (steg 16.3.60)
  return h => { const k = `kb_tam_${art}_${v}_${h}`; return hasIcon(k) ? k : undefined; };
}
// hållet ett djur går åt, efter hur långt det gått sedan hållet bestämdes senast (steg 5.1.11): mest i sidled syns det från sidan.
// Ett djur som inte kommit längre än HALL_GRANS (rutor) behåller sitt håll
const HALL_GRANS = 0.002;
export const gangHall = (dx: number, dy: number, forr: DjurHall = 'sida'): DjurHall =>
  Math.hypot(dx, dy) <= HALL_GRANS ? forr : Math.abs(dx) >= Math.abs(dy) * 0.8 ? (dx > 0 ? 'sida' : 'vast') : dy > 0 ? 'fram' : 'bak';
// kartans minne av djurens håll (steg 16.3.439): hållet, och platsen där det bestämdes. Platsen byts först när djuret kommit längre
// än gränsen, så att de små stegen samlas: björnen går en bråkdel av en punkt per bild. Ett nytt djur syns från sidan
export type HallMinne = Map<number, { x: number; y: number; h: DjurHall }>;
export function minnsHall(minne: HallMinne, id: number, x: number, y: number): DjurHall {
  const e = minne.get(id);
  if (e && Math.hypot(x - e.x, y - e.y) <= HALL_GRANS) return e.h;
  const h = e ? gangHall(x - e.x, y - e.y, e.h) : 'sida';
  minne.set(id, { x, y, h });
  return h;
}
// farten djuren går med i bilden när simuleringen har flyttat dem en bit (rutor i sekunden): det vilda djuret (gar) och när det flyr,
// och det skygga tamdjuret (hönan, steg 16.3.60). gaMot: var djuret är efter dt sekunder på väg från e mot m
export const VILDFART = { gar: 1.5, flyr: 5 }, SKYGG = { gar: 0.8, flyr: 4 };
export function gaMot(e: { x: number; y: number }, m: { x: number; y: number }, fart: number, dt: number) {
  const dd = Math.hypot(m.x - e.x, m.y - e.y), st = Math.min(dd, fart * dt);
  return dd > 0.001 ? { x: e.x + (m.x - e.x) / dd * st, y: e.y + (m.y - e.y) / dd * st } : { x: m.x, y: m.y };
}
// springer det vilda djuret till sin nya plats m, eller går det: det springer när det flytt från någon (flyr, steg 16.3.635), eller när
// någon är nära där det syns och platsen den ska till är längre från alla. folk: var alla människor syns
const NARA = 4;
export function springer(e: { x: number; y: number }, m: { x: number; y: number; flyr?: true }, folk: readonly { x: number; y: number }[]) {
  const nara = folk.reduce((a, p) => Math.min(a, avst(p, e)), Infinity);
  return !!m.flyr || nara < NARA && folk.every(p => avst(p, m) >= nara);
}
// porträttet på kortet (steg 9.2.51): bilden på kartan, helt och i sina egna proportioner, i hela gånger och högst 64 punkter
export function portrattAv(k: string) {
  const c = iconCanvas(k), sk = Math.max(1, Math.min(4, Math.floor(64 / Math.max(c.width, c.height))));
  return `<img class="ikon" src="${c.toDataURL()}" width="${c.width * sk}" height="${c.height * sk}" alt="" style="image-rendering: pixelated">`;
}
// det vilda djurets porträtt: det levande djuret från sidan, aldrig den fällda bilden, som bara är kadavret på kartan
export const vildPortratt = (d: VildtDjur) => portrattAv(vildBild(d, 'sida'));

// djurets egenskaper mot artens bästa (steg 16.1.27): min(1, värdet / artens bästa), där artens bästa mod är högst 1 (tamEg
// begränsar modet till 1). Utan DOM här, så att scenariot kan pröva skalan
export type Eg = { styrka: number; snabbhet: number; talighet: number; mod: number; tamhet: number };
export const egAndel = (e: Eg, bas: Eg, k: keyof Eg) => Math.min(1, e[k] / (k === 'mod' ? Math.min(1, bas.mod * (1 + INDIVID.spann)) : bas[k] * (1 + INDIVID.spann)));
// egenskapernas symboler (steg 11.14.1): styrkan musklen, snabbheten tassen, tåligheten skölden, modet svärdet och tamheten sin egen
const EG_SYM: Record<string, string> = { Styrka: 'kb_sym_muskel', Snabbhet: 'kb_sym_tass', Tålighet: 'kb_sym_skold', Mod: 'kb_sym_svard', Tamhet: 'tamhet' };
export const rad = (namn: string, andel: number, varde: string, text: string, cls = '', sym = false) =>
  `<dt title="${esc(text)}">${sym ? namn : EG_SYM[namn] && hasIcon(EG_SYM[namn]) ? `<span aria-label="${esc(namn)}">${iconImg(EG_SYM[namn], 16)}</span>` : esc(namn)}</dt><dd title="${esc(text)}">${cls === 'cond' ? condBar(andel) : bar(andel, cls)}<span>${varde}</span></dd>`;
export const pr = (v: number) => `${Math.round(v * 100)} %`;
// ett tamt djurs mättnad, på ett ställe för djurets egen ruta (flikar/djur.ts) och hagens (flikar/sak.ts): andelen, full när djuret
// är mätt, och talet som visas. Den som letar mat själv (sjalv på artens rad) blir inte hungrig och har ingen
export function tamMattnad(d: { art: TamArtId; hunger: number }): { andel: number; tal: string } | undefined {
  return tamArt(d.art).sjalv ? undefined : { andel: 1 - d.hunger, tal: pr(1 - d.hunger) };
}
// raden i djurets egen ruta
export function tamMattnadRad(d: { art: TamArtId; hunger: number }) {
  const m = tamMattnad(d);
  return m ? rad('Mättnad', m.andel, m.tal, d.hunger >= 1 ? 'Svälter' : d.hunger >= 0.5 ? 'Hungrig: behöver mat' : 'Mätt', d.hunger > 0.6 ? 'low' : '') : '';
}
