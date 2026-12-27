// Det som händer när en strid på kartan är slut (steg 10.1.7, kartstrid.ts). En strid tar tid, så den som börjar den (ett rån,
// en holmgång, striden om ledarskapet, ett uppror, en brottningskamp) får veta utgången först när den är över: striden bär en
// rad (efter: vilket slag och det som behövs för att fortsätta, bara tal och text så att den går att spara), och registret
// EFTER har en rad per slag med det som då ska ske. Filen importerar ingenting, så att var och en kan lägga sin rad här utan
// att filerna importerar varandra i cirkel.
//
// Ur den långa kodkartan (steg 16.1.47):
// Registret `EFTER` har en rad per slag av strid som någon väntar på (rånet, holmgången, striden om ledarskapet,
// ledarstriden, brottningen, rövarna, vargarna, björnen), och striden bär raden (`Efter`) med det som behövs för att
// fortsätta. `STRIDSLAG` säger vad såren och döden heter i striden med rövare, vargar och björn och vad som sker med den
// sårade (vargbettet). `gastKrok` (en gäst som dör) och `FAROR` (faror som ger korta steg).
import type { State } from './typer';
// egen: raden tar själv hand om följderna för dem som var med (rövarnas strid), i stället för det som gäller ett slagsmål
export type Efter = { typ: string; egen?: boolean } & Record<string, number | string | boolean | undefined>;
// vinnare: sidan som vann (0 = den som började), −1 om ingen vann. g = striden (KartStrid i kartstrid.ts)
export const EFTER: Record<string, (s: State, efter: Efter, vinnare: 0 | 1 | -1, strid: unknown) => void> = {};
// den som kommer till en strid som redan pågår (kartStridMed): det som stridens slag ger hen (övertygelsen i rövarnas heliga
// krig, rovare.ts). kampe = hen i striden (Kampe i strid.ts)
export const MED: Record<string, (s: State, efter: Efter, kampe: unknown, p: import('./typer').Person) => void> = {};
// en gäst som dör i en strid på kartan (rövaren: rovare.ts lägger sin krok här). av = den som fällde hen
export const gastKrok: { kampe?: (s: State, p: import('./typer').Person, efter: Efter) => { spel?: import('./strid').Spel; avsikt?: import('./strid').Avsikt; anfall?: number; jagar?: number } | undefined; /* gästens avsikt, det som står på spel (steg B.24, rovare.ts), hur nära den anfaller (steg 16.3.485) och den hämnden gäller */ dod?: (s: State, p: import('./typer').Person, av?: import('./typer').Person) => void; dor?: (s: State, p: import('./typer').Person, orsak: string, av?: import('./typer').Person) => void; /* en gäst som dod inte tog hand om (gastDor i gastvardag.ts, steg 16.3.244), med den som dödade hen */ spara?: (s: State, p: import('./typer').Person, t?: number) => void; ger?: (s: State, p: import('./typer').Person, avsikt: string) => void; upptagen?: (p: import('./typer').Person) => boolean /* gästen är mitt i något annat och kan överraskas (steg B.30) */ } = {};
// fler faror som gör att byn går i korta steg (rövare nära byborna, rovare.ts); kartstrid.ts frågar dem i faraNara
export const FAROR: ((s: State) => boolean)[] = [];
// striderna mot djur och rövare (steg 10.1.17): vad såren och döden heter i en strid av det slaget (dödsorsaken och texten på
// såret), och det som sker med den sårade just då (vargbettet som blir infekterat). kartstrid.ts frågar raden för stridens slag
// arbete (jakten, steg 16.3.401): striden är ett arbete och ingen fara. Den som är med har kvar sin egen handling, byn går inte i
// korta steg, den räknas inte bland byns strider och får ingen stridsrapport. rad = det som sker i världen vid varje händelse i
// striden (r är raden i loggen, StridRad, och strid är KartStrid)
export const STRIDSLAG: Record<string, { arbete?: import('./typer').Act; rad?: (s: State, strid: unknown, r: import('./strid').StridRad) => void; orsak?: string; text?: string; /* utan orsak heter såret och döden som i ett slagsmål (drap) */ blodigt?: true; /* vapnen eller käftarna är blodiga: såret blir smutsigare (steg 15.1.105) */ sar?: (s: State, p: import('./typer').Person, w: { k: string; g: number }) => void; dod?: (s: State, p: import('./typer').Person) => void; /* kampe = det stridens slag ger var och en som slåss: vad som står på spel (steg B.23) och avsikten (steg B.24) */ kampe?: (s: State, p: import('./typer').Person, efter: Efter) => Partial<import('./strid').Kampe> }> = {};
