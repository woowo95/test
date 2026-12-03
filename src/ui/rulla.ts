// en ny flik börjar överst (steg 16.1.24): panelen minns vilken flik den visar, och när en annan flik öppnas nollställs
// rullningen. Samma flik som skrivs om behåller rullningen. Utan DOM här, så att scenariot kan pröva det
export function nyFlikOverst(sd: { vy?: string; body: { scrollTop: number } }, id: string | undefined) {
  if (sd.vy === id) return;
  sd.vy = id; sd.body.scrollTop = 0;
}
