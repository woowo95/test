// Testet för om en ruta ligger i en hage finns här och bara här (steg 16.1.54): inne i hagen (lagret och stationerna står
// inte där, hageAt i hage.ts) och i hagen med staketet runt om (där byggs och läggs inget, usable i lager.ts och fälten i
// odling.ts). En egen fil som bara importerar typer, som tryckkrok.ts, så att lager.ts och odling.ts kan läsa den.
import type { State } from './typer';
type Ruta = { x: number; y: number; w: number; h: number };
// rutan (x, y) ligger inne i hagen h
export const inneIHage = (h: Ruta, x: number, y: number) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h;
// rutan ligger i hagen h eller på staketet runt den
export const vidHage = (h: Ruta, x: number, y: number) => x >= h.x - 1 && x <= h.x + h.w && y >= h.y - 1 && y <= h.y + h.h;
// rutan ligger inne i någon hage
export const iHagen = (s: State, x: number, y: number) => !!s.hagar?.some(h => inneIHage(h, x, y));
// rutan ligger i någon hage eller på dess staket
export const iHageRuta = (s: State, x: number, y: number) => !!s.hagar?.some(h => vidHage(h, x, y));
