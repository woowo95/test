// Vakten för det ihåliga (steg 16.1.49): registren läses utan att någon by körs, och vakten larmar för det som finns men
// inte gör något. Ett redskap i SAKER (mappen Redskap) som ingen handling har bland sina redskap (redskap i ACTS, direkt
// eller genom redskapets grupp), en station i STATIONER som inte gör något (tom gor och inget recept som görs vid den,
// utom möbler och pynt som har sin verkan i rummet), och en teknik i TEKNIK som inget kräver och inget i registren låser
// upp: tek i en registerrad (RECEPT, MATERIAL, STATIONER, PLAGG och alla andra rader med tek eller kravTek i koden),
// krav i en annan teknik, eller ett anrop till knows eller kanTek med teknikens namn. Den larmar också för en teknik som
// kräver ett material som bara tekniken själv ger (teknikUtanStart, steg 16.3.169).
// Det som med avsikt saknar en sådan länk, för att det har sin verkan genom ett eget system, står i registren MED_AVSIKT
// med skälet, en rad per sak. Det vakten hittar rättas i systemet det hör till eller skrivs som steg, inte här.
// Larmar i npm test (kor.ts) och prövas i scenariot ihaligt.
import '../sim';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SAKER } from '../sim/saker';
import { ACTS } from '../sim/handlingar';
import { STATIONER } from '../sim/stationer';
import { RECEPT } from '../sim/recept';
import { MATERIAL } from '../sim/byggnad';
import { PLAGG } from '../sim/klader';
import { TEKNIK, materialOf, type Tek } from '../sim/teknik';
import { HANDLARVAROR } from '../sim/handel';

/** redskapen som har sin verkan genom ett eget system i stället för en handlings redskap */
export const REDSKAP_MED_AVSIKT: Record<string, string> = {
  krycka: 'protesen: den som saknar ett ben går med kryckan (protes.ts)',
  traben: 'protesen: ett ben som ersätter det förlorade (protes.ts)',
  krok: 'protesen: en krok i stället för handen (protes.ts)',
  ogonlapp: 'protesen: över ögat som gått förlorat (protes.ts)',
  kalke: 'fordonen: drar en last på snön (fordon.ts)',
  slade: 'fordonen: drar en last på snön, också på färderna (fordon.ts, resa.ts)',
  plog: 'fordonen och åkern: dras av ett djur (fordon.ts)',
  vagn: 'fordonen: lasten på färderna och i byn (fordon.ts, resa.ts)',
  bagborr: 'elden: tänder eld utan glöd (eld.ts)',
  eldstal: 'elden: tänder eld med flintan (eld.ts)',
  nal: 'sömnaden och tatueringen: ett verktyg i recepten (redskap.ts, tatuering.ts)',
  bensyl: 'stationernas redskapsplatser och sömnaden: ett verktyg i recepten (jarnsaker.ts)',
  naverask: 'vätskorna: en behållare (vatskor.ts)',
  lerkruka_liten: 'vätskorna: en behållare (vatskor.ts, kruka.ts)',
  lerkruka_stor: 'vätskorna och förrådet: en stor behållare (vatskor.ts, tunna.ts)',
  tunna: 'vätskorna och förrådet: en stor behållare (tunna.ts)',
  jarngryta: 'matlagningen: kokar mer åt gången (matlagning.ts)',
  dryckeshorn: 'dryckerna: det man dricker ur (redskap.ts)',
  bok: 'skriften: det skrivna som läses och bevaras (skrift.ts)',
  blad: 'skriften: ett skrivet blad (skrift.ts)',
  penna: 'skriften: det man skriver med (skrift.ts)',
  paborjat: 'det påbörjade: en sak som inte är klar ännu (paborjat.ts)',
  boll: 'sporten: matchen spelas med den (sport.ts)',
  slagtra: 'sporten: matchen spelas med det (sport.ts)',
  mal: 'sporten: målet man skjuter mot (sport.ts)',
  trumma: 'framträdandena: spelas på scenen (framtradande.ts)',
  benflojt: 'framträdandena: spelas på scenen (framtradande.ts)',
  lyra: 'framträdandena: spelas på scenen (framtradande.ts)',
  horn: 'larmet och ryktena: blåses när rövare kommer (rovare.ts, rykten.ts)',
  skold: 'striden: skyddar i strid (strid.ts)',
  jarnskold: 'striden: skyddar i strid (strid.ts)',
  svard: 'striden: ett vapen (strid.ts)',
  skara: 'slåttern och röjningen: den som skär (slatter.ts, odling.ts)',
  lie: 'slåttern och röjningen: i skärornas grupp (odling.ts)',
  isborr: 'isen: borrar hål för fisket (is.ts)',
  talgljus: 'ljuset: lyser i mörkret (ljus.ts)',
  vaxljus: 'ljuset: lyser i mörkret (ljus.ts)',
  oljelampa: 'ljuset: lyser i mörkret (ljus.ts)',
  stol: 'möblerna: att sitta på vid bordet (mobler.ts)',
  pall: 'möblerna: att sitta på vid bordet (mobler.ts)',
  dorrposter: 'prydnaderna: sätts upp vid ytterdörren och gör rummet finare (prydnad.ts)',
  gavelhuvud: 'prydnaderna: sätts upp på gaveln och gör rummet finare (prydnad.ts)',
  baner: 'banéret: bärs av merkesmannen i striden och ger modet (baner.ts)',
};

/** stationerna som har sin verkan genom ett eget system i stället för ett arbete eller ett recept */
export const STATIONER_MED_AVSIKT: Record<string, string> = {
  harden: 'värmen och maten: värmer huset och kokar (stationer.ts, forradsmal.ts)',
  kompost: 'komposten: blir jord till fälten (odling.ts)',
  vattenho: 'regnvattnet: samlar vatten (vattenho.ts)',
  bikupa: 'bina: ger honung och vax (bin.ts)',
  brasa: 'brasorna: elden ute (brasor.ts)',
  scen: 'framträdandena: där man uppträder (framtradande.ts)',
  brunn: 'vattnet: man hämtar vatten där (torst.ts)',
};

/** teknikerna som med avsikt inte låser upp något i registren */
export const TEKNIK_MED_AVSIKT: Record<string, string> = {};

const ROT = fileURLToPath(new URL('../../', import.meta.url));
let kodCache: string | undefined;
const kod = () => kodCache ??= ['src/sim', 'src/ui'].flatMap(d => readdirSync(ROT + d, { recursive: true }).map(String)
  .filter(f => f.endsWith('.ts')).map(f => readFileSync(ROT + d + '/' + f, 'utf8'))).concat(readFileSync(ROT + 'src/main.ts', 'utf8')).join('\n');

type SakRad = { redskap?: true; mapp?: string; grupp?: string };

/** redskapen i mappen Redskap som ingen handling har bland sina redskap */
export function redskapUtanHandling(saker: Record<string, SakRad> = SAKER as unknown as Record<string, SakRad>): string[] {
  const anv = new Set<string>();
  for (const a of Object.values(ACTS) as { redskap?: Record<string, unknown> }[]) for (const k of Object.keys(a.redskap ?? {})) anv.add(k);
  return Object.entries(saker).filter(([k, d]) => d.redskap && d.mapp === 'Redskap' && !anv.has(k) && !(d.grupp && anv.has(d.grupp)) && !REDSKAP_MED_AVSIKT[k])
    .map(([k]) => `redskapet ${k} används inte av någon handling (redskap i ACTS)`);
}

/** stationerna som inte gör något */
export function stationerUtanVerkan(): string[] {
  const vid = new Set<string>();
  for (const r of Object.values(RECEPT) as { bank?: string }[]) if (r.bank) vid.add(r.bank);
  return (Object.entries(STATIONER) as [string, { gor?: readonly string[]; mobel?: true; pynt?: true }][])
    .filter(([k, d]) => !d.gor?.length && !d.mobel && !d.pynt && !vid.has(k) && !STATIONER_MED_AVSIKT[k])
    .map(([k]) => `stationen ${k} gör inget (tom gor och inget recept görs där)`);
}

/** teknikerna som inget låser upp */
export function teknikUtanVerkan(): string[] {
  const ref = new Set<string>();
  const add = (v: unknown) => { if (typeof v === 'string') ref.add(v); else if (Array.isArray(v)) v.forEach(add); };
  for (const reg of [RECEPT, MATERIAL, STATIONER, PLAGG] as Record<string, { tek?: unknown; kravTek?: unknown }>[]) for (const r of Object.values(reg)) { add(r.tek); add(r.kravTek); }
  for (const t of TEKNIK) add(t.krav);
  const k = kod();
  for (const m of k.matchAll(/\b(?:tek|kravTek):\s*'(\w+)'/g)) ref.add(m[1]);
  for (const m of k.matchAll(/\b(?:tek|kravTek):\s*\[([^\]]*)\]/g)) for (const q of m[1].matchAll(/'(\w+)'/g)) ref.add(q[1]);
  for (const m of k.matchAll(/\b(?:knows|kanTek)\([^()]*?'(\w+)'/g)) ref.add(m[1]);
  return TEKNIK.filter(t => !ref.has(t.id) && !TEKNIK_MED_AVSIKT[t.id]).map(t => `tekniken ${t.id} låser inte upp något`);
}

/** teknikerna som kräver ett material som bara tekniken själv ger (steg 16.3.169): en grupp i materialOf där varje sak skaffas
 * med tekniken eller en teknik som kräver den (skaffa.tek i SAKER) och ingen handlare säljer den. En sådan teknik kommer ingen
 * by på, eftersom materialet inte kan finnas innan någon kan tekniken (linet före steget: rått lin, som bara linet ger) */
export function teknikUtanStart(tekniker: readonly Tek[] = TEKNIK, mat: (t: Tek) => string[][] = materialOf): string[] {
  const salj = new Set(HANDLARVAROR.map(v => v.k));
  const efter = (id: string, tek: string | undefined, sett = new Set<string>()): boolean => !!tek && !sett.has(tek) && (sett.add(tek), tek === id || (TEKNIK.find(q => q.id === tek)?.krav ?? []).some(k => efter(id, k, sett)));
  const bara = (t: Tek, k: string) => !salj.has(k) && efter(t.id, (SAKER as Record<string, { skaffa?: { tek?: string } } | undefined>)[k]?.skaffa?.tek);
  return tekniker.flatMap(t => mat(t).filter(g => g.length && g.every(k => bara(t, k))).map(g => `tekniken ${t.id} kräver ${g.join(' eller ')}, som bara går att skaffa med tekniken själv`));
}

/** alla larm, och raderna i registren med avsikt som inte längre behövs */
export function ihaligt(): string[] {
  const ut = [...redskapUtanHandling(), ...stationerUtanVerkan(), ...teknikUtanVerkan(), ...teknikUtanStart()];
  for (const k of Object.keys(REDSKAP_MED_AVSIKT)) if (!(k in SAKER)) ut.push(`REDSKAP_MED_AVSIKT har ${k}, som inte finns i SAKER`);
  for (const k of Object.keys(STATIONER_MED_AVSIKT)) if (!(k in STATIONER)) ut.push(`STATIONER_MED_AVSIKT har ${k}, som inte finns i STATIONER`);
  return ut;
}
