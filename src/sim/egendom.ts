import { State, Person } from './typer';
import { REL, alive, byId, getRel, isKin, sammaFamilj, utanForalder } from './folk';

// ---------- ägande av det man samlar och gör ----------
// Det någon samlar, fiskar, jagar, hugger och tillverkar är hens, också när det ligger i byns förråd. Det som redan var
// byns förblir byns. Vems något är står på stacken (lager.ts): stack.ag är hur mycket av stacken varje person äger, och
// resten av stacken är byns. Hur mycket var och en äger i förrådet räknas fram ur stackarna. Redskapen har sina ägare på
// tingen (agande.ts).
// När något tas ur förrådet räknas det av från ägarna. Till sig själv (äta, tillverka) tar man sitt eget först, sedan
// familjens (arFamilj) och byns (steg 15.1.228). Maten tar man av sitt eget, familjens och byns; det man äter av
// familjens är en gåva (takeFood i lager.ts), och andras mat får man som gåva eller stjäl (behov.ts). Till byns eld och hus
// tas byns först, sedan sitt eget, familjens och andras.
// Det som försvinner av sig självt (ruttnar, multnar, slits) minskar allas delar lika mycket, eftersom det försvinner ur
// stacken. Det som kommer till utan att någon skaffat det är byns. När någon dör eller flyttar blir delen byns.
// Det som bärs har ägarna med sig (task.ag), också när bördan läggs ner på marken.
// Utom för maten ändrar ägandet ännu inget i vad folk gör; det visar bara vems det är.
//
// Ur den långa kodkartan (steg 16.1.47):
// Regeln för vems det i förrådet är (allt utom redskapen). Delarna står på stackarna (`stack.ag`, lager.ts); det som
// inte är någons är byns. Det som fanns från början och det som kommer till av sig självt är byns. Mat får man bara ta
// av sitt eget och byns (`mayTake`); andras mat fås som gåva (`ownMove`) eller stjäls (`takeFood` med `fran`), se
// behov.ts. `storeLoad`/`dropLoad` tar `owner`, och det som bärs har sina ägare med sig i `task.ag`. Den som slutar med
// det hen gör (blir vakt, dör, flyttar, når inte målet, kallas till elden) går genom `avbryt` (lager.ts), som lägger ner
// bördan där hen står innan uppgiften nollas; den som dör eller flyttar gör det innan hen räknas som borta. Visas som
// symboler med antal under Utrustning i personfliken
export const BYN = 0;
// en tro äger som en person (steg 10.3.17): kyrkans id är under noll. Ingen tar av kyrkans del utom kyrkan själv (fran)
export const kyrkaId = (tro: number) => -1 - tro;
// budgetens delar (budget.ts) äger på samma sätt, med id från BUDGET_BAS och neråt, långt under kyrkornas
export const BUDGET_BAS = -1000000;
export const arKyrka = (id: number) => id < BYN && id > BUDGET_BAS;
export type Del = Record<string, number>; // ägare (id) → mängd. I en stack står byn aldrig med (det som inte är någons är byns);
// i det som tas ur förrådet (takeOwn, takeOrder, takeMaterial) står byns del under BYN
export function sumOf(d?: Del) { let n = 0; if (d) for (const o in d) n += d[o]; return n; }
export function addDel(a: Del, b: Del | undefined, f = 1) { if (b) for (const o in b) a[o] = (a[o] ?? 0) + b[o] * f; return a; }
// lånar ägaren ut ett redskap till p? (agande.ts; här så att agande inte beror på behov.ts)
export function lends(s: State, owner: number, p: Person) {
  if (owner === BYN || owner === p.id) return true;
  const o = byId(s, owner);
  if (!o || !alive(o)) return true;
  return o.partner === p.id || isKin(o, p) || getRel(s, o, p).op > REL.osams;
}

// är p i den ålder och ställning då ett barn försörjs (forsorjs i behov.ts, som sätter kroken)?
export const forsorjKrok: { f: (s: State, p: Person) => boolean } = { f: () => false };
// får p ta av q:s saker till sig själv utan att fråga, som familjens (Behovsstegen, steg 16.3.648)? De är samma familj (sammaFamilj i
// folk.ts), eller så är p ett barn som ännu försörjs men saknar levande förälder, och q ett syskon. Annan släkt frågar man. Ordningen
// man tar i (takeOrder), hur mycket (familjensDel i lager.ts) och vad som är stöld (stole i behov.ts) frågar alla här
export const arFamilj = (s: State, q: Person, p: Person) => sammaFamilj(s, q, p) || isKin(q, p) && forsorjKrok.f(s, p) && utanForalder(s, p);

// det p äter av en annans i familjen är en gåva från den (steg 15.1.228, takeFood i lager.ts; satt i behov.ts)
export const gavaKrok: { f: (s: State, g: Person, p: Person, k: string, n: number) => void } = { f: () => {} };
// n av ett slag ska tas av p ur andelarna shares (byns del under BYN). common = till byns eld eller hus.
// fran = det tas av den personens (stöld). Ger hur mycket som tas av varje ägare, i den ordning man tar
export function takeOrder(s: State, p: Person | undefined, shares: Del, n: number, common = false, fran?: number): [number, number][] {
  const rank = (o: number) => {
    if (o === fran) return -1;
    const q = o === BYN ? undefined : byId(s, o);
    const kin = !!p && !!q && alive(q) && arFamilj(s, q, p);
    // till byns eld och hus: byns, eget, familjens, andras; till sig själv: eget, familjens, byns, andras (Eget i förrådet, steg 15.1.228)
    return common ? (o === BYN ? 0 : p && o === p.id ? 1 : kin ? 2 : 3) : (p && o === p.id ? 0 : kin ? 1 : o === BYN ? 2 : 3);
  };
  const out: [number, number][] = [];
  for (const o of Object.keys(shares).map(Number).sort((a, b) => rank(a) - rank(b) || a - b)) {
    if (n <= 1e-12) break;
    if (o < BYN ? o !== fran : fran !== undefined && fran < BYN) continue; // kyrkans del tar bara kyrkan, och kyrkan bara sin
    const v = Math.min(n, shares[o]);
    if (v > 1e-12) { out.push([o, v]); n -= v; }
  }
  return out;
}
