// ---------- banret (steg 15.5.12, Striden i detalj: Banret i fliken Människan) ----------
// Banret är byns flagga som sak (baner i SAKER): ylle som vävs vid vävstolen och en stång av virke, en stor sak på 5 minuter
// (ungefär ett dygn i spelet). Det ägs av byn och hänger vid högsätet i långhuset eller vid vapenstället i hirdhuset när det
// inte bärs (vid i STATIONER).
// Byn vill ha ett (REDSKAPMAL i forradsmal.ts), och värdet i projekten växer med hotet mot byn och seden Fejd (det som står på
// spel, spel i projekt.ts), så en fridfull by väver det sällan och en hotad by snart. Ett nytt baner vävs med flaggan som den
// ser ut när det vävs (flaggaNu i flagga.ts), och den blir byns flagga (s.flagga).
import { balans } from './balans';
import { tingNas } from './lager';
import { DAY, HOUR, type Person, type State } from './typer';
import { type Ting, allaTing, halvOf, newTing, tingOf } from './agande';
import { BYN } from './egendom';
import { flaggaNu, flaggText, flaggVal, flaggVaxter, flaggVaxterFinns, radFlagga } from './flagga';
import { ALDER, ageOf, byId, count, forstaGang, living, log, relKey, soverNu, stat } from './folk';
import { tanke } from './tankar';
import { upplev } from './uppvaxt';
import { spelTid } from './ord';
import { kronikaBer } from './historik';
import { notis } from './notiser';
import { varldHandelse } from './varldkronika';
import { byHandelse } from './byrel';
import { roomAt } from './byggnad';
import { ATERTAGET, ROVAT, ROVARRUST, rovarFlockar, rovarTarTing } from './rovare';
import { STRIDLOGG, STRIDSLUT, STRIDSTART, type KartStrid } from './kartstrid';
import { AVSIKTER } from './strid';
import { SKOLDAR } from './radanfall';
import { BYSORTER } from './radtal';
import { ledareOf } from './styre';
import { anseende, handelse } from './rykten';
import { BORJAD, GJORD } from './redskap';
import { hotNu } from './forradsmal';
import { laggTillProjekt, PROJEKT, PROJEKT_TAL } from './projekt';
import { clamp } from './slump';

export const BANER = balans('baner', {
  vikt: 0.05, // banrets vikt i projekten i en fridfull by ...
  hot: 2, // ... och det som står på spel (banerSpel): så många gånger det som står på spel med ett vapen (PROJEKT_TAL.vapenHot) vid fullt hot (hotNu, 0 till 1) ...
  fejd: 2, // ... så många gånger till vid full Fejd (byns sed, 0 till 1)
  forlust: 2, // ... och så många gånger till när fienden just tagit byns baner (steg 15.5.14), som bleknar ...
  forlustDygn: 10, // ... på så här många dygn (år i spelet)
  skam: -0.15, skamTim: 48, // tanken hos var och en i byn när fienden tog byns baner: styrkan och hur många timmar
  stolt: 0.06, stoltTim: 3, // tanken hos den som ser ett baner byn tagit: styrkan och hur många timmar
  nara: 15, // merkesmannen (steg 15.5.13): den som går ut i striden inom så här många rutor från banret kan ta det med sig ...
  vMod: 1, vLojal: 1, vAnseende: 1, // ... och den som tar det väljs efter modet (/ 20), lojaliteten mot ledaren (/ 100) och anseendet, gånger detta
  hittaR: 1.5, // ett baner på marken hör till kämpen som tar upp det inom så här många rutor
});
// det som står på spel med banret, i silver: hotet och Fejd, på samma skala som ett vapen (vapenSpel i projekt.ts, steg 16.3.419). Det är byn
// som står på spel och inte banret, så det följer inte vad banret kostar
export const banerSpel = (s: State) => PROJEKT_TAL.vapenHot * (BANER.hot * hotNu(s) + BANER.fejd * clamp(s.seder?.v.fejd ?? 0, 0, 1) + BANER.forlust * forlustNu(s));
// förlusten av byns baner, som bleknar (1 när det just togs)
const forlustNu = (s: State) => s.banerForlust ? Math.exp(-(s.now - s.banerForlust.t) / (BANER.forlustDygn * DAY)) : 0;
// byns baner
export const banerOf = (s: State): Ting[] => tingOf(s).filter(t => t.k === 'baner');

// flaggans färger väljs när vävningen börjar, bland färgerna byn kan få då (steg 16.3.420), och följer med det påbörjade: ett nytt
// växtslag i byn medan banret vävs byter inte färgerna som banret väntade på
BORJAD.baner = (s: State, _p: Person, t: Ting) => { t.fargMal = flaggVal(s); };
// banret är vävt: det får flaggan som den ser ut nu, och blir byns
// banret vävs ofärgat (steg 16.1.83): färgerna i flaggan (de valda, flaggaNu) väntar på var sitt bad vid örtköket (fargMal, farg.ts)
GJORD.baner = (s: State, p: Person, t: Ting, halv?: Ting) => {
  const plan = flaggaNu(s, halv?.fargMal), fl = { ...plan }; delete fl.f1; delete fl.f2;
  const mal = [plan.f1, plan.f2].filter((f): f is NonNullable<typeof f> => !!f);
  t.flagga = fl; t.agare = BYN; s.flagga = fl; if (mal.length) t.fargMal = mal;
  if (forstaGang(s, 'forstaBaner')) log(s, `Banret bär byns flagga: ${flaggText(fl).toLowerCase()}.`, 'world', [p.id]);
};
// projektet: som de andra redskapen, med en egen vikt och det som står på spel. Banret är byns: ingen familj saknar ett eget
// (egen), så det görs för byns skull och inte som pyssel på fritiden
// Färgerna i flaggan är material som banret behöver (steg 16.3.42): växterna till de valda färgerna (flaggVaxter i flagga.ts) står
// i receptet bredvid yllet och virket, så att projektet saknar dem (projektSaknar) och byn skördar eller samlar dem som annat
// material, och banret vävs när de finns i förrådet. Vävningen tar dem inte: baden vid
// örtköket tar dem (farg.ts). Ett påbörjat baner vävs färdigt
if (PROJEKT.baner) {
  const bas = PROJEKT.baner;
  laggTillProjekt({ baner: { ...bas, vikt: BANER.vikt, spel: banerSpel, egen: () => 0,
    kan: (s, p, f) => bas.kan(s, p, f) && (!!halvOf(s, p, ['baner']) || flaggVaxterFinns(s)),
    recept: (s, p, f) => { const r = bas.recept?.(s, p, f); return r && { ...r, av: { ...r.av, ...flaggVaxter(s) } }; },
  } });
}

// ---------- banret som byte (steg 15.5.14, Striden i detalj: Banret som byte) ----------
// Ett baner som tas i strid är ett byte. Vinnarna hänger det i hirdhuset eller långhuset som en trofé, och den som ser det får en
// glad och stolt tanke. Förlorarna minns det som en skam: en rad i krönikan, ett rykte (en rad i världens krönika, som byarna
// hör) och en sämre relation till byn som tog det. Den by som förlorat sitt baner vill väva ett nytt: det står på spel i
// projektet (forlustNu), och banren byn tagit räknas inte som byns eget (REDSKAPMAL i forradsmal.ts).
const radensNamn = (s: State, nr: number | undefined) => nr === undefined ? undefined : s.varld?.rader?.find(r => r.nr === nr)?.namn;
// fienden från byn av (radens nummer) tog byns baner t
export function banerTaget(s: State, t: Ting, av: number | undefined) {
  if (t.trofe !== undefined) { trofeForlorad(s, t); return; }
  s.banerForlust = { t: s.now, ...av !== undefined ? { av } : {} };
  count(s, 'banerTaget');
  const vem = radensNamn(s, av), text = `${vem ? `Krigarna från ${vem}` : 'Fienden'} tog byns baner.`;
  log(s, text, 'world'); kronikaBer(s, 'k_banerTaget', t.id, { fiende: vem ? `krigarna från ${vem}` : 'fienden' }); notis(s, 'motgang', text);
  for (const p of living(s)) if (!p.gast) { tanke(p, 'banerSkam', s.now, { v: BANER.skam, tid: BANER.skamTim * HOUR }); upplev(s, p, 'banerTaget'); } // och skammen minns (steg 16.1.135)
  const vl = s.varld;
  if (vl && vl.huvud !== undefined && av !== undefined && av !== vl.huvud) {
    varldHandelse(vl, 'baner', s.now, { by: av, mot: vl.huvud });
    byHandelse(vl, 'banerTaget', av, vl.huvud); // byns syn på dem som tog det sjunker
  }
}
// ett byte som byn själv tagit togs tillbaka av byn det kom ifrån
function trofeForlorad(s: State, t: Ting) {
  count(s, 'banerTrofeForlorad');
  const vem = radensNamn(s, t.trofe), text = `${vem ? `Krigarna från ${vem}` : 'Fienden'} tog tillbaka sitt baner.`;
  log(s, text, 'world'); kronikaBer(s, 'k_trofeForlorad', t.id, { fiende: vem ? `krigarna från ${vem}` : 'fienden', fler: troferOf(s).some(q => q !== t) });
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
  if (egen) { const forlust = s.banerForlust; delete s.banerForlust; count(s, 'banerTillbaka'); const text = `${p ? p.name : 'Byn'} tog tillbaka byns baner.`; log(s, text, 'world', p ? [p.id] : []); kronikaBer(s, 'k_banerTillbaka', t.id, { vem: p?.name ?? 'byn', tid: forlust && spelTid(s.now - forlust.t) }); return t; }
  if (fran !== undefined) t.trofe = fran;
  count(s, 'banerTrofe');
  const vem = radensNamn(s, fran), text = `${p ? `${p.name} tog` : 'Byn tog'} banret från ${vem ?? 'fienden'}${t.flagga ? `: ${flaggText(t.flagga).toLowerCase()}` : ''}. Det hänger nu i byn.`;
  log(s, text, 'world', p ? [p.id] : []);
  kronikaBer(s, 'k_banerByte', t.id, { vem: p?.name ?? 'byn', fran: vem ?? 'fienden', flagga: t.flagga ? `: ${flaggText(t.flagga).toLowerCase()}` : '' });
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
// rövarna tar byns baner (taEn i rovare.ts): flocken kom från byn f.ur. Byns eget baner behåller rövaren r som sitt ting med flaggan, i
// handen (steg 16.1.80): fäller byn hen eller tar en bybo upp det i striden kommer det tillbaka (tillByn)
ROVAT.baner = (s, f, t, r) => {
  banerTaget(s, t, f.ur);
  if (t.trofe !== undefined || !t.flagga) return false;
  (s.gastTing ??= []).push({ id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k: 'baner', c: t.c, agare: r.id, hos: r.id, flagga: t.flagga, ...(t.q !== undefined ? { q: t.q } : {}), ...(t.fargMal ? { fargMal: [...t.fargMal] } : {}) }); // färgerna som återstår följer med (steg 16.3.41)
  return true;
};
// rövaren som har byns baner faller eller ger upp: det kommer tillbaka till byn
ATERTAGET.baner = (s, t) => { if (t.trofe === undefined) tillByn(s, t); };
// ett baner som är ett gästting (gängets, eller byns eget som en rövare tagit) blir byns: byns eget hänger som förut, gängets blir en
// trofé med deras flagga (banerTrofe). p är bybon som tog det
function tillByn(s: State, t: Ting, p?: Person) {
  s.gastTing = (s.gastTing ?? []).filter(q => q !== t);
  const nt = newTing(s, 'baner', t.c, BYN); nt.flagga = t.flagga; if (t.q !== undefined) nt.q = t.q; if (t.fargMal) nt.fargMal = [...t.fargMal];
  return banerTrofe(s, t.trofe ?? s.varld?.huvud, nt, p);
}

// ---------- merkesmannen (steg 15.5.13, Striden i detalj: Merkesmannen) ----------
// Att bära banret är en roll i striden, vald som de andra rollerna efter modet, lojaliteten och anseendet. Den som bär det har
// det i handen (Kampe.baner, personKampe i strid.ts) och ger mod genom raden baner i MODGIVARE. Faller bäraren blir banret en sak
// på marken, och den som tar upp det bär det vidare: en bybo får anseende (handelse banerUpp), en fiende tar det som byte
// (banerTaget och banerTrofe ovan). Ett gäng från en by i världen har sin bys baner med sig, och den modigaste bär det.
// merkesmannens värde: modet, lojaliteten mot ledaren och anseendet
export function merkesVarde(s: State, p: Person) {
  const led = ledareOf(s), op = led && led !== p ? s.rels[relKey(p.id, led.id)]?.op ?? 0 : led === p ? 100 : 0;
  return BANER.vMod * stat(p, 'mod', s.now) / 20 + BANER.vLojal * op / 100 + BANER.vAnseende * anseende(s, p.id).a;
}
// byns eget baner som hänger och ingen bär
const hangande = (s: State) => banerOf(s).find(t => t.trofe === undefined && t.hos === undefined && t.bar === undefined && t.lass === undefined && t.x !== undefined && t.y !== undefined && tingNas(s, t));
// striden börjar mot ett gäng utifrån: den bybo som är bäst att bära banret och står nära nog tar det med sig
STRIDSTART.push((s, avsikt, sidor, efter) => {
  if (efter?.typ !== 'rovare' || (AVSIKTER[avsikt] as { lek?: true }).lek) return;
  const t = hangande(s);
  if (!t) return;
  const kan = sidor[0].filter(p => !p.gast && ageOf(p, s.now) >= ALDER.vuxen && Math.hypot(p.x - t.x!, p.y - t.y!) <= BANER.nara);
  const p = kan.sort((a, b) => merkesVarde(s, b) - merkesVarde(s, a) || a.id - b.id)[0];
  if (!p) return;
  t.hos = p.id; count(s, 'merkesman');
});
// ett gäng från en by har sitt baner med sig: den modigaste bär det
ROVARRUST.push((s, by, folk) => {
  const vl = s.varld;
  if (!vl || !BYSORTER[by.sort].folk) return;
  const p = [...folk].sort((a, b) => stat(b, 'mod', s.now) - stat(a, 'mod', s.now) || a.id - b.id)[0];
  if (!p) return;
  const t: Ting = { id: -(s.gastTingNr = (s.gastTingNr ?? 0) + 1), k: 'baner', c: 1, agare: p.id, hos: p.id, flagga: radFlagga(vl, by), trofe: by.nr }; // bäraren har det i handen från början (steg 16.1.79)
  // banret tar ena handen, så bäraren kan inte hålla en sköld och har ingen med sig (skoldFri i strid.ts, steg 16.3.369)
  s.gastTing = [...(s.gastTing ?? []).filter(q => q.agare !== p.id || !SKOLDAR.includes(q.k)), t];
});
// banret i strid: tinget som kämpen k bär, och det som ligger på marken nära k
const kampe = (g: KartStrid, id?: number) => g.st.kampar.find(k => k.id === id);
const burnaBaner = (s: State, pid?: number) => pid === undefined ? undefined : allaTing(s).find(t => t.k === 'baner' && t.hos === pid);
const pamarken = (s: State, k: { x: number; y: number }) => allaTing(s).filter(t => t.k === 'baner' && t.hos === undefined && t.x !== undefined && t.y !== undefined && Math.hypot(t.x + 0.5 - k.x, t.y + 0.5 - k.y) <= BANER.hittaR).sort((a, b) => Math.hypot(a.x! + 0.5 - k.x, a.y! + 0.5 - k.y) - Math.hypot(b.x! + 0.5 - k.x, b.y! + 0.5 - k.y))[0];
// gängets baner (ett gästting) hör till byn med numret trofe
const ganget = (t: Ting) => t.id < 0;
// bäraren föll: banret ligger på rutan där hen föll, som allt annat på marken (annars hittar den som ska bära in det det inte). Gängets baner är ingens förrän någon tar upp det, så att det inte följer den döda
// bärarens andra ting (gastTingBort, steg 16.1.79)
STRIDLOGG.banerFaller = (s, g, r) => { const k = kampe(g, r.a), t = burnaBaner(s, k?.pid); if (!k || !t) return; t.hos = undefined; if (ganget(t)) t.agare = BYN; t.x = Math.floor(k.x); t.y = Math.floor(k.y); };
// någon på samma sida tog upp det och bär det vidare; en bybo får anseende
STRIDLOGG.banerUpp = (s, g, r) => {
  const k = kampe(g, r.a), p = k?.pid !== undefined ? byId(s, k.pid) : undefined, t = k && pamarken(s, k);
  if (!k || !p || !t) return;
  if (ganget(t)) t.agare = p.id; t.hos = p.id;
  if (!p.gast) { handelse(s, p, 'banerUpp'); count(s, 'banerUpp'); }
};
// en fiende tog det: en bybo tar gängets baner som byte, och en rövare tar byns
STRIDLOGG.banerTas = (s, g, r) => {
  const k = kampe(g, r.a), p = k?.pid !== undefined ? byId(s, k.pid) : undefined, t = k && pamarken(s, k);
  if (!k || !p || !t) return;
  if (ganget(t) && !p.gast) { tillByn(s, t, p).hos = p.id; return; }
  if (!ganget(t) && p.gast && g.efter?.typ === 'rovare') { const f = rovarFlockar(s).find(x => x.id === (g.efter as { flock?: number }).flock); if (f) rovarTarTing(s, f, p, t); }
};
// striden är slut: ett gängs baner som ligger kvar på marken när byn vunnit tas som byte
STRIDSLUT.push((s, g) => {
  if (g.efter?.typ !== 'rovare' || g.st.slut?.vinnare !== 0) return;
  for (const t of (s.gastTing ?? []).filter(q => q.k === 'baner' && q.hos === undefined && q.x !== undefined)) {
    const nt = tillByn(s, t); nt.x = t.x; nt.y = t.y;
  }
});
