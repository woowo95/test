import { tecknet } from '../ikoner';
import { styck } from '../sim/ord';
import { rovarFlockar } from '../sim/rovare';
import { kartKampe } from './stridbild';
import { ACTS, DAY, GASTSORTER, RANG, ROVARHANDLINGAR, type GastSort, type RovarGor, ageOf, byPlats, bynsNamn, childrenOf, foljePlats, gastPaKartan, hp, gastTingOf, TEK, HANDEL, HANDLAR_UTR, byId, gillar, handlarPerson, gastLiv, gastNyckel, handlarFas, handlarPlats, rovarPlats, klanById, grundvarde, handlarGer, handlarVarde, kgOf, antalI, arPengar, kortTal, rymmer, sakNamn, taskName } from '../sim';
import type { ByteMinne, GastLiv, GastRel, Person, Roll, State, Task } from '../sim';
import { iconImg } from '../ikoner';
import { esc } from './hjalp';
import { hem, hemifran, s, ui } from './lage';
import { gastUppgift } from './stalle';

// gästerna (steg 4.5.4.12): de som syns på kartan utan att bo i byn. Gästen är en person (p, steg 9.2.111) och får samma sida
// som en bybo med alla flikar (steg 9.2.114). `GASTER` har en rad för varje sort i GASTSORTER (sim/gast.ts, steg 16.3.390); en
// sort utan rad ger fel i typkontrollen. `gastAv` räknar det som är lika för alla (namnet, platsen vid tiden som visas,
// hembyn, livet och det gästen gör), och raden säger bara det som är särskilt för sorten: raderna i presentationen, bytena,
// handlarens affärer och hur figuren ritas. Gästen ritas som byborna (ui/manniskor.ts), har sitt namn (ui/namnskyltar.ts)
// och sin ljuscirkel (ui/terrang.ts), väljs med ett tryck (`gastAt` i ui/interaktion.ts) och får personsidan
// (ui/flikar/person.ts), där varje rad i `DELAR` lägger det som är gästens (`gast`) efter det som gäller alla.
export interface Gast {
  id: number; // negativt, så att det aldrig är en bybos id
  namn: string; sex: 'm' | 'k';
  sort: string; // sortens namn, som yrket hos en bybo
  x: number; y: number; // där hen ritas vid tiden som visas
  gor: string; // vad hen gör just nu (som status hos en bybo)
  gar: boolean; // om hen går vid tiden som visas, ur vägen i simuleringen (steg 16.3.394)
  uppgift?: Task; // uppgiften vid tiden som visas, som uppgiftVid för en bybo: figuren och symbolen över huvudet frågar den
  fran?: string; // varifrån hen kommer
  rader: { namn: string; varde: string; title: string }[]; // det som är särskilt för sorten
  p: Person; // gästen själv (steg 9.2.114)
  byten?: ByteMinne[]; // bytena hen gjort med byn (steg 4.5.4.17)
  liv: GastLiv; // livet i hemklanen (steg 4.5.7.7, gastliv.ts): familjen, händelserna och det hen kan
  rovare?: Person; // rövaren själv: ritas som en figur ur skaparen (steg 6.6.12, ui/manniskor.ts)
  dragen?: true; // figuren har handlarens drag (handlarSkapad); annars personens egna, som i porträttet (skapad)
  rel?: { p: Person; r: GastRel; g: number }[]; // relationerna till byborna (handlaren, steg 4.5.7.11): g = hur mycket hen gillar bybon, −1 till 1
}
// handlarens pris i silver för en vara: det hen tar för sina egna (ger, handlarGer i handel.ts) eller ger för det hen får (handlarVarde)
export const handlarPris = (k: string, q?: number, ger = true) => Math.max(1, Math.round(grundvarde(k) * (ger ? handlarGer : handlarVarde)(s, s.handlare!, k) * (q === undefined ? 1 : 0.6 + 0.2 * q)));
// det som är särskilt för en sort (steg 16.3.390); det en rad inte säger är som för alla (gastAv)
interface GastDef {
  roll?: Roll; // vems liv hen levt i hemklanen (gastliv.ts); annars en vanlig människas
  dragen?: true; // se Gast
  finns?(s: State, p: Person): boolean; // är hen kvar på besöket
  sort?(s: State, p: Person): string | undefined; // annars sortens namn (GASTSORTER)
  gor?(s: State, p: Person): string | undefined; // annars handlingen (taskName)
  plats?(s: State, p: Person, t: number): { x: number; y: number } | undefined; // annars den sparade vägen (rovarPlats)
  rader?(s: State, p: Person): Gast['rader'];
  mer?(s: State, p: Person): Partial<Pick<Gast, 'rovare' | 'byten' | 'rel'>>;
  liv?(s: State, p: Person, fran: string | undefined): GastLiv; // annars räknat ur byns frö (livFor)
}
const varorna = (l: [string, number][]) => l.map(([q, n]) => `<span title="${esc(sakNamn(q))}">${iconImg(q, 12)}${n > 1 ? n : ''}</span>`).join(' ');
const silverRad = (n: number) => ({ namn: 'Silver', varde: `${iconImg('silver', 12)}${Math.round(n)}`, title: 'Silvret gästen har med sig' });
const flockAv = (s: State, p: Person) => rovarFlockar(s).find(f => f.folk.includes(p.id));
const handlarenAv = (s: State, p: Person) => s.handlare?.id === p.id ? s.handlare : undefined;
export const GASTER: Record<GastSort, GastDef> = {
  // handlaren (steg 4.4.1.2)
  handlare: {
    roll: 'handlare', dragen: true,
    finns: (s, p) => !!handlarenAv(s, p),
    plats: (s, p, t) => handlarPlats(s, handlarenAv(s, p)!, t),
    gor: (s, p) => handlarFas(handlarenAv(s, p)!),
    rader: (s, p) => {
      const h = handlarenAv(s, p)!, utr = HANDLAR_UTR[h.utr]?.namn ?? h.utr, ko = h.ko?.length ?? 0;
      return [
        { namn: 'Silver', varde: `${iconImg('silver', 12)} ${Math.round(antalI(h.varor, 'silver'))}`, title: 'Silvret handlaren har med sig' },
        { namn: 'Packning', varde: `${kortTal(kgOf(h.varor))} / ${rymmer(h)} kg`, title: `${utr}: så mycket bär hen och så mycket rymmer den` },
        ...ko ? [{ namn: 'Kö', varde: String(ko), title: 'Så många står i kö vid filten' }] : [],
        ...h.varor.some(w => !arPengar(w.k)) ? [{ namn: 'Varor', varde: h.varor.filter(w => !arPengar(w.k)).map(w => `<span title="${esc(`${sakNamn(w.k)}: ungefär ${handlarPris(w.k, w.q)} silver styck (hen tar ${Math.round(HANDEL.vinst * 100)} % över värdet)`)}">${iconImg(w.k, 12)}${w.n > 1 ? w.n : ''}</span>`).join(' '), title: 'Det handlaren har i packningen' }] : [],
      ];
    },
    mer: (s, p) => {
      const h = handlarenAv(s, p)!;
      return {
        byten: (h.bytt ?? []).flatMap(b => b.m ? [b.m] : []),
        rel: Object.entries(handlarPerson(s, h)?.rel ?? {}).flatMap(([id, r]) => { const q = byId(s, Number(id)); return q ? [{ p: q, r, g: gillar(s, h, q) }] : []; }),
      };
    },
  },
  // karavanens följe i lägret utanför byn (steg 11.11.6): går bakom ledaren
  folje: {
    plats: (s, p, t) => s.handlare && foljePlats(s.handlare, p.id, t),
    rader: s => s.handlare ? [{ namn: 'Följer', varde: esc(hp(s, s.handlare).name), title: 'Handlaren som leder karavanen' }] : [],
  },
  // rövaren i sitt gäng (steg 4.4.5): var och en går för sig (steg 6.6.9)
  rovare: {
    roll: 'rovare',
    sort: (s, p) => flockAv(s, p)?.rad ? 'Anfallare' : undefined,
    gor: (s, p) => { // var och ens handling (steg 10.2.24), i striden på kartan kämpens läge (steg 10.1.14)
      const r = flockAv(s, p), sk = kartKampe(s, p);
      if (sk) return sk.k.lage === 'dod' ? 'Död' : sk.ligger ? 'Ligger nere' : sk.k.lage === 'flykt' ? 'Flyr' : 'Slåss vid förrådet';
      const egen = p.gast?.gor && ROVARHANDLINGAR[p.gast.gor as RovarGor]?.namn;
      return egen || (!r ? undefined : r.gor === 'kommer' ? 'Går mot byn' : r.gor === 'vantar' ? 'Rastar' : r.gor === 'slass' ? 'Slåss' : r.gor === 'rotar' ? 'Tar ur förrådet' : r.gor === 'letar' ? 'Letar hus för hus' : 'Flyr');
    },
    rader: (s, p) => {
      const n = flockAv(s, p)?.folk.length ?? 0, ting = gastTingOf(s, p), byte = Object.entries(p.gast?.bar ?? {});
      return [
        ...n ? [{ namn: 'Flocken', varde: `${n} rövare`, title: `En av ${n} i flocken` }] : [],
        // det hen bär (steg 10.1.8): vapnet i handen och resten, som saker
        ...ting.length ? [{ namn: 'Bär', varde: ting.map(t => `<span title="${esc(sakNamn(t.k))}${t.hos === p.id ? ' (i handen)' : t.bar === p.id ? ' (på sig)' : ''}">${iconImg(t.k, 12)}</span>`).join(' '), title: 'Vapnen och kläderna hen bär' }] : [],
        ...byte.length ? [{ namn: 'Bytet', varde: byte.map(([k, m]) => `${iconImg(k, 12)}${m > 1 ? m : ''}`).join(' '), title: 'Det hen tagit ur byns förråd' }] : [], // bytet (steg 6.6.11)
        ...p.gast?.anhorig ? [{ namn: 'Hämnas', varde: esc(p.gast.anhorig), title: 'Den anhörige som rövaren hämnas' }] : [],
      ];
    },
    mer: (_s, p) => ({ rovare: p }),
  },
  // den som gett upp i en strid (steg 11.12.6): samma person och liv som när hen var rövare
  fange: {
    roll: 'rovare',
    rader: (s, p) => {
      if (!p.fange) return [];
      const d = Math.floor((s.now - p.fange.t) / DAY);
      return [{ namn: 'Fånge', varde: d < 1 ? 'mindre än ett dygn' : `${d} dygn`, title: `${p.fange.varfor}. Ett dygn är ett år i spelet` }];
    },
  },
  // främlingen som kommer gående (steg 9.2.115, framling i liv.ts)
  framling: {
    gor: (_s, p) => p.gast!.fas === 'pratar' ? 'Pratar med ledaren' : p.gast!.fas === 'gar' ? 'Går vidare' : undefined,
    rader: (_s, p) => p.gast!.tek ? [{ namn: 'Kan', varde: esc(TEK[p.gast!.tek]?.namn ?? p.gast!.tek), title: 'Det främlingen kan som ingen i byn kan' }] : [],
  },
  // grannbyarnas folk på marknaden (steg 15.2.15, marknadsgast.ts)
  torg: {
    dragen: true,
    rader: (_s, p) => {
      const g = p.gast!, hela = (v: Record<string, number> | undefined) => Object.entries(v ?? {}).filter(([q, n]) => n >= 1 && !arPengar(q)), med = hela(g.varor), kop = hela(g.kop);
      return [silverRad((g.varor?.silver ?? 0) + (g.kop?.silver ?? 0)),
        ...med.length ? [{ namn: 'Har med sig', varde: varorna(med), title: 'Det gästen har med sig att byta bort' }] : [],
        ...kop.length ? [{ namn: 'Fått', varde: varorna(kop), title: 'Det gästen bytt till sig och bär hem' }] : []];
    },
  },
  // företagens gäster (steg 14.1.11, foretagsgast.ts)
  kund: {
    dragen: true,
    sort: (_s, p) => RANG[p.gast!.rang ?? 'vanlig'].namn,
    gor: (s, p) => {
      const g = p.gast!;
      if (g.fas === 'pratar') return g.gor === 'ko' ? 'Väntar vid disken' : g.gor === 'ater' ? 'Äter vid bordet' : g.sover ? undefined : 'Ser sig om';
      return g.fas === 'gar' ? undefined : `På väg till ${s.foretag?.find(q => q.id === g.mal)?.namn ?? 'byn'}`;
    },
    rader: (_s, p) => {
      const kop = Object.entries(p.gast!.kop ?? {});
      return [silverRad(p.gast!.varor?.silver ?? 0), ...kop.length ? [{ namn: 'Köpt', varde: varorna(kop), title: 'Det gästen köpt och bär hem' }] : []];
    },
  },
  // sändebudet från en grannby (steg 11.6.23, sandebud i liv.ts)
  sandebud: {
    dragen: true,
    gor: (_s, p) => p.gast!.fas === 'pratar' ? 'Framför beskedet' : p.gast!.fas === 'gar' ? 'Går hem' : 'På väg mot byn',
    rader: (_s, p) => {
      const g = p.gast!;
      return [{ namn: 'Besked', varde: `${tecknet('sym_sandebud', '📜')} ${g.besked === 'ovanligt' ? 'Ovänligt' : 'Vänligt'}`, title: 'Beskedet budet bär; det verkar efter samtalet med ledaren' },
        ...g.gava?.length ? [{ namn: 'Gåva', varde: esc(g.gava.map(w => styck(w.n, w.k)).join(', ')), title: 'Det budet bär som gåva' }] : []];
    },
  },
  // huvudbyns resenär på besök i en väckt by (steg 11.13.10, vacktgast.ts): familjen är den hen har på riktigt hemma, aldrig påhittad
  besok: { liv: livHemma },
};
// besökarens familj ur huvudbyn; det hen kan och har upplevt är personens eget och står redan på sidan
function livHemma(s: State, p: Person, fran: string | undefined): GastLiv {
  const h = hemifran(s, p), familj: GastLiv['familj'] = [];
  if (h && hem) {
    const till = (roll: GastLiv['familj'][number]['roll'], q: Person | undefined) => { if (q && q.id !== h.id) familj.push({ roll, namn: q.name, sex: q.sex, ar: Math.max(0, Math.floor(ageOf(h, q.born))), ...(q.died !== undefined ? { dog: Math.floor(ageOf(h, q.died)) } : {}) }); };
    till('mor', byId(hem, h.mother)); till('far', byId(hem, h.father)); till('partner', byId(hem, h.partner));
    for (const q of hem.people) if (q.mother !== undefined && q.mother === h.mother || q.father !== undefined && q.father === h.father) till('syskon', q);
    for (const q of childrenOf(hem, h)) till('barn', q);
  }
  return { alder: Math.floor(ageOf(p, s.now)), familj, liv: [], kan: [], beskrivning: `Är på besök${fran ? ` från ${fran}` : ''}.` };
}
// hembyn: klanen och platsen, eller byn i världen hen kom ifrån
function hembyn(s: State, p: Person): string | undefined {
  const g = p.gast!, k = klanById(s, g.klan);
  if (k || g.hem) return `${k?.namn ?? 'en grannklan'} vid ${g.hem ?? k!.hem}`;
  if (g.hemRad === undefined || !s.varld) return undefined;
  return hem && g.hemRad === s.varld.huvud ? bynsNamn(hem) : byPlats(s.varld, g.hemRad)?.namn;
}
// gästens liv, räknat ur byns frö och hens namn och klan (drar ingen slump)
const livFor = (s: State, p: Person, roll: Roll) => {
  const klan = p.gast!.klan, k = klanById(s, klan);
  return gastLiv(s.seed, gastNyckel(klan, p.name), p.name, p.sex, roll, k?.namn ?? (roll === 'rovare' ? 'en rövarflock' : 'en grannklan'), k?.hem ?? 'skogarna', p.born, s.now);
};
// där gästen syns vid tiden t: vägen som sparats för bilden, och efter den där hen är (den som burits har ingen sparad väg dit)
function gastPlats(p: Person, t: number) {
  const sp = p.gast!.spar;
  return sp?.length && t > sp[sp.length - 3] ? { x: p.x, y: p.y } : rovarPlats(p, t);
}
// en gäst på kartan: det som är lika för alla sorter, och sortens rad
function gastAv(s: State, p: Person, t: number): Gast {
  const d = GASTER[p.gast!.sort], vid = (t: number) => d.plats?.(s, p, t) ?? gastPlats(p, t), { x, y } = vid(t), fran = hembyn(s, p);
  const f = vid(t - 1), gar = f.x !== x || f.y !== y; // går: vägen leder till en annan plats än ögonblicket före
  return {
    id: p.id, namn: p.name, sex: p.sex, x, y, p, fran, gar, uppgift: gastUppgift(s, p, gar),
    sort: d.sort?.(s, p) ?? GASTSORTER[p.gast!.sort].namn,
    gor: d.gor?.(s, p) ?? (p.task ? taskName(p.task) : ACTS.gastVantar.namn),
    rader: d.rader?.(s, p) ?? [],
    liv: d.liv?.(s, p, fran) ?? livFor(s, p, d.roll ?? 'gast'),
    ...(d.dragen ? { dragen: true as const } : {}), ...d.mer?.(s, p),
  };
}
// varje gäst som är på kartan (gastPaKartan i sim/gast.ts)
const allaGaster = (s: State, t: number) => s.people.filter(p => gastPaKartan(p) && (GASTER[p.gast!.sort].finns?.(s, p) ?? true)).map(p => gastAv(s, p, t));
// listan byggs en gång per bildruta (kodgenomgången 433): i webbläsaren sparas den för samma by, tid i byn och visad tid tills
// det som ritas just nu är klart (en mikrouppgift tömmer den). Testerna (utan bildrutor) bygger den varje gång
let gastMinne: { s: State; now: number; t: number; lista: Gast[] } | undefined;
export const gaster = (t = ui.nu): Gast[] => {
  if (typeof requestAnimationFrame === 'undefined') return allaGaster(s, t);
  if (gastMinne && gastMinne.s === s && gastMinne.now === s.now && gastMinne.t === t) return gastMinne.lista;
  const lista = allaGaster(s, t);
  if (!gastMinne) queueMicrotask(() => { gastMinne = undefined; });
  gastMinne = { s, now: s.now, t, lista };
  return lista;
};
export const gastById = (id: number | undefined) => id !== undefined && id < 0 ? gaster().find(g => g.id === id) : undefined;
// för sidan: html för en gästs rader
export const gastRad = (r: Gast['rader'][number]) => `<dt title="${esc(r.title)}">${esc(r.namn)}</dt><dd title="${esc(r.title)}">${r.varde}</dd>`;
