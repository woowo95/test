import { tal } from './ord';
import { balans } from './balans';
import { count, living, log } from './folk';
import { motgangNu } from './motgang';
import { freeNear, lagretsMitt, touch } from './byggnad';
import { groundOf, nyttVatten, tileOf } from './mark';
import { nasbara } from './vag';
import { tagits, takenOf } from './fynd';
import { avbryt, enPerRuta, ingetIElden } from './lager';
import { sjoNamn, sjoarna, vattenNu } from './sjo';
import { vaderNu } from './vader';
import { DAY, H, State, T, W, inMap } from './typer';

// Torkan (steg 3.8.2, "Motgångarna i spelet" i designdokumentet). En av motgångarna i registret MOTGANGAR (motgang.ts):
// nästan inget regn på hela sommaren, så att markens fukt sjunker mot noll (vader.ts). Sjöarna krymper vid kanten till torr
// sjöbotten (T.Lera, vattnet som det är nu i sjo.ts) som går att gå på, och små sjöar torkar ut helt. Fisken samlas i det
// vatten som är kvar, bär, rötter och svamp växer sämre (fältet torka i FYND), kaninerna söker sig mot vattnet (fynd.ts) och
// rutornas fukt sjunker, så att grödor som inte vattnas vissnar (odling.ts). Vattnet kommer tillbaka med regnet, en ruta i taget.
// Fisken och kaninerna under torkan har sina tal i FANGST (fynd.ts). Allt som ändrar vattnet sker här, i timsteget, så att det levande läget och ikappräkningen får samma sjöar.
//
// Ur den långa kodkartan (steg 16.1.47):
// Blocket `TORKA`. Under torkan regnar det nästan inte (`vaderNu` höjer gränsen för regn med `TORKA.regn`, marken torkar
// `TORKA.torkar` gånger fortare, vader.ts). `stepTorka` (timblocket i steg.ts) är det enda som ändrar vattnet: efter
// `TORKA.sjunker` dygn drar sjöarna sig tillbaka en och två rutor vid kanten, och vid två rutor torkar sjöar med högst
// `TORKA.liten` rutor ut helt; `s.sjoTorr` (`niva`, `tomma`, `v`, `t`, `pa`, `regn`) sparar läget. Efter torkan stiger
// vattnet ett steg för varje `TORKA.stigRegn` regn (först fylls de tomma sjöarna, sedan kanten). `vattnetAndrat` gör om
// vattnet på kartan (`nyttVatten` i mark.ts, `touch` för vägarna), flyttar folk (och efter torkan högar och saker) som
// står där vattnet kom tillbaka, avbryter uppgifter dit och tömmer fisken där. Den som vattnet skurit av från lägret (en
// udde på torr sjöbotten som blev en ö) vadar i land: `iLand` flyttar hen till den närmaste rutan som når lägret
// (`nasbara` i vag.ts) och avbryter uppgiften, utom när lägret självt ligger på den mindre biten land (scenariot
// `avskuren`). Vattnet som det är nu frågas i sjo.ts: `vattenNu(s)` (kartan med torr sjöbotten `T.Lera` och
// översvämningens vatten, cachad per `sjoTorr.v` och `flod.niva`), `strandNu`, `iVattnetNu`; `djupOf` och `strandAv` för
// det som följer kanten. Leran går att gå på (vag.ts) och ritas med bildstilens lerbilder (ui/mark.ts). Under torkan
// sjunker rutornas fukt (`jordTimme` i odling.ts) så att en blöt ruta är torr på `TORKA.fuktTim` timmar, och en växande
// ruta med fukt noll vissnar; ägaren vattnar de torra rutorna som annars (`falt` i Val och Task, torst.ts) och en säck
// räcker till `TORKA.sackRutor` rutor. Symbolen `m_torka`. Räknas som `sjon sjunker`, `sjo torkat ut`, `sjon stiger`,
// `vattnat` och `vissnat`.

// Balanstal (regel 8)
export const TORKA = balans('torka', {
  regn: 0.25, // under torkan är gränsen för regn (regnFran i vader.ts) så här mycket högre: nästan inget regn ...
  torkar: 2, // ... och marken torkar så här många gånger fortare
  sjunker: [2, 4], // så många dygn (år i spelet) in i torkan har sjöarna sjunkit en och två rutor vid kanten ...
  liten: 40, // ... och vid två rutor torkar sjöar med högst så här många rutor vatten ut helt
  stigRegn: 1, // efter torkan stiger vattnet ett steg för varje så här mycket regn (timmar i det kraftigaste regnet): först fylls de uttorkade sjöarna, sedan kanten
  fuktTim: 24, // under torkan sjunker rutornas fukt så att en ruta som ingen vattnar går från blöt till torr på så här många timmar (odling.ts) ...
  sackRutor: 10, // ... och en vattensäck räcker till så här många rutor
});

export const torkaNu = (s: State, t = s.now) => motgangNu(s, t)?.id === 'torka';

// ---------- varje timme (steg.ts) ----------
// under torkan sjunker sjöarna, efteråt stiger de när det regnat
export function stepTorka(s: State) {
  const nu = motgangNu(s), pa = nu?.id === 'torka';
  let st = s.sjoTorr;
  if (!st && !pa) return;
  st ??= s.sjoTorr = { niva: 0, tomma: [], v: 0, t: s.now };
  const fore = vattenNu(s); // vattnet innan något ändras här (sparat tills st.v ändras)
  if (pa) st.pa = true; else delete st.pa;
  if (pa) {
    const gatt = s.now - nu!.start, mal = gatt >= TORKA.sjunker[1] * DAY ? 2 : gatt >= TORKA.sjunker[0] * DAY ? 1 : 0;
    if (mal > st.niva) {
      st.niva = mal;
      const nya = mal >= 2 ? sjoarna(s.seed).rutor.map((r, n) => ({ r, n })).filter(({ r, n }) => n > 0 && r.length <= TORKA.liten && !st!.tomma.includes(n)).map(x => x.n) : [];
      st.tomma.push(...nya);
      vattnetAndrat(s, fore);
      count(s, 'sjon sjunker');
      log(s, nya.length ? `Torkan håller i sig. Sjön har dragit sig tillbaka och ${nya.length === 1 ? sjoNamn(s, nya[0]).toLowerCase() + ' har' : tal(nya.length) + ' tjärnar har'} torkat ut.` : 'Torkan håller i sig. Sjön har dragit sig tillbaka från stranden.', 'world');
      if (nya.length) count(s, 'sjo torkat ut', nya.length);
    }
    return;
  }
  // efter torkan: vattnet stiger när det har regnat
  if (!st.niva && !st.tomma.length) { delete s.sjoTorr; return; }
  const v = vaderNu(s);
  if (!v.sno) st.regn = (st.regn ?? 0) + v.nb;
  if ((st.regn ?? 0) < TORKA.stigRegn) return;
  st.regn = 0;
  if (st.tomma.length) st.tomma = [];
  else if (st.niva > 0) st.niva--;
  if (!st.niva && !st.tomma.length) delete s.sjoTorr;
  vattnetAndrat(s, fore);
  count(s, 'sjon stiger');
  log(s, s.sjoTorr ? 'Regnet har fyllt på sjöarna igen.' : 'Sjön är tillbaka vid stranden.', 'world');
}

// vattnet har ändrats: kartan, vägarna och det som stod där vattnet kom tillbaka. flytta = stackarna och tingen flyttas
// upp på land (efter torkan); vid en översvämning ligger de kvar (flod.ts)
export function vattnetAndrat(s: State, fore: Uint8Array, flytta = true) {
  if (s.sjoTorr) { s.sjoTorr.v++; s.sjoTorr.t = s.now; }
  const efter = vattenNu(s);
  nyttVatten(s); touch(s);
  const blot = (x: number, y: number) => { const cx = Math.floor(x), cy = Math.floor(y); return inMap(cx, cy) && efter[cy * W + cx] === T.Vatten && fore[cy * W + cx] !== T.Vatten; };
  // fisken i en sjö som torkat ut är borta, och den kommer tillbaka långsamt
  const fisk = takenOf(s).fiske;
  if (fisk) for (let i = 0; i < W * H; i++) if (efter[i] === T.Vatten && fore[i] !== T.Vatten) { fisk[i] = 1; tagits(s, 'fiske', i); }
  for (const p of living(s)) {
    const t = p.task, mal = t && blot(t.tx, t.ty);
    if (blot(p.x, p.y)) { const f = freeNear(s, Math.floor(p.x), Math.floor(p.y)); p.x = f.x + 0.5; p.y = f.y + 0.5; }
    if (mal) avbryt(s, p); // målet står under vatten: hen väljer något annat
  }
  iLand(s);
  if (!flytta) return;
  for (const a of s.stackar ?? []) if (blot(a.x, a.y)) { const f = freeNear(s, a.x, a.y); a.x = f.x; a.y = f.y; }
  for (const t of s.ting ?? []) if (t.x !== undefined && t.y !== undefined && blot(t.x, t.y)) { const f = freeNear(s, t.x, t.y); t.x = f.x; t.y = f.y; }
  enPerRuta(s); // det som flyttats in i lagret får varsin ruta
  ingetIElden(s); // det som flyttats läggs inte i en eld (steg B.54)
}
// den som vattnet har skurit av från lägret (en udde på torr sjöbotten som blev en ö när sjön kom tillbaka, eller en strand
// som översvämningen tog vägen till) vadar i land: hen hamnar på den närmaste rutan som når lägret, som den som stod där
// vattnet kom, och väljer något annat. Annars gick hen rakt över vattnet nästa gång (walk i steg.ts; vaktlarmet i by 777,
// där ett barn som föddes på den torra sjöbotten låg kvar på en ö, v206). Ligger lägret själv på den mindre biten land
// flyttas ingen
function iLand(s: State) {
  const g = groundOf(s), f = lagretsMitt(s), lagret = nasbara(g, f.x + 0.5, f.y + 0.5);
  let stor = -1;
  for (const p of living(s)) {
    if (lagret[tileOf(p.x, p.y)]) continue;
    if (stor < 0) { stor = 0; for (let i = 0; i < W * H; i++) if (lagret[i] === 1) stor++; }
    const egen = nasbara(g, p.x, p.y);
    let liten = 0;
    for (let i = 0; i < W * H; i++) if (egen[i] === 1) liten++;
    if (liten >= stor) continue;
    let bast = -1, bd = Infinity;
    for (let i = 0; i < W * H; i++) {
      if (lagret[i] !== 1) continue;
      const d = Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.y);
      if (d < bd) { bd = d; bast = i; }
    }
    if (bast < 0) continue;
    p.x = bast % W + 0.5; p.y = Math.floor(bast / W) + 0.5;
    avbryt(s, p);
  }
}
// hur många rutor av sjön som är torr sjöbotten just nu (scenariot torka)
export const torrRutor = (s: State) => { const t = vattenNu(s); let n = 0; if (s.sjoTorr) for (let i = 0; i < W * H; i++) if (t[i] === T.Lera) n++; return n; };
