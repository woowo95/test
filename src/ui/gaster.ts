import { tecknet } from '../ikoner';
import { styck } from '../sim/ord';
import { rovarFlockar } from '../sim/rovare';
import { kartKampe } from './stridbild';
import { RANG, ROVARHANDLINGAR, type RovarGor, hp, gastLever, gastBorda, gastTingOf, TEK, HANDEL, HANDLAR_UTR, gillar, handlarPerson, relKey, alive, foddNar, gastLiv, gastNyckel, handlarFas, handlarPlats, rovarPlats, rovarna, klanById, grundvarde, handlarGer, handlarVarde, kgOf, antalI, arPengar, kortTal, rymmer, sakNamn, taskName } from '../sim';
import type { ByteMinne, GastLiv, GastRel, Person, Rel, Roll, State } from '../sim';
import { iconImg } from '../ikoner';
import { esc } from './hjalp';
import { s, ui } from './lage';

// gästerna (steg 4.5.4.12): de som syns på kartan utan att bo i byn, i dag handlaren och rövarna. Gästen är en person
// (p, steg 9.2.111) och får samma sida som en bybo med alla flikar (steg 9.2.114); här står bara det som är särskilt för
// sorten: raderna i presentationen, bytena, livet i hemklanen och handlarens affärer. En ny sort läggs till som en rad i GASTER
//
// Ur den långa kodkartan (steg 16.1.47):
// Gästerna (steg 4.5.4.12): registret `GASTER` med de som syns på kartan utan att bo i byn, i dag handlaren och rövarna
// (`Gast`: negativt id, namn, sort, färg, var hen ritas vid tiden som visas, vad hen gör, raderna som är särskilda för
// sorten, egenskaper, färdigheter, det hen bär och händelserna). De ritas som en cirkel som byborna (ui/handel.ts),
// väljs med ett tryck (`gastAt` i ui/interaktion.ts, `selectPerson`) och får personsidan (ui/flikar/person.ts:
// `gastHtml` och flikarna med `gast`). Alla flikar finns för en gäst (steg 4.5.7.6): varje rad i `DELAR` har en
// `gast`-version som visar det gästen har (humöret, blodet och gamla skador, livet år för år, det hen kan, familjen i
// hemklanen), aldrig en tom ruta. `liv` kommer ur sim/gastliv.ts Sedan steg 9.2.114 har `Gast` personen själv (`p`) och
// personsidan visar gästen med alla flikar som en bybo; i `GASTER` står bara det som är särskilt för sorten (raderna i
// presentationen, bytena, livet i hemklanen och handlarens affärer), och DELAR i ui/flikar/person.ts lägger det efter
// det som gäller alla (`gast`).
export interface Gast {
  id: number; // negativt, så att det aldrig är en bybos id
  namn: string; sex: 'm' | 'k';
  sort: string; // som yrket hos en bybo
  x: number; y: number; // där hen ritas vid tiden som visas
  gor: string; // vad hen gör just nu (som status hos en bybo)
  fran?: string; // varifrån hen kommer
  rader: { namn: string; varde: string; title: string }[]; // det som är särskilt för sorten
  p: Person; // gästen själv (steg 9.2.114)
  byten?: ByteMinne[]; // bytena hen gjort med byn (steg 4.5.4.17)
  liv: GastLiv; // livet i hemklanen (steg 4.5.7.7, gastliv.ts): familjen, händelserna och det hen kan
  rovare?: Person; // rövaren själv: ritas som en figur ur skaparen (steg 6.6.12, ui/manniskor.ts)
  rel?: { p: Person; r: Rel; a?: GastRel; g: number }[]; // relationerna till byborna (handlaren, steg 4.5.7.11): a = irritationen och affärerna, g = hur mycket hen gillar bybon, −1 till 1
}
// gästens liv, räknat ur byns frö och hens namn och klan (drar ingen slump)
const livFor = (s: State, klan: number | undefined, namn: string, sex: 'm' | 'k', roll: Roll, fodd: number | undefined) => {
  const k = klanById(s, klan), nyckel = gastNyckel(klan, namn);
  return gastLiv(s.seed, nyckel, namn, sex, roll, k?.namn ?? (roll === 'rovare' ? 'en rövarflock' : 'en grannklan'), k?.hem ?? 'skogarna', fodd ?? foddNar(s.seed, nyckel, roll, s.now), s.now);
};
// handlarens pris i silver för en vara: det hen tar för sina egna (ger, handlarGer i handel.ts) eller ger för det hen får (handlarVarde)
export const handlarPris = (k: string, q?: number, ger = true) => Math.max(1, Math.round(grundvarde(k) * (ger ? handlarGer : handlarVarde)(s, s.handlare!, k) * (q === undefined ? 1 : 0.6 + 0.2 * q)));
export const GASTER: ((s: State, t: number) => Gast[])[] = [
  // handlaren (steg 4.4.1.2)
  (s, t) => {
    const h = s.handlare;
    if (!h) return [];
    const p = handlarPlats(s, h, t), utr = HANDLAR_UTR[h.utr]?.namn ?? h.utr, ko = h.ko?.length ?? 0;
    return [{
      id: h.id, namn: hp(s, h).name, sex: hp(s, h).sex, sort: 'Handlare', x: p.x, y: p.y, gor: handlarFas(h), // (platsen i bilden: handlarPlats)
      fran: `${klanById(s, hp(s, h).gast!.klan)?.namn ?? 'en grannklan'} vid ${hp(s, h).gast!.hem!}`,
      rader: [
        { namn: 'Silver', varde: `${iconImg('silver', 12)} ${Math.round(antalI(h.varor, 'silver'))}`, title: 'Silvret handlaren har med sig' },
        { namn: 'Packning', varde: `${kortTal(kgOf(h.varor))} / ${rymmer(h)} kg`, title: `${utr}: så mycket bär hen och så mycket rymmer den` },
        ...ko ? [{ namn: 'Kö', varde: String(ko), title: 'Så många står i kö vid filten' }] : [],
        ...h.varor.some(w => !arPengar(w.k)) ? [{ namn: 'Varor', varde: h.varor.filter(w => !arPengar(w.k)).map(w => `<span title="${esc(`${sakNamn(w.k)}: ungefär ${handlarPris(w.k, w.q)} silver styck (hen tar ${Math.round(HANDEL.vinst * 100)} % över värdet)`)}">${iconImg(w.k, 12)}${w.n > 1 ? w.n : ''}</span>`).join(' '), title: 'Det handlaren har i packningen' }] : [],
      ],
      p: hp(s, h),
      byten: (h.bytt ?? []).flatMap(b => b.m ? [b.m] : []),
      liv: livFor(s, hp(s, h).gast!.klan, hp(s, h).name, hp(s, h).sex, 'handlare', hp(s, h).born),
      rel: s.people.filter(alive).flatMap(q => { const r = s.rels[relKey(h.id, q.id)]; return r ? [{ p: q, r, a: handlarPerson(s, h)?.rel?.[q.id], g: gillar(s, h, q) }] : []; }),
    }];
  },
  // rövarflocken (steg 4.4.5): rövarna i en klunga där flocken står
  (s, t) => {
    return rovarFlockar(s).flatMap(r => {
    if (!r) return [];
    const gor = r.gor === 'kommer' ? 'Går mot byn' : r.gor === 'vantar' ? 'Rastar' : r.gor === 'slass' ? 'Slåss' : r.gor === 'rotar' ? 'Tar ur förrådet' : r.gor === 'letar' ? 'Letar hus för hus' : 'Flyr', n = r.folk.length;
    return rovarna(s, r).map(q => {
      const sk = kartKampe(s, q); // i striden på kartan (steg 10.1.14): kämpens läge
      return {
      id: q.id, namn: q.name, sex: q.sex, sort: r.rad ? 'Anfallare' : 'Rövare',
      ...rovarPlats(q, t), // var och en går för sig (steg 6.6.9)
      rovare: q, gor: sk ? (sk.k.lage === 'dod' ? 'Död' : sk.ligger ? 'Ligger nere' : sk.k.lage === 'flykt' ? 'Flyr' : 'Slåss vid förrådet') : (q.gast?.gor && ROVARHANDLINGAR[q.gast.gor as RovarGor]?.namn) || gor, // var och ens handling (steg 10.2.24)
      fran: klanById(s, r.klan)?.namn,
      rader: [{ namn: 'Flocken', varde: `${n} rövare`, title: `En av ${n} i flocken` },
        // det hen bär (steg 10.1.8): vapnet i handen och resten, som saker
        ...gastTingOf(s, q).length ? [{ namn: 'Bär', varde: gastTingOf(s, q).map(t => `<span title="${esc(sakNamn(t.k))}${t.hos === q.id ? ' (i handen)' : t.bar === q.id ? ' (på sig)' : ''}">${iconImg(t.k, 12)}</span>`).join(' '), title: 'Vapnen och kläderna hen bär' }] : [],
        ...Object.keys(q.gast?.bar ?? {}).length ? [{ namn: 'Bytet', varde: Object.entries(q.gast!.bar!).map(([k, m]) => `${iconImg(k, 12)}${m > 1 ? m : ''}`).join(' '), title: 'Det hen tagit ur byns förråd' }] : [], // bytet (steg 6.6.11)
        ...q.gast?.anhorig ? [{ namn: 'Hämnas', varde: esc(q.gast.anhorig), title: 'Den anhörige som rövaren hämnas' }] : []],
      p: q, liv: livFor(s, r.klan, q.name, q.sex, 'rovare', q.born)
      };
    });
    });
  },
  // främlingen som kommer gående (steg 9.2.115, framling i liv.ts)
  s => s.people.filter(p => p.gast?.sort === 'framling' && gastLever(p)).map(p => {
    const g = p.gast!, k = klanById(s, g.klan);
    return {
      id: p.id, namn: p.name, sex: p.sex, sort: 'Främling', ...rovarPlats(p, ui.nu), p, // där hen syns i bilden (steg 10.2.19)
      gor: g.fas === 'pratar' ? 'Pratar med ledaren' : g.fas === 'gar' ? 'Går vidare' : 'På väg mot byn',
      fran: k ? `${k.namn} vid ${k.hem}` : undefined,
      rader: g.tek ? [{ namn: 'Kan', varde: esc(TEK[g.tek]?.namn ?? g.tek), title: 'Det främlingen kan som ingen i byn kan' }] : [],
      liv: livFor(s, g.klan, p.name, p.sex, 'gast', p.born),
    };
  }),
  // grannbyarnas folk på marknaden (steg 15.2.15, marknadsgast.ts)
  s => s.people.filter(p => p.gast?.sort === 'torg' && gastLever(p)).map(p => {
    const g = p.gast!, k = klanById(s, g.klan), med = Object.entries(g.varor ?? {}).filter(([q, n]) => n >= 1 && !arPengar(q)), kop = Object.entries(g.kop ?? {}).filter(([q, n]) => n >= 1 && !arPengar(q));
    const lista = (l: [string, number][]) => l.map(([q, n]) => `<span title="${esc(sakNamn(q))}">${iconImg(q, 12)}${n > 1 ? n : ''}</span>`).join(' ');
    return {
      id: p.id, namn: p.name, sex: p.sex, sort: 'Marknadsgäst', ...rovarPlats(p, ui.nu), p,
      gor: g.fas === 'gar' ? 'Går hem' : g.fas === 'kommer' ? 'På väg till marknaden' : p.task ? taskName(p.task) : 'Väntar på att marknaden öppnar', // det hen gör när hen är framme (steg 16.1.165)
      fran: k ? `${k.namn} vid ${k.hem}` : undefined,
      rader: [{ namn: 'Silver', varde: `${iconImg('silver', 12)}${Math.round((g.varor?.silver ?? 0) + (g.kop?.silver ?? 0))}`, title: 'Silvret gästen har med sig' },
        ...med.length ? [{ namn: 'Har med sig', varde: lista(med), title: 'Det gästen har med sig att byta bort' }] : [],
        ...kop.length ? [{ namn: 'Fått', varde: lista(kop), title: 'Det gästen bytt till sig och bär hem' }] : []],
      liv: livFor(s, g.klan, p.name, p.sex, 'gast', p.born),
    };
  }),
  // företagens gäster (steg 14.1.11, foretagsgast.ts)
  s => s.people.filter(p => p.gast?.sort === 'kund' && gastLever(p)).map(p => {
    const g = p.gast!, k = klanById(s, g.klan), f = s.foretag?.find(q => q.id === g.mal);
    return {
      id: p.id, namn: p.name, sex: p.sex, sort: RANG[g.rang ?? 'vanlig'].namn, ...rovarPlats(p, ui.nu), p,
      gor: g.fas === 'pratar' ? g.gor === 'ko' ? 'Väntar vid disken' : g.gor === 'ater' ? 'Äter vid bordet' : 'Ser sig om' : g.fas === 'gar' ? 'Går hem' : `På väg till ${f?.namn ?? 'byn'}`,
      fran: k ? `${k.namn} vid ${k.hem}` : undefined,
      rader: [{ namn: 'Silver', varde: `${iconImg('silver', 12)}${Math.round(g.varor?.silver ?? 0)}`, title: 'Silvret gästen har med sig' },
        ...Object.keys(g.kop ?? {}).length ? [{ namn: 'Köpt', varde: Object.entries(g.kop!).map(([q, n]) => `<span title="${esc(sakNamn(q))}">${iconImg(q, 12)}${n > 1 ? n : ''}</span>`).join(' '), title: 'Det gästen köpt och bär hem' }] : []],
      liv: livFor(s, g.klan, p.name, p.sex, 'gast', p.born),
    };
  }),
  // sändebudet från en grannby (steg 11.6.23, sandebud i liv.ts)
  s => s.people.filter(p => p.gast?.sort === 'sandebud' && gastLever(p)).map(p => {
    const g = p.gast!, k = klanById(s, g.klan), borda = gastBorda(s, p);
    return {
      id: p.id, namn: p.name, sex: p.sex, sort: 'Sändebud', ...rovarPlats(p, ui.nu), p,
      gor: g.fas === 'pratar' ? 'Framför beskedet' : g.fas === 'gar' ? 'Går hem' : 'På väg mot byn',
      fran: k ? `${k.namn} vid ${k.hem}` : undefined,
      rader: [{ namn: 'Besked', varde: `${tecknet('sym_sandebud', '📜')} ${g.besked === 'ovanligt' ? 'Ovänligt' : 'Vänligt'}`, title: 'Beskedet budet bär; det verkar efter samtalet med ledaren' },
        ...borda.length ? [{ namn: 'Gåva', varde: esc(borda.map(w => styck(w.n, w.k)).join(', ')), title: 'Det budet bär som gåva' }] : []],
      liv: livFor(s, g.klan, p.name, p.sex, 'gast', p.born),
    };
  }),
];
// listan byggs en gång per bildruta (kodgenomgången 433): i webbläsaren sparas den för samma by, tid i byn och visad tid tills
// det som ritas just nu är klart (en mikrouppgift tömmer den). Testerna (utan bildrutor) bygger den varje gång
let gastMinne: { s: State; now: number; t: number; lista: Gast[] } | undefined;
export const gaster = (t = ui.nu): Gast[] => {
  if (typeof requestAnimationFrame === 'undefined') return GASTER.flatMap(f => f(s, t));
  if (gastMinne && gastMinne.s === s && gastMinne.now === s.now && gastMinne.t === t) return gastMinne.lista;
  const lista = GASTER.flatMap(f => f(s, t));
  if (!gastMinne) queueMicrotask(() => { gastMinne = undefined; });
  gastMinne = { s, now: s.now, t, lista };
  return lista;
};
export const gastById = (id: number | undefined) => id !== undefined && id < 0 ? gaster().find(g => g.id === id) : undefined;
// för sidan: html för en gästs rader
export const gastRad = (r: Gast['rader'][number]) => `<dt title="${esc(r.title)}">${esc(r.namn)}</dt><dd title="${esc(r.title)}">${r.varde}</dd>`;
