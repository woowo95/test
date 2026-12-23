// Stationernas fält som sätts från filen som äger regeln: brist (steg 16.3.157), byns brist i förrådsmålen, som nyBrist i
// forradsmal.ts frågar, och plats (steg 16.3.158), var stationen ställs, som stationSite i stationer.ts frågar. Här står också
// kön för handlingarna vars arbete inte är ett projekt (KO, steg 16.3.159). Den här filen
// importerar inget, så att en fil som läses före stationer.ts kan sätta fälten: de väntar här tills raderna finns (stationRader,
// som stationer.ts anropar när STATIONER är byggt).
import type { Person, State } from './typer';
import type { Station, StationSlag } from './stationer';
import type { OlyckaDef } from './halsa';

// byns brist på en station av sorten k, 0 till 1: utanEgen = bara byns, utan dem som vill ha en egen (byBrist i forradsmal.ts).
// Samma funktion kan stå på flera rader, eftersom den får sorten
export type Brist = (s: State, k: string, utanEgen?: boolean) => number;
// platsen för en station av sorten k som p bygger (p saknas: byns). allman ger den allmänna platsen (inne i ett av byns hus om raden
// står inne, i utkanten om den har utkant, annars ute nära byn), som raden kan falla tillbaka på. Utan plats finns ingen
export type StationPlats = { x: number; y: number; rot?: 1; inne?: 1 } | undefined;
export type PlatsRegel = (s: State, k: string, p: Person | undefined, allman: () => StationPlats) => StationPlats;
interface Falt { brist?: Brist; plats?: PlatsRegel; olycka?: OlyckaDef }
type Rader = Record<string, Falt>;
let rader: Rader | undefined;
const vantar: [string, Falt][] = [];
const sat = (r: Rader, k: string, f: Falt) => { if (!r[k]) throw new Error(`stationsfält: ingen station ${k}`); Object.assign(r[k], f); };
const satAlla = (f: (v: never) => Falt, r: Partial<Record<StationSlag, unknown>>) => { for (const [k, v] of Object.entries(r)) { const x = f(v as never); if (rader) sat(rader, k, x); else vantar.push([k, x]); } };
// sätter fältet brist på raderna, från filen som äger mätningen
export function satBrist(r: Partial<Record<StationSlag, Brist>>) { satAlla((brist: Brist) => ({ brist }), r); }
// sätter fältet plats på raderna, från filen som äger regeln för var stationen står (steg 16.3.158)
export function satPlats(r: Partial<Record<StationSlag, PlatsRegel>>) { satAlla((plats: PlatsRegel) => ({ plats }), r); }
// sätter fältet olycka på raderna, från filen som äger olyckorna (halsa.ts, steg 16.3.164): risken i arbetet vid stationen,
// för en handling som saknar en egen rad i OLYCKOR
export function satOlycka(r: Partial<Record<StationSlag, OlyckaDef>>) { satAlla((olycka: OlyckaDef) => ({ olycka }), r); }
// raderna i STATIONER, när de finns: det som väntar sätts nu
export function stationRader(r: Rader) { rader = r; for (const [k, f] of vantar.splice(0)) sat(r, k, f); }
// kön för en handling vars arbete inte är ett projekt (steg 16.3.159): arbetet som väntar, i minuter, efter det som byn saknar
// och som görs med handlingen, satt från filen som äger arbetet (kolningen i brann.ts, rökningen, grillen, kokgropen och bakningen i matlagning.ts, skrivningen i skrift.ts,
// bryggningen i brygg.ts). Kön vid en station (koKrok.vid i projekt.ts) räknar raderna för handlingarna som görs där
export type Ko = (s: State) => number;
export const KO: Record<string, Ko> = {};
export function satKo(r: Record<string, Ko>) { for (const [a, f] of Object.entries(r)) { if (KO[a]) throw new Error(`kön: handlingen ${a} har redan en rad`); KO[a] = f; } }
// ---------- satserna (steg 16.3.450) ----------
// Det som ligger i en station och tar sin tid: satsen i bryggkaret, bränningen i milan, degen, festmåltiden i kokgropen, det som
// hänger och torkar och elden som brinner. Varje system som lägger något i en station har en rad i SATSER, satt från sin fil
// (satSats). Stationerna frågar raderna (harSats och satserna i stationer.ts): en station plockas inte isär och bärs inte bort
// medan något ligger i den, och försvinner den ändå hamnar det som låg i den på marken
export interface SatsVara { k: string; n: number; ag?: Record<string, number> } // ag = ägarnas delar (vikter: de räknas om till n)
export interface Sats {
  i: (s: State, t: Station) => boolean; // ligger något av det här i stationen t?
  bort: (s: State, t: Station) => void; // det tas ur (stationen försvinner)
  ut?: (s: State, t: Station) => SatsVara[]; // det som då hamnar på marken: råvarorna innan satsen är klar, annars det den gav. En vätska rinner ut, och en eld slocknar
  eldTim?: (s: State, t: Station) => number; // så många timmar till stationens egen eld behöver brinna för satsen
}
export const SATSER: Record<string, Sats> = {};
export function satSats(id: string, rad: Sats) { if (SATSER[id]) throw new Error(`satserna: ${id} har redan en rad`); SATSER[id] = rad; }
