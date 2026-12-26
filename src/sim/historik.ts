import { horText } from './ord';
import { living } from './folk';
import { avenUnderVattnet, alltIByn, foodOf } from './lager';
import { skogAndel } from './mark';
import { avgMood } from './humor';
import { DAY, Historik, RikRad, State, WEEK, fragMinne } from './typer';
import { TORST } from './torst';
import { kartminneSteg } from './kartminne';
import { formogenheter, rikedomDelar } from './varde';
import { SAK_LIST, isTool } from './saker';
import { tingOf } from './agande';
import { samhallen } from './bin';
import { tamdjurOf } from './tamdjur';
import { isSick } from './sjukdom';
import { arBeroende } from './syner';
import type { Fyllning, MallId } from './berattelser';

// ---------- byns historik ----------
// Några nyckeltal sparas en gång i timmen (en timme är ca 15 dagar i spelet). Efter en vecka (en tidsålder) slås
// timmarna ihop till ett värde per dygn (ett år i spelet), så att historiken räcker till byns början utan att växa
// mycket. Viktiga händelser sparas för alltid i krönikan. Historiken sparas i egna delar, en per vecka (serializeParts
// i steg.ts). Byn beror aldrig på den (scenariot historik): simuleringen läser bara krönikans längd, som väljer textens
// variant i kronikaBer (berattelser.ts); graferna (steg 5.4.1, ui/graf.ts) läser resten med historikSerie.
// hur: 'snitt' = medelvärdet över dygnet när timmarna slås ihop, 'sist' = det sista värdet (det som räknas upp)
//
// Ur den långa kodkartan (steg 16.1.47):
// Ett nytt nyckeltal: en rad i `HISTORIK_TAL`
export const HISTORIK_TAL: { id: string; namn: string; hur: 'snitt' | 'sist'; varde: (s: State) => number }[] = [
  { id: 'folk', namn: 'Invånare', hur: 'snitt', varde: s => living(s).length },
  { id: 'mat', namn: 'Mat i förrådet', hur: 'snitt', varde: s => avenUnderVattnet(() => foodOf(s)) },
  { id: 'tra', namn: 'Ved i förrådet', hur: 'snitt', varde: s => alltIByn(s, 'ved') },
  { id: 'eld', namn: 'Trä på elden', hur: 'snitt', varde: s => s.fire.fuel }, // steg 5.4.1: den första lägerelden
  { id: 'humor', namn: 'Humör', hur: 'snitt', varde: s => avgMood(s, 0) },
  { id: 'hunger', namn: 'Mycket hungriga', hur: 'snitt', varde: s => living(s).filter(p => p.hunger < 0.15).length },
  { id: 'torst', namn: 'Mycket törstiga', hur: 'snitt', varde: s => living(s).filter(p => p.torst < TORST.farligt).length }, // steg 2.4.1
  { id: 'skadade', namn: 'Skadade', hur: 'snitt', varde: s => living(s).filter(p => p.skador?.length).length }, // steg 2.5.1
  { id: 'skog', namn: 'Skog, andel av marken', hur: 'snitt', varde: s => skogAndel(s) },
  { id: 'fukt', namn: 'Fukt i marken', hur: 'snitt', varde: s => s.vader?.fukt ?? 0.5 }, // steg 2.11.1
  { id: 'sno', namn: 'Snö på marken', hur: 'snitt', varde: s => s.vader?.sno ?? 0 }, // steg 2.11.1
  { id: 'fodda', namn: 'Födda sedan byns början', hur: 'sist', varde: s => (s.stat?.fodda as number) ?? 0 },
  { id: 'doda', namn: 'Döda sedan byns början', hur: 'sist', varde: s => (s.stat?.doda as number) ?? 0 },
  { id: 'utbrott', namn: 'Utbrott sedan byns början', hur: 'sist', varde: s => (s.stat?.utbrott as number) ?? 0 }, // steg 3.2.2
  // matlagningen (steg 9.2.62): det som grillats och det som bränts sedan byns början, ur byns statistik
  { id: 'grillat', namn: 'Grillat sedan byns början', hur: 'sist', varde: s => Math.round((s.stat?.grillat as number) ?? 0) },
  { id: 'brant', namn: 'Bränt sedan byns början', hur: 'sist', varde: s => Math.round((s.stat?.brant as number) ?? 0) },
  { id: 'bisamhallen', namn: 'Bisamhällen', hur: 'sist', varde: s => samhallen(s).length }, // steg 10.10.17
  // fler grafer i Byns tal (steg 12.1.138): hur många det finns just då, och det som räknas sedan byns början i byns statistik
  { id: 'silver', namn: 'Silver i byn', hur: 'snitt', varde: s => alltIByn(s, 'silver') },
  { id: 'tamdjur', namn: 'Tamdjur', hur: 'snitt', varde: s => tamdjurOf(s).length },
  { id: 'sjuka', namn: 'Sjuka', hur: 'snitt', varde: s => living(s).filter(p => isSick(p, s.now)).length },
  { id: 'troende', namn: 'Troende', hur: 'snitt', varde: s => living(s).filter(p => p.tro !== undefined).length },
  { id: 'fangar', namn: 'Fångar', hur: 'snitt', varde: s => living(s).filter(p => p.fange).length },
  { id: 'skord', namn: 'Skördat sedan byns början', hur: 'sist', varde: s => Math.round((s.stat?.skord as number) ?? 0) },
  { id: 'strider', namn: 'Strider sedan byns början', hur: 'sist', varde: s => (s.stat?.strider as number) ?? 0 },
  { id: 'resor', namn: 'Resor sedan byns början', hur: 'sist', varde: s => (s.stat?.['resa hemma'] as number) ?? 0 },
  { id: 'bocker', namn: 'Böcker sedan byns början', hur: 'sist', varde: s => (s.stat?.bocker as number) ?? 0 },
  // järnet (steg 13.1.13): järnet som blåsts och kolet som kolats sedan byns början, ur byns statistik när en bränning töms
  { id: 'jarn', namn: 'Järn sedan byns början', hur: 'sist', varde: s => (s.stat?.brant_jarn as number) ?? 0 },
  { id: 'kol', namn: 'Kol sedan byns början', hur: 'sist', varde: s => (s.stat?.brant_kol as number) ?? 0 },
  // fyra tal till (steg 15.2.6): järnet byn fått fram (blåst och omsmitt) och torven som grävts sedan byns början, hur många
  // företag det finns just nu och det företagen sålt sedan byns början (grafen visar det per dygn), ur byns statistik när det händer
  { id: 'jarnGjort', namn: 'Järn gjort sedan byns början', hur: 'sist', varde: s => ((s.stat?.brant_jarn as number) ?? 0) + ((s.stat?.jarnOmsmitt as number) ?? 0) },
  { id: 'torv', namn: 'Torv grävd sedan byns början', hur: 'sist', varde: s => (s.stat?.torvGravd as number) ?? 0 },
  { id: 'foretag', namn: 'Företag', hur: 'snitt', varde: s => s.foretag?.length ?? 0 },
  { id: 'foretagSalt', namn: 'Sålt i företagen sedan byns början', hur: 'sist', varde: s => (s.stat?.foretagSalt as number) ?? 0 }, // foretagSalt räknas av forstaGang vid varje köp (kassa.ts)
  // hirden och ruset (steg 16.1.136): hur många som är med i hirden och hur många som är beroende just då
  { id: 'hird', namn: 'I hirden', hur: 'snitt', varde: s => living(s).filter(p => p.hird).length },
  { id: 'beroende', namn: 'Beroende', hur: 'snitt', varde: s => living(s).filter(p => arBeroende(p)).length },
];

const ny = (): Historik => ({ tal: HISTORIK_TAL.map(t => t.id), tim: [], dygn: [], kronika: [] });
const histOf = (s: State) => (s.hist ??= ny());

// en viktig händelse i krönikan: en kort rad som sparas för alltid
// slag: vad raden handlar om (mallens id i BERATTELSER, steg 3.9.3), så att den kan hittas utan att läsa texten
// Raden läggs i tidsordning: i ett steg räknar var och en sin egen tid (taskStep i steg.ts), så den som skrivs sist kan ha
// hänt lite tidigare. Då blir krönikan likadan när delarna läses in igen (joinHist sorterar på tiden)
// krönikans kategorier (steg 9.2.73): en rad per kategori med namnet, symbolen (ikoner.ts) och de slag av krönikerader som hör
// dit (mallens namn i berattelser.ts). Slagen utan k_ är raderna i äldre sparfiler, och de som får sin text ur en annan mall
// (hedersnamn, oknamn, slaktnamn, bynamn, gava och episk), vart och ett med sin vikt: hur viktigt det är i
// sammanfattningen efter en tid borta (ui/borta.ts), högst först (steg 16.3.333). Döda 10, födda 9, par 8, ledare 7, motgångar 6,
// strider 5, utvisningar och tron 4, flyttar 3, nya tekniker och hus och första gången 2, småsaker 1. Ett nytt slag är ett namn
// med en vikt i en rad här; en rad med ett slag som inte står här visas bara när ingen kategori är vald
export interface KronikaKat { id: string; namn: string; ikon: string; tecken: string; slag: Record<string, number>; ord?: string } // ord = det kategorin handlar om i en mening ("mest strider", steg 15.1.116)
export const KRONIKA_KAT: KronikaKat[] = [
  { id: 'liv', ord: 'födslar, dödsfall och bröllop', namn: 'Liv', ikon: 'kk_liv', tecken: '❤️', slag: { k_fodd: 9, k_dog: 10, k_dogSpad: 10, k_dodfodd: 10, k_gift: 8, k_atergrundad: 10, k_djur: 1, arv: 1, flytt: 3, k_flytt: 3, k_rovlager: 3, utflytt: 3, forlat: 1, k_arv: 1, k_arvsskatt: 1, k_giftUt: 1, k_giftIn: 1, k_undergang: 1, k_framling: 3, k_fangeBybo: 3, k_forlat: 1, k_svalt: 10 } }, // utflytt: de som flyttade till en by i världen (steg 11.3.5)
  { id: 'styre', ord: 'sådant som rörde styret', namn: 'Styre', ikon: 'kk_styre', tecken: '👑', slag: { ledare: 7, k_ledare: 7, k_forstaLedare: 7, k_utvisad: 4, k_ratt: 1, bynamn: 1, k_avvikare: 1, k_tronkris: 7, k_titel: 7, k_ledareDog: 7, k_ledareFlyttade: 7, k_ledareAvsatt: 7, k_ledareStortad: 7, k_ledareUtdriven: 7, k_dodsdom: 7, k_pabudAndrat: 7, k_pabudHavt: 7, k_ambete: 7, k_fulspel: 7, k_nyLag: 7, k_lagtal: 7, k_lagstraff: 7, k_fred: 7, k_amnesti: 7, k_gastabud: 7, k_budget: 7, k_edsbrott: 7, k_friad: 1 } },
  { id: 'strid', ord: 'strider', namn: 'Strid', ikon: 'kk_strid', tecken: '⚔️', slag: { strid: 5, rovare: 5, k_rovare: 5, k_vargAnfall: 5, k_vargSprang: 5, k_vargjakt: 5, k_forstaVarg: 5, k_bjornAnfall: 5, k_bjornSprang: 5, k_bjornjakt: 5, k_bjornjaktMiss: 5, k_forstaBjorn: 5, k_skadad: 5, k_rovarstrid: 5, k_rovargang: 5, k_heligtRov: 5, k_heligtKross: 5, k_husTant: 5, k_banerTaget: 5, k_banerTillbaka: 5, k_banerByte: 5, k_trofeForlorad: 5, k_fangeSlappt: 5, k_fangeLosen: 5, k_fangeDodad: 5, anfall: 5 } },
  { id: 'tro', ord: 'sådant som rörde tron', namn: 'Tro', ikon: 'kk_tro', tecken: '☀️', slag: { tro: 4, k_tro: 4, k_troNamn: 4, k_troUtifran: 4, k_gud: 4, k_forfader: 4, k_heligPlats: 4, k_vanhelgad: 4, k_prast: 4, k_profet: 4, k_helgon: 4, k_manniskooffer: 4, k_heligtTing: 4, k_heligtTingBorta: 4, k_budNytt: 4, k_budBort: 4, k_budBytt: 4, k_troshusPlan: 4, k_troshusAndrat: 4, k_fest: 4, k_myroffer: 4 } },
  { id: 'bygge', ord: 'byggen och uppfinningar', namn: 'Bygge och uppfinningar', ikon: 'kk_bygge', tecken: '🏠', slag: { bygge: 1, k_husKlar: 2, k_uppfann: 2, k_forstaEld: 2, k_forstaJarn: 1, k_forstaSmedja: 1, k_forstaJarnyxa: 1, k_blasningMiss: 1, episk: 2, forlust: 2, mat: 1, k_torg: 1, k_rivet: 1, k_nyFunktion: 1, k_eldflytt: 1, k_forstaForetag: 1, k_konstDog: 2, k_ortGlomd: 2, k_tradition: 1 } }, // k_tradition: byns egen rätt (special.ts, steg 10.7.29)
  { id: 'motgang', ord: 'motgångar', namn: 'Motgångar', ikon: 'kk_motgang', tecken: '⚡', slag: { motgang: 6, sjukdom: 6, k_brand: 6, k_tornado: 6, k_flod: 6, k_epidemi: 6, k_motgangBorjar: 6, k_motgangSlut: 6, k_epidemiBorjar: 6 } },
  { id: 'grannar', ord: 'handel och grannar', namn: 'Handel och grannar', ikon: 'kk_grannar', tecken: '🤝', slag: { handel: 2, k_handel: 1, k_resa: 1, byte: 1, gava: 1, utbrytning: 3, nyhet: 1, sandebud: 1, uppdrag: 1, grannar: 1, k_forstaHandlare: 2, k_foretagSalt: 1, k_foretagStangt: 1, k_husSkuld: 1, k_nyhet: 1, k_sandebudUt: 1, k_sandebudIn: 1, k_uppdrag: 1, k_turne: 1, k_nyBy: 1 } },
  { id: 'skrift', ord: 'skrifter', namn: 'Skrifter', ikon: 'kk_skrift', tecken: '📜', slag: { runsten: 1, skrift: 1, k_runsten: 1, k_konstIBok: 1, k_bokBorjad: 1, k_skriftBorta: 1 } }, // stenarna, bladen och böckerna (steg 10.6.8)
  { id: 'fritid', ord: 'lek och fritid', namn: 'Fritid', ikon: 'kk_fritid', tecken: '🎲', slag: { fritid: 1, hedersnamn: 1, oknamn: 1, slaktnamn: 1, k_skadadLek: 1, k_tavling: 1, k_bastISport: 1, k_masterverk: 1 } },
];
const SLAG_AV = new Map(KRONIKA_KAT.flatMap(k => Object.entries(k.slag).map(([sl, vikt]) => [sl, { kat: k.id, vikt }] as const)));
// kategorin för ett slag av krönikerad (undefined = ingen, t.ex. en rad i en gammal sparfil utan slag)
export const kronikaKat = (slag?: string) => slag === undefined ? undefined : SLAG_AV.get(slag)?.kat;
// slagets vikt i sammanfattningen; en rad utan slag (en gammal sparfil) är en småsak
export const kronikaVikt = (slag?: string) => (slag !== undefined && SLAG_AV.get(slag)?.vikt) || 1;
// vikt: hur viktig raden är i sammanfattningen (ui/borta.ts), när det inte följer av slaget (ett byte efter värdet, B.41)
export const kronika = (s: State, text: string, slag?: string, vikt?: number) => kronikaVid(s, s.now, text, slag, vikt);
// en händelse som en liten berättelse ur en mall k_* i BERATTELSER (steg 3.9.3). Mallarna och det som skriver dem bor i
// berattelser.ts (skrivKronika), och steg.ts sätter KRONIKA_MALL när allt är laddat: berättelserna läser nästan alla system, så
// systemen importerar inte dem
export const KRONIKA_MALL: { skriv?: (s: State, mall: MallId, nyckel: number, f: Fyllning, vikt?: number, slag?: string) => string } = {};
export const kronikaBer = (s: State, mall: MallId, nyckel: number, f: Fyllning, vikt?: number, slag?: string) => KRONIKA_MALL.skriv!(s, mall, nyckel, f, vikt, slag); // slag: ett eget i stället för mallens (skrivKronika)
// en rad vid en annan tid än nu (den väckta byns krönika bakåt, steg 11.13.17)
// början på en rad utan namnen (ord med stor bokstav): 'Sige prövade och misslyckades' och 'Gunve prövade och …' är samma början
export const tre = (x: string) => x.split(/\s+/).filter(o => !/^[A-ZÅÄÖ]/.test(o)).slice(0, 3).join(' ').toLowerCase().replace(/[^a-zåäö ]/g, '');
// krönikans minne (steg 15.1.120): början på de KRON_MINNE senaste raderna, vilken mall de än kom ur. Det ligger utanför
// historiken, så att byn blir likadan utan den
export const KRON_MINNE = 6;
export function kronikaVid(s: State, tid: number, text: string, slag?: string, vikt?: number) {
  horText('kronika', text);
  const m = ((s.textminne ??= {})['*'] ??= []); m.push(tre(text)); if (m.length > KRON_MINNE) m.splice(0, m.length - KRON_MINNE);
  const k = histOf(s).kronika, t = Math.round(tid);
  let i = k.length;
  while (i > 0 && k[i - 1][0] > t) i--;
  k.splice(i, 0, slag ? vikt !== undefined ? [t, text, slag, vikt] : [t, text, slag] : [t, text]);
}
// den senaste raden av något av slagen (händelsen en lag kom ur, lagar.ts)
export const senasteRad = (s: State, slag: readonly string[]) => s.hist?.kronika.filter(r => r[2] !== undefined && slag.includes(r[2])).pop();

// varje timme: en rad med nyckeltalen, och timmar äldre än en vecka slås ihop till ett värde per dygn
export function historikSteg(s: State) {
  const h = histOf(s);
  if (h.tal.join() !== HISTORIK_TAL.map(t => t.id).join()) omordna(h); // registret har ändrats sedan byn sparades
  h.tim.push([s.now, ...HISTORIK_TAL.map(t => Math.round(t.varde(s) * 1000) / 1000)]);
  kartminneSteg(s); // en bild av kartan per dygn (steg 5.4.5.2)
  rikSteg(s); // byns rikedom, var och ens förmögenhet och antalet av varje sak per dygn (steg 6.9.13)
  const grans = Math.floor((s.now - WEEK) / DAY) * DAY; // hela dygn som är äldre än en vecka
  while (h.tim.length && h.tim[0][0] < grans) {
    const d = Math.floor(h.tim[0][0] / DAY), rader: number[][] = [];
    while (h.tim.length && Math.floor(h.tim[0][0] / DAY) === d) rader.push(h.tim.shift()!);
    h.dygn.push([d * DAY, ...HISTORIK_TAL.map((t, i) => slaIhop(t.hur, rader.map(r => r[i + 1])))]);
  }
}
// byns rikedom per dygn (steg 6.9.13): en rad när ett nytt dygn börjat (och den första när byn grundats), med rikedomen i
// delar (förrådet, redskapen och husen, som i sidhuvudet), varje levande persons förmögenhet och hur många av varje sak byn
// har (redskap räknas styck, annat i mängd). Hela tal och bara det som inte är noll, så att raden blir kort
export function rikSteg(s: State) {
  const h = s.hist; if (!h) return;
  const r = (h.rik ??= []), dygn = Math.floor(s.now / DAY);
  if (r.length && Math.floor(r[r.length - 1][0] / DAY) === dygn) return;
  r.push(rikRad(s));
}
export function rikRad(s: State): RikRad {
  const d = rikedomDelar(s), egen = formogenheter(s).egen, folk: Record<string, number> = {}, saker: Record<string, number> = {};
  for (const p of living(s)) folk[p.id] = Math.round(egen.get(p.id) ?? 0);
  const styck: Record<string, number> = {};
  for (const t of tingOf(s)) styck[t.k] = (styck[t.k] ?? 0) + 1;
  for (const k of SAK_LIST) { const n = Math.round(isTool(k) ? styck[k] ?? 0 : alltIByn(s, k)); if (n) saker[k] = n; }
  return [Math.round(s.now), Math.round(d.forrad), Math.round(d.redskap), Math.round(d.hus), folk, saker];
}
// raden just nu, räknad en gång per stund och by (grafens serier läser den var för sig)
const nuRad = fragMinne<{ t: number; r: RikRad }>(); // per by (regel 4)
const rikNu = (s: State) => { let c = nuRad.get(s); if (c?.t !== s.now) nuRad.set(s, c = { t: s.now, r: rikRad(s) }); return c.r; };
// en serie ur rikedomens rader åt grafen (ui/graf.ts): [tid, värde], en punkt per dygn och sist värdet just nu
export function rikSerie(s: State, varde: (r: RikRad) => number | undefined): [number, number][] {
  const ut: [number, number][] = [];
  for (const r of s.hist?.rik ?? []) { const v = varde(r); if (v !== undefined) ut.push([r[0], v]); }
  const nu = varde(rikNu(s));
  if (nu !== undefined) { if (ut.length && ut[ut.length - 1][0] >= s.now) ut.pop(); ut.push([s.now, nu]); }
  return ut;
}

// ett dygns timmar till ett värde: bara de timmar som har ett värde räknas (steg 5.5.7). Ett tal som inte fanns då är NaN i
// minnet och null i en inläst sparfil; utan värde någon timme blir dygnet också utan värde
function slaIhop(hur: 'snitt' | 'sist', v: (number | null)[]) {
  const med = v.filter((x): x is number => Number.isFinite(x));
  if (!med.length) return NaN;
  return hur === 'sist' ? med[med.length - 1] : Math.round(med.reduce((a, x) => a + x, 0) / med.length * 1000) / 1000;
}
// ett nytt nyckeltal får inget värde bakåt (NaN sparas som null), ett borttaget försvinner
function omordna(h: Historik) {
  const ids = HISTORIK_TAL.map(t => t.id), flytta = (r: number[]) => [r[0], ...ids.map(id => { const i = h.tal.indexOf(id); return i < 0 ? NaN : r[i + 1]; })];
  h.tim = h.tim.map(flytta); h.dygn = h.dygn.map(flytta); h.tal = ids;
}

// en serie för graferna (steg 5.4.1): [tid, värde] från byns början till nu, ett värde per dygn för det som är äldre än en
// vecka (mitt på dygnet; dygnen slås ihop efter dygnsgränsen i UTC) och sedan ett per timme. Ett tal som inte fanns då hoppas över
export function historikSerie(s: State, id: string): [number, number][] {
  const h = s.hist;
  if (!h) return [];
  const i = h.tal.indexOf(id) + 1, ut: [number, number][] = [];
  if (i < 1) return ut;
  for (const r of h.dygn) if (Number.isFinite(r[i])) ut.push([r[0] + DAY / 2, r[i]]);
  for (const r of h.tim) if (Number.isFinite(r[i])) ut.push([r[0], r[i]]);
  // serien slutar med talets värde nu, som rikSerie (steg 16.1.36): Invånare visar 26 strax efter en födsel, inte timmens 25
  const nu = HISTORIK_TAL.find(t => t.id === id)!.varde(s);
  if (Number.isFinite(nu)) { if (ut.length && ut[ut.length - 1][0] >= s.now) ut.pop(); ut.push([s.now, Math.round(nu * 1000) / 1000]); }
  return ut;
}

// ett tal som räknas upp, per år i spelet (steg 13.1.13): för varje punkt i serien hur mycket det ökat det senaste året
// (dygnet i verkligheten), alltså värdet då minus värdet ett år tidigare (0 före byns början)
export function historikPerAr(s: State, id: string): [number, number][] {
  const p = historikSerie(s, id), ut: [number, number][] = [];
  let j = -1;
  for (const [t, v] of p) {
    while (j + 1 < p.length && p[j + 1][0] <= t - DAY) j++;
    ut.push([t, Math.max(0, v - (j < 0 ? 0 : p[j][1]))]);
  }
  return ut;
}

// sparningen: historiken delas i en del per vecka sedan byns början, så att varje del ryms i ett dokument
// (högst 256 KB) och de gamla delarna inte ändras
export function histParts(s: State, h: Historik): Record<string, Historik> {
  const ut: Record<string, Historik> = {}, del = (t: number) => (ut['historik-' + Math.max(0, Math.floor((t - s.founded) / WEEK))] ??= { tal: h.tal, tim: [], dygn: [], kronika: [] });
  for (const r of h.dygn) del(r[0]).dygn.push(r);
  for (const r of h.tim) del(r[0]).tim.push(r);
  for (const k of h.kronika) del(k[0]).kronika.push(k);
  for (const k of h.kartor ?? []) (del(k[0]).kartor ??= []).push(k);
  for (const k of h.rik ?? []) (del(k[0]).rik ??= []).push(k);
  return ut;
}
export function joinHist(delar: Historik[]): Historik {
  const h: Historik = { tal: delar[0].tal, tim: [], dygn: [], kronika: [] };
  for (const d of delar) { h.tim.push(...d.tim); h.dygn.push(...d.dygn); h.kronika.push(...d.kronika); if (d.kartor) (h.kartor ??= []).push(...d.kartor); if (d.rik) (h.rik ??= []).push(...d.rik); }
  h.kartor?.sort((a, b) => a[0] - b[0]); h.rik?.sort((a, b) => a[0] - b[0]);
  h.tim.sort((a, b) => a[0] - b[0]); h.dygn.sort((a, b) => a[0] - b[0]); h.kronika.sort((a, b) => a[0] - b[0]);
  return h;
}
