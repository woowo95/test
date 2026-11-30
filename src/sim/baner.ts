// ---------- banret (steg 15.5.12, Striden i detalj: Banret i fliken Människan) ----------
// Banret är byns flagga som sak (baner i SAKER): ylle som vävs vid vävstolen och en stång av virke, en stor sak på 5 minuter
// (ungefär ett dygn i spelet). Det ägs av byn och hänger vid högsätet i långhuset när det inte bärs (vid i STATIONER).
// Byn vill ha ett (REDSKAPMAL i forradsmal.ts), och värdet i projekten växer med hotet mot byn och seden Fejd (det som står på
// spel, spel i projekt.ts), så en fridfull by väver det sällan och en hotad by snart. Ett nytt baner vävs med flaggan som den
// ser ut när det vävs (flaggaNu i flagga.ts), och den blir byns flagga (s.flagga).
import { balans } from './balans';
import { DAY, HOUR, type Person, type State } from './typer';
import { type Ting, newTing, tingOf } from './agande';
import { BYN } from './egendom';
import { flaggaNu, flaggText, radFlagga } from './flagga';
import { count, forstaGang, living, log, soverNu } from './folk';
import { tanke } from './tankar';
import { kronika } from './historik';
import { notis } from './notiser';
import { varldHandelse } from './varldkronika';
import { byHandelse } from './byrel';
import { roomAt } from './byggnad';
import { ROVAT } from './rovare';
import { GJORD } from './redskap';
import { hotNu } from './forradsmal';
import { laggTillProjekt, PROJEKT } from './projekt';
import { grundvarde } from './varde';
import { clamp } from './slump';

export const BANER = balans('baner', {
  vikt: 0.05, // banrets vikt i projekten i en fridfull by ...
  hot: 2, // ... och det som står på spel: banrets värde gånger så här mycket vid fullt hot (hotNu, 0 till 1) ...
  fejd: 2, // ... och gånger så här mycket vid full Fejd (byns sed, 0 till 1)
  forlust: 2, // ... och gånger så här mycket när fienden just tagit byns baner (steg 15.5.14), som bleknar ...
  forlustDygn: 10, // ... på så här många dygn (år i spelet)
  skam: -0.15, skamTim: 48, // tanken hos var och en i byn när fienden tog byns baner: styrkan och hur många timmar
  stolt: 0.06, stoltTim: 3, // tanken hos den som ser ett baner byn tagit: styrkan och hur många timmar
});
// det som står på spel med banret, i silver: banrets värde gånger hotet och Fejd
export const banerSpel = (s: State) => grundvarde('baner') * (BANER.hot * hotNu(s) + BANER.fejd * clamp(s.seder?.v.fejd ?? 0, 0, 1) + BANER.forlust * forlustNu(s));
// förlusten av byns baner, som bleknar (1 när det just togs)
const forlustNu = (s: State) => s.banerForlust ? Math.exp(-(s.now - s.banerForlust.t) / (BANER.forlustDygn * DAY)) : 0;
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

// ---------- banret som byte (steg 15.5.14, Striden i detalj: Banret som byte) ----------
// Ett baner som tas i strid är ett byte. Vinnarna hänger det i hirdhuset eller långhuset som en trofé, och den som ser det får en
// glad och stolt tanke. Förlorarna minns det som en skam: en rad i krönikan, ett rykte (en rad i världens krönika, som byarna
// hör) och en sämre relation till byn som tog det. Den by som förlorat sitt baner vill väva ett nytt: det står på spel i
// projektet (forlustNu), och banren byn tagit räknas inte som byns eget (REDSKAPMAL i forradsmal.ts).
const radensNamn = (s: State, nr: number | undefined) => nr === undefined ? undefined : s.varld?.rader?.find(r => r.nr === nr)?.namn;
// fienden från byn av (radens nummer) tog byns baner t
export function banerTaget(s: State, t: Ting, av: number | undefined) {
  if (t.trofe !== undefined) { trofeForlorad(s, t, av); return; }
  s.banerForlust = { t: s.now, ...av !== undefined ? { av } : {} };
  count(s, 'banerTaget');
  const vem = radensNamn(s, av), text = `${vem ? `Krigarna från ${vem}` : 'Fienden'} tog byns baner.`;
  log(s, text, 'world'); kronika(s, text, 'rovare'); notis(s, 'motgang', text);
  for (const p of living(s)) if (!p.gast) tanke(p, 'banerSkam', s.now, { v: BANER.skam, tid: BANER.skamTim * HOUR });
  const vl = s.varld;
  if (vl && vl.huvud !== undefined && av !== undefined && av !== vl.huvud) {
    varldHandelse(vl, 'baner', s.now, { by: av, mot: vl.huvud });
    byHandelse(vl, 'banerTaget', av, vl.huvud); // byns syn på dem som tog det sjunker
  }
}
// ett byte som byn själv tagit togs tillbaka av byn det kom ifrån
function trofeForlorad(s: State, t: Ting, av: number | undefined) {
  count(s, 'banerTrofeForlorad');
  const vem = radensNamn(s, t.trofe), text = `${vem ? `Krigarna från ${vem}` : 'Fienden'} tog tillbaka sitt baner.`;
  log(s, text, 'world'); kronika(s, text, 'rovare');
  void av;
}
// byn tog banret t i strid från byn fran (radens nummer); utan t ett nytt baner med den byns flagga. Är det byns eget baner
// som tagits tillbaka hänger det som förut
export function banerTrofe(s: State, fran: number | undefined, t?: Ting, p?: Person): Ting {
  const vl = s.varld, egen = !!t && t.trofe === undefined && !!t.flagga && fran === vl?.huvud;
  if (!t) {
    const r = fran === undefined ? undefined : vl?.rader?.find(x => x.nr === fran);
    t = newTing(s, 'baner', 1, BYN);
    if (vl && r) t.flagga = radFlagga(vl, r);
  }
  t.agare = BYN; t.bar = undefined; t.hos = undefined; t.lass = undefined;
  if (egen) { delete s.banerForlust; count(s, 'banerTillbaka'); const text = `${p ? p.name : 'Byn'} tog tillbaka byns baner.`; log(s, text, 'world', p ? [p.id] : []); kronika(s, text, 'strid'); return t; }
  if (fran !== undefined) t.trofe = fran;
  count(s, 'banerTrofe');
  const vem = radensNamn(s, fran), text = `${p ? `${p.name} tog` : 'Byn tog'} banret från ${vem ?? 'fienden'}${t.flagga ? `: ${flaggText(t.flagga).toLowerCase()}` : ''}. Det hänger nu i byn.`;
  log(s, text, 'world', p ? [p.id] : []); kronika(s, text, 'strid');
  if (vl && vl.huvud !== undefined && fran !== undefined && fran !== vl.huvud) {
    varldHandelse(vl, 'baner', s.now, { by: vl.huvud, mot: fran });
    byHandelse(vl, 'banerTaget', vl.huvud, fran); // förlorarnas syn på byn sjunker
  }
  return t;
}
// banren byn tagit (troféerna)
export const troferOf = (s: State) => banerOf(s).filter(t => t.trofe !== undefined);
// en gång i timmen (TAKTER): den som är vaken i rummet där ett tagit baner hänger får en glad och stolt tanke
export function banerTimme(s: State) {
  const tr = troferOf(s).filter(t => t.x !== undefined && t.y !== undefined && t.hos === undefined && t.bar === undefined && t.lass === undefined);
  if (!tr.length) return;
  const rum = new Set(tr.map(t => roomAt(s, Math.floor(t.x!), Math.floor(t.y!))).filter(r => !!r));
  if (!rum.size) return;
  for (const p of living(s)) {
    if (p.gast || (p.task && soverNu(p, p.task))) continue;
    const r = roomAt(s, Math.floor(p.x), Math.floor(p.y));
    if (r && rum.has(r)) tanke(p, 'banerStolt', s.now, { v: BANER.stolt, tid: BANER.stoltTim * HOUR });
  }
}
// rövarna tar byns baner (taEn i rovare.ts): flocken kom från byn f.ur
ROVAT.baner = (s, f, t) => banerTaget(s, t, f.ur);
