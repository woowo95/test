// ---------- ledaren och de fasta personerna i raden (steg 11.3.10, Flera samhällen: Radens regler) ----------
// En by i världen som har en ledare (BYSORTER) har en fast person som leder den, med samma egenskaper som en bybo: allt om hen
// räknas ur hens nyckel (namnet, könet, åldern när hen blir ledare, hur gammal hen blir och egenskaperna), så samma nyckel
// ger alltid samma person. Hur gammal hen blir dras när hen tillsätts, med samma risk för ålder och olyckor som i byn
// (KROPP.dodAlder och dodTakt), så bytet sker vid en känd tid: det ligger i världens kö (KOHANDELSER.ledare).
// De fasta personerna sparas i liten form (FastPerson i radtal.ts: namn, kön, född, roll, nyckeln och dödsdagen);
// egenskaperna byggs ur nyckeln när de behövs (fastEgenskaper). Den första ledaren är hövdingen huvudbyn redan känner (eller
// grundaren av en by som bröt sig ur), och vid bytet blir den nya hövding i huvudbyns förbindelse. När ledaren byts får
// världens krönika raden Ny ledare.
//
// Ur den långa kodkartan (steg 16.1.47):
// Allt om hen räknas ur nyckeln (`fastUr`; `nyckelSlump`), egenskaperna som en bybos när de behövs (`fastEgenskaper`,
// `egenskaperUr` och `namnUr` i folk.ts, utan byns slump). Balanstalen i blocket `RADPERSON`. Scenariot `radledare`.
import { balans } from './balans';
import { KROPP, egenskaperUr, namnUr } from './folk';
import { lever } from './rad';
import { BYSORTER, FastPerson, radNr, VarldRad } from './radtal';
import { hash3 } from './slump';
import { KOHANDELSER, type KoPost, PERIODRADER, laggIKo, periodSlut } from './varldslag';
import { varldHandelse } from './varldkronika';
import { Varlden } from './varlden';
import { DAY, SEC, Stat, State } from './typer';

export const RADPERSON = balans('radperson', {
  ledareFran: 25, ledareTill: 50, // en ny ledare är så här gammal (år i spelet, alltså dygn)
});

// slumptalen ur en nyckel: samma nyckel (och del) ger alltid samma följd
export const nyckelSlump = (nyckel: number, del = 0) => { let i = 0; return () => hash3(nyckel, i++, del, 0x46415354); };
// åldern vid döden för den som lever vid a0 år, ur slumptalet u: Gompertz-risken som i byn (steg.ts), utan små barns extra risk
export function dodsAlder(a0: number, u: number): number {
  const H = (a: number) => KROPP.dodAlder / KROPP.dodTakt * Math.exp(KROPP.dodTakt * a);
  const mal = H(a0) - Math.log(Math.max(1e-12, u));
  let lo = a0, hi = a0 + 10;
  while (H(hi) < mal) hi += 10;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (H(m) < mal) lo = m; else hi = m; }
  return hi;
}
// en fast person ur sin nyckel, vid tiden t; namnet, könet och födelsen kan komma från någon som redan finns
export function fastUr(nyckel: number, t: number, roll: FastPerson['roll'], o: { namn?: string; kon?: 'm' | 'k'; fodd?: number } = {}): FastPerson {
  const r = nyckelSlump(nyckel), kon0: 'm' | 'k' = r() < 0.5 ? 'm' : 'k', kon = o.kon ?? kon0, namn = namnUr(kon, r);
  const alder0 = RADPERSON.ledareFran + r() * (RADPERSON.ledareTill - RADPERSON.ledareFran);
  const fodd = o.fodd ?? Math.round(t - alder0 * DAY), alder = o.fodd === undefined ? alder0 : (t - o.fodd) / DAY;
  return { namn: o.namn ?? namn, kon, fodd, roll, nyckel, dor: Math.max(t + 1, Math.round(fodd + dodsAlder(alder, r()) * DAY)) };
}
// egenskaperna, som en bybos, ur nyckeln (en egen följd, så att de inte beror på namnet)
export const fastEgenskaper = (f: FastPerson): Record<Stat, number> | undefined => f.nyckel === undefined ? undefined : egenskaperUr(nyckelSlump(f.nyckel, 1));
// en känd person i grannbyn (hövdingen) som är en av radens fasta personer har egenskaperna ur sin nyckel, också när hen kommer som gäst
export const fastPot = (r: VarldRad | undefined, kp: { namn: string; sex: 'm' | 'k' } | undefined) => { const f = kp && r?.fasta.find(q => q.namn === kp.namn && q.kon === kp.sex); return f ? fastEgenskaper(f) : undefined; };
export const radLedare = (r: VarldRad): FastPerson | undefined => r.ledare === undefined ? undefined : r.fasta[r.ledare];

// den kända personen har dött eller flyttat (förbindelsens döda)
const borta = (r: VarldRad, q: { namn: string }) => !!r.syn?.doda?.some(d => d.namn === q.namn);
// huvudbyns förbindelse får den nya ledaren som hövding, och den döda försvinner ur den, också en hövding som dog medan byn var väckt (steg 16.3.354)
function synLedare(r: VarldRad, f: FastPerson, gammal?: FastPerson) {
  const k = r.syn;
  if (!k) return;
  if (gammal) k.personer = k.personer.filter(q => !(q.namn === gammal.namn && q.sex === gammal.kon && (q.roll === 'hovding' || q.roll === 'grundare')));
  k.personer = k.personer.filter(q => q.roll !== 'hovding' || !borta(r, q));
  if (!k.personer.some(q => q.namn === f.namn && q.sex === f.kon)) k.personer.unshift({ namn: f.namn, sex: f.kon, roll: 'hovding', fodd: f.fodd });
}
// en ny ledare tillsätts vid tiden t, och hens död läggs i kön; vem: den byn själv valt medan den var väckt
export function tillsatt(vl: Varlden, r: VarldRad, t: number, forsta = false, vem?: { namn: string; kon: 'm' | 'k'; fodd: number }): FastPerson {
  const kand = forsta ? ['hovding', 'grundare'].map(roll => r.syn?.personer.find(q => q.roll === roll && !borta(r, q))).find(q => q) : undefined; // (en död leder inte)
  const nyckel = Math.floor(hash3(vl.fro, r.nr, Math.floor(t / SEC), 0x4c454452) * 2 ** 31);
  const f = fastUr(nyckel, t, 'ledare', vem ?? (kand ? { namn: kand.namn, kon: kand.sex } : {}));
  r.fasta.push(f); r.ledare = r.fasta.length - 1;
  laggIKo(vl, f.dor!, 'ledare', { sak: r.nr, data: { nyckel } });
  return f;
}

// en väckt by har bytt ledare (vacktsomna.ts, steg 16.3.353): p blir radens ledare och hövding i huvudbyns förbindelse, som när
// en ledare dör, och världens krönika får raden vid tiden hen började leda (sedan). Den gamla är kvar som någon man känner om hen
// lever (gammalLever); annars försvinner hen ur raden
export function nyLedareUrBy(vl: Varlden, r: VarldRad, p: { name: string; sex: 'm' | 'k'; born: number }, t: number, sedan: number, gammalLever: (f: FastPerson) => boolean) {
  const l = radLedare(r), kvar = !!l && gammalLever(l);
  const ar = (q: { namn: string }, kon: 'm' | 'k') => q.namn === p.name && kon === p.sex;
  if (l && kvar) {
    l.roll = 'mott';
    for (const q of r.syn?.personer ?? []) if (q.namn === l.namn && q.sex === l.kon && q.roll === 'hovding') q.roll = 'mott';
  }
  r.fasta = r.fasta.filter(f => (f !== l || kvar) && !ar(f, f.kon)); // den nya läggs sist igen, med sin nyckel
  const f = tillsatt(vl, r, t, false, { namn: p.name, kon: p.sex, fodd: p.born });
  synLedare(r, f, kvar ? undefined : l);
  for (const q of r.syn?.personer ?? []) if (ar(q, q.sex)) q.roll = 'hovding'; // också den huvudbyn redan kände
  varldHandelse(vl, 'nyLedare', sedan, { by: r.nr });
}

// byn har somnat (vacktsomna.ts, steg 16.3.355) och ledaren lever fast dödsdagen kom medan byn var väckt (posten i kön gjorde då
// ingenting): en ny dödsdag räknas ur hens ålder nu, med samma risk som när hen tillsattes, och läggs i kön. Nyckeln, och därmed
// egenskaperna, är densamma. Är ledaren redan död (gästen som dog i huvudbyn, dodHemma i klaner.ts) kommer bytet i stället nu
export function nyDodsdag(vl: Varlden, r: VarldRad, t: number) {
  const l = radLedare(r);
  if (!l) return;
  const hens = (p: KoPost) => p.typ === 'ledare' && p.sak === r.nr && p.data?.nyckel === l.nyckel;
  if (l.dor! > t && vl.ko?.some(hens)) return;
  const dod = borta(r, l);
  vl.ko = vl.ko?.filter(p => !hens(p)); // (en post som passerat i byns tid men inte räknats än i världens)
  l.dor = dod ? t : Math.max(t + 1, Math.round(l.fodd + dodsAlder((t - l.fodd) / DAY, hash3(vl.fro, r.nr, Math.floor(t / SEC), 0x444f4453)) * DAY));
  laggIKo(vl, l.dor, 'ledare', { sak: r.nr, data: { nyckel: l.nyckel! } });
}

// ledaren dör vid sin tid: en ny tillsätts i en by som lever. I en väckt by (r.vaken, också medan den byggs, steg 16.3.434) avgör byn själv vem som lever och leder (steg 16.3.355)
KOHANDELSER.ledare = (_s: State, vl: Varlden, p) => {
  const r = radNr(vl, p.sak), l = r && radLedare(r);
  if (!r || r.vaken || !l || l.nyckel !== p.data?.nyckel) return;
  r.fasta.splice(r.ledare!, 1); delete r.ledare;
  if (!lever(vl, r) || !BYSORTER[r.sort].ledare) return;
  synLedare(r, tillsatt(vl, r, p.t), l);
  varldHandelse(vl, 'nyLedare', p.t, { by: r.nr });
};
// varje timme: en by som lever efter radens regler och ska ha en ledare men saknar en får en; en väckt by väljer själv
PERIODRADER.push({ namn: 'radens ledare', period: 'timme', fn: (_s, vl, n) => {
  for (const r of vl.rader ?? []) if (r.ledare === undefined && lever(vl, r) && !r.vaken && BYSORTER[r.sort].ledare) synLedare(r, tillsatt(vl, r, periodSlut(vl, 'timme', n), true));
} });
