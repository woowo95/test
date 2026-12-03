// ---------- världens krönika (steg 11.2.19, Flera samhällen: Världens krönika) ----------
// Världen har en egen krönika (vl.kronika). Slagen är rader i registret VARLDSHANDELSER: namnet, om händelsen är stor och en
// text med luckor ({by} byn det gäller, {mot} den andra byn, {plats} platsen). De stora raderna sparas för alltid och de små
// har ett tak (VARLDKRONIKA.smaTak): när taket nås försvinner den äldsta lilla. Spelaren ser allt; vad byn har hört (full färg
// eller blekare) och nyheterna som når byn kommer med kunskapen om världen. Händelserna skrivs av raden och världens regler
// (11.3 och senare); här skrivs huvudbyns grundande när världen skapas.
//
// Ur den långa kodkartan (steg 16.1.47):
// Världens krönika (steg 11.2.19, Flera samhällen: Världens krönika): registret `VARLDSHANDELSER` (grundad, gått under,
// delad, ny ledare, krig, fred, förbund, svält, farsot, räd, plundrad karavan, uppdrag) med namnet, om händelsen är stor
// och texten med luckorna {by}, {mot} och {plats}. `varldHandelse` skriver en rad i `vl.kronika` i tidsordning; de stora
// sparas alla och de små högst `VARLDKRONIKA.smaTak` (den äldsta lilla försvinner). `varldHandelseText` fyller i namnen.
// `laggHuvudby` skriver huvudbyns grundande. Scenariot `varldskronika`.
import { balans } from './balans';
import { Varlden } from './varlden';

export interface VarldHandelseDef { namn: string; stor: boolean; text: string }
export const VARLDSHANDELSER = {
  grundad: { namn: 'Grundad', stor: true, text: '{by} grundades' },
  gattUnder: { namn: 'Gått under', stor: true, text: '{by} gick under och blev en ruin' },
  delad: { namn: 'Delad', stor: true, text: 'En grupp lämnade {by} och grundade {mot}' },
  nyLedare: { namn: 'Ny ledare', stor: false, text: '{by} fick en ny ledare' },
  krig: { namn: 'Krig', stor: true, text: '{by} och {mot} gick i krig' },
  fred: { namn: 'Fred', stor: true, text: '{by} och {mot} slöt fred' },
  svalt: { namn: 'Svält', stor: false, text: 'Det blev svält i {by}' },
  lager: { namn: 'Rövarläger', stor: false, text: 'Hungriga ur {by} slog läger som rövare: {mot}' },
  lagerMissnoje: { namn: 'Rövarläger', stor: false, text: 'Missnöjda ur {by} slog läger som rövare: {mot}' },
  lagerFredlos: { namn: 'Rövarläger', stor: false, text: 'En utvisad ur {by} slog läger som rövare: {mot}' },
  upplost: { namn: 'Upplöst', stor: false, text: '{by} övergavs' },
  utpost: { namn: 'Utpost', stor: false, text: '{by} satte upp utposten {mot} vid {plats}' },
  handelslager: { namn: 'Handelsläger', stor: false, text: '{by} slog upp handelslägret {mot}' },
  rad: { namn: 'Räd', stor: false, text: '{by} gjorde en räd mot {mot}' },
  baner: { namn: 'Baner taget', stor: false, text: '{by} tog banret från {mot}' }, // banret som byte (steg 15.5.14, baner.ts)
  platsbygge: { namn: 'Bygge på leden', stor: false, text: '{by} byggde {plats}' },
  fardDod: { namn: 'Död på vägen', stor: false, text: 'Folk från {by} dog på vägen' }, // en färd från en by (steg 15.1.87)
  fardRan: { namn: 'Rån på vägen', stor: false, text: 'Rövare från {mot} stoppade en färd från {by}' },
  ovanligt: { namn: 'Ovänligt besked', stor: false, text: '{by} skickade ett ovänligt besked till {mot}' }, // vägen till kriget (steg 15.2.5)
  gava: { namn: 'Gåva', stor: false, text: '{by} gav {mot} en gåva' },
  handelsfard: { namn: 'Handelsfärd', stor: false, text: 'En handelsfärd från {by} kom fram till {mot}' },
} as const satisfies Record<string, VarldHandelseDef>;
export type VarldHandelseId = keyof typeof VARLDSHANDELSER;

export const VARLDKRONIKA = balans('varldkronika', {
  smaTak: 300, // så många små händelser sparas; de stora sparas alla
});

// en rad i världens krönika: by och mot är radernas nummer, plats platsens
export interface VarldHandelse { nr: number; t: number; k: VarldHandelseId; by?: number; mot?: number; plats?: number; byNamn?: string; motNamn?: string } // namnen sparas när raden tas bort ur världen (steg 12.1.146)

export function varldHandelse(vl: Varlden, k: VarldHandelseId, t: number, o: { by?: number; mot?: number; plats?: number } = {}): VarldHandelse {
  const kr = vl.kronika ??= [], h: VarldHandelse = { nr: vl.nastaHandelse = (vl.nastaHandelse ?? 0) + 1, t, k, ...o };
  let i = kr.length;
  while (i > 0 && kr[i - 1].t > t) i--; // i tidsordning
  kr.splice(i, 0, h);
  (vl.stat ??= {})['kronika:' + k] = (vl.stat['kronika:' + k] ?? 0) + 1; // världens statistik (steg 15.7.2): krönikans små rader har ett tak
  if (!VARLDSHANDELSER[k].stor) {
    let sma = 0;
    for (const x of kr) if (!VARLDSHANDELSER[x.k].stor) sma++;
    if (sma > VARLDKRONIKA.smaTak) kr.splice(kr.findIndex(x => !VARLDSHANDELSER[x.k].stor), 1); // den äldsta lilla
  }
  return h;
}

// texten för en rad, med namnen ur världens rader och platser
export function varldHandelseText(vl: Varlden, h: VarldHandelse): string {
  const rad = (nr?: number) => vl.rader?.find(r => r.nr === nr)?.namn || vl.platser?.find(p => p.by === nr)?.namn || 'en by';
  const plats = (nr?: number) => vl.platser?.find(p => p.nr === nr)?.namn ?? 'en plats';
  const t = VARLDSHANDELSER[h.k].text.replace('{by}', h.byNamn ?? rad(h.by)).replace('{mot}', h.motNamn ?? rad(h.mot)).replace('{plats}', plats(h.plats));
  return t[0].toUpperCase() + t.slice(1);
}
