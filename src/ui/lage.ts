import { byId, medVarld, kvarById, FyndId, Grupp, Person, Pile, State, Task, W, pilesOf, sparUppgift, tingOf, useMap } from '../sim';
import type { FlikId } from './panel';

// det hela gränssnittet delar: byn som visas och vad spelaren har valt.
// Byn byts med setByn (ny by, testläget, inläst sparning); alla moduler ser då den nya. Det som hör till den förra byn
// (pratbubblor, trender, vem som följs) nollställs, och moduler med eget sådant lägger en rad i vidNyBy
//
// Ur den långa kodkartan (steg 16.1.47):
// `piles()` ger stackarna, en gång per bildruta (`nyBild`). `sakVar()` säger var saken i panelen finns i byn (rutan,
// stationen eller den som bär den), för den vita kanten runt det som är markerat (steg 3.10.4; foremal.ts och
// manniskor.ts)
export let s: State;
export const vidNyBy: (() => void)[] = [];
// panelen ritas om (panel.ts sätter den); för det som ändras utan ett tryck, t.ex. ett drag i en graf eller ett val i en lista
export let ritaOm = () => {};
export const satRitaOm = (f: () => void) => { ritaOm = f; };
// en väckt by som spelaren gått in i (steg 11.13.11): den visas i hela spelet som s, och huvudbyn står här och räknas som förut
// (den räknar den väckta byn, main.ts), sparas och räknas ikapp
export let hem: State | undefined;
export const huvud = () => hem ?? s;
// besökaren p i den väckta byn b som den person hen är i huvudbyn (steg 16.3.390): familjen, porträttet och numret är hens hemma
export const hemifran = (b: State, p: Person) => { const id = hem && b !== hem ? b.besokare?.[p.id] : undefined; return id === undefined ? undefined : byId(hem!, id); };
export const vidVy: (() => void)[] = []; // (vyns rad överst, ui/vacktvy.ts)
export function gaIn(b: State) {
  const h = huvud();
  if (b === h) return;
  setByn(b); hem = h;
  for (const f of vidVy) f();
}
export function gaHem() {
  if (!hem) return;
  const h = hem; hem = undefined;
  setByn(h);
  for (const f of vidVy) f();
}
export function setByn(n: State) {
  hem = undefined;
  s = n; medVarld(n); /* byn får sin värld (steg 11.2.7) */ ui.nu = n.now; useMap(n); nyBild();
  Object.assign(ui, pekarIn()); // de pekade in i den förra byn
  for (const f of vidNyBy) f();
}
// fälten i ui som pekar in i byn (steg 12.1.249), med värdet de har när inget är valt: en ny by nollställer dem (setByn), och
// arbetarens bild av samma by under snabbspolningen behåller dem (bytTill i spara.ts). Ett nytt fält som pekar in i byn får en rad här
export const pekarIn = () => ({ hovered: undefined as number | undefined, husId: -1, stationId: -1, flytta: -1, flyttaDel: -1, flyttFel: false, hogAt: { x: 0, y: 0 }, filtAt: { x: 0, y: 0 }, byteNr: -1, framNr: -1, matchNr: -1, resaNr: -1, sak: '', faltId: -1, faltRuta: -1, djurId: -1, djurHover: -1, eld: undefined as number | undefined, sjoNr: 0, lagerNr: 0 });
export const ui = {
  tab: undefined as FlikId | undefined, // fliken i personens panel till vänster (personen, elden, saken …), steg 5.3.1.1
  hoger: undefined as FlikId | undefined, // kartan börjar fri (steg 5.3.7); Folket har ingen egen flik (steg 6.9.15)
  // ↑ den öppna flikens panel till höger (Byn, Teknik, Krönika …)
  selected: undefined as number | undefined, // personen som visas i panelen
  styreDel: 'styre', // delen i stenen Styre (DELAR i flikar/styre.ts, steg 9.3.1)
  omvDel: 'grannar', // delen i stenen Omvärlden (DELAR i flikar/grannar.ts, steg 9.3.3); världskartan öppnas i helskärm (steg B.38)
  personFall: {} as Record<string, boolean>, // delarna i personens flikar som man fällt ut eller ihop (steg 5.3.4.2)
  personDel: 'om', // fliken i personrutan (FLIKAR i flikar/person.ts), eller en del i den (DELAR)
  hovered: undefined as number | undefined, // personen under musen
  musAt: undefined as { x: number; y: number } | undefined, // rutan under musen (skicket under högen där, steg 16.1.145)
  eld: undefined as number | undefined, // lägerelden som eldens flik visar: undefined = den första, annars en till (Fire.id, steg 4.5.6.8)
  follow: undefined as number | undefined, // personen kameran följer
  busy: false, // ikappräkning pågår
  spola: false, // ikappräkningen visas som en snabbspolning av kartan (steg 5.4.5.1; sparas i webbläsaren, ui/spara.ts)
  nu: 0, // tiden som visas (byn är räknad ett slag längre, main.ts)
  sparFel: false, // senaste sparningen i artefaktens databas misslyckades
  molnFel: false, // byn i artefaktens databas gick inte att läsa, och sparas därför inte där (spara.ts)
  lokalFel: false, // senaste sparningen i webbläsaren misslyckades
  lokalFelNamn: undefined as string | undefined, // felets namn, för varningen (steg 12.1.23)
  testMode: false, // testläget: en kopia av byn som kan spolas fram
  annanBy: undefined as string | undefined, // en annan by än den egna är vald (steg 9.2.16, ui/byar.ts)
  forskjut: 0, // ... och så långt efter klockan går den (ms); den egna byn går i klockans tid
  byFel: '', // det som gick fel när en by lades till eller valdes
  kvSort: false, // stackarna i förrådet, kistan och en persons saker sorteras efter kvalitet (steg 9.2.18)
  lastPointer: 0, // när spelaren senast tryckte: panelen byts inte ut mitt i ett tryck
  husId: -1, // huset som visas i panelen
  stationId: -1, // stationen som visas i panelen
  flytta: -1, // testläget (steg 3.10.1): stationen som flyttas till rutan man trycker på härnäst ...
  flyttaDel: -1, // ... eller bara den delen av den (steg 9.4.2)
  flyttFel: false, // ... och om den inte fick plats där
  brandTest: false, // testläget (steg 4.5.6.6): nästa tryck på kartan tänder en brand där
  blixtTest: false, // testläget (steg 6.4.7): varje tryck på kartan låter en blixt slå ner där, tills knappen trycks igen
  testBorta: { st: [] as number[], lager: [] as { x: number; y: number; w: number; h: number }[] }, // testläget (steg 4.5.7.8): det som tagits bort, och tas bort ur den riktiga byn när testläget slutar
  sjoNr: 0, // sjön som visas i panelen
  faltId: -1, // fältet som visas i panelen (flikar/falt.ts) ...
  faltRuta: -1, // ... och rutan med grödan som visas, eller -1 för hela fältet
  hogAt: { x: 0, y: 0 }, // rutan med högar utanför lagret som visas i panelen
  filtAt: { x: 0, y: 0 }, // platsen man tryckte på en filt (flikar/filt.ts, steg 4.5.4.13)
  framNr: -1, // framträdandet som visas i fliken Framträdandet (steg 5.4.7.1)
  matchNr: -1, // matchen som visas i fliken Matchen (steg 5.4.8.1)
  resaNr: -1, // resan som visas i fliken Resan (steg 11.5.13)
  byteNr: -1, // bytet som visas i filtfliken (ett minne, steg 4.5.4.17), eller -1 för filten man tryckte på
  djurId: -1, // djuret som visas i panelen (flikar/djur.ts)
  djurHover: -1, // djuret under musen (den vita kanten, vaxter.ts)
  sak: '', // saken som visas i panelen: "t:<id>", "s:<x>,<y>,<slag>", toa-högen "f:<ruta>", stubben "u:<ruta>" eller trädet "r:<ruta>" (flikar/sak.ts)
  lagerNr: 0, // vilken lagerplats som visas i panelen
  filter: undefined as Grupp | undefined, // värmekartan som visas på kartan
  nal: undefined as { a: number; x: number; y: number } | undefined, // nålen på kartan vid platsen för en lärdom man tryckt på (steg 10.2.63)
  filterArt: undefined as FyndId | undefined, // bara en art i gruppen, vald i teckenförklaringen
  stammar: false, // träden visas som stammar (steg 5.3.6)
};

// stackarna räknas fram en gång per bildruta, inte för varje sak som ritas eller visas
let pileCache: Pile[] | undefined;
export const piles = () => pileCache ??= pilesOf(s);
export function nyBild() { pileCache = undefined; }
// högar utanför lagret på en ruta: det som inte fick plats och det som lagts på marken
export const outPilesAt = (x: number, y: number) => piles().filter(q => q.out && q.x === x && q.y === y);
// var saken som visas i panelen (ui.sak) finns i byn, för den vita kanten runt den (steg 3.10.4): rutan den ligger på, stationen
// den står vid eller den som har den på sig, i handen eller bär den
export function sakVar(): { x: number; y: number } | { station: number } | { person: number } | undefined {
  const [slag, rest = ''] = ui.sak.split(':');
  if ('furbgha'.includes(slag) && slag.length === 1) { const i = Number(rest); return { x: i % W, y: Math.floor(i / W) }; } // toa-högen, stubben (steg 3.10.6), trädet (steg 5.1.4.3), busken (steg 6.5.3) och den uppsatta facklan (steg 6.3.7)
  if (slag === 's') { const [x, y] = rest.split(',').map(Number); return { x, y }; }
  if (slag === 'q') { const k = kvarById(s, Number(rest)); return k && { x: k.x, y: k.y }; } // det som blivit kvar av en människa (steg 8.2.3)
  if (slag === 'R') { const r = s.runstenar?.find(q => q.id === Number(rest)); return r && { x: r.x, y: r.y }; } // runstenen (steg 10.6.1)
  if (slag === 'v') { const k = s.stockar?.find(q => q.id === Number(rest)); return k && { x: Math.floor(k.x), y: Math.floor(k.y) }; } // stocken
  const t = slag === 't' ? tingOf(s).find(k => k.id === Number(rest)) : undefined;
  if (!t) return undefined;
  const person = t.bar ?? t.hos ?? t.lass;
  if (person !== undefined) return { person };
  if (t.vid !== undefined) return { station: t.vid };
  const p = piles().find(q => q.id === t.id);
  return p && { x: p.x, y: p.y }; // (en hög, ingen person)
}

// vad p gör vid tiden som visas (steg 4.5.6.5): byn är räknad ett slag före klockan som visas, och uppgiften sparas med tiden
// varje gång den eller dess fas byts under slaget (spar.u, steg.ts). Före slagets början, eller när inget sparats: uppgiften nu
export const uppgiftVid = (p: Person, t = ui.nu): Task | undefined => sparUppgift(p, t, s.now);
