// Vad som dödar först (steg 16.3.549, Nivåerna i fast ordning): registret LIVSFARA har en rad per behov man kan dö av, med om man lider
// av det nu (samma gränser som farligaBehov i val.ts) och hur många timmar man har kvar: tills behovet är tomt, och sedan den tid hela
// hälsan räcker (halsaSteg i steg.ts). Hettan har ingen rad: den gör en trött men tar ingen hälsa. Såret räknas som tiden till förblödning
// (tidKvar i halsa.ts). Raden blodar i val.ts frågar sarForst: ett sår som dödar före allt annat går före, annars vägs det under Nöd och vård
import type { Person, State } from './typer';
import { KROPP } from './folk';
import { TORST, torstDelar, tortarFarligt } from './torst';
import { VARDRATT, tidKvar } from './halsa';
import { varmeSatt } from './varme';

const tomt = (kvar: number, takt: number) => kvar <= 0 ? 0 : takt > 0 ? kvar / takt : Infinity;
export const LIVSFARA: Record<string, { lider: (p: Person) => boolean; timmar: (s: State, p: Person) => number }> = {
  torst: { lider: tortarFarligt, timmar: (_s, p) => tomt(p.torst, torstDelar(p).takt) + p.health * TORST.tomTim },
  hunger: { lider: p => p.hunger < KROPP.hungrig * VARDRATT.snal, timmar: (_s, p) => tomt(p.hunger, 1 / KROPP.hungerTim) + p.health * KROPP.svaltTim },
  kyla: { lider: p => p.warm < KROPP.farligt, timmar: (s, p) => tomt(p.warm - KROPP.frysdod, -varmeSatt(s, p).har) + p.health * KROPP.frysTim }, // värmen hen tappar i timmen där hen är
};
// dödar såret före allt annat p lider av nu?
export const sarForst = (s: State, p: Person) => { const t = tidKvar(p); return Object.values(LIVSFARA).every(f => !f.lider(p) || t <= f.timmar(s, p)); };
