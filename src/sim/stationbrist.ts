// Stationernas brist i förrådsmålen (steg 16.3.157): fältet brist på varje rad i STATIONER, som nyBrist i forradsmal.ts frågar.
// Filen som äger mätningen sätter fältet med satBrist. Den här filen importerar inget, så att en fil som läses före stationer.ts
// kan sätta fältet: det väntar här tills raderna finns (bristRader, som stationer.ts anropar när STATIONER är byggt).
import type { State } from './typer';
import type { StationSlag } from './stationer';

// byns brist på en station av sorten k, 0 till 1: utanEgen = bara byns, utan dem som vill ha en egen (byBrist i forradsmal.ts).
// Samma funktion kan stå på flera rader, eftersom den får sorten
export type Brist = (s: State, k: string, utanEgen?: boolean) => number;
type Rader = Record<string, { brist?: Brist }>;
let rader: Rader | undefined;
const vantar: [string, Brist][] = [];
const sat = (r: Rader, k: string, f: Brist) => { if (!r[k]) throw new Error(`satBrist: ingen station ${k}`); r[k].brist = f; };
// sätter fältet brist på raderna, från filen som äger mätningen
export function satBrist(r: Partial<Record<StationSlag, Brist>>) {
  for (const [k, f] of Object.entries(r) as [string, Brist][]) if (rader) sat(rader, k, f); else vantar.push([k, f]);
}
// raderna i STATIONER, när de finns: det som väntar sätts nu
export function bristRader(r: Rader) { rader = r; for (const [k, f] of vantar.splice(0)) sat(r, k, f); }
