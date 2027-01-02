import { PAB, pabudGanger } from './styre';
import { antal, bestamd, bojd, iMening, stor, husIMening } from './ord';
import { fangelseAkut } from './fangelse';
import { husNytt } from './byggnad';
import { ALDER, KROPP, ageOf, alive, byId, count, familjOf, living, log } from './folk';
import { planKlar, planRutor, troshusBestamd, troshusGolv, vuxnaTroende } from './troshus';
import { Hus, MATERIAL, Rum, gridOf, housesOf, husById, roofed, roomAt, shelterOf, touch } from './byggnad';
import { heatAt, vedPerDygn } from './eld';
import { BLOTVED } from './blotved';
import { eldPlats } from './karta';
import { type Zone, bristSort, satSort, changed, enPerRuta, usable, isStored, ownedAll, stacksOf, utanPlatsNu, wearRate, zoneAt, zonesOf } from './lager';
import { rivHus } from './bygg';
import { kronikaBer } from './historik';
import { W, fragMinne } from './typer';
import { tingOf } from './agande';
import { ARBETE, agtVarde, grundvarde, varuVarde } from './varde';
import { Person, State } from './typer';
import { balans } from './balans';
import { flodBlot } from './sjo';
import { SAKER, rutaOf } from './saker';
import { RECEPT, RECEPT_LIST, type ReceptRad } from './recept';
import { ACTS } from './handlingar';
import { strakI } from './strak';
import { forvarAt, framfor, inneUtanPlats, isKlar, mobelRuta, mobelUtanPlats, stationDef, stationRum, stationRutor, stationerOf, storlek, storlekAv, type Station } from './stationer';
import { SJUKDOMAR } from './sjukdom';
import { kn } from './kunskap';
import { knows } from './teknik';
import { fahusAkut } from './slatter';

// ---------- balanstal (regel 8) ----------
// Husens storlek, vad de är till för och när de byter funktion eller rivs. Var de står och hur de byggs står i BYGG (bygg.ts)
//
// Ur den långa kodkartan (steg 16.1.47):
// `varmareInne` säger om det är varmare i ett rum än vid elden (sängen och samlingshuset); för en handling som görs för
// att bli varm (`varmer` i handlingar.ts) måste rummet vara minst lika varmt som vid elden. Förrådshuset (steg 1.6.2)
// planeras när maten ruttnar (`s.ruttet`, som räknas upp i `wearStore` och glöms med tiden i `stepByggnader`) eller
// förrådet är fullt (`storeFull` i lager.ts), högst ett för maten och ett för materialet. `husKlar` (när ett hus blir
// färdigt) gör förrådshusets golv till en lagerplats under tak med högsta prioritet (`zone.hus`). När det är kallt och
// varmare inne umgås man i samlingshuset (`samlingRum`, i `spotFor` i val.ts). `harArbete(s, h)` säger om en station som
// man arbetar vid står i huset. Vad rummen är säger taggarna (`RUMSTYPER` i rum.ts), som visas i husfliken och rutan
// under musen; en ny sorts rum blir en rad där. Husens storlek, förrådshusets och familjehusets tal och glömskan av det som
// ruttnat står i blocket `HUS` överst i filen. När ett tomt hus byter funktion eller rivs väger Byggplanen (bytaFn och riva i
// byggplan.ts, steg 16.3.82); här räknas bara vad huset används till (`husAnvand`)
export const HUS = balans('hus', {
  minSida: 2, // ett hus är minst så här många rutor på varje sida inuti väggarna ...
  maxSida: 6, // ... och högst så här många på den kortare sidan (6 sedan steg 9.2.36, när sovrummen fick tre rutor per person) ...
  langSida: 2, // ... med den längre sidan högst så här många gånger den kortare
  langhus: 8, // en sovsal med så här många sovplatser (personer) eller fler är ett långhus, annars en hydda
  // tre rutor per person (steg 9.2.36): ett sovrum byggs med så här många golvrutor per person som ska sova där (halmbädden
  // på två rutor och en ruta att gå på) ...
  sovPer: 3,
  sovFast: 2, // ... plus så här många för gångar och rymd, lika för alla hus. Sovplatserna räknas i personer (sovPersoner)
  faraBonus: 100, // en fara (kylan) går före all bekvämlighet: så många poäng över vikten gånger hur akut det är
  ruttGlom: 0.97, // så mycket av det som ruttnat som byn minns efter en timme (hälften efter ett dygn)
  ruttGlomMin: 0.01, // mindre än så här glöms helt
  forradPlats: 6, // ett nytt förrådshus rymmer minst så här många rutor ...
  forradMax: 16, // ... och högst så här många; ett mindre byggs ut när förrådet växer (steg 10.2.67)
  forradMinBrist: 4, // så här många rutor av förrådet ska sakna tak innan byn bygger eller bygger ut ett förrådshus
  forradAkut: 1, // hur akut förrådshuset är när allt i förrådet saknar tak (0 till 1)
  familjAkut: 0.5, // hur akut det är att en familj får eget hus (0 till 1)
  familjMin: 3, // en familj med färre än så här många ger inget familjehus
  rivTillbaka: 0.5, // så mycket av materialet kommer tillbaka när ett hus rivs
  varmeMarg: 0.02, // ett samlingshus räknas som varmare än elden även om det är så här mycket kallare ...
  varmeY: 2.9, // ... mätt så här många rutor söder om elden
  // torkhuset och vedboden byggs efter det som går förlorat utan tak (steg 10.11.6): förlusten per dygn (grundvärde) under så här
  // många dygn mot vad ett sådant hus kostar (grundvärde) är hur akut det är (högst 1)
  omkringDygn: 5,
  omkringKostnad: 30,
  matVarde: 1.2, // vad maten som ruttnat är värd per sak (grundvärde, ungefär fisk och bär)
  salAkut: 0.3, // hur akut det är med en samlingssal när byn har en scen (0 till 1, steg 7.2.7) ...
  salMin: 8, // ... och så många rutor den har minst
  verkstadHyllor: 2, // en hylla med det stationerna använder för så här många stationer i rummet (steg 7.2.9, 16.1.171)
  hyllaPrio: 3, // stationens hylla och lagerrutan ute fylls före byns lager (prioriteten i zoneSpot; Matförrådet har 2)
  hyllaAnv: 1, // så mycket av ett slag arbetet vid stationen ska ha tagit ur förrådet (glidande, actForbruk) för att hyllan ska ta emot det
  hirdAkut: 0.3, // hur akut hirdhuset är när en träningsdocka står ute, gånger hersirens påbud Bygg hirdhus (steg 15.5.3)
  verkstadAkut: 0.5, // hur akut det är att få plats inne för en station som inte får plats i något hus (0 till 1, steg 2.2.17) ...
  verkstadExtra: 2, // ... och så här många golvrutor fler än stationen, golvet framför den och rutan innanför dörren (verkstadPlats)
  mobelAkut: 0.25, // hur akut det är att få plats för en möbel eller station i ett fullt sovrum, gånger lusten efter den (0 till 1, steg 16.3.643)
  kokRutor: 8, // köket i ett nytt familjehus har så här många golvrutor (steg 16.3.6)
});
// verkstadens golv: stationen, golvet framför den, rutan innanför dörren som alltid är fri (steg 12.1.36) och lite till
export const verkstadPlats = (k: string) => { const { w, h } = storlek(k); return w * (h + 1) + 1 + HUS.verkstadExtra; };

// ---------- byggnaderna: vad ett hus är till för ----------
// Varje sorts byggnad är en rad i registret BYGGNADER (sedan steg 1.6.1): vilket behov den fyller, hur viktigt behovet är
// och vem som äger den. Planeringen (planBuild i bygg.ts) frågar varje rad hur akut dess behov är just nu och bygger för
// det mest akuta: faror (kyla) före bekvämlighet, sedan efter vikten. Ett hus har en funktion (`fn`, en rad här); hus från
// äldre sparfiler är sovsalar. Väggarna, golven och arbetet med dem är desamma för alla (bygg.ts, byggnad.ts).
// En ny sorts byggnad blir en rad.
// v = hur akut (0 = behövs inte, 1 = mycket), plats = rutor under tak som behövs,
// ag = vem som ska äga huset (ett familjehus)
export interface Akut { tro?: number; v: number; plats: number; ag?: number; hus?: number; kop?: boolean } // hus = just det här huset behöver mer plats (familjen har vuxit); kop = familjen har bara råd att köpa ett hus (steg 9.2.109)
export interface Byggnad {
  namn: string; ikon: string;
  behov: string; // vilket behov den fyller (förklaringen i gränssnittet)
  fara: boolean; // behovet är en fara (kylan): går före all bekvämlighet
  vikt: number; // hur viktigt behovet är bland dem som är lika farliga
  sover?: boolean; // man sover här
  // huset byggs runt det som redan står ute, torkställningarna, vedhögarnas lagerplatser eller träningsdockan (steg 9.2.137, 15.5.3):
  // rutorna som ska under tak. Byggplanens åtgärd Hus runt (omkringA i byggplan.ts) frågar raden
  omkring?: (s: State) => { x: number; y: number; w: number; h: number }[];
  lager?: boolean; // golvet är en lagerplats under tak: det som ligger där ruttnar och slits mindre (LAGER.inne i lager.ts)
  // saknas: byn planerar inga nya hus för det. Raderna där var och en äger sitt hus svarar med det mest akuta av allas behov, eller
  // med hus bara med behovet den har som äger det huset (behovUtanHus i byggplan.ts, steg 16.3.469)
  akut?: (s: State, hus?: Hus) => Akut;
  namnFor?: (s: State, w: number, h: number, same: number, a: Akut) => string; // det nya husets namn
  // rummen i ett nytt hus, i en rad (steg 16.3.6): funktion och golvrutor per rum, där want är den önskade platsen (onskadPlats).
  // Saknas: huset är ett rum med husets funktion
  rum?: (s: State, a: Akut, want: number) => { fn: string; rutor: number }[]; // fn = en rad här
  dorr?: number; // dörrens vikt (steg 16.3.156): öppningarna i ett hus med högre vikt får dörr före de andra (utanDorr i bygg.ts). Saknas: 0
  rumstyp?: string; // rummet med den här funktionen är den här raden i RUMSTYPER (rum.ts), och dess storlek gäller (steg 16.3.81). Man sover här: en sovplats
  // byggaren i den väckta byn (namnet på raden i BYGGARE i vackt.ts) som huset prövas efter, med sitt eget behov (akut), steg 16.3.360.
  // Saknas: huset har en egen byggare (hemmen, verkstaden och förrådshuset) eller byggs inte av sig själv
  vack?: 'husen' | 'hemmen' | 'fälten' | 'tron';
}
// företagens hus (foretag.ts sätter kroken, eftersom den läses efter den här filen)
export const foretagKrok: { akut: (s: State, hus?: Hus) => Akut; namn: (s: State, a: Akut) => string } = { akut: () => ({ v: 0, plats: 0 }), namn: () => 'Företaget' };
export const BYGGNADER = {
  sovsal: {
    namn: 'Sovsal', ikon: '🛏️', behov: 'Sovplatser under tak åt alla, mot kylan', fara: true, vikt: 3, sover: true,
    // så många som saknar en sovplats, och lite till för barn som kommer
    akut: s => { const n = living(s).length, u = homeless(s); return { v: n ? u / n : 0, plats: u }; },
    namnFor: (_s, w, h, same) => { const big = sovPersoner(w * h) >= HUS.langhus; return same ? `${big ? 'Långhus' : 'Hydda'} ${same + 1}` : big ? 'Långhuset' : 'Hyddan'; },
  },
  forrad: {
    namn: 'Förrådshus', ikon: '📦', behov: 'Maten ruttnar eller förrådet är fullt: under tak ruttnar och slits det mindre', fara: false, vikt: 2, lager: true, rumstyp: 'forrad',
    // en tom sovsal någon annanstans tar inte bort behovet (steg 12.1.18)
    akut: s => { const a = forradBehov(s); return { ...a, v: a.v * pabudGanger(s, 'bygg_forrad', PAB.byggSort) }; }, // Byggordningen (steg 15.4.7)
    namnFor: (_s, _w, _h, same) => same ? `Förrådshus ${same + 1}` : 'Förrådshuset',
  },
  familjehus: {
    namn: 'Familjehus', ikon: '🏠', behov: 'En familj vill bo för sig och har råd att bygga ett eget hus', fara: false, vikt: 1, sover: true,
    // en familj (ett par med barn) utan eget hus som äger så mycket att den kan betala huset själv
    akut: (s, hus?) => {
      const f = familjUtanHus(s, hus?.ag);
      if (f) return { v: HUS.familjAkut, plats: f.folk.length, ag: f.ag, ...(f.kop ? { kop: true } : {}) };
      // familjen har vuxit ur sitt hus (steg 7.2.6): huset behöver mer plats
      for (const h of housesOf(s)) {
        if (h.fn !== 'familjehus' || h.ag === undefined || !h.klar) continue;
        const folk = familjOf(s, h.ag).length, plats = gridOf(s).rooms.filter(r => r.hus === h.id).reduce((n, r) => n + sovplatser(s, r), 0);
        if (folk > plats) return { v: HUS.familjAkut, plats: folk - plats, ag: h.ag, hus: h.id };
      }
      return { v: 0, plats: 0 };
    },
    namnFor: (s, _w, _h, _same, a) => husNamn(byId(s, a.ag)?.name ?? 'Familjens'),
    // parets rum, barnens rum när de är fler än två, och ett kök när någon i familjen kan härden eller örtköket (steg 16.3.6)
    rum: (s, a, want) => [
      { fn: 'familjehus', rutor: sovRutorFor(2) },
      ...(want > 2 ? [{ fn: 'familjehus', rutor: sovRutorFor(want - 2) }] : []),
      ...(a.ag !== undefined && familjOf(s, a.ag).some(p => knows(p, 'harden') || knows(p, 'ortkok')) ? [{ fn: 'kok', rutor: HUS.kokRutor }] : []),
    ],
  },
  samling: {
    namn: 'Samlingshus', ikon: '🪑', behov: 'En plats att umgås under tak när det är kallt', fara: false, vikt: 1, rumstyp: 'matsal',
    vack: 'husen',
    // en sovsal som ingen sover i blir ett samlingshus (steg 1.6.4). När scenen finns vill byn ha en sal under tak (steg 7.2.7):
    // den blir byns mötesplats i stället för elden, och scenen kan stå där (en samlingssal med en scen är en gillesal)
    akut: s => stationerOf(s).some(t => t.k === 'scen' && isKlar(t)) && !housesOf(s).some(h => h.fn === 'samling') ? { v: HUS.salAkut, plats: Math.max(HUS.salMin, living(s).length) } : { v: 0, plats: 0 },
    namnFor: (_s, _w, _h, same) => same ? `Samlingshus ${same + 1}` : 'Samlingshuset',
  },
  // torkhuset och vedboden (steg 7.3.5, 7.3.6 och 9.2.137): vanliga hus med timmerväggar, en dörr och jordgolv runt det som redan
  // står ute, torkställningarna eller vedhögarna. Byggs av Byggplanens åtgärd omkring (byggplan.ts)
  torkhus: {
    namn: 'Torkhus', ikon: 'tork', behov: 'Under tak torkar maten i alla väder', fara: false, vikt: 0.8, omkring: s => torkUte(s).map(rutorAv), rumstyp: 'torkhus',
    vack: 'husen',
    akut: s => torkUte(s).length ? { v: omkringAkut(torkForlust(s)), plats: 0 } : { v: 0, plats: 0 },
    namnFor: (_s, _w, _h, same) => same ? `Torkhus ${same + 1}` : 'Torkhuset',
  },
  vedbod: {
    namn: 'Vedbod', ikon: 'ved', behov: 'Under tak blir veden aldrig blöt och torkar fortare', fara: false, vikt: 0.8, rumstyp: 'vedbod',
    vack: 'husen',
    omkring: s => zonesOf(s).filter(z => z.hus === undefined && vedUte(s).some(a => a.x >= z.x && a.x < z.x + z.w && a.y >= z.y && a.y < z.y + z.h)).map(z => ({ x: z.x, y: z.y, w: z.w, h: z.h })),
    akut: s => vedUte(s).length ? { v: omkringAkut(vedForlust(s)), plats: 0 } : { v: 0, plats: 0 },
    namnFor: (_s, _w, _h, same) => same ? `Vedbod ${same + 1}` : 'Vedboden',
  },
  // hirdhuset (steg 15.5.3, Striden i detalj: Hären): ett rum med en träningsdocka, ett vapenställ och ett rustningsställ, där ingen
  // sover. Det byggs runt en docka som står ute, som torkhuset runt torkställningarna, och hersirens påbud Bygg hirdhus gör det mer akut
  hirdhus: {
    namn: 'Hirdhus', ikon: 'docka', behov: 'Under tak tränar man i alla väder, och där förvaras byns vapen och rustningar', fara: false, vikt: 0.8, omkring: s => dockaUte(s).map(t => ({ x: t.x - 1, y: t.y - 1, w: 3, h: 3 })), rumstyp: 'ovningssal', // dockan med golv runt om, där vapenstället och rustningsstället får stå
    vack: 'husen',
    akut: s => dockaUte(s).length && !housesOf(s).some(h => h.fn === 'hirdhus' && h.klar) ? { v: Math.min(1, HUS.hirdAkut * hirdKrok.ganger(s)), plats: 0 } : { v: 0, plats: 0 },
    namnFor: (_s, _w, _h, same) => same ? `Hirdhus ${same + 1}` : 'Hirdhuset',
  },
  // fähuset (steg 9.8.9, slatter.ts): djuren står där i istiden och fryser inte. Byggs när byn har betesdjur som inte får plats
  fahus: {
    namn: 'Fähus', ikon: 'fahus', behov: 'Djuren står under tak i istiden och fryser inte', fara: false, vikt: 1.2, rumstyp: 'fahus',
    vack: 'fälten',
    akut: s => fahusAkut(s),
    namnFor: (_s, _w, _h, same) => same ? `Fähus ${same + 1}` : 'Fähuset',
  },
  verkstad: {
    namn: 'Verkstad', ikon: 'verkstad', behov: 'Plats inne för en station som inte får plats i något annat hus (slöjdbänken)', fara: false, vikt: 1, rumstyp: 'verkstad',
    // steg 2.2.17: byn vill bygga en station som står inne, men inget hus har plats för den (sovsalarna är fulla och i ett
    // förrådshus står inga stationer). Huset rymmer stationen, golvet framför den och lite till. Ingen sover där. Står det en
    // verkstad utan station byggs ingen ny
    akut: s => {
      const k = inneUtanPlats(s);
      if (!k || housesOf(s).some(h => h.fn === 'verkstad' && !stationerOf(s).some(t => stationRum(s, t)?.hus === h.id))) return { v: 0, plats: 0 };
      return { v: HUS.verkstadAkut, plats: verkstadPlats(k) };
    },
    namnFor: (_s, _w, _h, same) => same ? `Verkstad ${same + 1}` : 'Verkstaden',
  },
  // ett företags hus (steg 14.1.5, foretag.ts): den som startat ett företag bygger det hus företaget saknar
  naringshus: {
    namn: 'Företagets hus', ikon: 'bord', behov: 'Den som startat ett företag behöver ett hus för det', fara: false, vikt: 1,
    vack: 'tron',
    akut: (s, hus?) => foretagKrok.akut(s, hus),
    namnFor: (s, _w, _h, _same, a) => foretagKrok.namn(s, a),
  },
  // trons hus (steg 10.3.19, troshus.ts): när trons plan är klar, så många golvrutor som planen vill ha och trons hus inte har.
  // Behovet är trons (Akut.tro): bara de troende bygger, av det kyrkan äger, och det hindrar inte byns andra byggen (byggplan.ts)
  // fängelset (steg 11.12.1, 12.1.27 och 16.3.50, fangelse.ts): när byn vill ha ett och behöver fler platser än fängelserna har
  fangelse: {
    namn: 'Fängelse', ikon: 'fangelse', behov: 'Byn vill kunna hålla den som dömts inlåst', fara: false, vikt: 1,
    vack: 'tron',
    dorr: 1, // ett fängelse håller ingen inlåst förrän dörren stänger (fangelseKlart i fangelse.ts): dess öppningar får dörr först
    akut: s => fangelseAkut(s),
    namnFor: (_s, _w, _h, same) => same ? `Fängelse ${same + 1}` : 'Fängelset',
  },
  troshus: {
    namn: 'Trons hus', ikon: 'hov', behov: 'Tron har bestämt hur dess hus ska se ut', fara: false, vikt: 1,
    vack: 'tron',
    akut: s => {
      let bast: Akut = { v: 0, plats: 0 };
      const n = living(s).length;
      for (const tr of s.tron ?? []) {
        if (tr.slut !== undefined || !planKlar(s, tr)) continue;
        const plats = (tr.planRutor ?? planRutor(s, tr, tr.plan?.storlek ?? 'lagom')) - troshusGolv(s, tr), v = (n ? vuxnaTroende(s, tr).length / n : 0) * pabudGanger(s, 'hov', 1); // påbudet Bygg hov (steg 15.4.4)
        if (plats > 0 && v > bast.v) bast = { v, plats, tro: tr.id };
      }
      return bast;
    },
    namnFor: (s, _w, _h, _same, a) => { const tr = (s.tron ?? []).find(q => q.id === a.tro); return tr ? troshusBestamd(s, tr) : 'Trons hus'; },
  },
  // ett sovrum som är fullt: möbeln eller stationen som ska stå där väntar, och huset behöver mer plats (steg 16.3.643). Behovet
  // gäller alltid ett hus som står (Akut.hus), så det bygger ut huset och ger aldrig ett eget
  inredning: {
    namn: 'Plats för möblerna', ikon: 'kista', behov: 'En möbel eller station får inte plats i ett fullt sovrum', fara: false, vikt: 1, sover: true,
    vack: 'hemmen',
    akut: s => { const u = mobelUtanPlats(s); return u ? { v: HUS.mobelAkut * u.lust, plats: Math.ceil(u.saknas / HUS.sovPer), hus: u.hus, ag: husById(s, u.hus)?.ag } : { v: 0, plats: 0 }; },
  },
  // ett rum i ett hus, aldrig ett eget hus: bygget ger rummet funktionen när huset är klart (Hus.rumNy, steg 16.3.5)
  kok: { namn: 'Kök', ikon: 'lagereld', behov: 'Ett rum för härden och matlagningen, där ingen sover', fara: false, vikt: 0, rumstyp: 'kok' },
} satisfies Record<string, Byggnad>;
// torkställningarna ute utan tak, och vedhögarna ute i lagret utan tak
// det som går förlorat per dygn utan tak (grundvärde, steg 10.11.6): maten som ruttnat (s.ruttet glöms med hälften per dygn, så
// det är ungefär ett dygns förlust), och veden som brinner fortare för att den är blöt (BLOTVED.brann gånger andelen blöt ved)
const torkForlust = (s: State) => (s.ruttet ?? 0) * HUS.matVarde;
function vedForlust(s: State) {
  let alla = 0, blot = 0;
  for (const a of stacksOf(s)) if (a.k === 'ved' && isStored(s, a.x, a.y)) { alla += a.n; if (a.blot) blot += a.n; } // veden i förrådet (steg 12.1.55)
  return alla > 0 ? vedPerDygn(s) * blot / alla * BLOTVED.brann * grundvarde('ved') : 0;
}
const omkringAkut = (forlust: number) => Math.min(1, forlust * HUS.omkringDygn / HUS.omkringKostnad);
export const torkUte = (s: State) => stationerOf(s).filter(t => t.k === 'tork' && isKlar(t) && !roofed(s, t.x, t.y));
const rutorAv = (t: { x: number; y: number; k: string }) => ({ x: t.x, y: t.y, w: storlekAv(t).w, h: storlekAv(t).h });
// träningsdockorna som står ute (steg 15.5.3): hirdhuset byggs runt dem
export const dockaUte = (s: State) => stationerOf(s).filter(t => t.k === 'docka' && isKlar(t) && !roofed(s, t.x, t.y));
// hur många gånger så akut hirdhuset är med hersirens påbud Bygg hirdhus (steg 15.4.2; trana.ts sätter kroken)
export const hirdKrok = { ganger: (_s: State) => 1 };
export const vedUte = (s: State) => stacksOf(s).filter(a => a.k === 'ved' && zoneAt(s, a.x, a.y) >= 0 && !roofed(s, a.x, a.y));
export type Fn = keyof typeof BYGGNADER;
export const FN = Object.keys(BYGGNADER) as Fn[];
export const fnId = (h: Hus): Fn => (h.fn ?? 'sovsal') as Fn; // husets funktion; hus från äldre sparfiler är sovsalar
export const fnOf = (h: Hus): Byggnad => BYGGNADER[fnId(h)] ?? BYGGNADER.sovsal;
export const arHem = (h: Hus) => !!fnOf(h).sover; // ett hus man bor i (ett företags hus ägs också av en person, steg 14.1.5)
// funktionen sitter på rummet (steg 7.2.1): rummets egen om den har någon, annars husets, så att ett hus från en gammal sparfil
// blir ett rum med husets funktion. Ett rum utanför något hus räknas som en sovsal
// rummets nyckel är dess minsta golvruta, färdig eller inte: ett rum behåller sin funktion medan en golvruta läggs om (bytMaterial
// sätter b = 0), och köket är ett kök också då (steg 16.3.29)
export const rumGolv = (r: Rum) => r.golv ?? r.tiles;
export const rumNyckel = (r: Rum) => { const g = rumGolv(r); return String(g.length ? Math.min(...g) : -1); };
export function rumFnId(s: State, r: Rum): Fn {
  const h = husById(s, r.hus);
  return (h?.rumFn?.[rumNyckel(r)] ?? (h ? fnId(h) : 'sovsal')) as Fn;
}
export const rumFnOf = (s: State, r: Rum): Byggnad => BYGGNADER[rumFnId(s, r)] ?? BYGGNADER.sovsal;
// rummens funktioner som inte är att sova finns kvar när huset byter funktion eller ägare: köket är ett kök (steg 16.3.5)
export function rumFnKvar(h: Hus) {
  const r = Object.fromEntries(Object.entries(h.rumFn ?? {}).filter(([, fn]) => !(BYGGNADER as Record<string, Byggnad>)[fn]?.sover));
  return Object.keys(r).length ? r : undefined;
}
// väggarna har ändrats (en utbyggnad): varje rums funktion följer med till det rum där dess gamla nyckelruta nu ligger (steg 16.3.5)
export function flyttRumFn(s: State, h: Hus) {
  if (!h.rumFn) return;
  const ny: Record<string, string> = {}, rum = gridOf(s).rooms.filter(r => r.hus === h.id);
  for (const [k, fn] of Object.entries(h.rumFn)) { const r = rum.find(q => rumGolv(q).includes(+k)); if (r) ny[rumNyckel(r)] = fn; }
  h.rumFn = Object.keys(ny).length ? ny : undefined;
}
// så många kan sova i huset: golvrutorna i rummen där man sover, räknade om till personer per rum (steg 16.3.6)
export const husSovPersoner = (s: State, h: Hus) => gridOf(s).rooms.filter(r => r.hus === h.id && r.tiles.length && rumFnOf(s, r).sover).reduce((n, r) => n + sovPersoner(r.tiles.length), 0);
export function setRumFn(s: State, r: Rum, fn: Fn) {
  const h = husById(s, r.hus);
  if (h) { (h.rumFn ??= {})[rumNyckel(r)] = fn; touch(s); }
}
// så många andra hus (utom `utom`) har samma sorts namn som ett nytt hus för funktionen fn med yta w×h inuti väggarna
export function antalLika(s: State, fn: Fn, w: number, h: number, utom?: Hus) {
  const big = sovPersoner(w * h) >= HUS.langhus, hs = housesOf(s).filter(q => q !== utom);
  return fn === 'sovsal' ? hs.filter(q => q.namn.startsWith(big ? 'Långhus' : 'Hydda')).length : hs.filter(q => fnId(q) === fn).length;
}

// hur många högar stacken är (steg B.37)
export const hogar = (a: { k: string; n: number }) => Math.max(1, Math.ceil(a.n / rutaOf(a.k) - 1e-9));
// högarna i förrådet som ligger utanför förrådshusen (forrad = husen, inne = deras rutor), tar skada där och inte får plats på en hylla
// med samma slag. Det som inte tar skada ute, som sten, ger inget behov (steg 16.3.595). De räknas per slag och sammanlagt, och hur många högar till som får plats på golvet och på de tomma hyllorna (steg B.37)
export function forradHogar(s: State, forrad: Set<number>, inne: number) {
  const zs = zonesOf(s), iForrad = (x: number, y: number) => { const z = zs[zoneAt(s, x, y)]; return z?.hus !== undefined && forrad.has(z.hus); };
  const slag: Record<string, number> = {}, hylla: Record<string, number> = {};
  let ledigt = inne;
  for (const a of stacksOf(s)) {
    if (a.n <= 0 || !isStored(s, a.x, a.y)) continue;
    if (!iForrad(a.x, a.y)) { if (wearRate(a.k) > 0) slag[a.k] = (slag[a.k] ?? 0) + hogar(a); continue; }
    ledigt--;
    const f = forvarAt(s, a.x, a.y);
    if (f && !f.redskap) hylla[a.k] = (hylla[a.k] ?? 0) + Math.max(0, f.rymmer - hogar(a));
  }
  for (const t of stationerOf(s)) { const f = iForrad(t.x, t.y) ? forvarAt(s, t.x, t.y) : undefined; if (f && !f.redskap && t.x !== undefined && !stacksOf(s).some(a => a.x === t.x && a.y === t.y && a.n > 0)) ledigt += f.rymmer - 1; }
  for (const k in slag) slag[k] = Math.max(0, slag[k] - (hylla[k] ?? 0));
  return { slag, ute: Object.values(slag).reduce((a, n) => a + n, 0), ledigt };
}
// ett för maten när den ruttnar, ett för materialet när förrådet är fullt
// förrådshusen växer med förrådet (steg 10.2.67): det byn vill ha under tak (rutorna förrådet fyller, efter förrådsmålen) mot det
// förrådshusen rymmer. Bristen avgör hur akut det är och hur stort huset blir; ett förrådshus som blivit för litet byggs ut
function forradBehov(s: State): Akut {
  const forrad = new Set(housesOf(s).filter(h => h.fn === 'forrad' && h.klar).map(h => h.id));
  let inne = 0;
  for (const z of zonesOf(s)) if (z.hus !== undefined && forrad.has(z.hus)) inne += z.w * z.h;
  const rutor = new Set<number>(); // rutorna förrådet fyller med det som tar skada ute
  for (const a of stacksOf(s)) if (a.n > 0 && wearRate(a.k) > 0 && isStored(s, a.x, a.y)) rutor.add(a.y * W + a.x);
  // i högar (steg B.37): en ruta på golvet rymmer en hög och en hylla tre av ett slag. Högarna utanför som får plats på hyllorna
  // med samma slag är inte utan plats
  const { ute, ledigt } = forradHogar(s, forrad, inne);
  const brist = ute - ledigt + Math.round(utanPlatsNu(s)); // och det som legat på marken utan plats (steg 12.1.18)
  if (brist < HUS.forradMinBrist) return { v: 0, plats: 0 };
  // huset tar emot allt, mat och material (inget slag): det byggs för förrådet, inte ett för maten och ett för materialet
  const plats = Math.max(HUS.forradPlats, Math.min(HUS.forradMax, brist));
  // en utbyggnad av ett förrådshus som inte nått sin största storlek och ett nytt hus är båda förslag, och byggplanen väljer
  // efter värde och kostnad (steg 12.1.18)
  return { v: Math.min(1, brist / Math.max(1, rutor.size + utanPlatsNu(s))) * HUS.forradAkut, plats };
}

// det mest akuta behovet just nu: faror först, sedan vikten gånger hur akut det är
export function mostUrgent(s: State) {
  let best: { fn: Fn; a: Akut } | undefined, bs = 0;
  for (const fn of FN) {
    const r: Byggnad = BYGGNADER[fn];
    if (!r.akut) continue;
    const a = r.akut(s);
    if (a.v <= 1e-9) continue;
    const sc = (r.fara ? HUS.faraBonus : 0) + r.vikt * a.v;
    if (sc > bs) { bs = sc; best = { fn, a }; }
  }
  return best;
}

// ---------- familjehus (steg 1.6.3) ----------
// En familj är ägaren, partnern och de barn till dem som inte har egen partner. När ett par med barn inte har något eget
// hus och äger så mycket (förrådet och redskapen, efter värdet) att det räcker till huset, bestämmer familjen sig för att
// bygga ett. Huset ägs av den i paret som har lägst id (hus.ag); den som planerar det kan vara en annan i familjen (planBuild i
// bygg.ts). Det går i arv som föremål (arv.ts) och blir byns när ingen äger det.
// Materialet tas av familjens eget först, sedan efter behovsstegen (bygg.ts: takeForHouse). Familjen sover där.
export { familjOf } from './folk'; // familjen står i folk.ts, så att odlingen också kan läsa den (steg 2.10.13)
export const husNamn = (namn: string) => /[sxz]$/i.test(namn) ? `${namn} hus` : `${namn}s hus`;
// husets namn mitt i en mening (steg 12.1.199): en familjs hus heter efter en person (Ingos hus) och behåller den stora
// bokstaven, annars skrivs det med liten (hyddan, sovsalen, familjens hus)
// ett företags hus (steg 14.1.5) heter också efter sin ägare (Ingos servering), utom byns och kyrkans
export const husIText = (h: { namn: string; fn?: string }) => h.fn === 'familjehus' && / hus$/.test(h.namn) && !h.namn.startsWith('Familjens') ? h.namn : h.fn === 'naringshus' ? husIMening(h.namn) : h.namn.toLowerCase();
// vad familjen äger, i grundvärde: det i förrådet och redskapen
function formogenhet(s: State, folk: Person[]) {
  const ids = new Set(folk.map(q => q.id));
  let v = 0;
  for (const q of folk) v = varuVarde(ownedAll(s, q.id), v);
  for (const t of tingOf(s)) for (const id of ids) v += agtVarde(t, id);
  return v;
}
// vad ett hus med plats för n kostar: timret och trägolvet och arbetet med dem
export function husKostnad(n: number) {
  const w = Math.max(HUS.minSida, Math.ceil(Math.sqrt(n))), h = Math.max(HUS.minSida, Math.ceil(n / w)), vagg = 2 * (w + 2) + 2 * h - 1, V = MATERIAL.timmer, G = MATERIAL.tra;
  return vagg * (V.n * grundvarde(V.item!) + V.tim * ARBETE) + w * h * (G.n * grundvarde(G.item!) + G.tim * ARBETE);
}
// finns ett hus till salu som familjen har råd med (kanKopa i byggplan.ts, som sätter funktionen när allt är laddat)
let kanKopaF: (s: State, ag: number, folk: number) => boolean = () => false;
export const satKanKopa = (f: typeof kanKopaF) => { kanKopaF = f; };
// den första familjen (ett par med barn) som inte har något eget hus och har råd med ett: att bygga ett nytt, eller att köpa ett
// som är till salu (kop, steg 9.2.109)
function familjUtanHus(s: State, ag?: number): { ag: number; folk: Person[]; kop?: boolean } | undefined {
  const hs = housesOf(s);
  for (const o of living(s).sort((a, b) => a.id - b.id)) {
    const pa = byId(s, o.partner);
    if (!pa || !alive(pa) || pa.id < o.id) continue; // paret räknas en gång, från den med lägst id
    if (ag !== undefined && o.id !== ag && pa.id !== ag) continue; // bara den familjen (steg 16.3.469)
    const folk = familjOf(s, o.id);
    if (folk.length < HUS.familjMin || hs.some(h => arHem(h) && (h.ag === o.id || h.ag === pa.id))) continue;
    if (formogenhet(s, folk) >= husKostnad(folk.length)) return { ag: o.id, folk };
    if (kanKopaF(s, o.id, folk.length)) return { ag: o.id, folk, kop: true };
  }
  return undefined;
}

// ---------- var man sover ----------
// Den som hör till en familj med ett eget hus sover där; alla andra sover i byns hus där man sover (sovsalarna), en per
// golvruta under tak. Där en station eller möbel står sover ingen, utom i en halmbädd (en sovplats per bädd), och bäddarna
// tas först (steg 2.2.5). En bädd har en ägare och delas inte (steg 3.10.2): den som äger en bädd där hen sover sover i den,
// och en bädd vars ägare sover någon annanstans står tom tills den flyttats (inredningen i stationer.ts). Cachen gäller så länge husen (s.byggV), tiden (s.now) och antalet levande är desamma. s.now flyttas inom
// ett slag av varje persons egen tid (taskStep i steg.ts), så den räknas om flera gånger per slag (ungefär 0,5 % av körtiden);
// s.now står kvar i nyckeln eftersom familjerna kan ändras inom ett slag
interface Boende { key: string; egna: Map<number, { tiles: number[]; folk: Person[]; hus: number }>; gemensamt: number[]; ovriga: Person[]; overblivna: number; plats: Map<number, number> } // overblivna = så många som inte fick plats i sitt familjehus och sover i byns hus
const boenden = fragMinne<Boende>();
// vem som behöver en egen sovplats (steg 16.3.664): alla utom de minsta barnen, som sover hos sin mor eller far. Ett litet barn
// som inte har någon av dem i byn sover på en egen plats, som alla andra. ids = de som är i byn
export const egenSovplats = (s: State, q: Person, ids: { has: (id: number) => boolean }) =>
  ageOf(q, s.now) >= ALDER.smabarn || ![q.mother, q.father].some(id => id !== undefined && ids.has(id));
function boende(s: State): Boende {
  const ppl = living(s), key = `${s.byggV ?? 0}:${s.now}:${ppl.length}`;
  let b = boenden.get(s);
  if (b && b.key === key) return b;
  const hs = housesOf(s), egna = new Map<number, { tiles: number[]; folk: Person[]; hus: number }>(), gemensamt: number[] = [];
  const egnaTiles = new Map<number, number[]>();
  // de äldsta husen fylls först, så att det är ett nytt hus som står tomt när det blir för många sovplatser
  const nummer = new Map<number, number>(); hs.forEach((h, i) => { if (!nummer.has(h.id)) nummer.set(h.id, i); });
  const ordning = (r: Rum) => nummer.get(r.hus as number) ?? hs.length;
  const baddar: number[] = [];
  for (const r of [...gridOf(s).rooms].sort((a, c) => ordning(a) - ordning(c))) {
    const h = husById(s, r.hus);
    if (h && !rumFnOf(s, r).sover) continue;
    const st0 = stationRutor(s).sov, bb = sovRutor(s, r).filter(i => st0.has(i)), t = [...bb, ...sovRutor(s, r).filter(i => !st0.has(i))].slice(0, Math.max(bb.length, rumPlatser(s, r))); // bäddarna först, och bara så många som rummet rymmer (steg 9.2.36)
    if (h?.ag !== undefined) egnaTiles.set(h.id, [...(egnaTiles.get(h.id) ?? []), ...t]);
    else { const st = stationRutor(s).sov; baddar.push(...t.filter(i => st.has(i))); gemensamt.push(...t.filter(i => !st.has(i))); }
  }
  gemensamt.unshift(...baddar);
  for (const h of hs) {
    let tiles = egnaTiles.get(h.id);
    if (!tiles?.length) continue;
    const st = stationRutor(s).sov;
    tiles = [...tiles.filter(i => st.has(i)), ...tiles.filter(i => !st.has(i))];
    const folk = familjOf(s, h.ag).filter(q => !egna.has(q.id)).sort((a, c) => a.id - c.id);
    const e = { tiles, folk, hus: h.id };
    for (const q of folk) egna.set(q.id, e);
  }
  const ovriga = ppl.filter(q => !egna.has(q.id)).sort((a, c) => a.id - c.id);
  // vem som sover var: först var och en i sin egen bädd, sedan de andra i id-ordning på det som är kvar (bäddar utan ägare
  // först). Ett rum rymmer bara så många sovande som det har platser, och ingen delar plats för att rummet är fullt (steg
  // 11.1.66): de som blir utan i familjens hus sover i byns hus om det finns plats där, och annars ute vid elden, som före det
  // första huset (bedTile är undefined). Bara de minsta barnen sover hos sin mor eller far (egenSovplats), och följer med den som
  // inte fick plats hemma till byns hus
  const lever = new Set(ppl.map(q => q.id)), agd = new Map<number, number>(), plats = new Map<number, number>();
  for (const t of stationerOf(s)) if (t.ag !== undefined && lever.has(t.ag) && isKlar(t) && stationDef(t.k)?.sover) agd.set(t.y * W + t.x, t.ag);
  // sjukstugorna (steg 12.4.10 och 13.1.14): den som är sjuk eller skadad går före de friska till bäddarna i en sjukstuga, i vilket
  // hus den än står, och de med störst behov av att läka först (steg 12.1.235: sjukBehov i mobler.ts); en liten skada ligger hemma
  const sjuka = ppl.filter(q => sjukKrok.vill(s, q)).map(q => ({ q, b: sjukKrok.behov(s, q) })).sort((a, c) => c.b - a.b || a.q.id - c.q.id);
  const stugBadd = new Set<number>(); // sjukstugans bäddar som de sjuka fått: de står fast när de som smittar läggs i rummets ena ände (steg 15.1.184)
  if (sjuka.length) {
    const sov = stationRutor(s).sov, sjukbaddar = gridOf(s).rooms.filter(r => r.tiles.length && sjukKrok.stuga(s, r)).flatMap(r => r.tiles.filter(i => sov.has(i)));
    for (const [n, { q }] of sjuka.entries()) { if (n >= sjukbaddar.length) break; plats.set(q.id, sjukbaddar[n]); stugBadd.add(sjukbaddar[n]); }
  }
  const vaggor = stationerOf(s).filter(t => isKlar(t) && stationDef(t.k)?.vagga).map(t => ({ i: t.y * W + t.x, r: roomAt(s, t.x, t.y) })), iVagga = new Set<number>(); // vaggorna (steg 12.4.5)
  const rumMed = (i: number) => roomAt(s, i % W, Math.floor(i / W)), liten = (q: Person) => ageOf(q, s.now) < ALDER.smabarn;
  // ett litet barn som har sin sovplats i rummet r sover i en ledig vagga där (steg 12.4.5 och 16.3.664): det som sover hos sin mor
  // eller far, det som har en egen plats på golvet och det som äger en bädd. Platsen det annars hade tagit är då kvar åt någon annan
  const iVaggaI = (q: Person, r: Rum | undefined) => {
    const v = r && liten(q) ? vaggor.find(x => x.r === r && !iVagga.has(x.i)) : undefined;
    if (v) { iVagga.add(v.i); plats.set(q.id, v.i); }
    return !!v;
  };
  const fordela = (tiles: number[], folk: Person[]) => {
    const tagna = new Set(plats.values()), egen = new Map(folk.map(q => [q.id, q])), rest: Person[] = [], utan: Person[] = []; // tagna: en bädd som en sjuk tagit (steg 13.1.14)
    for (const i of tiles) {
      const o = agd.get(i), q = o === undefined ? undefined : egen.get(o);
      if (!q || plats.has(q.id) || tagna.has(i)) continue;
      if (iVaggaI(q, rumMed(i))) agd.delete(i); else plats.set(q.id, i);
    }
    const fria = tiles.filter(i => !agd.has(i) && !tagna.has(i));
    for (const q of folk) if (!plats.has(q.id)) (egenSovplats(s, q, lever) ? rest : utan).push(q);
    let n = 0;
    for (const q of rest) if (n < fria.length && !iVaggaI(q, rumMed(fria[n]))) plats.set(q.id, fria[n++]);
    for (const q of utan) {
      const f = [q.mother, q.father].map(id => id === undefined ? undefined : plats.get(id)).find(i => i !== undefined);
      if (f !== undefined && !iVaggaI(q, rumMed(f))) plats.set(q.id, f); // i en ledig vagga i rummet där föräldern sover, annars hos föräldern
    }
    for (const q of rest) if (!plats.has(q.id)) [...new Set(tiles.map(rumMed))].some(r => iVaggaI(q, r)); // golvet är fullt, men en vagga är ledig
    return folk.filter(q => !plats.has(q.id));
  };
  const overblivna: Person[] = [];
  for (const e of new Set(egna.values())) overblivna.push(...fordela(e.tiles, e.folk));
  fordela(gemensamt, [...ovriga, ...overblivna]);
  sjukaISinAnde(s, ppl, plats, new Set([...agd.keys(), ...stugBadd]));
  b = { key, egna, gemensamt, ovriga, overblivna: overblivna.length, plats };
  boenden.set(s, b);
  return b;
}
// de som bor i varje familjehus (husets id), för borden (bordVal i stationer.ts)
export const husFolk = (s: State) => { const m = new Map<number, Person[]>(); for (const e of boende(s).egna.values()) m.set(e.hus, e.folk); return m; };
// huset där p får sova (steg 3.10.2): familjens eget hus, eller undefined för byns hus där man sover
export const sovHus = (s: State, p: Person) => boende(s).egna.get(p.id)?.hus;
// rutan där p sover, också om den är blöt (bedTile tar en torr), eller undefined
export const sovPlats = (s: State, p: Person) => boende(s).plats.get(p.id);
// finns det plats för antal till hos p, om hen bildar ett eget hushåll (steg 16.3.665): de lediga sovplatserna i huset p äger och i
// byns hus. Den som sover i föräldrarnas hus eller ute behöver själv en av dem
export function platsHos(s: State, p: Person, antal: number) {
  const b = boende(s), e = b.egna.get(p.id), eget = e && husById(s, e.hus)?.ag === p.id ? e.tiles : [];
  const rutor = new Set([...eget, ...b.gemensamt]), tagna = new Set(b.plats.values()), egen = b.plats.get(p.id);
  let fria = 0;
  for (const i of rutor) if (!tagna.has(i)) fria++;
  return fria >= antal + (egen !== undefined && rutor.has(egen) ? 0 : 1);
}
// golvrutorna i rummet där man kan sova: där ingen station står, och halmbäddarna (rutan uppe till vänster)
// Lagerrutorna är inget golv att sova på (steg 11.1.66)
const lagerRuta = (s: State, i: number) => zoneAt(s, i % W, Math.floor(i / W)) >= 0;
function sovRutor(s: State, r: Rum) {
  const st = stationRutor(s);
  return r.tiles.filter(i => (!st.at.has(i) || st.sov.has(i)) && (st.sov.has(i) || !lagerRuta(s, i)));
}
// tre rutor per person (steg 9.2.36): så många golvrutor ett sovrum för n personer byggs med, och så många personer som får
// plats på ett golv. Golvet räknas utan stationerna, men med halmbäddarna (de är en del av sovplatsen)
export const sovRutorFor = (n: number) => n * HUS.sovPer + HUS.sovFast;
export const sovPersoner = (rutor: number) => rutor <= 0 ? 0 : Math.max(1, Math.floor((rutor - HUS.sovFast) / HUS.sovPer));
function golvRutor(s: State, r: Rum) {
  const st = stationRutor(s);
  return r.tiles.filter(i => { const t = st.at.get(i); return t ? !!stationDef(t.k)?.sover : !lagerRuta(s, i); }).length;
}
// varje bädd är en sovplats, också om rummet egentligen är för litet för så många (steg 9.2.36)
const rumPlatser = (s: State, r: Rum) => { const st = stationRutor(s).sov; return Math.max(sovPersoner(golvRutor(s, r)), r.tiles.filter(i => st.has(i)).length); };
// sovplatserna i ett rum, i personer, och inga i ett hus där man inte sover (som i boende)
export const sovplatser = (s: State, r: Rum) => husById(s, r.hus) && !rumFnOf(s, r).sover ? 0 : rumPlatser(s, r);
// så många golvrutor i rummet r som något får stå på (en station, en möbel, en lagerruta) utan att sovplatserna blir färre än de
// som sover där (steg 16.3.643): i ett familjehus familjen, i byns hus de andra och dem som inte fick plats hemma, och alla rutor
// i ett hus där man inte sover (steg 2.2.5). Alla frågar den här räkningen. Sovplatserna räknas i personer, på samma sätt som när
// de delas ut (sovplatser, boende), och platserna i de andra sovrummen räknas av. En bädd i rummet är en sovplats, så den som
// ställer en bädd behöver inte fråga. ivagga = så många av dem som får sin plats i det som ställs dit (vaggan)
export function sovKvar(s: State, r: Rum, ivagga = 0) {
  const h = husById(s, r.hus);
  if (h && !rumFnOf(s, r).sover) return Infinity;
  const eget = h?.ag !== undefined, sov = stationRutor(s).sov, badd = r.tiles.filter(i => sov.has(i)).length, golv = golvRutor(s, r);
  const andra = gridOf(s).rooms.filter(q => q !== r && (eget ? q.hus === h!.id : husById(s, q.hus)?.ag === undefined)).reduce((n, q) => n + sovplatser(s, q), 0);
  const b = eget ? undefined : boende(s), behov = (b ? b.ovriga.length + b.overblivna : familjOf(s, h!.ag!).length) - andra - ivagga;
  return golv - (behov <= badd ? badd : behov <= 1 ? 1 : sovRutorFor(behov)); // det minsta golv som sovPersoner ger behov personer plats på
}
// så många som sover under tak men inte i en halmbädd
// rutan i är en bädd: en sovplats (halmbädden, sängen), vaggan för spädbarnet eller sjukbädden för den sjuke (steg 12.1.256)
export const baddRuta = (s: State, i: number) => { const st = stationRutor(s); return st.sov.has(i) || st.bara.has(i); };
// p sover i en bädd (steg 12.1.256): rutan p sover på är en bädd av något slag
export const soverIBadd = (s: State, p: Person) => { const i = bedTile(s, p); return i !== undefined && baddRuta(s, i); };
export function utanBadd(s: State) {
  const b = boende(s), st = { has: (i: number) => baddRuta(s, i) };
  if (!b.gemensamt.length) { let n = Math.max(0, b.ovriga.length - b.gemensamt.length); for (const e of new Set(b.egna.values())) n += Math.max(0, e.folk.length - e.tiles.filter(i => st.has(i)).length); return n; } // (de som sover ute utan bädd)
  let n = Math.min(b.ovriga.length, b.gemensamt.length) - Math.min(b.ovriga.length, b.gemensamt.filter(i => st.has(i)).length);
  for (const [h, e] of new Map([...b.egna.values()].map(e => [e.tiles, e]))) n += Math.min(e.folk.length, h.length) - Math.min(e.folk.length, h.filter(i => st.has(i)).length);
  return n;
}
// så många som saknar en egen sovplats under tak
export const homeless = (s: State) => { const b = boende(s); return Math.max(0, b.ovriga.length - b.gemensamt.length); };
// byn har inget tak att sova under: inga gemensamma sovplatser
export const utanTak = (s: State) => !boende(s).gemensamt.length;
// den sjuke sover för sig (steg 9.5.5 och 13.10.19, kunskapen Smittan): när någon i byn kan Smittan och sjukdomen smittar, i ett
// färdigt hus att sova i (en hydda, ett långhus eller ett familjehus) där ingen bor. Finns inget sådant ligger de i rummets ena
// ände (sjukaISinAnde). En ruta per sjuk i huset, ingen frisk sover där
const smittar = (p: Person) => !!p.sjuk && p.sjuk.st !== undefined && SJUKDOMAR[p.sjuk.k].smitta > 0;
const kanSmittan = (s: State) => living(s).some(q => kn(q, 'smitta') >= 0.5);
// de sjuka i ett rum byter plats med de friska, så att de sjuka får rutorna i rummets ena ände. Egna bäddar, sjukstugans bäddar och
// de minsta barnen (som sover hos en förälder) flyttas inte
function sjukaISinAnde(s: State, ppl: Person[], plats: Map<number, number>, fasta: Set<number>) {
  if (!ppl.some(smittar) || !kanSmittan(s)) return;
  const rum = new Map<Rum, Person[]>();
  for (const q of ppl) {
    const i = plats.get(q.id), r = i === undefined || fasta.has(i) || ageOf(q, s.now) < ALDER.smabarn ? undefined : roomAt(s, i % W, Math.floor(i / W));
    if (r) rum.set(r, [...(rum.get(r) ?? []), q]);
  }
  for (const [r, folk] of rum) {
    if (!folk.some(smittar)) continue;
    const xs = r.tiles.map(i => i % W), ys = r.tiles.map(i => Math.floor(i / W)), bred = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys);
    const led = (i: number) => bred ? (i % W) * W + Math.floor(i / W) : i;
    const rutor = folk.map(q => plats.get(q.id)!).sort((a, c) => led(a) - led(c));
    [...folk].sort((a, c) => +smittar(c) - +smittar(a) || led(plats.get(a.id)!) - led(plats.get(c.id)!) || a.id - c.id).forEach((q, n) => plats.set(q.id, rutor[n]));
  }
}
// p ligger sjuk för sig
export const forSig = (s: State, p: Person) => smittar(p) && kanSmittan(s) && (sjukBadd(s, p) !== undefined || boende(s).plats.has(p.id));
export const FOR_SIG = 'Ligger sjuk för sig, så att de andra inte smittas';
function sjukBadd(s: State, p: Person) {
  if (!smittar(p) || !kanSmittan(s)) return undefined;
  const b = boende(s), bor = new Set([...b.plats.values()]);
  for (const h of housesOf(s)) {
    if (!h.klar || h.ut) continue;
    const rutor = gridOf(s).rooms.filter(r => r.hus === h.id && rumFnOf(s, r).sover).flatMap(r => sovRutor(s, r)).filter(i => !blot(s, i)); // (ingen sover på en blöt ruta)
    if (!rutor.length || gridOf(s).rooms.some(r => r.hus === h.id && r.tiles.some(i => bor.has(i)))) continue;
    const sjuka = living(s).filter(smittar).sort((a, c) => a.id - c.id);
    return rutor[sjuka.indexOf(p) % rutor.length];
  }
  return undefined;
}
// var p sover: en egen ruta under tak om det finns, annars ingenstans. Finns färre platser än folk delar man
export function bedTile(s: State, p: Person) {
  const iso = sjukBadd(s, p); if (iso !== undefined) return iso; // den sjuke i ett tomt hus när byn kan Smittan (steg 9.5.5)
  const b = boende(s), t = b.plats.get(p.id);
  if (t === undefined || !blot(s, t)) return t;
  const tagna = new Set(b.plats.values()); // en annan ledig ruta, inte någon annans plats (steg 11.1.66)
  return (b.egna.get(p.id)?.tiles ?? b.gemensamt).find(i => !blot(s, i) && !tagna.has(i)); // ingen sover på en blöt ruta: en annan, eller ingen (steg 3.8.7, flod.ts)
}
// rutan är blöt: vattnet står där eller stod där nyss, eller golvet är lera (steg 3.8.7, flod.ts)
const blot = (s: State, i: number) => flodBlot(s, i) || gridOf(s).at.get(i)?.m === 'lera';

// ---------- varje timme ----------
export function stepByggnader(s: State) {
  if (s.ruttet) s.ruttet = s.ruttet * HUS.ruttGlom < HUS.ruttGlomMin ? undefined : s.ruttet * HUS.ruttGlom;
  // ett hus vars ägare är borta utan arvingar (eller har flyttat) blir byns
  for (const h of housesOf(s)) {
    if (h.ag === undefined) continue;
    const o = byId(s, h.ag);
    if (o && alive(o)) continue;
    h.ag = undefined; husNytt(s, h, 'ag', 'Har nyss blivit byns.'); log(s, `${stor(iMening(h.namn))} har ingen ägare längre och blir byns.`, 'world');
  }
  tomNu(s);
  stationensHyllor(s);
}
// stationens hyllor (steg 7.2.9 och 16.1.171): i varje klart hus där det står stationer med arbete blir några rutor på golvet
// lagerplatser för just det stationerna i rummet använder (stationAnv), med högre prioritet än byns lager för de slagen, så att
// den som arbetar har det nära till hands. En station som står ute får på samma sätt en lagerruta bredvid sig, utanför
// gångstråken. Bärarna fyller på dem från förrådet som alla andra lagerplatser, och listan räknas om varje timme
export function stationensHyllor(s: State) {
  for (const h of housesOf(s)) if (h.klar) husetsLager(s, h);
  const zs = zonesOf(s), upp = stationRutor(s), klara = stationerOf(s).filter(isKlar);
  const anv = new Map<string, string[]>(), anvAv = (k: string) => { let l = anv.get(k); if (!l) anv.set(k, l = stationAnv(s, k)); return l; };
  for (const h of housesOf(s)) {
    if (!h.klar || fnOf(h).lager) continue; // i ett förrådshus är hela golvet en lagerplats (husetsLager)
    const st = klara.filter(t => stationRum(s, t)?.hus === h.id && anvAv(t.k).length);
    const hyllor = zs.filter(z => z.hus === h.id && z.w * z.h <= 1);
    if (!st.length) { for (const z of hyllor) if (z.bara?.length) { z.bara = []; changed(s); } continue; }
    const bara = [...new Set(st.flatMap(t => anvAv(t.k)))].sort();
    for (const z of hyllor) {
      if (z.slag || z.bara?.join() !== bara.join() || z.mobel !== VERKSTAD_MOBEL) { z.slag = undefined; z.bara = bara; z.prio = HUS.hyllaPrio; z.mobel = VERKSTAD_MOBEL; changed(s); }
      const namn = lagerNamn(s, z, h);
      if (z.namn !== namn) z.namn = namn;
    }
    const vill = Math.ceil(st.length / HUS.verkstadHyllor);
    if (hyllor.length >= vill) continue;
    // i ett rum där stationerna står, och bara där rutan inte tar en sovplats som någon behöver
    const i = [...new Set(st.map(t => stationRum(s, t)!))].filter(r => sovKvar(s, r) >= 1).flatMap(r => r.tiles).find(t => !upp.at.has(t) && !upp.sitt.has(t) && !zs.some(z => z.x === t % W && z.y === Math.floor(t / W)) && mobelRuta(s, t % W, Math.floor(t / W))); // där hyllan kan stå (steg 16.3.175)
    if (i === undefined) continue;
    const ny: Zone = { x: i % W, y: Math.floor(i / W), w: 1, h: 1, bara, prio: HUS.hyllaPrio, hus: h.id, mobel: VERKSTAD_MOBEL };
    ny.namn = lagerNamn(s, ny, h);
    zs.push(ny);
    changed(s); enPerRuta(s); count(s, 'verkstadHylla'); // det som redan låg där blir en sak per ruta, som i förrådshuset
  }
  // stationerna ute: en lagerruta bredvid var och en som använder något, och ingen kvar när stationen är borta
  for (let j = zs.length - 1; j >= 0; j--) { const z = zs[j]; if (z.stn !== undefined && !klara.some(t => t.id === z.stn && !t.inne && anvAv(t.k).length)) { zs.splice(j, 1); changed(s); } }
  for (const t of klara) {
    if (t.inne) continue;
    const bara = anvAv(t.k);
    if (!bara.length) continue;
    const z = zs.find(q => q.stn === t.id);
    if (z) { if (z.bara?.join() !== bara.join()) { z.bara = bara; changed(s); } continue; }
    const { w, h } = storlekAv(t), ledig = lagerVidStation(s, t);
    let ruta: { x: number; y: number } | undefined;
    for (let y = t.y - 1; y <= t.y + h && !ruta; y++) for (let x = t.x - 1; x <= t.x + w && !ruta; x++) if (ledig(x, y) && !strakI(s, x, y, 1, 1)) ruta = { x, y };
    if (!ruta) continue;
    zs.push({ ...ruta, w: 1, h: 1, namn: `Lagret vid ${stationDef(t.k)!.namn.toLowerCase()}`, bara, prio: HUS.hyllaPrio, stn: t.id });
    changed(s); enPerRuta(s); count(s, 'stationLager'); // det som redan låg där och bredvid blir en sak per ruta, som vid hyllan
  }
}
// kan lagerrutan till stationen t ute ligga på rutan (x, y)? En ny läggs bredvid stationen och aldrig i ett gångstråk, men
// den som redan finns ligger kvar när ett stråk kommer till eller stationen flyttas ett steg, så en ruta byn minns prövas bara så här (minnetsRutor i vackt.ts, steg 16.3.597)
export function lagerVidStation(s: State, t: Station) {
  const fram = new Set(framfor(t).map(q => q.y * W + q.x)), upp = stationRutor(s);
  return (x: number, y: number) => usable(s, x, y) && !roomAt(s, x, y) && !fram.has(y * W + x) && !upp.at.has(y * W + x) && !upp.sitt.has(y * W + x) && zoneAt(s, x, y) < 0;
}
// möbeln som stationens lagerplats i ett hus vill ha (steg 16.3.175): en hylla (raden hylla i STATIONER) på varje lagerplats, genom
// möbelns brist (forvarBrist i stationer.ts), och materialet läggs på den
export const VERKSTAD_MOBEL = 'hylla';
// namnet på stationens lagerplats i huset h (steg 16.3.175): Hyllan i verkstaden när möbeln den vill ha står färdig där, annars
// Lagerplatsen i verkstaden
function lagerNamn(s: State, z: Zone, h: Hus) {
  const t = stationerOf(s).find(q => q.x === z.x && q.y === z.y);
  return t && t.k === z.mobel && isKlar(t) ? `${stor(bestamd(stationDef(t.k)!.namn)[0])} i ${husIMening(h.namn)}` : `Lagerplatsen i ${husIMening(h.namn)}`;
}
// det stationen av sorten k använder: materialet och verktygen i recepten som görs där (RECEPT.bank), det arbetet vid den
// tagit ur förrådet (actForbruk, minst HUS.hyllaAnv), redskapen arbetet kräver och det som hör till stationen (vid)
export function stationAnv(s: State, k: string): string[] {
  const d = stationDef(k);
  if (!d) return [];
  const ut = new Set<string>(Object.keys(d.vid ?? {}));
  for (const r of RECEPT_LIST) { const q = RECEPT[r] as ReceptRad; if (q.bank === k) { for (const m in q.av ?? {}) ut.add(m); for (const m in q.verktyg ?? {}) ut.add(m); } }
  for (const a of d.gor) {
    for (const m in ACTS[a]?.redskap ?? {}) ut.add(m);
    const f = s.actForbruk?.[a];
    for (const m in f ?? {}) if (f![m] >= HUS.hyllaAnv) ut.add(m);
  }
  return [...ut].filter(m => SAKER[m]).sort();
}

// ---------- funktionen och rivningen (steg 1.6.4 och 16.3.82) ----------
// Ett hus byter funktion eller rivs genom Byggplanen (bytaFn och riva i byggplan.ts), vägt med värde och kostnad som de andra
// åtgärderna. Här står det som byter funktionen och river, och vad huset används till nu
// ett nytt namn efter funktionen
function nyttNamn(s: State, h: Hus, fn: Fn, a: Akut) {
  const r: Byggnad = BYGGNADER[fn], w = h.w - 2, hh = h.h - 2, same = antalLika(s, fn, w, hh, h);
  return r.namnFor ? r.namnFor(s, w, hh, same, a) : r.namn;
}
export function bytFn(s: State, h: Hus, fn: Fn) {
  const fore = h.namn;
  husNytt(s, h, 'fn', `Var nyss ${fore.toLowerCase()}.`);
  h.fn = fn; h.tom = undefined; h.om = s.now; h.rumFn = rumFnKvar(h);
  h.namn = nyttNamn(s, h, fn, { v: 0, plats: 0, ag: h.ag });
  husetsLager(s, h);
  touch(s); count(s, 'bytt_' + fn);
  log(s, `${stor(husIMening(fore))} blev ${husIMening(h.namn)}.`, 'world'); kronikaBer(s, 'k_nyFunktion', h.id, { fore: husIMening(fore), hus: husIMening(h.namn) });
  husKlar(s, h);
}
// byns hus h rivs, och HUS.rivTillbaka av träet kommer tillbaka till byn
export function rivTomt(s: State, h: Hus) {
  const ved = rivHus(s, h, true);
  log(s, `${stor(iMening(h.namn))} behövdes inte längre och revs. ${stor(antal(Math.round(ved), 'ved'))} kom tillbaka till byn.`, 'world'); kronikaBer(s, 'k_rivet', h.id, { hus: husIMening(h.namn) });
}
// det huset används till just nu, i golvrutor (steg 16.3.82): HUS.sovPer rutor för varje sovplats där någon sover, lagerrutorna där
// något ligger och rutorna under stationerna man arbetar vid. Byggplanen räknar ur det vad som går förlorat när huset byter funktion
// eller rivs, och ett hus som inte används får veta sedan när (Hus.tom)
export function husAnvand(s: State, h: Hus) {
  const tiles = new Set(gridOf(s).rooms.filter(r => r.hus === h.id).flatMap(r => r.tiles));
  if (!tiles.size) return 0;
  let n = 0;
  for (const i of new Set(boende(s).plats.values())) if (tiles.has(i)) n += HUS.sovPer;
  for (const a of stacksOf(s)) if (a.n > 0 && tiles.has(a.y * W + a.x) && zoneAt(s, a.x, a.y) >= 0) n++;
  for (const t of stationerOf(s)) if (isKlar(t) && !!stationDef(t.k)?.gor.length && stationRum(s, t)?.hus === h.id) { const { w, h: hh } = storlekAv(t); n += w * hh; }
  return Math.min(tiles.size, n);
}
// varje timme: sedan när byns hus inte används (ett eget hus har sin egen tid på husmarknaden, rivOmTomt i byggplan.ts)
function tomNu(s: State) {
  for (const h of housesOf(s)) {
    if (h.ag !== undefined || !h.klar) continue;
    if (husAnvand(s, h) > 0) h.tom = undefined; else h.tom ??= s.now;
  }
}
// är det varmare inne i rummet än vid elden? c = kylan (coldOf): hur kallt det är ute
// En släckt eld värmer inte, vad som än finns att tända den med. f är elden man annars skulle sitta vid (den som brinner, val.ts).
// Den som fryser väger alla sätt att bli varm i varme.ts
export function varmareInne(s: State, rum: Rum, c: number, f = eldPlats(s)) {
  const inne = -c * (1 - shelterOf(s, rum, Math.min(living(s).length, rum.tiles.length))), ute = heatAt(s, f.x + 0.5, f.y + HUS.varmeY) * KROPP.eldVarme - c;
  return inne >= Math.min(0, ute) - HUS.varmeMarg;
}
// fähusens rum som saknar en krubba (steg 10.2.88): där ställs nästa krubba
export const fahusUtanKrubba = (s: State): Rum[] => gridOf(s).rooms.filter(r => { const h = husById(s, r.hus); return !!h?.klar && fnId(h) === 'fahus' && !krubbaKrok.iRum(s, r); });
// stationer.ts sätter kroken (den läses efter den här filen)
export const krubbaKrok = { iRum: (_s: State, _r: Rum) => false };
// långhuset (steg 10.2.68): byns största sovsal (ingen äger den) med minst HUS.langhus sovplatser, där högsätet och bänkarna står
export function langhusRum(s: State): Rum | undefined {
  let best: Rum | undefined, bn = 0;
  for (const r of gridOf(s).rooms) {
    const h = husById(s, r.hus);
    if (!h?.klar || h.ag !== undefined || fnId(h) !== 'sovsal') continue;
    const n = sovplatser(s, r);
    if (n >= HUS.langhus && n > bn) { bn = n; best = r; }
  }
  return best;
}
export const samlingRum = (s: State): Rum | undefined => {
  const ids = new Set(housesOf(s).filter(h => h.klar).map(h => h.id));
  return ids.size ? gridOf(s).rooms.find(r => r.hus !== undefined && ids.has(r.hus) && r.tiles.length && rumFnId(s, r) === 'samling') : undefined;
};

// en färdig station som man arbetar vid står i huset (en verkstad, steg 2.2.17). Vad rummen är visar taggarna (RUMSTYPER i rum.ts)
export const harArbete = (s: State, h: Hus) => stationerOf(s).some(t => isKlar(t) && !!stationDef(t.k)?.gor.length && stationRum(s, t)?.hus === h.id);

// ---------- ett hus blir färdigt ----------
// husets golv är en lagerplats bara så länge huset är ett förrådshus: ett förrådshus som blir något annat har ingen kvar, och i ett
// förrådshus är hela golvet en lagerplats, utan hyllor och förrådsrum som egna lagerplatser. En ruta hör till högst en lagerplats:
// annars säger den ena att saken ligger fel och den andra att den ligger rätt, och samma hög tas upp och läggs tillbaka om och om igen
export function husetsLager(s: State, h: Hus) {
  const lager = !!fnOf(h).lager, zs = zonesOf(s), fel = (z: Zone) => z.hus === h.id && (z.rum || z.w * z.h <= 1 ? lager : !lager);
  if (!zs.some(fel)) return;
  s.lagren = zs.filter(z => !fel(z)); changed(s);
}
// ett förrådshus: golvet blir en lagerplats under tak, viktigast av alla, så att det som ligger ute bärs in dit
export function husKlar(s: State, h: Hus) {
  if (!fnOf(h).lager || zonesOf(s).some(z => z.hus === h.id)) return;
  const r = h.rek[0], z: Zone = { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: r.h - 2, namn: h.namn, prio: 3, hus: h.id }, sort = bristSort(s); // huset tar emot den sort som förlorar mest på att ligga ute, annars allt (steg 16.3.644)
  zonesOf(s).push(z);
  if (sort) satSort(s, z, sort);
  changed(s);
  enPerRuta(s);
  log(s, `${stor(iMening(h.namn))} är ${bojd('färdig', h.namn)}. Där ruttnar och slits maten mindre.`, 'world');
}
// den som vill ligga i en sjukbädd (steg 12.4.10), satt i mobler.ts (som läses efter den här filen)
export const sjukKrok = { vill: (_s: State, _p: Person) => false, behov: (_s: State, _p: Person) => 0, stuga: (_s: State, _r: Rum) => false };
