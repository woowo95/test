// Förlossningen (steg 9.5.29, Hälsosystemet i detalj: Förlossningen): födseln är en händelse som tar tid. När tiden är inne lägger
// sig modern (handlingen foder), ropar på hjälp, och förloppet dras ur registret FORLOPP. Hjälpen är en rad i vårdregistret (VARD.forlossa
// i halsa.ts, steg 12.1.82) som valet av aktivitet väger: brådskan är som en blödning när förloppet gått fel, annars som ett sår. Hjälparen stannar (handlingen forlossa),
// och hjälparens vårdkvalitet (Läkekonst, egna födslar, Rena händer, värmen, kokat vatten och remsor) sänker riskerna för modern och
// barnet. När tiden gått föds barnet (birth i liv.ts), och texten om förloppet står i notisen, Händelser och krönikan
import { balans } from './balans';
import { alive, byId, count, living } from './folk';
import { tingNas, avbryt } from './lager';
import { kn } from './kunskap';
import { getable } from './behov';
import { tingOf } from './agande';
import { roomAt } from './byggnad';
import { bedFor } from './bygg';
import { fangePlats } from './fangelse';
import { rnd } from './slump';
import { MIN, Person, SEC, State } from './typer';
import { SLAGHINDER } from './klocka';
import { borjaBloda, HALSA, ropaPaHjalp, SkadaTyp } from './halsa';
import { ACTS } from './handlingar';

// min = så många minuter förlossningen tar (2 minuter är 12 timmar i spelet, 5 är 30, steg 16.3.250);
// mor och barn = risken att modern och barnet dör; morHalsa, morOrk och barnHalsa = den andel av moderns hälsa, moderns ork och barnets
// hälsa som tas bort vid födseln (steg 16.3.307, forlossKropp). fel = det har gått fel: hjälpen brådskar som vid en blödning;
// dott = barnet dog före födseln, så vården sänker inte dess risk (steg 16.3.251);
// blod = modern börjar blöda när barnet är fött: raden i SKADOR, som vårdas som ett blödande sår (steg 16.3.503, forlossBlod);
// svar = de som var med minns den som en svår förlossning (steg 16.3.253, uppvaxtForlossning i uppvaxt.ts)
export interface ForloppDef { namn: string; p: number; min: number; mor: number; barn: number; morHalsa: number; morOrk: number; barnHalsa: number; text: string; tva?: true; fel?: true; dott?: true; svar?: true; blod?: SkadaTyp }
export const FORLOPP: Record<string, ForloppDef> = {
  vanlig: { namn: 'Vanlig', p: 0.65, min: 2, mor: 0.005, barn: 0.01, morHalsa: 0.1, morOrk: 0.3, barnHalsa: 0, text: 'Förlossningen gick som den skulle.' },
  lang: { namn: 'Lång', p: 0.12, min: 5, mor: 0.02, barn: 0.05, morHalsa: 0.4, morOrk: 0.7, barnHalsa: 0.1, text: 'Förlossningen var lång och tung.', svar: true },
  fel: { namn: 'Barnet låg fel', p: 0.06, min: 5, mor: 0.15, barn: 0.4, morHalsa: 0.65, morOrk: 0.7, barnHalsa: 0.3, text: 'Barnet låg fel, och det var svårt att få ut det.', fel: true, svar: true },
  blodning: { namn: 'Blödning efteråt', p: 0.08, min: 3, mor: 0.005, barn: 0, morHalsa: 0.65, morOrk: 0.5, barnHalsa: 0, text: 'Modern blödde mycket efteråt.', fel: true, svar: true, blod: 'fodselblod' },
  tidigt: { namn: 'För tidigt', p: 0.05, min: 2, mor: 0.01, barn: 0.4, morHalsa: 0.1, morOrk: 0.3, barnHalsa: 0.5, text: 'Barnet kom för tidigt och var litet.' },
  tvillingar: { namn: 'Tvillingar', p: 0.02, min: 4, mor: 0.05, barn: 0.15, morHalsa: 0.45, morOrk: 0.7, barnHalsa: 0.2, text: 'Det blev tvillingar.', tva: true, svar: true },
  dodfott: { namn: 'Dödfött', p: 0.02, min: 3, mor: 0.02, barn: 1, morHalsa: 0.2, morOrk: 0.4, barnHalsa: 0, text: 'Barnet var dött när det föddes.', dott: true },
};
export const FORLOPP_LIST = Object.keys(FORLOPP);
export const FORL = balans('forlossning', {
  vard: 0.6, // en hjälpare med full vårdkvalitet sänker riskerna så här mycket (gånger kvaliteten)
  lake: 0.08, egna: 0.1, rena: 0.15, varm: 0.1, kokt: 0.1, remsa: 0.1, // vårdkvaliteten: per poäng i Läkekonst, per eget barn (högst 3), och för det andra
  fel: 0.25, // när förloppet gått fel räknas avståndet till modern så här mycket kortare i valet av vem som vårdas (som en blödning med en kvarts timme kvar)
  morRisk: 1, // modernas risk gånger detta (för scenarierna)
  barnRisk: 1, // barnens risk gånger detta (för scenarierna)
});
// hjälparens vårdkvalitet (0–1) vid modern m
export function vardKvalitet(s: State, g: Person | undefined, m: Person) {
  if (!g) return 0;
  const egna = Math.min(3, s.people.filter(q => q.mother === g.id).length);
  const v = FORL.lake * g.skill.lakekonst + FORL.egna * egna + (kn(g, 'renahander') >= 0.5 ? FORL.rena : 0) + (roomAt(s, m.x, m.y) ? FORL.varm : 0) + (tingOf(s).some(t => t.inne?.v === 'kokt' && tingNas(s, t)) ? FORL.kokt : 0) + (getable(s, g, 'remsa') >= 1 ? FORL.remsa : 0);
  return Math.min(1, v);
}
// tiden är inne: förloppet dras, modern lägger sig och ropar på hjälp
export function borjaForlossning(s: State, m: Person) {
  let x = rnd(s, 'halsa', m), f = FORLOPP_LIST[0];
  for (const k of FORLOPP_LIST) { x -= FORLOPP[k].p; if (x <= 0) { f = k; break; } }
  const till = s.now + FORLOPP[f].min * MIN, bad = fangePlats(s, m) ?? bedFor(s, m) ?? { x: m.x, y: m.y }; // den som sitter i fängelset föder där inne (steg 16.1.152)
  m.foder = { f, till }; ropaPaHjalp(s, m); // modern ropar på hjälp (steg 16.3.183)
  avbryt(s, m);
  m.task = { act: 'foder', phase: 'go', tx: bad.x, ty: bad.y, until: till, carry: 0, why: 'Föder barn' };
  count(s, 'forlossning_' + f);
}
// barnet kommer när tiden är ute (steg 16.3.250): slaget räcker aldrig förbi den, och födseln räknas i det slaget (förlossningarna i TAKTER)
export const forlossKlar = (s: State, m: Person) => !!m.foder && s.now >= m.foder.till;
SLAGHINDER.push(s => { let v: number | undefined; for (const q of living(s)) if (q.foder) v = Math.min(v ?? Infinity, (q.foder.till - s.now) / SEC); return v; });
// den som hjälper och står kvar hos modern (foderSteg i steg.ts och birth i liv.ts): den som gått därifrån hjälper inte längre
export function hjalparen(s: State, m: Person) {
  const h = byId(s, m.foder?.hjalp);
  return h && alive(h) && h.task && ACTS[h.task.act].hosModern && h.task.ref === m.id ? h : undefined;
}
// riskerna med hjälpen: modern dör, och vart och ett av de antal barn som föds dör (för födseln i liv.ts)
export function forlossRisk(s: State, m: Person) {
  const fo = m.foder, f = FORLOPP[fo?.f ?? 'vanlig'], g = fo?.hjalp !== undefined ? byId(s, fo.hjalp) : undefined;
  const q = vardKvalitet(s, g && alive(g) ? g : undefined, m), minska = 1 - FORL.vard * q;
  return { f, mor: f.mor * minska * FORL.morRisk, barn: f.barn * (f.dott ? 1 : minska) * FORL.barnRisk, antal: f.tva ? 2 : 1 };
}
// brådskan i vården (bradska i halsa.ts): när förloppet gått fel som en blödning (FORL.fel), annars som ett vanligt sår
export const forlossBradska = (q: Person) => q.foder && FORLOPP[q.foder.f]?.fel ? FORL.fel : 1;
// förlossningen märks på kroppen (steg 16.3.307, Efteråt): förloppet tar sin andel av moderns hälsa och ork och av barnens hälsa.
// Ingen fast tid i sängen: vilan kommer ur systemen som redan får den svaga och trötta att vila
export function forlossKropp(f: ForloppDef, mor: Person | undefined, barn: Person[] = []) {
  if (mor) { mor.health = Math.max(0, mor.health * (1 - f.morHalsa)); mor.rest = Math.max(0, mor.rest * (1 - f.morOrk)); }
  for (const b of barn) b.health = Math.max(0, b.health * (1 - f.barnHalsa));
}
// blödningen efter födseln (steg 16.3.503, Förloppen): barnet är fött och modern börjar blöda ur ett stort flöde på bålen. Hon ropar på
// hjälp, och trycket, förbandet och vilan är desamma som vid ett sår (VARD i halsa.ts). Hur mycket hon blöder dras mellan det minsta stora
// såret och det största; dör hon av blodförlusten dog hon i barnsäng
export function forlossBlod(s: State, m: Person, f: ForloppDef) {
  if (f.blod && alive(m)) borjaBloda(s, m, 'bal', f.blod, HALSA.storSar + rnd(s, 'halsa', m) * (1 - HALSA.storSar), 'barnsang');
}
