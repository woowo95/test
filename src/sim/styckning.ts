// Styckning (steg 6.6.1): ett fällt djur som väger mer än bäraren orkar med båda händerna styckas där det ligger, med kniv
// och en kort stund per del. En styckdel väger det som står på delens rad i SAKER, så djuret blir sin vikt delat med delens
// vikt, avrundat uppåt (steg 16.3.295: båda i kilo, så att delarna tillsammans är djuret). Bäraren
// tar så många delar som händerna orkar (minst en), och resten ligger kvar som en hög på platsen tillsammans med skinnet,
// som dras av när djuret styckas. Högen hämtas i fler turer (bärandet i lager.ts) och kan tas av vargar eller ruttna.
// Delarna är fortfarande vilt och slaktas vid slaktbänken (raden för delen i DJUR, redskap.ts). Vilka arter som styckas och
// vad delen heter står i djurets rad i DJUR (del), och delen är en rad i SAKER (saker.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// `styckaFallt(s, p, t, k)` gör uppgiften t (som bar djuret hel) till en börda av styckdelar (så många som ryms, minst
// en), förlänger tiden med `STYCK.minPerDel` minuter per del och lägger resten och skinnet som en hög på platsen
// (`dropLoad`), som bärs in senare och kan tas av vargar eller ruttna. `lamnaFallt` lägger fällda djur som ingen bar som
// en hög. En ny art som styckas: `del` och `skinn` på artens rad, en sak för delen och en rad för delen i DJUR.
// Scenariot `styckning`.
import { agareFor } from './tjanst';
import { balans } from './balans';
import { nTools } from './agande';
import { count } from './folk';
import { bordSlag, dropLoad } from './lager';
import { DJUR, Djurart } from './redskap';
import { SAKER, viktOf } from './saker';
import { harUtbyte, handlingensSkott } from './strid';
import { knows } from './teknik';
import { MIN, Person, State, Task } from './typer';
import { bordPlats, bordaAv, rymsPaTuren } from './utrustning';

export const STYCK = balans('styckning', {
  minPerDel: 3, // så här många minuter tar det att skära loss en del (en liten sak)
});

// arten vars fällda djur ligger i förrådet som sak k
const artAv = (k: string): Djurart | undefined => Object.values(DJUR).find(a => a.sak === k);

// kan p stycka ett djur av arten: arten styckas, hen kan kniven och byn har en
const kanStycka = (s: State, p: Person, art: Djurart) => !!art.del && knows(p, 'kniv') && nTools(s, 'kniv') >= 1;

// ryms ett fällt djur (n av saken k) i bördan på turen t, helt eller en styckdel av det (steg 16.3.432)? Den som inget byte har får alltid
// med sig det, också med skotten i händerna: tar hen inte hela, tar hen en del, eller bär det ändå
export function rymsDjuret(s: State, p: Person, t: Task, k: string, n: number): boolean {
  if (!harUtbyte(t)) return true;
  const b = bordSlag(t), ny = rymsPaTuren(s, p, t), till = (q: string, m: number) => ny({ ...b, [q]: (b[q] ?? 0) + m * viktOf(q) }), art = artAv(k);
  return till(k, n) || !!art?.del && kanStycka(s, p, art) && till(art.del, 1);
}

// p ska bära hem ett fällt djur (saken k) från där hen står, och t är uppgiften som bär det (carry 1 av k, eller k bland sakerna). Väger det mer än
// p orkar och hen kan stycka det, blir det delar: t bär så många delar som ryms, tiden förlängs med styckningen, och resten
// läggs som en hög på platsen. Ger antalet delar som blev kvar (0 om djuret bärs helt)
export function styckaFallt(s: State, p: Person, t: Task, k: string): number {
  const art = artAv(k);
  if (!art || !art.del) return 0;
  // det andra hen redan bär (steg 16.3.432): djuret eller delarna ska rymmas bredvid det, när hen redan har ett byte. Den första
  // fällda räknas efter vad händerna orkar, som skotten inte tar något av
  const andra = bordSlag(t), har = (andra[k] ?? 0) - viktOf(k); if (har > 1e-9) andra[k] = har; else delete andra[k];
  const skott = handlingensSkott(t.act), ovan = Object.keys(andra).some(q => !skott.has(q)), ny = rymsPaTuren(s, p, t), del = art.del, delMed = (n: number) => ny({ ...andra, [del]: (andra[del] ?? 0) + n * viktOf(del) });
  if ((ovan ? ny(bordSlag(t)) : viktOf(k) <= bordPlats(s, p) + 1e-9) || !kanStycka(s, p, art)) return 0;
  const dv = viktOf(art.del), delar = Math.max(1, Math.ceil(viktOf(k) / dv - 1e-9));
  let bar = SAKER[art.del]?.lyft ? 1 : Math.max(1, Math.min(delar, Math.floor(bordaAv(s, p, art.del) + 1e-9))); // det som lyfts med båda händerna bärs ett i taget
  while (ovan && bar > 1 && !delMed(bar)) bar--;
  // djuret ligger i bördan (carry) eller bland sakerna (rådjuret från jakten, steg 6.6.2)
  const items = { ...(t.items ?? {}) };
  if (items[k]) { items[k]--; if (!items[k]) delete items[k]; } else t.carry = 0;
  items[art.del] = (items[art.del] ?? 0) + bar;
  t.items = items;
  t.until += delar * STYCK.minPerDel * MIN;
  t.styckTill = s.now + delar * STYCK.minPerDel * MIN; // styckningen görs klart innan hen går hem (steg.ts)
  const kvar = delar - bar;
  // högen: delarna som inte bärs med och skinnet, som dras av när djuret styckas
  const hog: Record<string, number> = {};
  if (kvar > 0) hog[art.del] = kvar;
  for (const [sk, m] of Object.entries(art.skinn ?? {})) hog[sk] = m;
  if (Object.keys(hog).length) dropLoad(s, { act: t.act, phase: 'do', tx: p.x, ty: p.y, until: s.now, carry: 0, items: hog }, p.x, p.y, agareFor(p));
  count(s, 'styckat');
  count(s, 'styckdelar', delar);
  return kvar;
}

// fällda djur som ingen bar hem blir liggande som en hög där de föll (hämtas senare, eller tas av vargar eller ruttnar)
export function lamnaFallt(s: State, k: string, n: number, x: number, y: number) {
  if (n <= 0) return;
  dropLoad(s, { act: 'bara', phase: 'do', tx: x, ty: y, until: s.now, carry: 0, items: { [k]: n } }, x, y);
}
