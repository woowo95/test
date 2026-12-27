// Leran (steg 9.4.10, Arbetsstationer och möbler: Leran och lerkrukan): en resurs som de andra, utan egna regler. Var den finns
// står i värmekartorna (lagret lera i fynd.ts, rikast i stranden närmast vattnet), hur mycket byn vill ha i förrådsmålen
// (MATERIALMAL), och att gräva den är ett projekt som saknar lera (projekt.ts): en tur på 3–10 minuter vid den rikaste platsen
// nära byn, med händerna eller dubbelt så fort med benspaden. Det som grävts läggs i en hög där och bärs in som annat
import { ACTS } from './handlingar';
import { amountOf, dropLoad } from './lager';
import { materialBuffert } from './forradsmal';
import { richness, richnessFor, takeFrom } from './fynd';
import { bynsMitt, omrade } from './omrade';
import { balans } from './balans';
import { groundOf } from './mark';
import { lagretsMitt } from './byggnad';
import { nasbara } from './vag';
import { nasFran } from './nabar'; // samma karta, delad med de andra som frågar (leran tas inte över isen)
import { isKost } from './is';
import { count, forstaGang, log } from './folk';
import { clamp } from './slump';
import { H, Person, State, Task, W, inMap } from './typer';
import { wearUsed } from './redskap';

export const LERA = balans('lera', {
  perTur: 3, // så mycket lera en tur ger på en full plats med händerna ...
  spade: 2, // ... och så här många gånger mer med benspaden
  min: 3, max: 10, // en tur tar så här många minuter (efter arbetstiderna)
  sokR: 14, // platsen söks så här många rutor från byns mitt
  minst: 0.5, // en plats med mindre än så här är inte värd att gå till
  avstand: 0.01, // varje ruta från byns mitt drar så mycket av platsens värde, så att den närmaste vinner vid lika rikedom
  rikFull: 3, // en plats med så här mycket lera ger full tur
});
// så mycket mer en tur ger med benspaden, som värdet av den räknar med (redskapVikt i projekt.ts, steg 16.3.314)
ACTS.lera.redskap!.benspade!.ger = LERA.spade;
// bristen: hur stor del av bufferten som saknas
export const leraBrist = (s: State) => { const n = materialBuffert(s, 'lera'); return n > 0 ? clamp(1 - amountOf(s, 'lera') / n, 0, 1) : 0; };
// den rikaste platsen nära byn som går att nå till fots från lagret (inte leran på en ö), och närmast vid lika
const LERLAGER = ['lera'] as const;
export const leraPlats = (s: State) => iPlatsMinne(s, 'lera', () => sokLera(s)); // en gång i projektvalet (medPlatsMinne i stationer.ts)
function sokLera(s: State) {
  const m = bynsMitt(s), o = omrade(s), R = LERA.sokR + Math.ceil(Math.sqrt(o.n / Math.PI));
  let bast: { x: number; y: number } | undefined, bv = LERA.minst;
  let nas: Uint8Array | undefined; const f = lagretsMitt(s), nar = (x: number, y: number) => (nas ??= isKost(s) === undefined ? nasFran(s, { x: f.x + 0.5, y: f.y + 0.5 }) : nasbara(groundOf(s), f.x + 0.5, f.y + 0.5))[y * W + x]! > 0;
  const rik = richnessFor(s, LERLAGER); // richness för många rutor på en gång (fynd.ts): samma tal
  for (let y = Math.max(0, m.y - R); y < Math.min(H, m.y + R + 1); y++) for (let x = Math.max(0, m.x - R); x < Math.min(W, m.x + R + 1); x++) {
    if (!inMap(x, y)) continue;
    const v = (Number.isInteger(x) && Number.isInteger(y) ? rik(0, y * W + x) : richness(s, 'lera', x + 0.5, y + 0.5)) - Math.hypot(x - m.x, y - m.y) * LERA.avstand;
    if (v > bv && nar(Math.floor(x), Math.floor(y))) { bv = v; bast = { x: x + 0.5, y: y + 0.5 }; }
  }
  return bast;
}
// så mycket lera turen t ger: platsens rikedom, benspaden och arbetstiden (också för en tur som pågår, paVagDel i projekt.ts).
// flit: den som har en rival i yrket gräver lika mycket på kortare tid (rivalFlit)
export const leraTur = (s: State, t: Task, flit = 1) => Math.max(1, Math.floor(LERA.perTur * Math.min(1, richness(s, 'lera', t.tx, t.ty) / LERA.rikFull) * (t.tool === 'benspade' ? LERA.spade : 1) * ((t.arbTid ? t.arbTid * flit : LERA.min * 60000) / (LERA.max * 60000)) + 1e-9));
// turen är klar: leran tas ur platsen och läggs i en hög där den grävdes
export function leraGravd(s: State, p: Person, t: Task) {
  const n = leraTur(s, t);
  takeFrom(s, 'lera', t.tx, t.ty, n);
  if (t.tool) wearUsed(s, p, 1);
  t.items = { ...(t.items ?? {}), lera: (t.items?.lera ?? 0) + n };
  dropLoad(s, t, p.x, p.y);
  count(s, 'leraGravd', n);
  if (forstaGang(s, 'leraForsta')) log(s, `${p.name} grävde lera vid stranden.`, 'world', [p.id]);
}
import { NARA } from './nara';
import { iPlatsMinne } from './stationer';
// (teknikernas krav frågar ofta; platsen räknas om en gång i timmen, steg 10.2.21)
NARA.lera = s => !!leraPlats(s); // leran att gräva nära byn räknas som till hands (naraByn i fynd.ts, steg 10.2.40)
