// ---------- stationernas egna eldar (steg 10.2.85–10.2.86) ----------
// Örtköket, bakugnen och rökeriet har var sin eld, som lagerelden: den som ska arbeta där lägger på ved och tänder den, den
// brinner så länge veden räcker och glöder sedan en stund, och ved som läggs på medan den glöder brinner utan att tändas.
// Arbetet där går bara när den brinner: den som kokar i örtköket eldar först, degen gräddas och köttet röks bara medan elden
// brinner. Veden går åt i elden och inte i recepten. Varje station med eld är en rad i registret ELDSTATIONER, och elden
// ligger på stationen (Station.eld). Örtkökets eld värmer lite den som står nära (heatAt i eld.ts).
import { balans } from './balans';
import { getable, takeMaterial } from './behov';
import { count, forstaGang, log } from './folk';
import { HEARTHS, HOUR, Person, SEC, State, Task } from './typer';
import { satSats } from './stationfalt';
import { STATION, Station, isKlar, satsEld, skaBort, stationDef, stationerOf, vidStation } from './stationer';

export const STATIONSELD = balans('stationseld', {
  glodTim: 2, // så många timmar glöder elden när veden brunnit upp; ved som läggs på då brinner utan att tändas
  tandMin: 2, // så många minuter tar det att tända en kall eld, före arbetet
  brinner: 1.5, // en stationseld som redan brinner gör arbetet vid den så här mycket mer värt (eldLockar, steg 16.3.132)
});
// burn = ved i timmen, max = så många ved som ryms, varme/radie = hur mycket och hur långt den värmer (0 = inte alls),
// tim = så många timmar elden behöver brinna för arbetet act (utöver arbetet självt), kravs = arbetet går inte utan elden
// med = elden finns bara när stationen har det tillbehöret (brännpannan på bryggkaret), acts = bara de arbetena behöver elden
export interface EldStation { burn: number; max: number; varme: number; radie: number; tim?: (s: State, t: Station) => number; kravs: boolean; med?: string; acts?: string[]; bransle?: string; gnistor?: number } // gnistor = elden gnistrar så här stor del som lägerelden (fyrfatet, steg 12.4.11; ingen = inte alls) // bransle = det elden brinner på, annars ved (ässjan i smedjan brinner på kol, steg 12.2.4); burn och max räknas i det
// en eld i en station (fyrfatet, ässjan) gnistrar som härden: härdens gnistor mot lägerelden (steg 13.1.10)
export const HARD_GNISTOR = HEARTHS.find(h => h.id === 'hard')!.spread / HEARTHS[0].spread;
export const ELDSTATIONER: Record<string, EldStation> = {
  ortkok: { burn: 1, max: 3, varme: 0.35, radie: 2.5, kravs: true }, // en ved räcker en timme: flera kokningar i rad delar på den
  bakugn: { burn: 1.5, max: 3, varme: 0, radie: 0, tim: () => bakKrok.passivTim(), kravs: true }, // degen gräddas medan elden brinner
  rokeri: { burn: 0.25, max: 4, varme: 0, radie: 0, tim: () => rokKrok.dygn() * 24, kravs: false }, // man tar ner det rökta också när elden är släckt
  bryggkar: { burn: 2, max: 3, varme: 0, radie: 0, tim: (s, t) => brannKrok.tim(s, t), kravs: true, med: 'brannpanna', acts: ['branna'] }, // brännpannans lilla eld (steg 10.7.26, brygg.ts): bränningen går medan den brinner
};
// krokarna sätts av matlagning.ts (stationseldkrok.ts)
import { bakKrok, brannKrok, rokKrok } from './stationseldkrok';
export { bakKrok, brannKrok, rokKrok };
export const eldDef = (t: Station): EldStation | undefined => { const d = ELDSTATIONER[t.k]; return d && (!d.med || !!t.med?.includes(d.med)) ? d : undefined; };
export const stationBrinner = (t?: Station) => !!t?.eld?.lit;
// en station vars egen eld redan brinner gör arbetet act vid den mer lockande (steg 16.3.132, Eld och eldstäder): värdet av att
// göra act gånger detta, STATIONSELD.brinner när en färdig station som gör act har en eld som brinner och arbetet använder den
// (acts i ELDSTATIONER), annars 1. Så samlar smeden sina smiden medan ässjan brinner, och bagaren bakar hellre medan ugnen är
// varm. En faktor i poängen för projekten (bastaProjekt i projekt.ts) och för raderna i valet som säger sin handling (val.ts)
export const eldLockar = (s: State, act: string) => stationerOf(s).some(t => { const d = eldDef(t); return !!d && (!d.acts || d.acts.includes(act)) && isKlar(t) && stationBrinner(t) && !!stationDef(t.k)?.gor.includes(act as never); }) ? STATIONSELD.brinner : 1;
// en eld som brinner i en station är en sats (steg 16.3.450): stationen flyttas inte förrän den slocknat. Försvinner stationen
// slocknar den, och bränslet i den är uppbrunnet
satSats('eld', { i: (_s, t) => stationBrinner(t), bort: (_s, t) => { t.eld = undefined; } });
const glod = (s: State, t: Station) => !t.eld?.lit && (t.eld?.glod ?? 0) > s.now;
// stationen med eld som p står vid och arbetar med act
export function eldStationVid(s: State, p: { x: number; y: number }, act: string) {
  return stationerOf(s).find(t => eldDef(t) && (!eldDef(t)!.acts || eldDef(t)!.acts!.includes(act)) && isKlar(t) && stationDef(t.k)?.gor.includes(act as never) && (at => Math.hypot(p.x - at.x, p.y - at.y) < STATION.vidBank)(vidStation(t)));
}
// p kan arbeta med act vid en station med eld: den brinner, eller det finns ved att tända den med
// (i en station som ska bort tänds elden bara för det som redan ligger i den, steg 16.3.450)
export const eldKan = (s: State, p: Person, t?: Station) => !t || !eldDef(t) || stationBrinner(t) || (!skaBort(t) || satsEld(s, t) > 0) && getable(s, p, eldDef(t)!.bransle ?? 'ved') >= 1;
// det stationens eld brinner på (ved, eller ässjans kol)
export const eldBransle = (s: State, p: Person, tk: Task) => { const t = eldStationVid(s, p, tk.act); return (t && eldDef(t)?.bransle) ?? 'ved'; };
// hur många hela vedträn (eller kol) stationens eld behöver för att räcka timmar timmar, högst så många som ryms: minst ett
// när den är kall och tom, så att den går att tända
const vedBehov = (e: { ved: number; lit?: number }, d: { burn: number; max: number }, timmar: number) => Math.min(Math.max(Math.ceil(Math.max(0, timmar * d.burn - e.ved) - 1e-9), e.lit || e.ved > 0 ? 0 : 1), Math.floor(d.max - e.ved + 1e-9));
// ... i stationen t. I en station som ska bort läggs bara det som satsen i den behöver (steg 16.3.450)
const vedTill = (s: State, t: Station, e: { ved: number; lit?: number }, d: { burn: number; max: number }, timmar: number) => { if (!skaBort(t)) return vedBehov(e, d, timmar); const h = Math.min(timmar, satsEld(s, t)); return h > 0 ? vedBehov(e, d, h) : 0; };
// hur länge arbetet tk vid stationen t håller på, i timmar, och elden efter det (tim i stationens eld)
const arbTimmar = (s: State, tk: Task, t: Station, d: { tim?: (s: State, t: Station) => number }) => Math.max(0, tk.until - s.now, tk.arbTid ?? 0) / HOUR + (d.tim?.(s, t) ?? 0);
// p lägger ved på stationens eld så att den räcker timmar timmar, hela ved och högst så många som ryms, och tänder den om den är
// kall. Svarar med minuterna det tog att tända (0 när den brann eller glödde), eller undefined när den inte brinner
export function elda(s: State, p: Person, t: Station, timmar: number) {
  const d = eldDef(t)!, e = (t.eld ??= { ved: 0 });
  const br = d.bransle ?? 'ved', n = Math.min(vedTill(s, t, e, d, timmar), Math.floor(getable(s, p, br) + 1e-9));
  if (n > 0) { takeMaterial(s, p, br, n); e.ved += n; count(s, br === 'ved' ? 'stationsVed' : 'stationsBransle_' + br, n); }
  if (e.lit || e.ved <= 0) return e.lit ? 0 : undefined;
  const kall = !glod(s, t);
  e.lit = 1; e.glod = undefined;
  if (kall) { count(s, 'stationsEldTand'); if (forstaGang(s, 'stationsEld_' + t.k)) log(s, `${p.name} tände elden i byns ${stationDef(t.k)?.namn.toLowerCase() ?? t.k}.`, 'world', [p.id]); }
  return kall ? STATIONSELD.tandMin : 0;
}
// veden som bärs till stationens eld (hamtning.ts): så mycket som elda lägger i, räknat på hela förrådet
export function eldaVed(s: State, p: Person, tk: Task) {
  const t = eldStationVid(s, p, tk.act), d = t && eldDef(t);
  if (!t || !d) return 0;
  return vedTill(s, t, t.eld ?? { ved: 0 }, d, arbTimmar(s, tk, t, d));
}
// framme vid arbetet (paborjat.ts): vid en station med eld eldar man först. Brinner den inte, och arbetet kräver den, blir det
// inget arbete. Svarar med minuterna det tog att tända, eller false när arbetet inte går
export function eldaForst(s: State, p: Person, tk: Task): number | false {
  const t = eldStationVid(s, p, tk.act);
  if (!t) return 0;
  const d = eldDef(t)!, m = elda(s, p, t, arbTimmar(s, tk, t, d));
  if (m === undefined && d.kravs) { count(s, 'stationsEldUtan'); return false; }
  return m ?? 0;
}
// stationernas eldar brinner (TAKTER i steg.ts): veden brinner upp, elden slocknar och glöder, glöden dör. Medan den brinner
// gräddas degen i bakugnen och röks det som hänger i rökeriet
export function stepStationsEld(s: State, dt: number) {
  for (const t of stationerOf(s)) {
    const e = t.eld;
    if (!e) continue;
    if (!e.lit) { if (e.glod !== undefined && e.glod <= s.now) e.glod = undefined; continue; }
    const d = eldDef(t);
    if (!d) { t.eld = undefined; continue; }
    const tim = Math.min(dt / 3600, e.ved / d.burn), ms = tim * HOUR;
    e.ved = Math.max(0, e.ved - tim * d.burn);
    if (t.deg) t.deg.kvar -= ms;
    if (t.bran) t.bran.kvar -= ms; // brännpannan (steg 10.7.26)
    for (const q of t.tork ?? []) q.rok = (q.rok ?? 0) + ms;
    if (e.ved <= 1e-9) { e.ved = 0; e.lit = undefined; e.glod = s.now - (dt * SEC - ms) + STATIONSELD.glodTim * HOUR; count(s, 'stationsEldUt'); }
  }
}
// en torkande station med eld (rökeriet, TORK_RAD i matlagning.ts) av slaget k behöver bränsle (matlagning.ts väljer då att
// arbeta där): något hänger och torkar inte klart innan elden slocknar, det ryms ett till i elden, och p har bränslet
export function rokVed(s: State, p: Person, k: string, klart: (t: Station) => number) {
  const d = ELDSTATIONER[k];
  if (!d || getable(s, p, d.bransle ?? 'ved') < 1) return false;
  // frågar vedTill, som när bränslet läggs i (eldaVed och elda): annars säger valet ja på en avrundning och inget läggs i (steg 16.3.494)
  return stationerOf(s).some(t => { if (!(t.k === k && eldDef(t) === d && isKlar(t) && t.tork?.length)) return false; const tim = klart(t); return tim > 0 && vedTill(s, t, t.eld ?? { ved: 0 }, d, tim) > 0; });
}
// värmen från stationernas eldar på platsen (x, y), som lagerelden: avtar med avståndet ut till radien
export function stationsVarme(s: State, x: number, y: number) {
  let v = 0;
  for (const t of stationerOf(s)) {
    const d = t.eld?.lit ? eldDef(t) : undefined;
    if (!d || !d.varme) continue;
    const at = eldPlatsAv(t), r = Math.hypot(x - at.x, y - at.y);
    if (r < d.radie) v = Math.max(v, d.varme * (1 - r / d.radie));
  }
  return v;
}
// var elden är i stationen: i örtkökets härd (den första delen), annars mitt i stationen
export function eldPlatsAv(t: Station) {
  const del = t.delar?.[0];
  if (del) return { x: del.x + 0.5, y: del.y + 1 };
  const d = stationDef(t.k);
  return { x: t.x + (d?.w ?? 1) / 2, y: t.y + (d?.h ?? 1) / 2 };
}
