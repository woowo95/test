// ljuskällorna som skickas till nattens skuggning (steg 16.1.13). Skuggningen tar högst MAX_ELDAR källor. Lägereldarna står först
// som förut (skuggorna i ui/eldskugga.ts räknar med det); de andra tas bara med om deras cirkel skär den synliga delen av
// skärmen, närmast skärmens mitt först, så att en uppsatt fackla som syns aldrig brinner osynligt. Ingen ritning här, så att
// scenariot ljuskallor kan pröva urvalet utan webbläsare
export const MAX_ELDAR = 16;
export type Ljuskalla = { x: number; y: number; r: number; k: number };
// vy: den synliga delen i världens punkter. forsta: så många lägereldar som står först i listan
export function ljusIVyn(eldar: Ljuskalla[], forsta: number, vy: { x0: number; y0: number; x1: number; y1: number }): Ljuskalla[] {
  const mx = (vy.x0 + vy.x1) / 2, my = (vy.y0 + vy.y1) / 2;
  const skar = (e: Ljuskalla) => { const dx = Math.max(vy.x0 - e.x, 0, e.x - vy.x1), dy = Math.max(vy.y0 - e.y, 0, e.y - vy.y1); return dx * dx + dy * dy <= e.r * e.r; };
  const andra = eldar.slice(forsta).filter(skar).sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my));
  return [...eldar.slice(0, forsta), ...andra].slice(0, MAX_ELDAR);
}
