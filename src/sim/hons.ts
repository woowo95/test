// ---------- hönsen (steg 9.8.10 och 16.3.60, Djuren i detalj: Hönsen och grisen) ----------
// Varje höna är ett tamdjur (raden hona i TAMDJUR, tamdjur.ts) med ålder, ägare och plats, som de andra. Hon kommer med handlaren
// (varan levhons) och blir en höna när varan ligger i byn (kopta i boskap.ts), ägd av den som köpte henne. Hon letar mat själv
// (sjalv på artens rad), så ingen matar henne och hungern växer inte, och hon dricker så lite att det inte räknas. Hon går lös
// inom HONS.r rutor från byns mitt och strövar oftare och kortare än betesdjuren (honsStrovar, TAKTER 'hönsen strövar'), aldrig på
// en vägg eller i vattnet. Hon värper HONS.agg ägg i timmen utom i istiden (varpa, från stepTamdjur), och ägget blir ägarens.
// Eftersom hon går ute (ute på raden) kan vargen och rövarna ta henne, och tornadon, elden, arvet och förmögenheten räknar
// henne som de andra tamdjuren. Allt räknas per tid, likadant i båda lägena, med byns följd 'tamdjur'.
//
// Scenariot `hons`.
import { balans } from './balans';
import { count, forstaGang, log } from './folk';
import { put } from './lager';
import { r3, rnd } from './slump';
import { DAY, HOUR_S, State, inMap } from './typer';
import { blocked } from './byggnad';
import { iIstiden, isLight, kalender } from './tid';
import { bynsMitt } from './omrade';
import { halls } from './hage';
import { Tamdjur, nyttTamdjur, tamArt, tamdjurOf } from './tamdjur';

export const HONS = balans('hons', {
  agg: 1 / 24, // en höna värper så här många ägg i timmen: ett om dygnet (ett år i spelet)
  r: 6, // hönan går lös högst så här långt (rutor) från byns mitt
  strova: 12, // så många gånger i timmen hönan tar några steg till en ny plats (betesdjuren högst en gång, TAM.strova)
  strovR: 1, // och högst så här långt (rutor) åt gången (betesdjuren TAM.strovR)
});

// djuret värper (varper på artens rad, steg 16.3.60): HONS.agg om timmen utom i istiden, räknat per tid; de hela äggen blir ägarens.
// dt: sekunderna sedan sist
export function varpa(s: State, d: Tamdjur, k: string, dt: number) {
  if (iIstiden(kalender(s).ai)) return;
  d.agg = (d.agg ?? 0) + HONS.agg * dt / HOUR_S;
  const n = Math.floor(d.agg + 1e-9);
  if (n < 1) return;
  d.agg -= n;
  put(s, k, n, d.agare !== undefined ? { [d.agare]: n } : undefined);
  const forsta = !s.stat?.honsAgg; count(s, 'honsAgg', n); // äggen räknas en gång, och det första ger raden
  if (forsta) log(s, 'Hönsen värpte sina första ägg i byn.', 'world', d.agare !== undefined ? [d.agare] : []);
}

// de djur som letar mat själva strövar i byn (TAKTER 'hönsen strövar'): HONS.strova gånger i timmen, räknat per tid, tar djuret
// några steg (högst HONS.strovR rutor) åt ett håll, inom HONS.r rutor från byns mitt; på natten sitter det still. Det går aldrig
// på en vägg eller i vattnet. dt: sekunderna sedan sist
export function honsStrovar(s: State, dt: number) {
  if (!isLight(s.now)) return;
  const m = bynsMitt(s), c = 1 - Math.exp(-HONS.strova * dt / HOUR_S);
  for (const d of tamdjurOf(s)) {
    if (!tamArt(d.art).sjalv || d.fahus !== undefined || halls(s, d)) continue; // hon står still medan någon arbetar med henne (steg 16.3.449)
    if (rnd(s, 'tamdjur') >= c) continue;
    const v = rnd(s, 'tamdjur') * Math.PI * 2, r = HONS.strovR * (0.4 + 0.6 * rnd(s, 'tamdjur'));
    let x = r3(d.x) + Math.cos(v) * r, y = r3(d.y) + Math.sin(v) * r;
    const dx = x - m.x, dy = y - m.y, a = Math.hypot(dx, dy);
    if (a > HONS.r) { x = m.x + dx / a * HONS.r; y = m.y + dy / a * HONS.r; } // vid kanten vänder hon tillbaka mot byn
    // platsen sparas med tre decimaler (avrunda i steg.ts), och hönan går från den sparade platsen: så räknar en sparad och inläst by likadant
    x = r3(x); y = r3(y);
    if (inMap(Math.floor(x), Math.floor(y)) && !blocked(s, x, y)) { d.x = x; d.y = y; }
  }
}

// en sparad by med den gamla flocken (s.hons, före steg 16.3.60) får lika många vuxna hönor med flockens ägare, utspridda runt
// flockens punkt på rutor som inte är blockerade (UPPGRADERINGAR i varld.ts)
export function honsFranFlock(s: State) {
  const f = (s as State & { hons?: { n: number; x: number; y: number; agare?: number } }).hons;
  delete (s as { hons?: unknown }).hons;
  if (!f || !(f.n >= 1)) return;
  const born = s.now - tamArt('hona').vuxen * DAY;
  forstaGang(s, 'forstaTamdjur'); // byn hade redan sina höns: ingen krönika om ett första tamdjur
  for (let i = 0; i < Math.floor(f.n); i++) {
    let x = f.x, y = f.y;
    for (let k = 0; k < 8; k++) { const v = i * 2.4 + k * 0.7, r = 0.4 + (i % 4) * 0.35 + k * 0.2, nx = f.x + Math.cos(v) * r, ny = f.y + Math.sin(v) * r; if (inMap(Math.floor(nx), Math.floor(ny)) && !blocked(s, nx, ny)) { x = nx; y = ny; break; } }
    nyttTamdjur(s, 'hona', x, y, f.agare, born);
  }
}
