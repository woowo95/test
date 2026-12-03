// en ny flik börjar överst (steg 16.1.24): panelen minns vilken flik den visar, och när en annan flik öppnas nollställs
// rullningen. Samma flik som skrivs om behåller rullningen. Utan DOM här, så att scenariot kan pröva det
export function nyFlikOverst(sd: { vy?: string; body: { scrollTop: number } }, id: string | undefined) {
  if (sd.vy === id) return;
  sd.vy = id; sd.body.scrollTop = 0;
}
// den valda personen ovanför arket i mobilen (steg 16.1.43): står hen (y, skärmens punkter) under arkets överkant flyttas kartan
// en gång så att hen står mitt mellan sidhuvudet (topp) och arkets överkant. Svaret är hur många skärmpunkter kartan flyttas
// uppåt (0 när hen redan syns). Det blir inte följ-läget
export function ovanforArket(y: number, topp: number, ark: number, luft = 24) {
  return y > ark - luft ? y - (topp + ark) / 2 : 0;
}
