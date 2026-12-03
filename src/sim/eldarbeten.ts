// Elden är ett verktyg (fliken Bygga, odla och äta, Elden): arbetet som behöver en eld som brinner tänder den och lägger på ved
// först, så att den brinner arbetet ut (eldForst i eld.ts). Registret ELDARBETEN har en rad per sådant arbete: elden det görs vid
// och hur många timmar elden ska brinna för det (med det som står på elden efteråt). Raderna sätts i filerna där arbetena finns
// (matlagning.ts, torst.ts, projekt.ts). Filen importerar inget, så att raderna kan sättas när filerna läses
//
// Ur den långa kodkartan (steg 16.1.47):
// Registret `ELDARBETEN`: arbetena som behöver en eld som brinner (grilla, koka_mat, steka, smalta och recepten med
// `eld`), med vilken eld (`eld`) och hur många timmar arbetet bränner (`tim`). Filen har bara typer som import, så att
// matlagning.ts, torst.ts och projekt.ts kan lägga sina rader utan att eld.ts laddas runt. `eldForst` i eld.ts säger om
// arbetet kan göras nu (`ok`) eller om personen först ska tända eller lägga på ved (`gor`); valet (val.ts, `valjTask`)
// byter då arbetet mot `tanda`/`elda` med `task.eldFor`, och `stepFire` höjer eldens önskan om ved till det arbetet
// behöver. Statistiken `tandForArbete` och `eldaForArbete`. Scenariot `eldarbete`.
import type { Act, Fire, Person, State } from './typer';

export interface EldArbete { eld: (s: State, p: Person) => Fire | undefined; tim: (s: State, p: Person) => number }
export const ELDARBETEN: Partial<Record<Act, EldArbete>> = {};
