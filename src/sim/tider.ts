import { MALNING } from './malnlatt';
import { PRYDNAD } from './prydnad';
import { SAKER } from './saker';
import { STATIONER, TILLBEHOR } from './stationer';
import { DORRAR, KLINA, MATERIAL } from './byggnad';
import { ODLING } from './odling';
import type { Act } from './typer';
import { ACTS } from './handlingar';
import { GORS } from './redskap';
import { TORST } from './torst';
import { BOSKAP, SLAKTDJUR } from './boskap';
import { HAGE } from './hage';
import { REST } from './rester';
import { STYCK } from './styckning';
import { VINTER } from './slatter';
import { harFardighet, kunnaFart } from './kunna';
import { tingOf } from './agande';
import { stationById } from './stationer';
import type { Person, State, Task } from './typer';

// ---------- arbetstiderna (steg 2.12.8) ----------
// Riktlinjen för hur lång tid ett arbete får ta (Arbetstider (riktlinje) i fliken Människan). Spelet följer klockan, så det är
// riktiga minuter (en minut är ungefär sex timmar i spelet). Varje tid i registren har sitt slag: sakerna på raden
// (skaffa.slag i saker.ts), stationerna, möblerna, tillbehören och dörrarna är stationer, väggar och golv har slaget i k
// (MATERIAL i byggnad.ts) och fältets steg är fältrutor. Scenariot tider larmar när en tid ligger utanför sitt slag. Slaget
// gäller en vanlig vuxens tid: receptets tid med redskap och station. Den som är långsammare eller fortare än en vanlig vuxen
// tar längre eller kortare tid, och det kommer från personen, inte från arbetet (vakten nedan, steg 16.3.309). Turen när man
// samlar är en stund och har ingen fast tid.
export const TIDSLAG = {
  liten: { namn: 'Liten sak (rep, spjut, kniv)', min: 2, max: 4 },
  stor: { namn: 'Stor sak (yxa, kläder, säck)', min: 2, max: 5 },
  station: { namn: 'Station eller möbel', min: 10, max: 20 },
  vagg: { namn: 'Vägg (per ruta)', min: 20, max: 20 },
  golv: { namn: 'Golv (per ruta)', min: 5, max: 10 },
  falt: { namn: 'Fältruta', min: 1, max: 8 }, // 1: att så en ruta tar en minut (steg 3.10.23.4; 2 före)
  fylla: { namn: 'Fylla ett kärl vid vattnet', min: 5 / 60, max: 5 / 60 }, // fem sekunder (steg 12.1.37); hålet i isen räknas för sig
};
export type TidSlag = keyof typeof TIDSLAG;

// alla tider i registren: namnet, slaget och minuterna
export function allaTider(): { namn: string; slag: TidSlag | undefined; min: number }[] {
  const ut: { namn: string; slag: TidSlag | undefined; min: number }[] = [];
  for (const d of Object.values(SAKER)) if (d?.skaffa?.min !== undefined) ut.push({ namn: d.namn, slag: d.skaffa.slag, min: d.skaffa.min });
  for (const d of [...Object.values(STATIONER), ...Object.values(TILLBEHOR), ...Object.values(DORRAR)]) ut.push({ namn: d.namn, slag: 'station', min: d.min });
  for (const m of Object.values(MATERIAL)) if (m.k === 'vagg' || m.k === 'golv') ut.push({ namn: m.namn, slag: m.k, min: m.tim * 60 });
  ut.push({ namn: 'Fylla ett kärl vid vattnet', slag: 'fylla', min: TORST.fyllSek / 60 }); // steg 12.1.37
  ut.push({ namn: 'Klina en väggruta', slag: 'stor', min: KLINA.min }); // steg 16.3.11
  ut.push({ namn: 'Sätta upp en prydnad på huset', slag: 'liten', min: PRYDNAD.min }); // steg 16.3.20
  ut.push({ namn: 'Måla en väggruta', slag: 'liten', min: MALNING.min }); // steg 16.3.18
  ut.push({ namn: 'Lägga en stenfot', slag: 'stor', min: MATERIAL.stenfot.fot!.min }); // steg 16.3.16: fem minuter är en stor sak i riktlinjen
  // djuren och resterna (steg 12.1.75): att mjölka, stycka en del, tömma latrinen och slå en ruta är små saker, att klippa,
  // avliva och valla stora
  for (const [namn, slag, min] of [['Mjölka en get', 'liten', BOSKAP.mjolkMin], ['Stycka en del', 'liten', STYCK.minPerDel], ['Tömma latrinen', 'liten', REST.tomMin], ['Slå en ruta äng', 'liten', VINTER.slaMin],
    ['Klippa ett får', 'stor', BOSKAP.klippMin], ['Avliva ett djur', 'stor', SLAKTDJUR.min], ['Valla ett djur', 'stor', HAGE.vallaMin]] as const) ut.push({ namn, slag, min });
  for (const [k, n] of [['röja', ODLING.rojaMin], ['gräva', ODLING.beredaMin], ['så', ODLING.saMin], ['skörda', ODLING.skordaMin], ['vattna', ODLING.vattnaMin], ['gödsla', ODLING.godslaMin]] as const) ut.push({ namn: `Fältruta: ${k}`, slag: 'falt', min: n });
  return ut;
}
// tiderna som ligger utanför sitt slag, eller saknar slag
export const tiderUtanfor = () => allaTider().filter(t => !t.slag || t.min < TIDSLAG[t.slag].min - 1e-9 || t.min > TIDSLAG[t.slag].max + 1e-9);

// ---------- tidsslaget för varje handling (steg 9.2.63) ----------
// Varje handling har ett slag som typkontrollen kräver: ett arbete i TIDSLAG, som inte får ta längre än slagets längsta tid,
// eller en stund (det som inte är ett arbete med en tid: samlandet och de andra passen, vilan, samtalet, bygget per pass).
// Vakten i npm test och npm run balans (forLangtArbete, kor.ts) larmar när ett arbete tar längre tid än sitt slag, också de
// arbeten vars tid inte står i registren. Den mäter en vanlig vuxens tid, utan marginal (steg 16.3.309): personens takt (personTakt)
// räknas bort, så att den som är långsam inte larmar, och ett recept som är för långt för sitt slag rättas i receptet.
// Slaget räknas för varje handling i ACTS: ett hantverk efter sakerna det gör (skaffa.slag i saker.ts, den längsta), en station, ett tillbehör och en dörr är en station, och resten en stund. En ny
// handling får alltså alltid ett slag (en ny sak kräver redan sitt slag, steg 2.12.8)
// att slakta, rensa, grilla och torka görs i omgångar (en hel fångst i ett pass, SLAKT i redskap.ts), så passet är en stund;
// tiden per bit står i recepten (liten eller stor sak) och prövas av scenariot tider
const STATION_AKT = new Set(['station', 'tillbehor', 'dorr', 'forsok']), FYLLA = new Set(['vatten']); // att hämta vatten är att fylla ett kärl (steg 12.1.37); ett försök med en teknik tar lika lång tid som arbetet vid en station (steg 15.1.6)
let tidAkt: Record<Act, TidSlag | 'stund'> | undefined; // räknas när den behövs (saker.ts läser den här filen när den laddas)
export function tidSlagAv(a: Act): TidSlag | 'stund' {
  tidAkt ??= Object.fromEntries((Object.keys(ACTS) as Act[]).map(x => {
    if (STATION_AKT.has(x)) return [x, 'station'];
    if (FYLLA.has(x)) return [x, 'fylla'];
    const ks = GORS[x];
    if (ks?.length) { const sl = ks.map(k => SAKER[k]?.skaffa?.slag).filter((y): y is TidSlag => !!y); return [x, sl.sort((y, z) => TIDSLAG[z].max - TIDSLAG[y].max)[0] ?? 'stund']; }
    return [x, 'stund'];
  })) as Record<Act, TidSlag | 'stund'>;
  return tidAkt[a] ?? 'stund';
}
// tar arbetet t, som börjar nu, längre tid än sitt slag? Svarar med vad som är fel, annars undefined. extra = minuter som
// inte hör till arbetet (hålet i isen innan kärlet fylls, halMin i is.ts). takt = personens takt i arbetet (personTakt): tiden
// gånger takten är en vanlig vuxens tid
export function forLangtArbete(t: { act: Act; until: number; vattnar?: Task['vattnar'] }, nu: number, extra = 0, takt = 1): string | undefined {
  if (t.vattnar) return undefined; // vattningen av fältet är ett pass, som det andra arbetet på fältet: tiden per ruta prövas i allaTider (steg 16.3.199)
  const slag = tidSlagAv(t.act);
  if (!slag || slag === 'stund') return undefined;
  const min = ((t.until - nu) / 60000 - extra) * takt, max = TIDSLAG[slag].max;
  return min > max + 1e-6 ? `${t.act} tar ${+min.toFixed(2)} minuter för en vanlig vuxen, slaget ${TIDSLAG[slag].namn.toLowerCase()} högst ${max}` : undefined;
}
// personens takt i arbetet t (steg 16.3.309): skickligheten, som tiden delas med där den sätts för varje handling med en färdighet
// (kunnaFart och harFardighet i kunna.ts; 1 för en vanlig vuxen). Saken som görs är som när tiden sattes: det påbörjade (GORS),
// stationen (STATION_AKT) eller redskapet
export function personTakt(s: State, p: Person, t: Task) {
  if (!harFardighet(t.act)) return 1;
  const k = (GORS[t.act] ? tingOf(s).find(x => x.id === t.ref && x.halv)?.halv?.gor : undefined) ?? (STATION_AKT.has(t.act) ? stationById(s, t.ref)?.k : undefined) ?? t.tool;
  return kunnaFart(s, p, t.act, k);
}
