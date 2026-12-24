import { foljdKrok } from './foljdkrok';
import { gen } from './ord';
import { liten, talOrd, hans, och } from './ord';
import { KROPP, ageOf, alive, count, getRel, isParent, isSick, livet, living, log, paKartan, familjOf } from './folk';
import { pick, rnd } from './slump';
import { DAY, Person, Rel, STATS, Stat, State, Upplevelse } from './typer';
import { roomAt } from './byggnad';
import { balans } from './balans';
import { andeRiktning, troUpplev } from './religion';
import { foodDays } from './ekonomi';
import { arFoljd, foljdHande, type Sed } from './seder';
import { svartSjukNu } from './sjukdom';
import { STATIONER } from './stationer';
import { tvivla } from './kultlatt';
import { narmare } from './relationer';
import { UPP_LAR } from './typer';
import type { Act, Skill } from './typer';
import { ACTS } from './handlingar';

// Uppväxten (steg 3.1.2, "Uppväxt" i designdokumentet): det ett barn är med om blir en upplevelse som det minns hela livet,
// och upplevelserna flyttar egenskaperna. Det man föds med är anlagen (p.anlag, ärvs av barnen); p.pot är anlagen plus det
// upplevelserna flyttar, och det är p.pot som alla andra system läser (stat i folk.ts, sederna i seder.ts). Byns seder drar
// inte i barnen: en generation formas av sin egen tid, så byn kan svänga mellan generationerna.
//
// Ur den långa kodkartan (steg 16.1.47):
// Uppväxten (steg 3.1.2): registret `UPPLEVELSER` (text, chans att det fastnar, alternativa effekter på egenskaperna,
// `tidig`) och blocket `UPPV` (system 'uppvaxt'). `upplev(s, p, k, om)` ger ett barn (från `UPPV.fran` till `UPPV.alder`
// år) en upplevelse i `p.upp` med slumpföljden `uppvaxt`, högst en av varje slag och `UPPV.max` sammanlagt, och räknar
// om `p.pot` = `p.anlag` (det man föds med och ärver vidare, folk.ts) plus upplevelserna, högst ±`UPPV.tak`. Kroken
// sitter där det händer: skada (halsa.ts), svampförgiftning (fynd.ts), stöld (behov.ts), skilsmässa och gräl (samtal.ts
// via `barnTill`), bästa vän och mentor (relationer.ts), första elden och nya tekniker (eld.ts, teknik.ts via
// `allaBarn`), död och födsel (liv.ts via `uppvaxtDod`, `uppvaxtFodd`); nära svält, köld, svår sjukdom, lek och trygghet
// prövas i `stepUppvaxt` (en gång i timmen i steg.ts). Personrutan visar listan under Upplevelser i presentationen och
// minnet vid egenskapen i Egenskaper (person.ts). Räknas som `upp_<slag>`. Scenariot `uppvaxt` Den hårda vintern
// (`hardVinter`, motgang.ts via `allaBarn`).

// ---------- balanstal (regel 8) ----------
export const UPPV = balans('uppvaxt', {
  fran: 3, // från den här åldern (år) minns man det man är med om (att bli föräldralös formar också den som är yngre) ...
  alder: 14, // ... och till den här formar det en
  max: 5, // så många upplevelser minns man högst; kommer en starkare när listan är full trängs den svagaste undan
  tak: 5, // upplevelserna flyttar en egenskap högst så här mycket sammanlagt (skalan 1–20)
  naraHalsa: 0.6, // nära att svälta eller frysa ihjäl: kroppen tar skada och hälsan är under detta
  sjukHalsa: 0.5, // svårt sjuk: sjuk och hälsan under detta
  skadaGrad: 0.5, // en allvarlig skada: graden minst så här (0–1)
  sagDod: 6, // såg någon dö: inom så här många rutor
  syskonFran: 3, // ett småsyskon formar den som är minst så här gammal (år)
  tryggMatt: 0.6, // tryggt: inne i ett hus, mätt över detta ...
  tryggVarm: 0.8, // ... och varm över detta
  // vuxenlivet (steg 4.1.1.2): en vuxen är svårare att forma
  vuxenChans: 1 / 3, // en vuxen får det att fastna med så stor del av barnets chans ...
  vuxenEffekt: 0.5, // ... och det flyttar en egenskap så stor del (men minst 1)
  vuxenMax: 3, // så många upplevelser minns man högst från vuxenlivet ...
  vuxenTak: 3, // ... och så mycket flyttar de en egenskap sammanlagt (barndomen har sina egna, max och tak)
  fordarvDod: 3, // ledde byn i fördärvet: så många svalt eller frös ihjäl medan hen ledde ...
  fordarvKrymp: 0.8, // ... eller byn krympte till så här stor del av den hen tog över
  gammal: 60, // blev gammal och såg alla jämnåriga dö: från den här åldern (år) ...
  jamnarig: 5, // ... och jämnåriga är de som är födda högst så här många år ifrån
  manga: 5, // gjorde många usla eller fina saker: så många
  blekna: 15, // en upplevelse från vuxenlivet bleknar ett steg per så här många dygn (år i spelet), en tung hälften så fort (steg 4.1.1.4) ...
  bleknaAnde: 4, // ... och ett steg tar 1 från varje egenskap och så här mycket från andligheten; när inget är kvar är den glömd
  smedjaNara: 5, // ett barn är nära när det smids (eller kolas, vävs, sys och färgas, steg 15.3.1) inom så här många rutor (steg 13.1.7; chansen per timme står på raden)
  lar: 1.25, // en färdighet som en upplevelse gör lättare (lar på raden) lärs så här många gånger fortare
  foretagBra: 10, // ett företag har gått bra länge när det gått med vinst så här många dygn i följd (år i spelet; steg 15.3.2)
  bandDygn: 2, // två som var med om samma motgång inom så här många dygn (år i spelet) gick igenom den ihop (band på raden, steg 16.3.343)
  overflodDygn: 9, // levde i överflöd: maten i förrådet räcker fler dygn än så här (steg 4.5.4.9; chansen per timme står på raden)
});

// ---------- upplevelserna (registret) ----------
// text: raden i personrutan ({om} = vad eller vem det gällde), chans: att det fastnar när det händer (för det som prövas
// varje timme: chansen per timme; följden i sederna och trons skalor, som räknas en gång när det börjar, får då sin egen chans per händelse i foljdChans), e: vad det kan göra med egenskaperna, ett av alternativen slumpas, tidig: formar också
// den som är yngre än UPPV.fran. vem (steg 4.1.1.2): om raden gäller barn, vuxna eller båda. Talen gäller ett barn; en vuxen
// får chansen gånger UPPV.vuxenChans och effekten gånger UPPV.vuxenEffekt (minst 1). vuxenTal: talen gäller i stället en
// vuxen, och ett barn får tre gånger chansen och dubbla effekten (raderna som kom med steg 4.1.1.2)
// ande (steg 4.1.1.3): upplevelsen flyttar också andligheten (religion.ts), uppåt eller nedåt. tung (steg 4.1.1.4): bleknar
// hälften så fort i vuxenlivet
// sed (steg 4.5.4.9): åt vilket håll upplevelsen drar personens hållning i sederna, 1 = lite, 2 = tydligt, 3 = mycket (negativt =
// sedens andra sida); ett steg är SED.uppSteg (seder.ts). kort: namnet på upplevelsen utan {om} (fliken Seder)
interface UpplevelseDef { ikon: string; /* symbolen i Sederna (steg 16.1.20): en ny upplevelse utan symbol är ett typfel */ nara?: () => readonly string[]; /* barnet är nära den som gör en av de här handlingarna (UPPV.smedjaNara, chansen per timme; steg 13.1.7, 15.3.1) */ lar?: Skill; /* färdigheten som blir lättare att lära (UPPV.lar, steg 13.1.7) */ foralder?: string; /* raden i UPPLEVELSER som föräldrarna är med om när det här börjar för deras barn (steg 16.3.318) */ rus?: number[]; /* utfallen på lusten till rus (steg 12.1.175) */ text: string; chans: number; foljdChans?: number; /* följdens chans per händelse, när chans gäller per timme (steg 16.3.319) */ e: Partial<Record<Stat, number>>[]; vem: 'barn' | 'vuxen' | 'bada'; tidig?: true; vuxenTal?: true; ande?: true; tung?: true; sed?: Partial<Record<Sed, number>>; kort?: string; band?: number; /* så mycket närmare kommer två som var med om samma motgång samtidigt (UPPV.bandDygn, steg 16.3.343) */ ihop?: string /* motgången i relationens text: "De har gått igenom en svält ihop" */ }
export const UPPLEVELSER = {
  skadad: { ikon: 's_skarsar', text: 'Skadades svårt: {om}', chans: 0.6, e: [{ mod: -2 }, { uthallighet: 2 }, { mod: -1, uthallighet: 1 }], vem: 'bada', sed: { forsiktighet: 1 }, ande: true },
  svalt: { ikon: 's_mat', text: 'Var nära att svälta ihjäl', band: 10, ihop: 'en svält', chans: 0.3, foljdChans: 0.5, e: [{ flit: 2 }, { flit: 1, empati: -1 }], vem: 'bada', sed: { forsiktighet: 2, arbete: 1 }, ande: true, foralder: 'barnSvalt' },
  frys: { ikon: 's_kall', text: 'Var nära att frysa ihjäl', chans: 0.3, foljdChans: 0.5, e: [{ flit: 1, mod: -1 }, { uthallighet: 2 }], vem: 'bada', sed: { forsiktighet: 2 }, ande: true },
  svamp: { ikon: 'giftsvamp', text: 'Blev förgiftad av svamp', chans: 0.6, e: [{ nyfikenhet: -2 }, { nyfikenhet: -1, minne: 1 }], vem: 'bada', sed: { nyfikenhet: -2, forsiktighet: 1 } },
  sjuk: { ikon: 's_inf', text: 'Var svårt sjuk', chans: 0.05, foljdChans: 0.5, e: [{ styrka: -1, empati: 2 }, { styrka: -2 }], vem: 'bada', sed: { gemenskap: 1 }, ande: true },
  foralder: { ikon: 's_dod', text: 'Miste sin {om}', kort: 'Miste en förälder', chans: 0.9, e: [{ empati: 2 }, { empati: -2 }, { flit: 2 }], vem: 'bada', sed: { gemenskap: 1 }, ande: true },
  syskon: { ikon: 's_dod', text: 'Miste {om}', chans: 0.7, e: [{ empati: 2 }, { karisma: -2 }], vem: 'bada', sed: { gemenskap: 1 }, kort: 'Miste någon nära', ande: true },
  sagDod: { ikon: 'dodkropp', text: 'Såg {om} dö', chans: 0.4, e: [{ mod: -2 }, { mod: -1, empati: 1 }], vem: 'bada', sed: { forsiktighet: 1 }, kort: 'Såg någon dö' },
  sagSkandad: { ikon: 'skandad', text: 'Såg {om}s skändade kropp', chans: 0.5, e: [{ mod: -2 }, { empati: 1, mod: -1 }, { mod: 1, empati: -1 }], vem: 'bada', sed: { forsiktighet: 1 }, kort: 'Såg en skändad kropp' }, // steg 10.4.13
  foraldralos: { ikon: 's_dod', text: 'Blev föräldralös och växte upp hos andra', chans: 0.9, e: [{ flit: 2, karisma: -1 }, { mod: 2, empati: -1 }], tidig: true, vem: 'barn', sed: { gemenskap: 2 } },
  skilsmassa: { ikon: 'b_skam', text: 'Föräldrarna gick isär', chans: 0.7, e: [{ karisma: -2 }, { empati: -1, flit: 1 }], vem: 'barn', sed: { barn: -1 } },
  gral: { ikon: 'r_rival', text: 'Föräldrarna grälade ofta', chans: 0.04, e: [{ empati: -2 }, { karisma: -1 }, { aggression: 2 }], vem: 'barn', sed: { barn: -1 } },
  syskonFodd: { ikon: 's_barn', text: 'Fick ett småsyskon, {om}', chans: 0.2, e: [{ empati: 2 }, { flit: 1 }], vem: 'barn', sed: { barn: 1 } },
  bestulen: { ikon: 'i_tjuv', text: 'Blev bestulen av {om}', chans: 0.5, e: [{ empati: -1 }, { flit: 1 }, { aggression: 1, empati: -1 }], vem: 'bada', sed: { gemenskap: -1, rang: 1 } },
  tjuv: { ikon: 'i_tjuv', text: 'Blev påkommen med att stjäla av {om}', chans: 0.5, e: [{ empati: 2 }, { karisma: -2 }], vem: 'bada' },
  hardVinter: { ikon: 'm_hardVinter', text: 'Var med om en hård vinter', band: 5, ihop: 'en hård vinter', chans: 0.5, e: [{ uthallighet: 2 }, { flit: 1, mod: -1 }, { empati: 1, flit: 1 }, { flit: 2 }], vem: 'bada', sed: { forsiktighet: 2, gemenskap: 1 }, ande: true }, // motgångarna (steg 3.8.1, motgang.ts)
  torka: { ikon: 'm_torka', text: 'Var med om en torka', band: 5, ihop: 'en torka', chans: 0.5, e: [{ uthallighet: 1, flit: 1 }, { empati: 1 }, { flit: 1, mod: -1 }, { uthallighet: 2 }], vem: 'bada', sed: { forsiktighet: 1 } }, // steg 3.8.2, torka.ts
  tornado: { ikon: 'm_tornado', text: 'Var med om en tornado', band: 5, ihop: 'en tornado', chans: 0.6, e: [{ mod: 1, flit: 1 }, { minne: 1 }, { mod: -2 }, { uthallighet: 1, flit: 1 }], vem: 'bada', sed: { gemenskap: 1, forsiktighet: 1 } }, // steg 3.8.4, tornado.ts
  brand: { ikon: 'tro_brand', text: 'Var med om en eldsvåda', band: 5, ihop: 'en eldsvåda', chans: 0.5, e: [{ mod: 1, flit: 1 }, { minne: 1 }, { mod: -2 }, { empati: 1, flit: 1 }], vem: 'bada', sed: { gemenskap: 1, forsiktighet: 1 } }, // steg 3.8.5, brand.ts
  oversvamning: { ikon: 'm_oversvamning', text: 'Var med om en översvämning', band: 5, ihop: 'en översvämning', chans: 0.5, e: [{ uthallighet: 1, flit: 1 }, { minne: 1 }, { mod: -1, flit: 1 }, { flit: 2 }], vem: 'bada', sed: { forsiktighet: 1 } }, // steg 3.8.3, flod.ts
  lek: { ikon: 'a_leka', text: 'Lekte mycket i byn', chans: 0.003, e: [{ karisma: 2 }, { nyfikenhet: 2 }, { smidighet: 2 }, { karisma: 1, smidighet: 1 }], vem: 'barn', sed: { barn: 1 } }, // barn som tumlar blir smidigare (steg 3.7.6)
  bastaVan: { ikon: 'r_bast', text: 'Hade en bästa vän, {om}', chans: 0.35, e: [{ karisma: 1, empati: 1 }, { karisma: 2 }], vem: 'barn' },
  mentor: { ikon: 'r_mentor', text: 'Fick lära sig av {om}', chans: 0.25, e: [{ intelligens: 1, minne: 1 }, { intelligens: 2 }, { nyfikenhet: 2 }], vem: 'barn', sed: { nyfikenhet: 1 }, kort: 'Fick lära sig av någon' },
  uppfinning: { ikon: 'i_skicklig', text: 'Var med när byn {om}', chans: 0.06, e: [{ nyfikenhet: 2 }, { intelligens: 1, nyfikenhet: 1 }], vem: 'bada', sed: { nyfikenhet: 2 }, kort: 'Var med när byn kom på något' },
  trygg: { ikon: 'r_naravan', text: 'Växte upp tryggt i ett varmt hus', chans: 0.005, e: [{ mod: 1, karisma: 1 }, { nyfikenhet: 1, empati: 1 }, { aggression: -2 }], vem: 'barn', sed: { barn: 1 } },
  // en förälder som slår sitt barn (steg 3.2.3): det fastnar alltid och formar mycket, och mer om det händer igen
  slagen: { ikon: 's_krossar', text: 'Blev slagen av {om}', chans: 1, e: [{ mod: -3, empati: -2 }, { karisma: -3, mod: -2 }, { empati: -3, flit: -2 }, { aggression: 3, empati: -2 }], vem: 'barn' },
  slagenIgen: { ikon: 's_krossar', text: 'Blev slagen igen av {om}', chans: 1, e: [{ mod: -2, karisma: -2 }, { empati: -2, nyfikenhet: -2 }, { flit: -2, karisma: -2 }, { aggression: 3, mod: -1 }], vem: 'barn' },
  // vuxenlivet och fler upplevelser (steg 4.1.1.2, "Fler upplevelser" i designdokumentet): talen gäller en vuxen
  barnDod: { ikon: 's_dod', text: 'Miste {om}', kort: 'Miste ett barn', chans: 0.9, e: [{ empati: 1 }, { empati: -1 }, { flit: -1 }, { mod: -1 }], vem: 'vuxen', sed: { barn: 2 }, vuxenTal: true, ande: true, tung: true },
  ledFramgang: { ikon: 'ledarskap', text: 'Ledde byn till framgång', chans: 0.7, e: [{ karisma: 1 }, { mod: 1 }, { empati: -1 }], vem: 'vuxen', sed: { rang: 2 }, vuxenTal: true },
  ledFordarv: { ikon: 'b_skam', text: 'Ledde byn i fördärvet', chans: 0.7, e: [{ mod: -1 }, { empati: 1 }, { karisma: -1 }], vem: 'vuxen', sed: { rang: -2 }, vuxenTal: true, ande: true },
  // makten (steg 16.3.502, rost.ts): den som blev av med ledarskapet mot sin vilja, och den som ledde sidan som vann striden om det
  stortad: { ikon: 'stortad', text: 'Störtades som ledare', chans: 0.7, e: [{ aggression: 1 }, { flit: 1 }], vem: 'vuxen', vuxenTal: true },
  vannMakten: { ikon: 'vannMakten', text: 'Vann striden om ledarskapet', chans: 0.7, e: [{ mod: 1 }, { karisma: 1 }], vem: 'vuxen', vuxenTal: true },
  drabbad: { ikon: 'l_fara', text: 'Drabbades själv av {om}', chans: 0.5, e: [{ uthallighet: 1 }, { mod: -1 }], vem: 'bada', sed: { forsiktighet: 1 }, vuxenTal: true, ande: true },
  vargbett: { ikon: 'varg', text: 'Överlevde ett vargbett', chans: 0.5, e: [{ mod: -1 }, { uthallighet: 1 }], vem: 'bada', sed: { forsiktighet: 1 }, vuxenTal: true, ande: true },
  fallde: { ikon: 'yxa', text: 'Fällde en varg', chans: 0.5, e: [{ mod: 1 }, { aggression: 1 }], vem: 'bada', sed: { forsiktighet: -1 }, vuxenTal: true },
  usla: { ikon: 'i_klapare', text: 'Gjorde många usla saker', chans: 0.5, e: [{ flit: -1 }, { nyfikenhet: 1 }, { mod: -1 }], vem: 'bada', sed: { arbete: -1 }, vuxenTal: true },
  perfekta: { ikon: 'i_skicklig', text: 'Gjorde {om}', chans: 0.5, e: [{ flit: 1 }, { karisma: 1 }, { nyfikenhet: -1 }], vem: 'bada', sed: { arbete: 1 }, kort: 'Gjorde fina saker', vuxenTal: true },
  egenTeknik: { ikon: 'i_skicklig', text: 'Kom själv på {om}', chans: 0.5, e: [{ nyfikenhet: 1 }, { intelligens: 1 }], vem: 'bada', sed: { nyfikenhet: 2 }, kort: 'Kom själv på något', vuxenTal: true },
  raddade: { ikon: 'a_varda', text: 'Räddade {om} från döden', chans: 0.5, e: [{ empati: 1 }, { mod: 1 }], vem: 'bada', sed: { gemenskap: 2 }, kort: 'Räddade någon från döden', vuxenTal: true },
  raddad: { ikon: 'a_varda', text: 'Räddades från döden av {om}', chans: 0.5, e: [{ empati: 1 }, { karisma: 1 }], vem: 'bada', sed: { gemenskap: 2 }, vuxenTal: true, ande: true },
  dodade: { ikon: 'i_valdsam', text: 'Dödade {om}', chans: 0.8, e: [{ aggression: 1 }, { empati: -1 }], vem: 'bada', sed: { rang: 1 }, kort: 'Dödade någon', vuxenTal: true, ande: true, tung: true },
  ranad: { ikon: 'rovare', text: 'Blev rånad av {om}', chans: 0.5, e: [{ mod: -1 }, { aggression: 1 }], vem: 'bada', sed: { rang: 1, forsiktighet: 1 }, vuxenTal: true },
  lamnad: { ikon: 'b_skam', text: 'Blev lämnad av {om}', chans: 0.5, e: [{ empati: -1 }, { karisma: -1 }], vem: 'vuxen', sed: { gemenskap: -1 }, vuxenTal: true },
  oknamn: { ikon: 'b_skam', text: 'Fick öknamnet {om}', chans: 0.5, e: [{ karisma: -1 }, { aggression: 1 }], vem: 'bada', vuxenTal: true },
  hedersnamn: { ikon: 'b_heder', text: 'Fick hedersnamnet {om}', chans: 0.5, e: [{ mod: 1 }, { karisma: 1 }], vem: 'bada', vuxenTal: true },
  holdBarn: { ikon: 's_barn', text: 'Höll sina barn vid liv genom {om}', chans: 0.6, e: [{ flit: 1 }, { uthallighet: 1 }], vem: 'vuxen', sed: { barn: 1, arbete: 1 }, vuxenTal: true },
  flyttade: { ikon: 'i_vittberest', text: 'Flyttade till en ny by', chans: 0.5, e: [{ nyfikenhet: 1 }, { mod: 1 }], vem: 'bada', sed: { nyfikenhet: 1 }, vuxenTal: true },
  barnFott: { ikon: 's_barn', text: 'Var med om en lycklig förlossning när {om} föddes', kort: 'Var med om en lycklig förlossning', chans: 0.4, e: [{ empati: 1 }, { flit: 1 }, { uthallighet: 1 }], vem: 'bada', sed: { barn: 1 }, vuxenTal: true, ande: true },
  // en svår förlossning och sorgen när barnet dog (steg 16.3.253): utfallen som i raderna barnFott och sorjde
  svarForlossning: { ikon: 's_barn', text: 'Var med om en svår förlossning när {om} föddes', kort: 'Var med om en svår förlossning', chans: 0.4, e: [{ empati: 1 }, { flit: 1 }, { uthallighet: 1 }], vem: 'bada', sed: { barn: 1 }, vuxenTal: true, ande: true },
  dodfott: { ikon: 's_dod', text: 'Sörjde {om}, som dog vid födseln', kort: 'Sörjde ett barn som dog när det föddes', chans: 0.5, e: [{ empati: 1 }, { mod: -1 }], vem: 'bada', sed: { forsiktighet: 1 }, vuxenTal: true, ande: true },
  gammal: { ikon: 'i_legend', text: 'Blev gammal och såg alla jämnåriga dö', chans: 0.6, e: [{ empati: 1 }], vem: 'vuxen', sed: { nyfikenhet: -1 }, vuxenTal: true, ande: true },
  // det oförklarliga (steg 4.1.2.1, TECKEN i religion.ts): om = vad det var
  bonHjalpte: { ikon: 'a_be', text: 'Fick svar på en bön i nöd', chans: 0.5, e: [{ mod: 1 }, { empati: 1 }], vem: 'bada', sed: { forsiktighet: 1, andlig: 2 }, vuxenTal: true, ande: true }, // steg 8.5.4; mot Andlig (steg 16.3.318)
  bonInte: { ikon: 'a_be', text: 'Fick inget svar på en bön i nöd', chans: 0.5, e: [{ mod: -1 }, { nyfikenhet: 1 }], vem: 'bada', sed: { nyfikenhet: 1, andlig: -2 }, vuxenTal: true, ande: true }, // mot Världslig
  syn: { ikon: 'giftsvamp', text: 'Såg en syn i ruset av {om}', kort: 'Såg en syn i ruset', chans: 0.8, e: [{ nyfikenhet: 1 }, { mod: 1 }, { minne: 1 }], vem: 'bada', vuxenTal: true, ande: true, tung: true, sed: { rus: -1 } }, // och drar åt Fri (steg 15.6.5)
  sagBeroende: { ikon: 'mjod', text: 'Såg {om} bli beroende', kort: 'Såg någon bli beroende', chans: 0.5, e: [{ flit: 1 }, { empati: 1 }], vem: 'bada', vuxenTal: true, sed: { rus: 2 } }, // beroendet (steg 15.6.5, syner.ts): drar åt Sträng // synernas rus (steg 15.6.3, syner.ts): minns som en stor händelse
  tecken: { ikon: 'tro_blixt', text: 'Var med om något oförklarligt, {om}', chans: 0.5, e: [{ nyfikenhet: 1 }, { mod: -1 }, { minne: 1 }], vem: 'bada', sed: { forsiktighet: 1, nyfikenhet: -1 }, vuxenTal: true, ande: true },
  hogtid: { ikon: 'a_be', text: 'Var med när de troende höll {om}', kort: 'Var med vid en högtid', chans: 0.1, e: [{ empati: 1 }, { karisma: 1 }], vem: 'bada', sed: { gemenskap: 1 }, vuxenTal: true, ande: true }, // när högtiden slutar (steg 16.3.265, hogtidSlut i kult.ts): högtider är vanliga, så den fastnar sällan
  // de som formar sederna i stället för de gamla händelserna (steg 4.5.4.9)
  byggdeHus: { ikon: 'a_bygga', text: 'Byggde {om} tillsammans med andra', chans: 0.5, e: [{ empati: 1 }, { flit: 1 }], vem: 'bada', vuxenTal: true, sed: { gemenskap: 1 }, kort: 'Byggde ett hus tillsammans med andra' },
  forstaMastare: { ikon: 'i_skicklig', text: 'Såg {om} bli byns första mästare', chans: 0.3, e: [{ nyfikenhet: 1 }, { flit: 1 }], vem: 'bada', vuxenTal: true, sed: { nyfikenhet: 1 }, kort: 'Såg någon bli byns första mästare' },
  overflod: { ikon: 'a_gott', text: 'Levde i överflöd', chans: 0.01, foljdChans: 0.5, e: [{ flit: -1 }, { karisma: 1 }], vem: 'bada', vuxenTal: true, sed: { arbete: -2 } }, // drar starkare mot vilan (steg 15.1.159), varje gång överflödet kommer (steg 16.3.319)
  fangelse: { ikon: 'fangelse', text: 'Satt i fängelset {om}', kort: 'Satt i fängelset', chans: 1, e: [{ mod: -1 }, { aggression: 1, empati: -1 }, { flit: 1 }, { mod: -1, karisma: -1 }], vem: 'bada', sed: { forsiktighet: 1, rang: -1 }, vuxenTal: true, ande: true, tung: true }, // tiden inne när fången släpps (steg 11.12.4, fangelse.ts): en kan bli försiktigare, en annan bittrare
  sorjde: { ikon: 's_dod', text: 'Sörjde {om}', chans: 0.5, e: [{ empati: 1 }, { mod: -1 }], vem: 'bada', vuxenTal: true, ande: true, sed: { forsiktighet: 1 }, kort: 'Sörjde någon' },
  // barndomen i de nya systemen (steg 12.1.133)
  djur: { ikon: 'hund', text: 'Växte upp med djur', chans: 0.004, e: [{ empati: 2 }, { empati: 1, mod: 1 }], vem: 'barn', sed: { gemenskap: 1 } }, // en timme i taget när familjen har tamdjur eller hund
  resaBarn: { ikon: 'i_vittberest', text: 'Var med på en resa som barn', chans: 0.6, e: [{ nyfikenhet: 2 }, { nyfikenhet: 1, mod: 1 }], vem: 'barn', sed: { nyfikenhet: 1 } },
  rovareBort: { ikon: 'rovare', text: 'Såg byn driva bort rövarna', chans: 0.5, e: [{ mod: 2 }, { mod: 1, aggression: 1 }], vem: 'barn', sed: { forsiktighet: -1 }, kort: 'Såg rövarna komma' },
  rovarePlundring: { ikon: 'rovare', text: 'Såg rövarna plundra byn', chans: 0.5, e: [{ mod: -1 }, { mod: -1, flit: 1 }], vem: 'barn', sed: { forsiktighet: 2 }, kort: 'Såg rövarna komma' },
  epidemi: { ikon: 's_inf', text: 'Var med om en epidemi i byn', band: 5, ihop: 'en epidemi', chans: 0.5, e: [{ mod: -1 }, { empati: 1 }, { uthallighet: 1 }], vem: 'barn', sed: { forsiktighet: 2 }, ande: true },
  foralderDomd: { ikon: 'lag', text: 'Såg {om} straffas på tinget', kort: 'En förälder dömdes', chans: 0.7, e: [{ karisma: -1 }, { aggression: 1 }, { empati: -1 }], vem: 'barn', sed: { rang: -2 } }, // mindre tillit till styret: drar bort från Envälde
  foralderSop: { ikon: 'mjod', text: 'Såg {om} supa', kort: 'Såg en förälder supa', chans: 0.3, e: [{}], rus: [2, -2], vem: 'barn' }, // mer eller mindre lust till rus (steg 12.1.175), inga egenskaper
  fester: { ikon: 'a_gott', text: 'Växte upp med fester, sport och framträdanden', chans: 0.02, e: [{ karisma: 2 }, { karisma: 1, empati: 1 }], vem: 'barn', sed: { prat: 1, gemenskap: 1 } }, // vid varje framträdande, match och gästabud
  lasaBarn: { ikon: 'bok', text: 'Lärde sig läsa som barn', chans: 0.5, e: [{ intelligens: 1, minne: 1 }, { nyfikenhet: 2 }], vem: 'barn', sed: { nyfikenhet: 1 } },
  smedjan: { ikon: 'smedja', text: 'Växte upp vid smedjan', chans: 0.004, e: [{ flit: 1 }, { flit: 1, uthallighet: 1 }], vem: 'barn', nara: () => STATIONER.smedja.gor, lar: 'smide', sed: { arbete: 1 } }, // en timme i taget nära den som smider (steg 13.1.7)
  // barnet vid de andra hantverken (steg 15.3.1): som smedjan, en timme i taget nära den som arbetar
  milan: { ikon: 'kolmila', text: 'Växte upp vid kolmilan', chans: 0.004, e: [{ flit: 1 }, { flit: 1, uthallighet: 1 }], vem: 'barn', nara: () => STATIONER.kolmila.gor, lar: 'smide', sed: { arbete: 1 } }, // kolandet hör till smidet
  vaven: { ikon: 'vavstol', text: 'Växte upp vid vävstolen', chans: 0.004, e: [{ flit: 1 }, { flit: 1, smidighet: 1 }], vem: 'barn', nara: () => actsMed('vavning'), lar: 'vavning', sed: { arbete: 1 } },
  sommen: { ikon: 'nal', text: 'Växte upp där det syddes', chans: 0.004, e: [{ flit: 1 }, { flit: 1, smidighet: 1 }], vem: 'barn', nara: () => actsMed('somnad'), lar: 'somnad', sed: { arbete: 1 } },
  fargen: { ikon: 'fargning', text: 'Växte upp vid färgbaden', chans: 0.004, e: [{ flit: 1 }, { flit: 1, nyfikenhet: 1 }], vem: 'barn', nara: () => ['farga'], lar: 'hantverk', sed: { arbete: 1 } }, // färgandet är hantverk (kunnaSkill)
  banerTaget: { ikon: 'baner', text: 'Såg byns baner tas', chans: 0.5, e: [{ aggression: 1 }, { mod: 1 }], vem: 'bada', vuxenTal: true, sed: { krig: 2 } }, // skammen driver mot hämnd (steg 16.1.135, baner.ts)
  // hirden och bärsärken formar barnen (steg 16.1.133): nära träningen en timme i taget, som smedjan, och den som ser en bärsärk i strid
  hirden: { ikon: 'docka', text: 'Växte upp nära hirdens träning', chans: 0.004, e: [{ mod: 1 }, { mod: -1 }], vem: 'barn', nara: () => ['trana'], sed: { fejd: 1 } },
  sagBarsark: { ikon: 'yxa', text: 'Såg {om} gå bärsärkagång', kort: 'Såg en bärsärk', chans: 0.5, e: [{ mod: 1, aggression: 1 }, { mod: -1 }], vem: 'barn', sed: { fejd: 1 } },
  // företaget formar ägaren (steg 15.3.2, stangning.ts): ett företag som gått bra länge, och ett som fått stängas
  foretagBra: { ikon: 'handslag', text: 'Drev ett företag som gick bra, {om}', chans: 0.7, e: [{ mod: 1, flit: 1 }, { mod: 1 }, { flit: 1 }], vem: 'vuxen', sed: { forsiktighet: -1, arbete: 1 }, vuxenTal: true },
  foretagStangt: { ikon: 'handslag', text: 'Fick stänga sitt företag, {om}', chans: 0.7, e: [{ mod: -1 }, { mod: -1, flit: 1 }], vem: 'vuxen', sed: { forsiktighet: 2 }, vuxenTal: true },
  prastBrot: { ikon: 'b_skam', text: 'Såg prästen {om} bryta mot ett bud', kort: 'Såg prästen bryta mot ett bud', chans: 0.5, e: [{ empati: -1 }, { nyfikenhet: 1 }], vem: 'bada', vuxenTal: true, ande: true }, // steg 15.1.127 (kyrka.ts)
  // följderna som drar en sed tillbaka (steg 13.9.3, foljder i SEDER): de kommer av det byn gör
  frosIhjal: { ikon: 's_kall', text: 'Såg {om} frysa ihjäl medan andra hade ved', kort: 'Såg någon frysa ihjäl medan andra hade ved', chans: 0.5, e: [{ empati: 1 }, { empati: 1, flit: 1 }], vem: 'bada', vuxenTal: true, sed: { gemenskap: 2 } },
  stupade: { ikon: 's_dod', text: 'Miste {om} i en strid', kort: 'Miste någon i en strid', chans: 0.5, e: [{ aggression: -1 }, { mod: -1 }, { empati: 1 }], vem: 'bada', vuxenTal: true, ande: true, sed: { krig: -2 } },
  grannRedskap: { ikon: 'handlare', text: 'Såg {om} hos handlaren, ett redskap byn inte kan göra', kort: 'Såg ett redskap byn inte kan göra', chans: 0.3, e: [{ nyfikenhet: 1 }, { intelligens: 1 }], vem: 'bada', vuxenTal: true, sed: { nyfikenhet: 2 } },
  ruttnade: { ikon: 's_mat', text: 'Såg maten ruttna i förrådet', chans: 0.1, e: [{ flit: -1 }, { nyfikenhet: 1 }], vem: 'bada', vuxenTal: true, sed: { forsiktighet: -2 } },
  // följderna åt båda hållen (steg 15.1.159): varje sed har en händelse åt varje håll där det behövs
  skadadSlagsmal: { ikon: 's_skarsar', text: 'Skadades i ett slagsmål med {om}', kort: 'Skadades i ett slagsmål', chans: 0.5, e: [{ aggression: -1 }, { mod: -1 }, { empati: 1 }], vem: 'bada', vuxenTal: true, sed: { fejd: -2 } }, // mot Förlikning
  bestulenMild: { ikon: 'i_tjuv', text: 'Blev bestulen av {om}, som bara fick en tillrättavisning', kort: 'Blev bestulen, och tinget var milt', chans: 0.5, e: [{ aggression: 1 }, { empati: -1 }], vem: 'bada', vuxenTal: true, sed: { fejd: 2 } }, // mot Fejd: man får ta saken i egna händer
  skogenSlut: { ikon: 'trad', text: 'Såg skogen nära byn ta slut', chans: 0.3, e: [{ empati: 1 }, { flit: -1 }], vem: 'bada', vuxenTal: true, sed: { natur: -2 } }, // mot Värna
  svaltVidSkog: { ikon: 's_mat', text: 'Såg {om} svälta med vilt och skog nära byn', kort: 'Såg någon svälta med vilt och skog nära', chans: 0.5, e: [{ flit: 1 }, { mod: 1 }], vem: 'bada', vuxenTal: true, sed: { natur: 2 } }, // mot Bruka
  lognOmMig: { ikon: 'b_skam', text: 'Ertappade {om} med en lögn om sig själv', kort: 'Ertappade en lögn om sig själv', chans: 0.5, e: [{ empati: -1 }, { karisma: -1 }], vem: 'bada', vuxenTal: true, sed: { prat: -2 } }, // mot Förtegenhet
  ovardigArvinge: { ikon: 'ledarskap', text: 'Såg {om} ärva ledarskapet utan att duga till det', kort: 'Såg en oduglig arvinge ta över', chans: 0.5, e: [{ intelligens: 1 }, { aggression: 1 }], vem: 'bada', vuxenTal: true, sed: { fortjanst: -2 } }, // mot Förtjänst
  forbiSlakten: { ikon: 'ledarskap', text: 'Såg {om} gå förbi släkten och bli ledare', kort: 'Såg en duglig gå förbi släkten', chans: 0.5, e: [{ empati: 1 }, { karisma: -1 }], vem: 'bada', vuxenTal: true, sed: { fortjanst: 2 } }, // mot Härkomst
  barnSvalt: { ikon: 'barnSvalt', text: 'Såg {om} nära att svälta ihjäl', kort: 'Såg sitt barn nära att svälta ihjäl', chans: 0.5, e: [{ flit: 1 }, { empati: 1 }, { mod: -1 }], vem: 'vuxen', vuxenTal: true, sed: { barn: -2 } }, // mot Få barn (steg 16.3.318): barnets rad svalt säger när (foralder)
  faltet: { ikon: 'a_odla', text: 'Hjälpte till på fältet', chans: 0.004, e: [{ flit: 2 }, { flit: 1, uthallighet: 1 }], vem: 'barn', sed: { arbete: 1 } }, // en timme i taget på fältet
} satisfies Record<string, UpplevelseDef>;
export type UpplevelseTyp = keyof typeof UPPLEVELSER;
const DEF: Record<UpplevelseTyp, UpplevelseDef> = UPPLEVELSER;
// motgångarna två gått igenom ihop, som relationens text säger dem (relationText i berattelser.ts, steg 16.3.343)
export const gattIgenom = (r: Rel) => (Object.keys(r.delatT ?? {}) as UpplevelseTyp[]).flatMap(k => DEF[k]?.ihop ?? []);
// vilka seder upplevelsen drar åt och namnet utan {om} (fliken Seder, steg 4.5.4.9)
export const upplevelseSed = (k: UpplevelseTyp) => DEF[k].sed;
export const upplevelseKort = (k: UpplevelseTyp) => DEF[k].kort ?? DEF[k].text.replace(/[,:]? (av |genom )?\{om\}/, '');

// hur mycket en upplevelse formade (den svagaste trängs undan när listan är full)
const styrka = (u: Upplevelse) => Object.values(u.e).reduce((a, v) => a + Math.abs(v ?? 0), 0) + Math.abs(u.rus ?? 0);
// en sparad by från före steg 6.7.2 har bara namnet: då står det förälder och barn som förut
const omText = (u: Upplevelse) => !u.om || u.om.includes(' ') ? u.om ?? '' : u.k === 'foralder' ? `förälder ${u.om}` : u.k === 'barnDod' ? `sitt barn ${u.om}` : u.om;
export const upplevelseText = (u: Upplevelse) => DEF[u.k].text.replace('{om}s', gen(omText(u))).replace('{om}', omText(u));
export const formas = (s: State, p: Person) => alive(p) && ageOf(p, s.now) < UPPV.alder;
// u är från vuxenlivet (steg 4.1.1.2); de andra är från barndomen
export const vuxenUpp = (u: Upplevelse) => u.v === 1;

// p.pot = anlagen plus upplevelserna, barndomen högst UPPV.tak och vuxenlivet högst UPPV.vuxenTak åt varje håll, inom 1–20
export function uppEffekt(p: Person, k: Stat) {
  let b = 0, v = 0;
  for (const u of p.upp ?? []) if (vuxenUpp(u)) v += u.e[k] ?? 0; else b += u.e[k] ?? 0;
  return Math.max(-UPPV.tak, Math.min(UPPV.tak, b)) + Math.max(-UPPV.vuxenTak, Math.min(UPPV.vuxenTak, v));
}
function raknaPot(p: Person) {
  for (const k of STATS) p.pot[k] = Math.max(1, Math.min(20, p.anlag![k] + uppEffekt(p, k)));
}
// chansen och effekten för ett barn eller en vuxen (steg 4.1.1.2)
function chansFor(d: UpplevelseDef, vuxen: boolean, chans = d.chans) {
  if (d.vuxenTal) return vuxen ? chans : Math.min(1, chans / UPPV.vuxenChans);
  return vuxen ? chans * UPPV.vuxenChans : chans;
}
function effektFor(d: UpplevelseDef, e: Partial<Record<Stat, number>>, vuxen: boolean) {
  const ut: Partial<Record<Stat, number>> = {};
  for (const k in e) {
    const v = e[k as Stat]!;
    ut[k as Stat] = d.vuxenTal ? (vuxen ? v : v / UPPV.vuxenEffekt) : vuxen ? Math.sign(v) * Math.max(1, Math.round(Math.abs(v) * UPPV.vuxenEffekt)) : v;
  }
  return ut;
}

// motgången k börjar för p: tiden sparas hos p, och alla som var med om samma inom UPPV.bandDygn har gått igenom den ihop med p
// (Umgänge i designdokumentet: delade upplevelser väger tungt). Relationen minns när (delatT), så att samma svält räknas en gång per
// par, också när någon av dem svälter flera gånger under den. Den som är yngre än UPPV.fran minns den inte
function bandIhop(s: State, p: Person, k: UpplevelseTyp, d: UpplevelseDef) {
  if (!d.band || ageOf(p, s.now) < UPPV.fran) return;
  const nyss = (t?: number) => t !== undefined && s.now - t <= UPPV.bandDygn * DAY;
  (p.motT ??= {})[k] = s.now;
  for (const q of living(s)) {
    if (q === p || !nyss(q.motT?.[k])) continue;
    const r = getRel(s, p, q);
    if (!nyss(r.delatT?.[k])) narmare(s, p, q, 'delat', d.band);
    (r.delatT ??= {})[k] = s.now;
  }
}

// p var med om k (om = vad eller vem det gällde). Barn och vuxna formas efter raden (vem), varje slag en gång i barndomen och en
// gång i vuxenlivet; det fastnar med chansen i registret. Drar ur personens egen slumpföljd, så att inget annat ändras
export const tatKrok = { upplev: (_s: State, _p: Person, _k: string) => {}, vuxen: (_s: State, _p: Person) => {} };
// ggr (steg 11.12.4): en starkare upplevelse, effekten gånger så här mycket (fängelset efter dygnen inne)
// borjar (steg 15.1.123): händelsen börjar nu. För ett tillstånd som prövas varje timme (nära döden, överflöd) bara den
// timme det börjar; då händer följden, en gång per händelse och före spärrarna för upplevelsen
export function upplev(s: State, p: Person, k: UpplevelseTyp, om?: string, ggr = 1, borjar = true) {
  const d: UpplevelseDef = DEF[k];
  if (!alive(p)) return;
  const vuxen = !formas(s, p);
  if (borjar) {
    if (arFoljd(k)) foljdHande(s, p, k, chansFor(d, vuxen, d.foljdChans)); // följderna minns (steg 15.1.123, seder.ts), med chansen per händelse (steg 16.3.319)
    bandIhop(s, p, k, d); // de som är med om samma motgång kommer varandra närmare, också om den inte fastnar (steg 16.3.343)
    troUpplev(s, p, k, chansFor(d, vuxen, d.foljdChans)); // trons skalor rör sig efter det de troende varit med om, per händelse (steg 13.9.5, 15.1.124), med samma chans som följderna (steg 16.3.417)
  }
  if (d.vem === (vuxen ? 'barn' : 'vuxen') || (!vuxen && !d.tidig && ageOf(p, s.now) < UPPV.fran) || p.upp?.some(u => u.k === k && vuxenUpp(u) === vuxen)) return;
  if (rnd(s, 'uppvaxt', p) >= chansFor(d, vuxen)) return;
  const e0 = effektFor(d, pick(s, d.e, 'uppvaxt', p), vuxen), e = ggr === 1 ? e0 : Object.fromEntries(Object.entries(e0).map(([x, v]) => [x, Math.round((v ?? 0) * ggr)])) as typeof e0;
  const u: Upplevelse = { k, a: Math.floor(ageOf(p, s.now)), e, ...om ? { om } : {}, ...vuxen ? { v: 1 as const, t: s.now } : {} };
  if (d.rus) u.rus = Math.round(pick(s, d.rus, 'uppvaxt', p) * ggr); // lusten till rus (steg 12.1.175)
  if (d.ande) u.n = andeRiktning(s, p, vuxen); // andligheten (steg 4.1.1.3)
  const lista = [...p.upp ?? [], u];
  if (lista.filter(x => vuxenUpp(x) === vuxen).length > (vuxen ? UPPV.vuxenMax : UPPV.max)) {
    let svag = lista.length - 1; // vid lika styrka trängs den nya undan; bara bland dem från samma del av livet
    for (let i = lista.length - 2; i >= 0; i--) if (vuxenUpp(lista[i]) === vuxen && styrka(lista[i]) < styrka(lista[svag])) svag = i;
    lista.splice(svag, 1);
    if (!lista.includes(u)) return;
  }
  p.anlag ??= { ...p.pot };
  p.upp = lista;
  raknaPot(p);
  count(s, 'upp_' + k); if (vuxen) count(s, 'upp_vuxen');
  if (UPP_TVIVEL.has(k)) tvivla(p, 0.5); // en stor livshändelse får en troende att tvivla (steg 15.1.125)
  if (vuxen) tatKrok.upplev(s, p, k); // händelsen kan märkas i huden (steg 10.7.5, tatuering.ts sätter kroken)
  log(s, `${p.name}, ${talOrd(u.a)} år, ${liten(upplevelseText(u))}.`, 'rel', [p.id]);
}
// de stora livshändelserna som får en troende att tvivla när de fastnar (steg 15.1.125)
const UPP_TVIVEL = new Set<string>(['barnDod', 'dodade', 'fangelse', 'svalt']);
// alla i byn var med om k (barnen och, sedan steg 4.1.1.2, de vuxna)
export function allaBarn(s: State, k: UpplevelseTyp, om?: string) { for (const q of living(s)) upplev(s, q, k, om); }
foljdKrok.ruttnade = s => allaBarn(s, 'ruttnade'); // maten som ruttnar i förrådet (steg 13.9.3, lager.ts)
foljdKrok.alla = (s, k) => allaBarn(s, k as UpplevelseTyp); // (steg 15.1.159)
// barnen till a och b var med om k
export function barnTill(s: State, a: Person, b: Person | undefined, k: UpplevelseTyp, om?: string) {
  for (const q of living(s)) if (isParent(a, q) || (b && isParent(b, q))) upplev(s, q, k, om);
}

// hur någon säger sitt barn: "sin dotter Ylva" (släktordet, steg 6.7.2)
const sittBarn = (c: Person) => `sin ${c.sex === 'k' ? 'dotter' : 'son'} ${c.name}`;
// det barnet är med om börjar nu, och föräldrarna som är i byn ser det (foralder på raden, steg 16.3.318)
function foraldrarSer(s: State, p: Person, k: UpplevelseTyp) {
  const f = DEF[k].foralder as UpplevelseTyp | undefined;
  if (f && formas(s, p) && paKartan(p)) for (const q of living(s)) if (isParent(q, p)) upplev(s, q, f, sittBarn(p));
}

// när någon dör: den som miste en förälder (och blev föräldralös), ett barn, ett syskon, sin partner eller sin bästa vän, de som
// såg det, och den gamla som var den sista av sina jämnåriga
export function uppvaxtDod(s: State, p: Person) {
  for (const q of living(s)) {
    if (isParent(p, q)) {
      upplev(s, q, 'foralder', `${p.sex === 'k' ? 'mor' : 'far'} ${p.name}`); // släktordet (steg 6.7.2)
      const annan = s.people.find(o => o !== p && isParent(o, q));
      if (!annan || !alive(annan)) upplev(s, q, 'foraldralos');
    } else if (isParent(q, p)) upplev(s, q, 'barnDod', sittBarn(p));
    else if ((q.mother !== undefined && q.mother === p.mother) || (q.father !== undefined && q.father === p.father)) upplev(s, q, 'syskon', `sin ${p.sex === 'k' ? 'syster' : 'bror'} ${p.name}`);
    else if (q.partner === p.id) upplev(s, q, 'syskon', `${p.sex === 'k' ? 'sin hustru' : 'sin man'} ${p.name}`); // gränssnittets ord står inte i berättande text (steg 15.1.119)
    else if (q.bast === p.id) upplev(s, q, 'syskon', `sin bästa vän ${p.name}`);
    else if (Math.hypot(q.x - p.x, q.y - p.y) <= UPPV.sagDod) upplev(s, q, 'sagDod', p.name);
    if (Math.abs(q.born - p.born) <= UPPV.jamnarig * DAY && ageOf(q, s.now) >= UPPV.gammal && !s.people.some(o => o !== q && o !== p && alive(o) && Math.abs(o.born - q.born) <= UPPV.jamnarig * DAY)) upplev(s, q, 'gammal');
  }
}
// en vägg i hus h rasade i en motgång (steg 4.1.1.2): ägaren och hens partner drabbades själva
export function drabbadHus(s: State, h: { ag?: number } | undefined, om: string) {
  if (h?.ag === undefined) return;
  for (const q of living(s)) if (q.id === h.ag || q.partner === h.ag) upplev(s, q, 'drabbad', om);
}
// ett nytt barn: de äldre syskonen får ett småsyskon
export function uppvaxtFodd(s: State, ch: Person) {
  for (const q of living(s)) if (q !== ch && q.mother !== undefined && q.mother === ch.mother && ageOf(q, s.now) >= UPPV.syskonFran) upplev(s, q, 'syskonFodd', ch.name);
}

// en förlossning är över (steg 16.3.253, Förlossningen: Efteråt): modern, fadern, familjen och den som hjälpte minns den, en upplevelse
// var. barn = de som föddes levande: de ger den svåra (svar) eller den lyckliga. doda = så många som dog: de ger sorgen, också när en
// tvilling lever (steg 16.3.509). om säger vems barn det är
export function uppvaxtForlossning(s: State, mor: Person, far: Person | undefined, hjalp: Person | undefined, barn: Person[], svar: boolean, doda = 0) {
  const med = new Set([mor, far, hjalp, ...familjOf(s, mor.id)]);
  const minns = (k: UpplevelseTyp, vad: string, eget: (q: Person) => string) => {
    for (const q of living(s)) if (med.has(q) && !barn.includes(q)) upplev(s, q, k, `${q !== mor && q !== far ? gen(mor.name) : eget(q)} ${vad}`);
  };
  if (barn.length) minns(svar ? 'svarForlossning' : 'barnFott', `${barn.length > 1 ? 'tvillingar' : barn[0].sex === 'k' ? 'dotter' : 'son'} ${och(barn.map(b => b.name))}`, hans); // "när hennes son Per föddes" ...
  if (doda) minns('dodfott', doda > 1 ? 'tvillingar' : 'barn', () => doda > 1 ? 'sina' : 'sitt'); // ... men "sörjde sitt barn", också när tvillingen lever (steg 16.3.509)
}

// upplevelserna från vuxenlivet bleknar ett steg i taget och glöms till slut (steg 4.1.1.4); barndomen står kvar. u.b = stegen
// som redan tagits
function blekna(s: State, p: Person) {
  let andrat = false;
  for (const u of p.upp!) {
    if (!vuxenUpp(u) || u.t === undefined) continue;
    const steg = Math.floor((s.now - u.t) / (UPPV.blekna * DAY * (DEF[u.k].tung ? 2 : 1)));
    while ((u.b ?? 0) < steg) {
      u.b = (u.b ?? 0) + 1; andrat = true;
      for (const k of Object.keys(u.e) as Stat[]) { const v = u.e[k]!, ny = Math.sign(v) * (Math.abs(v) - 1); if (ny) u.e[k] = ny; else delete u.e[k]; }
      if (u.n) { const ny = Math.sign(u.n) * Math.max(0, Math.abs(u.n) - UPPV.bleknaAnde); if (ny) u.n = ny; else delete u.n; }
    }
  }
  if (!andrat) return;
  const kvar = p.upp!.filter(u => !vuxenUpp(u) || Object.keys(u.e).length || u.n);
  if (kvar.length < p.upp!.length) count(s, 'upp_glomd', p.upp!.length - kvar.length);
  p.upp = kvar;
  raknaPot(p);
}
// hur stor del av upplevelsen som är kvar (0–1, steg 16.3.527): stegen kvar tills blekna glömmer den, av dem och stegen den redan
// bleknat. Barndomen står kvar helt. Sederna drar med den delen (seder.ts)
export function uppKvar(u: Upplevelse) {
  if (!vuxenUpp(u) || !u.b) return 1;
  const kvar = Math.max(Math.ceil(Math.abs(u.n ?? 0) / UPPV.bleknaAnde), ...Object.values(u.e).map(v => Math.abs(v ?? 0)));
  return kvar / (kvar + u.b);
}
// en gång i timmen (steg.ts, utan att ändra någon annans slump): nära svält eller köld, svårt sjuk, lek och trygghet
// det man kan vara nära att dö av: nära svält, köld och svårt sjuk
const NARA_DODEN: [UpplevelseTyp, (p: Person, now: number) => boolean][] = [
  ['svalt', p => p.hunger <= 0 && p.health < UPPV.naraHalsa],
  ['frys', p => p.warm < KROPP.frysdod && p.health < UPPV.naraHalsa],
  ['sjuk', (p, now) => svartSjukNu(p, now) || isSick(p, now) && p.health < UPPV.sjukHalsa],
];
// handlingarna som övar färdigheten k (ACTS)
const actsMed = (k: Skill) => Object.keys(ACTS).filter(a => ACTS[a as Act].fardighet === k);
// upplevelserna med nara (steg 13.1.7, 15.3.1): någon gör en av handlingarna nära p
let NARA: [UpplevelseTyp, Set<string>][] | undefined;
const naraRader = () => NARA ??= (Object.entries(DEF) as [UpplevelseTyp, UpplevelseDef][]).filter(([, d]) => d.nara).map(([k, d]) => [k, new Set<string>(d.nara!())]);
const arbetarNara = (s: State, p: Person, acts: Set<string>) => living(s).some(q => q !== p && q.task?.phase === 'do' && acts.has(q.task.act) && Math.hypot(q.x - p.x, q.y - p.y) <= UPPV.smedjaNara);
// en upplevelse med en färdighet (lar) gör den lättare att lära (ovning i folk.ts läser UPP_LAR)
for (const [k, d] of Object.entries(DEF)) if (d.lar) UPP_LAR.k[k] = d.lar;
UPP_LAR.fart = UPPV.lar;
// tillståndet k gäller nu (nu) för p: sant bara den timme det börjar. p.uppNu minns vilka som pågår (steg 15.1.123)
function borjarNu(p: Person, k: UpplevelseTyp, nu: boolean) {
  const var_ = !!p.uppNu?.includes(k);
  if (nu && !var_) (p.uppNu ??= []).push(k);
  else if (!nu && var_) { p.uppNu = p.uppNu!.filter(x => x !== k); if (!p.uppNu.length) p.uppNu = undefined; }
  return nu && !var_;
}
export function stepUppvaxt(s: State) {
  const overflod = foodDays(s) > UPPV.overflodDygn;
  for (const p of s.people) {
    if (paKartan(p)) for (const [k, nara] of NARA_DODEN) if (nara(p, s.now)) livet(s, p, k, true); // det hen överlevt (i byn; den som är borta, steg 11.2.4), i alla åldrar (steg 3.9.8)
    if (!alive(p)) continue;
    // det som börjar nu, i alla åldrar: föräldrarna ser det också hos barnet som är för litet för att minnas det (steg 16.3.318)
    const nara = NARA_DODEN.map(([k, f]) => { const nu = f(p, s.now), b = borjarNu(p, k, nu); if (b) foraldrarSer(s, p, k); return { k, nu, b }; });
    if (ageOf(p, s.now) < UPPV.fran) continue;
    if (p.upp?.some(vuxenUpp)) blekna(s, p);
    for (const { k, nu, b } of nara) if (nu) upplev(s, p, k, undefined, 1, b); // barn och vuxna (steg 4.1.1.2)
    { const b = borjarNu(p, 'overflod', overflod); if (overflod) upplev(s, p, 'overflod', undefined, 1, b); }
    if (!formas(s, p)) continue;
    if (p.task?.act === 'leka' && p.task.phase === 'do') upplev(s, p, 'lek');
    if (p.task?.act === 'odla' && p.task.phase === 'do') upplev(s, p, 'faltet'); // (steg 12.1.133)
    for (const [k, acts] of naraRader()) if (arbetarNara(s, p, acts)) upplev(s, p, k); // smedjan och de andra hantverken (steg 13.1.7, 15.3.1)
    if ((s.tamdjur ?? []).some(d => d.agare !== undefined && (d.agare === p.mother || d.agare === p.father))) upplev(s, p, 'djur');
    if (p.hunger > UPPV.tryggMatt && p.warm > UPPV.tryggVarm && roomAt(s, p.x, p.y) && !p.upp?.some(u => u.k === 'svalt' || u.k === 'frys')) upplev(s, p, 'trygg');
  }
}
