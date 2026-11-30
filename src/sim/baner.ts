// ---------- banret (steg 15.5.12, Striden i detalj: Banret i fliken Människan) ----------
// Banret är byns flagga som sak (baner i SAKER): ylle som vävs vid vävstolen och en stång av virke, en stor sak på 5 minuter
// (ungefär ett dygn i spelet). Det ägs av byn och hänger vid högsätet i långhuset när det inte bärs (vid i STATIONER).
// Byn vill ha ett (REDSKAPMAL i forradsmal.ts), och värdet i projekten växer med hotet mot byn och seden Fejd (det som står på
// spel, spel i projekt.ts), så en fridfull by väver det sällan och en hotad by snart. Ett nytt baner vävs med flaggan som den
// ser ut när det vävs (flaggaNu i flagga.ts), och den blir byns flagga (s.flagga).
import { balans } from './balans';
import type { Person, State } from './typer';
import { type Ting, tingOf } from './agande';
import { BYN } from './egendom';
import { flaggaNu, flaggText } from './flagga';
import { forstaGang, log } from './folk';
import { GJORD } from './redskap';
import { hotNu } from './forradsmal';
import { laggTillProjekt, PROJEKT } from './projekt';
import { grundvarde } from './varde';
import { clamp } from './slump';

export const BANER = balans('baner', {
  vikt: 0.05, // banrets vikt i projekten i en fridfull by ...
  hot: 2, // ... och det som står på spel: banrets värde gånger så här mycket vid fullt hot (hotNu, 0 till 1) ...
  fejd: 2, // ... och gånger så här mycket vid full Fejd (byns sed, 0 till 1)
});
// det som står på spel med banret, i silver: banrets värde gånger hotet och Fejd
export const banerSpel = (s: State) => grundvarde('baner') * (BANER.hot * hotNu(s) + BANER.fejd * clamp(s.seder?.v.fejd ?? 0, 0, 1));
// byns baner
export const banerOf = (s: State): Ting[] => tingOf(s).filter(t => t.k === 'baner');

// banret är vävt: det får flaggan som den ser ut nu, och blir byns
GJORD.baner = (s: State, p: Person, t: Ting) => {
  const fl = flaggaNu(s);
  t.flagga = fl; t.agare = BYN; s.flagga = fl;
  if (forstaGang(s, 'forstaBaner')) log(s, `Banret bär byns flagga: ${flaggText(fl).toLowerCase()}.`, 'world', [p.id]);
};
// projektet: som de andra redskapen, med en egen vikt och det som står på spel. Banret är byns: ingen familj saknar ett eget
// (egen), så det görs för byns skull och inte som pyssel på fritiden
if (PROJEKT.baner) laggTillProjekt({ baner: { ...PROJEKT.baner, vikt: BANER.vikt, spel: banerSpel, egen: () => 0 } });
