// hur mycket ett vapen spräcker huden (steg 16.3.182): strid.ts sätter kroken ur VAPEN (vapenHud), humor.ts frågar den för
// utbrottens slag. En egen fil utan importer, så att kroken finns när strid.ts läses (humor.ts och strid.ts läser varandra)
export const vapenKrok = { hud: (_v: string) => 1 };
