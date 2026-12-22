// Berättelsen om en affär med handlaren (steg 5.4.6.2, "Hur handeln syns" i designdokumentet): några meningar högst upp i
// redogörelsen (ui/flikar/filt.ts) om hur handeln gick, vilka argument de hade och hur det slutade. Argumenten är rader i
// registret HANDELSARG och väljs ur det som verkligen fanns i affären (varornas kvalitet, bybons behov, årstiden, relationen,
// kemin, egenskaperna och färdigheten i Handel) när handlaren svarar första gången (svar i handel.ts), och sparas med
// bytet (ByteMinne.arg). Spelets mallar h_* i BERATTELSER skriver texten; varianten väljs ur bytets nummer, så att samma
// affär alltid berättas likadant och ingen slump dras.
//
// Ur den långa kodkartan (steg 16.1.47):
// `handelBerattelse` skriver texten med mallarna `h_start`, `h_arg`, `h_stamning` och `h_slut` i BERATTELSER, varianten
// ur bytets nummer (samma text varje gång). Scenariot `forhandling`.
import type { ByteMinne, Person, State } from './typer';
import { stat } from './folk';
import { foreIstiden, iIstiden, kalender } from './tid';
import { balans } from './balans';
import { sakNamn } from './saker';
import { NORMAL } from './kvalitet';
import { fyll, talOrd, valjVariant } from './berattelser';
import { antal, heltOrd } from './ord';
import { bynsNamn } from './bynamn';

// det argumenten frågar efter: kunden, handlarens skicklighet, det kunden vill ha (q = kvaliteten), hur mycket kunden
// behöver ett slag (som Part.varde), relationens kemi och antalet affärer och hur mycket handlaren gillar kunden (−1 till 1)
export interface ArgLage { s: State; p: Person; byn: boolean; salj: boolean; kop: { k: string; q?: number }[]; varde: (k: string) => number; handel: number; hHandel: number; rel?: { chem: number; n: number }; gill: number }
// registret: id (mallen h_arg har varianter för det) och när det finns i affären. Ordningen är
// ordningen i berättelsen
export const HANDELSARG: { id: string; om: (l: ArgLage) => boolean }[] = [
  { id: 'byn', om: l => l.byn },
  { id: 'kemiGod', om: l => (l.rel?.chem ?? 0) > ARG.kemi },
  { id: 'kemiDalig', om: l => (l.rel?.chem ?? 0) < -ARG.kemi },
  { id: 'vanner', om: l => (l.rel?.n ?? 0) > 0 && l.gill > ARG.vanner },
  { id: 'fint', om: l => !l.salj && l.kop.some(w => (w.q ?? NORMAL) > NORMAL) },
  { id: 'slitet', om: l => !l.salj && l.kop.some(w => (w.q ?? NORMAL) < NORMAL) },
  { id: 'behov', om: l => !l.salj && l.kop.some(w => l.varde(w.k) >= ARG.behov) },
  { id: 'vinter', om: l => foreIstiden(kalender(l.s).ai) },
  { id: 'istid', om: l => iIstiden(kalender(l.s).ai) },
  { id: 'smicker', om: l => stat(l.p, 'karisma', l.s.now) >= ARG.charm },
  { id: 'skicklig', om: l => l.handel >= l.hHandel + ARG.skicklig },
  { id: 'langt', om: () => true }, // handlaren har alltid gått långt
  { id: 'irriterad', om: () => false }, // läggs till i affären när handlaren blir irriterad på kunden (handel.ts, gastrel.ts)
];
export const ARG = balans('handelsber', {
  kemi: 0.4, // kemin (−1 till 1) från vilken de kom bra (eller dåligt) överens
  vanner: 0.2, // vänner sedan sist: de har gjort affärer förut och handlaren gillar kunden så här mycket (−1 till 1)
  behov: 2, // kunden saknar varan: hen behöver en till så här mycket (Part.varde; som DELA.saknar)
  charm: 13, // kunden smickrar från den här karisman
  skicklig: 3, // kunden pressar priset: så här många nivåer bättre i Handel än handlaren
  max: 3, // högst så här många argument i berättelsen
});

// argumenten i affären (svar i handel.ts): de som finns, i registrets ordning
export const handelsArg = (l: ArgLage) => HANDELSARG.filter(a => a.om(l)).map(a => a.id);

// berättelsen: inledningen, högst ARG.max argument (det sista om handlaren blev irriterad, annars handlarens "långa väg"
// bara när inget annat finns att säga), stämningen och slutet
export function handelBerattelse(s: State, b: ByteMinne): string {
  const f0 = b.forsok?.[0];
  if (!f0) return '';
  const salj = f0.vill[0]?.k === 'silver', vk = (salj ? f0.bud : f0.vill)[0]?.k ?? '', vara = sakNamn(vk).toLowerCase();
  const nej = b.forsok!.filter(f => !f.ja).length, d = b.rel ? b.rel[1] - b.rel[0] : 0;
  // kunden för byns räkning heter i partens namn 'X för byn'; i berättelsen står namnet, och byn säger det (steg 15.1.116)
  const forByn = / för byn$/.test(b.an);
  const f = { kund: b.an.replace(/ för byn$/, ''), handlare: b.bn, vara, envara: vk ? antal(1, vk) : vara, salj, byn: (b.arg?.includes('byn') ?? false) || forByn, bud: heltOrd(b.forsok!.length, true), nej: talOrd(nej), nejTal: nej, upp: d > 0, ner: d < 0, avbruten: !!b.avbruten, bynamn: bynsNamn(s) }; // handlaren säger byns namn, byborna säger byn (steg 10.9.5)
  let arg = (b.arg ?? []).filter(a => a !== 'langt');
  if (arg.length > ARG.max) arg = [...arg.slice(0, ARG.max - (arg.includes('irriterad') ? 1 : 0)), ...arg.includes('irriterad') ? ['irriterad'] : []];
  if (!arg.length && b.arg?.includes('langt')) arg = ['langt'];
  const mening = (mall: 'h_start' | 'h_arg' | 'h_stamning' | 'h_slut', i: number, g = {}) => { const x = { ...f, ...g }; return fyll(valjVariant(s, mall, b.nr * 16 + i, x, 0), x); };
  return [mening('h_start', 0), ...arg.map((a, i) => mening('h_arg', i + 1, { arg: a })), mening('h_stamning', 8), mening('h_slut', 9)].join(' ');
}
