// ---------- den som är framme utan mat (steg 16.3.558, Flera samhällen: Packningen och Farten i tal) ----------
// Den som är framme i en annan by och inte har mat för tiden där och vägen hem når de system som finns i byn: hen byter varor mot
// mat, ber om mat av nöd, och kan stanna tills det räcker (raden stanna i MATSLUT, resa.ts). Samma tre saker gäller åt alla håll:
// huvudbyns sällskap hos en by i världen, färderna mellan två byar (fardresa.ts) och gästerna i en by som lever, både andra byars folk
// hos oss och våra resenärer i en väckt by (gastmat.ts).
//
// Bytet: byn säljer det den kan avvara (RESA.matKvar) och tar betalt i varor efter sitt pris (grundvarde gånger radPaslag). Silver är en
// av varorna. I en by som lever byter gästen med byborna och byn som alla andra (bytaMed).
// Gåvan: den som saknar mat frågar så ofta som en bybo i nöd (DELA.fragaTakt), och svaret är samma vilja (viljaAv i behov.ts). I en by
// som lever svarar en bybo med sin relation, empati och sed. I en by som är en rad räknas viljan ur byns syn på resenärens hemby,
// ledarens empati, det trons läggning gör med seden och maten den har. Det som ges är en gåva mellan byarna, som i flyttMote.
import type { State } from './typer';
import { DELA, viljaAv } from './behov';
import { byHandelse, byLage, grundlage, relation } from './byrel';
import { delningAv } from './delning';
import { FOOD, arPengar } from './saker';
import { arHallbar } from './matlagning';
import { varldPlatsNr } from './landmarken';
import { radPaslag, radPrisAndras, radTar } from './priser';
import { matDygn, portionerPerDygn } from './rad';
import { BYSORTER, radNr, type VarldRad } from './radtal';
import { RESA, matPerResenar } from './resa';
import { clamp } from './slump';
import { grundvarde } from './varde';
import { ledEg } from './vacktfasta';
import type { Varlden } from './varlden';
import { antalUr } from './varldslag';

// ---------- en by som är en rad ----------
// byn på platsen, när någon bor där: den går att byta med och be om mat
export const matByn = (vl: Varlden | undefined, nr: number): VarldRad | undefined => {
  const by = vl && varldPlatsNr(vl, nr)?.by;
  return vl && by !== undefined ? matRad(vl, by) : undefined;
};
export const matRad = (vl: Varlden, by: number): VarldRad | undefined => {
  const r = radNr(vl, by);
  return r && BYSORTER[r.sort].folk && r.tal.folk > 0 ? r : undefined;
};
// maten byn har över när var och en behåller det den äter på ett dygn, som en bybo som ger (overOf i behov.ts)
export const radMatOver = (r: VarldRad) => Math.max(0, Math.floor(r.tal.mat - r.tal.folk * portionerPerDygn()));
// byn r:s vilja att ge en portion till någon från byn by som ber av nöd. Seden: raden har trons läggning från fridsam (0) till krigisk
// (100), och den fridsamma delar mer (Sammanhållning, −1 till 1); utan tro är seden i mitten
export function radVilja(s: State, vl: Varlden, r: VarldRad, by: number) {
  if (byLage(vl, r.nr, by) === 'krig') return 0;
  return viljaAv({ op: relation(vl, r.nr, by) ?? grundlage(vl, r.nr, by), emp: ledEg(r, s.now)?.empati ?? 10, overflod: matDygn(r), sed: r.tro ? 1 - r.tro.krig / 50 : 0, andel: delningAv(r.tal.rikedom), nod: true });
}
// det n som ber väntas få per dygn (de frågar på dagen, när folk är vakna) och det byn har över
export interface MatVantan { ger: number; over: number }
export const matFragor = () => DELA.fragaTakt * RESA.dagTim * 3600; // så många gånger per dygn frågar var och en
export const radVantan = (s: State, vl: Varlden, r: VarldRad, by: number, n: number): MatVantan => ({ ger: n * matFragor() * radVilja(s, vl, r, by), over: radMatOver(r) });
// den som också kan byta till sig byte portioner, takt per dygn, av de saknas som behövs: bytet går först och sedan gåvorna, i snitt per dygn
export function medByte(v: MatVantan, byte: number, takt: number, saknas: number): MatVantan {
  const b = Math.min(byte, saknas), g = v.ger > 0 ? Math.min(v.over, saknas - b) : 0;
  return b <= 0 || takt <= 0 ? v : { ger: (b + g) / (b / takt + (g > 0 ? g / v.ger : 0)), over: byte + (v.ger > 0 ? v.over : 0) };
}
// n som saknar mat ber i dt millisekunder: portionerna de får, i hela saker (u: slumptalet). Byn deras hör om gåvan
export function radGer(s: State, vl: Varlden, r: VarldRad, by: number, n: number, saknas: number, dt: number, u: () => number): number {
  const v = saknas > 0 && radMatOver(r) > 0 ? radVilja(s, vl, r, by) : 0;
  if (v <= 0) return 0;
  const m = Math.min(saknas, radMatOver(r), antalUr(n * DELA.fragaTakt * dt / 1000 * v, u()));
  if (m <= 0) return 0;
  radTar(r, resMatSlag(), -m);
  byHandelse(vl, 'gava', r.nr, by, m);
  return m;
}
// maten man köper och får till en resa: den billigaste som håller, som maten en by i världen packar till sina färder (fardPlan)
export const resMatSlag = () => FOOD.filter(f => grundvarde(f) > 0 && arHallbar(f)).reduce((a, b) => grundvarde(b) < grundvarde(a) ? b : a);
// en vara resenären kan betala med: hur många, vad en är värd för byn (per) och för resenären hemma (hem), och det som händer när byn tar n
export interface Betalvara { k: string; har: number; per: number; hem: number; ta: (n: number) => void }
// en sak ur en packning som betalning till byn r
export const packVara = (s: State, r: VarldRad, k: string, har: number, ta: (n: number) => void): Betalvara => ({
  k, har: Math.floor(har + 1e-9), per: grundvarde(k) * (arPengar(k) ? 1 : radPaslag(s, r, k)), hem: grundvarde(k),
  ta: n => { const per = grundvarde(k) * (arPengar(k) ? 1 : radPaslag(s, r, k)); ta(n); radTar(r, k, n); if (!arPengar(k)) radPrisAndras(s, r, k, n * per, -1); },
});
// bytet: högst saknas portioner, och aldrig mer än byn kan avvara av maten den hade när resenären kom (kopt: det hen redan bytt till sig).
// Pengarna går först, som i alla byten (betalVaror), sedan det som är mest värt för byn mot vad det är värt hemma. Man betalar med hela
// saker, och är den sista värd mer än maten får man mat för det också. Mer än en portion är värd på resan (RESA.behovVarde) betalar ingen
export function matByte(s: State, r: VarldRad, varor: readonly Betalvara[], saknas: number, kopt: number): { m: number; betal: [Betalvara, number][] } {
  const per = grundvarde(resMatSlag()) * radPaslag(s, r, resMatSlag()), kan = Math.max(0, Math.floor((r.tal.mat + kopt) * RESA.matKvar) - kopt);
  const l = varor.filter(v => v.har >= 1 && v.per > 0).sort((a, b) => +arPengar(b.k) - +arPengar(a.k) || b.per / b.hem - a.per / a.hem || (a.k < b.k ? -1 : 1));
  for (let mal = Math.min(saknas, kan); mal > 0;) {
    const betal: [Betalvara, number][] = [];
    let f = 0;
    for (const v of l) {
      const n = Math.min(v.har, Math.ceil((mal * per - f) / v.per - 1e-9));
      if (n > 0) { betal.push([v, n]); f += n * v.per; }
    }
    const m = Math.min(kan, Math.floor(f / per + 1e-9));
    if (m < mal) { mal = m; continue; } // varorna räcker inte till allt: så mycket mat de räcker till
    return betal.reduce((a, [v, n]) => a + n * v.hem, 0) <= m * RESA.behovVarde ? { m, betal } : { m: 0, betal: [] };
  }
  return { m: 0, betal: [] };
}
// bytet görs: byn får varorna och ger maten. Ger portionerna och det som betalades
export function bytaTillMat(s: State, r: VarldRad, varor: readonly Betalvara[], saknas: number, kopt: number) {
  const b = matByte(s, r, varor, saknas, kopt), k = resMatSlag(), varde = b.m * grundvarde(k) * radPaslag(s, r, k);
  if (b.m <= 0) return b;
  for (const [v, n] of b.betal) v.ta(n);
  radTar(r, k, -b.m);
  radPrisAndras(s, r, k, varde, 1);
  return b;
}

// så länge n personer behöver stanna för att maten ska räcka när byn ger v, och det de då fått: de äter medan de väntar. Räcker det inte
// hur länge de än väntar vägs tiden till nästa gång ledaren väger. Får de inget är det inget att vänta på
export function stannaTid(saknas: number, n: number, v: MatVantan): { dygn: number; mat: number } | undefined {
  const steg = RESA.matOmTim / 24, netto = v.ger - n * matPerResenar();
  if (v.ger <= 0 || v.over <= 0) return undefined;
  const dygn = steg * Math.max(1, Math.ceil(Math.min(netto > 0 ? saknas / netto : 0, v.over / v.ger) / steg - 1e-9));
  return { dygn, mat: vantadMat(v, dygn) };
}
export const vantadMat = (v: MatVantan | undefined, dygn: number) => v ? Math.floor(clamp(v.ger * dygn, 0, v.over) + 1e-9) : 0;
