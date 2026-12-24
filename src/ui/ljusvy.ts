// ljuskällorna och människornas ljuscirklar som skickas till nattens skuggning (steg 16.1.13 och 16.3.398). Skuggningen tar högst
// MAX_ELDAR källor och MAX_FOLK människor, och båda väljs på samma sätt (ljusIVyn). Lägereldarna står först
// som förut (skuggorna i ui/eldskugga.ts räknar med det); de andra tas bara med om deras cirkel skär den synliga delen av
// skärmen, närmast skärmens mitt först, så att en uppsatt fackla som syns aldrig brinner osynligt och en gäst som syns har sin
// cirkel hur många som än är utanför skärmen. Ingen ritning här, så att scenarierna ljuskallor och folkljus kan pröva urvalet
// utan webbläsare
export const MAX_ELDAR = 16, MAX_FOLK = 64;
export type Ljuscirkel = { x: number; y: number; r: number };
export type Ljuskalla = Ljuscirkel & { k: number };
// vy: den synliga delen i världens punkter. forsta: så många lägereldar som står först i listan (inga bland människorna)
export function ljusIVyn<L extends Ljuscirkel>(alla: L[], forsta: number, vy: { x0: number; y0: number; x1: number; y1: number }, hogst = MAX_ELDAR): L[] {
  const mx = (vy.x0 + vy.x1) / 2, my = (vy.y0 + vy.y1) / 2;
  const skar = (e: L) => { const dx = Math.max(vy.x0 - e.x, 0, e.x - vy.x1), dy = Math.max(vy.y0 - e.y, 0, e.y - vy.y1); return dx * dx + dy * dy <= e.r * e.r; };
  const andra = alla.slice(forsta).filter(skar).sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my));
  return [...alla.slice(0, forsta), ...andra].slice(0, hogst);
}
