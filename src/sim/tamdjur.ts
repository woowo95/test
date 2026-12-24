import { gen, honom, stor } from './ord';
// ---------- de tama djuren (fas 9.8, Djuren i detalj) ----------
// De tama djuren är rader i registret TAMDJUR, som de vilda arterna i DJUR (redskap.ts): hunden, fåren och getterna är
// individer med art, ålder, hunger och ägare (s.tamdjur), också hönsen (steg 16.3.60). Inga personligheter, ingen avel på
// egenskaper och inga djursjukdomar i fas 9. Ett djur ägs som ett redskap, av en person (agare) eller av byn (ingen agare), och
// ärvs som redskapen (arv.ts); byns rikedom räknar djuren (varde.ts). Djurskötsel är en färdighet som växer när man matar,
// mjölkar, klipper och vallar, så att någon blir byns herde. Allt stegas en gång i timmen (stepTamdjur, steg.ts), likadant i
// båda lägena, med byns följd 'tamdjur'.
//
// Ur den långa kodkartan (steg 16.1.47):
// De tama djuren (system 9.8, Djuren i detalj). Registret `TAMDJUR` (hunden, fåret, geten, hönan …: foder, bete, livslängd,
// värde) och djuren som individer i `s.tamdjur` (`Tamdjur`: art, född, hunger, ägare, plats, hage, lojalitet; id från
// `TAM_ID0`). `stepTamdjur` (timblocket) gör dem hungriga och låter dem dö av svält och ålder (`tamDor`); handlingen
// `mata` (`mataVal`, `mataKlar`, `foderFor`) övar Djurskötsel. Scenarierna `tamdjur`, `valp`, `hund`, `vakthund`.
import { ovaArbete } from './kunna';
import { notis } from './notiser';
import { vaken } from './handlingar';
import { balans } from './balans';
import { farorNu } from './kult';
import { KOTTSLAG, isFood } from './saker';
import { ALDER, ageOf, byId, count, enTillDar, forstaGang, gjort, log, alive } from './folk';
import { getable, takeMaterial } from './behov';
import { chansPer, hash3, rnd } from './slump';
import { put } from './lager';
import { stat } from './folk';
import { DAY, Person, State, inMap } from './typer';
import { blocked } from './byggnad';
import { INDIVID } from './djur';
import { tanke } from './tankar';
import { handelse } from './rykten';
import { kronikaBer } from './berattelser';
import { varpa } from './hons';
import { halls } from './hage';
import { grundvarde } from './varde';
import type { MarkId } from './varldmark';
import { BYN } from './egendom';
import { arbetarAt } from './tjanst';

// en art av tamdjur. ord = en/ett, ett djur, flera, det bestämda; foder = det man matar djuret med, det bästa först (hela saker); bete = djuret betar i hagen (steg 9.8.4),
// och betet det helst äter; liv = hur många dygn (år i spelet) det lever, vuxen = när det är fullvuxet, varde = det fasta värdet i
// silver för en art som inte slaktas och som köps av handlaren (hästen, hönan; tamVarde), vardeAv = saken arten är värd lika mycket som i stället för sin slaktsak (hunden är värd en get, steg 16.3.94 och 16.3.142); ater = hur mycket det äter mot ett får (hungern, betet, höet och hagen räknar det, steg 10.10.1);
// mjolk = mjölk per mjölkning, ull = ull per klippning, unge = vad ungen heter (en, ord; utan unge får arten inga ungar), lev = varan handlaren säljer det som;
// styrka och snabb = dragdjurets styrka (lasset för släden är styrkan gånger FORDON_TAL.lassPerStyrka) och fart mot människans (steg 10.10.3);
// dricker = så många hela vatten djuret dricker var TAM.torstTim timme (steg 10.10.31); tal, mod och tam = artens tålighet, mod (0–1) och tamhet, som individen får sina egna kring (tamEg, steg 10.10.29);
// pals = så stor del av binas stick som når igenom pälsen (steg 10.10.27);
// ute = går lös i byn utan hage och fähus, så att vargen och rövarna kan ta det; fangas = det levande bytet ur en fälla som blir ett ungt djur av arten (grisen, steg 10.10.13)
// sjalv = djuret letar mat själv: ingen matar det och hungern växer inte, och det strövar i byn (honsStrovar i hons.ts); varper = det djuret
// värper (varpa i hons.ts); flock = byn håller högst så många av arten och saknar den tills den har ett (levMal i boskap.ts); skygg = så nära
// (rutor) någon kan komma innan djuret springer undan i bilden, som de vilda fåglarna (steg 16.3.60)
// slaktas = saken det avlivade djuret blir, som slaktas vid slaktbänken efter sin rad i DJUR (redskap.ts); utan fältet slaktas arten inte (hästen, steg 16.3.93); hunden slaktas som vargen den är (steg 16.3.142)
// lojal = djuret är troget en enda person: lojaliteten (0–1) växer när ägaren matar det och är nära och sjunker när det är hungrigt eller lämnas,
// under HUND.grans byter det till den som matat det mer eller rymmer, och när ägaren dör går det till den som matat det mest i stället för att ärvas
// (stepHund; arv.ts); vild = det djuret blir när det rymmer till skogen; vaktar = det lojala djuret vaktar: hör faror och skäller, skrämmer
// rovdjuren och ställer sig vid djuren i fara (vakthundar, hundSkaller); vallar = det lojala djuret vallar ägarens flock på en gång (vallaHund i hage.ts) (steg 16.3.141)
// mark = dragdjuret (en art med styrka) hör till den marken i världen: en by där har det som dragdjur och packdjur (radDjur i
// byhandling.ts) (steg 16.3.143)
// vack = djuren av en art utan bete i den väckta byn (byggDjuren i vacktfalt.ts): per = räknas de för varje hushåll eller en gång för hela byn,
// chans = chansen att hushållet eller byn har dem, min och max = så många de då är, tek = tekniken någon vuxen måste kunna för att
// byn ska ha skaffat dem. Varje art har antingen bete eller vack (steg 16.3.361)
export interface TamVack { per: 'hushåll' | 'byn'; chans: number; min: number; max: number; tek?: string }
export interface TamArt { vack?: TamVack; mark?: MarkId; lojal?: true; vild?: string; vaktar?: true; vallar?: true; slaktas?: string; sjalv?: true; varper?: string; flock?: number; skygg?: number; namn: string; ord: [string, string, string, string]; foder: readonly string[]; bete?: 'gras' | 'buskar'; liv: number; vuxen: number; varde?: number; vardeAv?: string; ikon: string; ater: number; mjolk?: number; ull?: number; unge?: string; lev?: string; styrka?: number; snabb?: number; ute?: true; fangas?: string; pals?: number; dricker?: number; tal?: number; mod?: number; tam?: number; rids?: true; spark?: number; kon?: 'hane' | 'hona' } // kon: könet när arten bara har ett (oxen är en kastrerad tjur, steg 15.1.203) // spark: hur mycket risken för en spark gäller den som sköter djuret (OLYCKOR, steg 12.1.141) // rids: kan bära en ryttare med ridsadel (steg 11.11.4)
export const TAMDJUR = {
  hund: { namn: 'Hund', lojal: true, vild: 'varg', vaktar: true, vallar: true, slaktas: 'varg', vardeAv: 'slaktget', ord: ['en', 'hund', 'hundar', 'hunden'], foder: ['slaktrens', ...KOTTSLAG, 'gaddkott', 'braxkott'], liv: 12, vuxen: 1, ikon: 'varg', ater: 1, pals: 0.2, dricker: 1, tal: 1, mod: 0.8, tam: 1, vack: { per: 'hushåll', chans: 0.3, min: 1, max: 1 } },
  far: { namn: 'Får', slaktas: 'slaktfar', ord: ['ett', 'får', 'får', 'fåret'], foder: ['torrgras', 'lovkarve'], bete: 'gras', liv: 10, vuxen: 1, ikon: 'radjur', ater: 1, pals: 0.15, dricker: 1, tal: 1, mod: 0.3, tam: 1, ull: 2, unge: 'ett lamm', lev: 'levfar', spark: 0.2 },
  get: { namn: 'Get', slaktas: 'slaktget', ord: ['en', 'get', 'getter', 'geten'], foder: ['lovkarve', 'torrgras'], bete: 'buskar', liv: 12, vuxen: 1, ikon: 'radjur', ater: 1, pals: 0.4, dricker: 1, tal: 1.2, mod: 0.5, tam: 0.8, mjolk: 2, unge: 'en killing', lev: 'levget', spark: 0.3 },
  // kon (steg 10.10.1): äter som två får, ger mest mjölk och mest slakt, och lever längst
  ko: { namn: 'Ko', slaktas: 'slaktko', ord: ['en', 'ko', 'kor', 'kon'], foder: ['torrgras', 'lovkarve'], bete: 'gras', liv: 15, vuxen: 2, ikon: 'radjur', ater: 2, pals: 0.8, dricker: 2, tal: 1, mod: 0.5, tam: 1, mjolk: 4, unge: 'en kalv', lev: 'levko', spark: 1 },
  // dragdjuren (steg 10.10.3): oxen är billigare, starkare och långsammare och får inga ungar; hästen är dyrare och snabbare, får föl och slaktas inte (inget fält slaktas); oxen slaktas som kon
  oxe: { namn: 'Oxe', slaktas: 'slaktko', ord: ['en', 'oxe', 'oxar', 'oxen'], foder: ['torrgras', 'lovkarve'], bete: 'gras', liv: 15, vuxen: 2, ikon: 'radjur', ater: 2, pals: 0.8, dricker: 2, tal: 1.2, mod: 0.7, tam: 0.9, lev: 'levoxe', mark: 'slatt', styrka: 4, snabb: 0.7, spark: 1.2, kon: 'hane' },
  // grisen (steg 10.10.13): kultingen fångas i buren och går lös i byn; ägaren ger den rester från slakten och skörden, och rötter när de inte räcker. Inga ungar
  gris: { namn: 'Gris', slaktas: 'slaktgris', ord: ['en', 'gris', 'grisar', 'grisen'], foder: ['slaktrens', 'vaxtrest', 'rotter'], liv: 10, vuxen: 1, ikon: 'vildsvin', ater: 1, pals: 0.8, dricker: 1, tal: 1, mod: 0.6, tam: 0.7, ute: true, fangas: 'kulting', spark: 0.5, vack: { per: 'hushåll', chans: 0.25, min: 1, max: 2, tek: 'bur' } },
  hast: { namn: 'Häst', ord: ['en', 'häst', 'hästar', 'hästen'], foder: ['torrgras', 'lovkarve'], bete: 'gras', liv: 20, vuxen: 3, varde: 80, ikon: 'radjur', ater: 2, pals: 0.8, dricker: 2, tal: 0.9, mod: 0.4, tam: 0.8, unge: 'ett föl', lev: 'levhast', mark: 'skog', styrka: 3, snabb: 1, rids: true, spark: 1.2 },
  // hönan (steg 9.8.10 och 16.3.60): köps av handlaren, går lös i byn, letar mat själv, dricker så lite att det inte räknas och värper ägg. Inga kycklingar
  hona: { namn: 'Höna', ord: ['en', 'höna', 'hönor', 'hönan'], foder: [], liv: 6, vuxen: 0.5, varde: 4, ikon: 'fagel', ater: 0, pals: 0.5, dricker: 0, tal: 0.8, mod: 0.2, tam: 1, ute: true, kon: 'hona', lev: 'levhons', sjalv: true, varper: 'agg', flock: 20, skygg: 1.5, vack: { per: 'byn', chans: 0.4, min: 4, max: 12 } },
} as const satisfies Record<string, TamArt>;
export type TamArtId = keyof typeof TAMDJUR;
export const TAM_LIST = Object.keys(TAMDJUR) as TamArtId[];
export const tamArt = (a: TamArtId): TamArt => TAMDJUR[a];

// ett tamdjur. hunger 0–1 (1 = svälter), svalt = timmar det svultit, agare = personen som äger det (ingen = byn), matad = hur
// mycket var och en matat det (hunden byter till den som matat mest, steg 9.8.3)
export interface Tamdjur { agg?: number; ute?: number; id: number; art: TamArtId; born: number; hunger: number; svalt?: number; agare?: number; x: number; y: number; matad?: Record<number, number>; lojal?: number; hage?: number; dog?: number; ull?: number; mjolk?: number; mjolkRest?: number; bistick?: { n: number; g: number }; torst?: number; torstTim?: number; fahus?: number; kyla?: number; hona?: boolean; mal?: { x: number; y: number; i?: number; slag?: 'buske' | 'trad' | 'gras'; until?: number } } // mal: rutan betesdjuret går till i betesFart, och med slag betesrutan det äter på när det kommit fram (steg 16.1.163); until: framme står djuret där till dess (steg 16.3.49) // torst = 0 när djuret druckit, 1 när det vill dricka igen, och torstTim = timmar utan vatten sedan dess (steg 10.10.31); hona: könet, satt när djuret kommer till byn (steg 9.9.3); äldre djur efter id, // fahus = huset djuret står i under istiden, kyla = timmar ute i istiden (steg 9.8.9)
export const TAM_ID0 = 900_000_000; // tamdjurens id ligger över alla vilda djurs (djur.ts)

export const TAM = balans('tamdjur', {
  hungerTim: 1 / 24, // hungern växer så här mycket i timmen: ett djur behöver äta en gång om dygnet
  matas: 0.5, // den som sköter djuren matar dem när hungern är minst så här stor
  svaltTim: 48, // ett djur som svultit (hunger 1) så här många timmar dör
  mataMin: 6, // minuter det tar att mata ett djur
  mataR: 30, // den som sköter djuren går högst så här långt (rutor) för att mata dem
  torstTim: 12, // djuret dricker en gång på så här många timmar (steg 10.10.31)
  torstDod: 24, // ett djur utan vatten så här många timmar dör, gånger tåligheten
  betesFart: 0.3, // betesdjuren går i hagen med så här mycket av människans gångfart (steg 16.1.163)
  strova: 2, // hur ofta i timmen djuret går vidare från där det står: det står i snitt 1 / strova timmar (steg 16.3.49)
  strovR: 3, // högst så här många rutor bort
});

// djurets egenskaper (steg 10.10.29, Djuren i detalj: Djurens egenskaper): styrka, snabbhet, tålighet, mod och tamhet, var
// och en kring artens värde med INDIVID.spann åt båda håll, räknat ur id:t som de vilda djurens (dragOf i djur.ts), så att
// inget behöver sparas. Ett djur utan id (en vanlig av arten) har artens värden
export interface Egenskaper { styrka: number; snabbhet: number; talighet: number; mod: number; tamhet: number }
export function tamEg(d: Pick<Tamdjur, 'art'> & { id?: number }): Egenskaper {
  const a = tamArt(d.art), v = (n: number) => d.id === undefined ? 1 : 1 + (hash3(d.id, n, 0x7e9) * 2 - 1) * INDIVID.spann;
  return { styrka: (a.styrka ?? 1) * v(1), snabbhet: (a.snabb ?? 1) * v(2), talighet: (a.tal ?? 1) * v(3), mod: Math.min(1, (a.mod ?? 0.5) * v(4)), tamhet: (a.tam ?? 1) * v(5) };
}
export const tamdjurOf = (s: State) => (s.tamdjur ??= []).filter(d => d.dog === undefined && d.ute === undefined); // ute: med ett sällskap på resa (steg 11.5.5, resa.ts)
// vems djuret är (steg 16.3.447): djuren ägaren ag har (en bybo, kyrkan eller BYN), eller någon av ägarna i ag, av arten eller av alla
// arter. Djurhandeln, stallet, bytena och skörden (DJURSKORD i boskap.ts) frågar här, och kuporna frågas likadant (agdaKupor i bin.ts)
export const agda = (s: State, ag: number | readonly number[], art?: TamArtId): Tamdjur[] => tamdjurOf(s).filter(d => (art === undefined || d.art === art) && arAgare(ag, d.agare));
export const arAgare = (ag: number | readonly number[], agare?: number) => typeof ag === 'number' ? (agare ?? BYN) === ag : ag.includes(agare ?? BYN);
// de vars djur och kupor p tar det mogna av: i arbetet åt ett företag bara ägarens, annars hens egna och byns
export const tarAv = (p: Person): readonly number[] => { const at = arbetarAt(p); return at !== undefined ? [at] : [p.id, BYN]; };
// djuret går löst (utan hage och fähus) och är törstigt: då går det till sjön eller ån och dricker där som folk gör, innan det
// betar eller följer någon (djurTorstSteg i djurtorst.ts, steg 16.3.117)
export const tillVattnet = (d: Tamdjur) => (d.torst ?? 0) >= 1 && d.hage === undefined && d.fahus === undefined;
export const tamAlder = (s: State, d: Tamdjur) => (s.now - d.born) / DAY;
export const arHona = (d: Tamdjur) => { const k = tamArt(d.art).kon; return k ? k !== 'hane' : d.hona ?? d.id % 2 === 0; }; // artens fasta kön (steg 15.1.203); äldre sparfiler: varannan efter id
export const tamNamn = (d: Tamdjur) => tamArt(d.art).namn;
// ett nytt djur av arten, fött nu (eller born), ägt av agare
export function nyttTamdjur(s: State, art: TamArtId, x: number, y: number, agare?: number, born = s.now): Tamdjur {
  // id:t räknas upp och används aldrig igen (s.nextTam), så att en uppgift som pekar på ett dött djur inte träffar ett nytt. Könet
  // slumpas ur byn och id:t (steg 10.2.42), utan att dra ur någon slumpföljd
  const l = (s.tamdjur ??= []), id = TAM_ID0 + Math.max(s.nextTam ?? 0, l.reduce((m, d) => Math.max(m, d.id - TAM_ID0 + 1), 0));
  s.nextTam = id - TAM_ID0 + 1;
  const kon = tamArt(art).kon, d: Tamdjur = { id, art, born, hunger: 0, x, y, agare, hona: kon ? kon !== 'hane' : hash3(s.seed, id, 0x7a6d) < 0.5 }; // en art med fast kön (oxen, steg 15.1.203)
  l.push(d); count(s, `tam_${art}`);
  if (forstaGang(s, 'forstaTamdjur')) { // byns första tamdjur: krönikan (steg 12.1.135) och notisen (steg 12.1.137)
    const a = tamArt(art), q = agare !== undefined ? byId(s, agare) : undefined;
    kronikaBer(s, 'k_djur', id, { forsta: true, djur: `${a.ord[0]} ${a.ord[1]}`, agare: q?.name }); // ägaren (steg 15.1.117)
    notis(s, 'tamdjur', `Byn fick sitt första tamdjur: ${q ? `${q.name}s ${a.ord[1]}` : a.ord.slice(0, 2).join(' ')}.`, q ? [q.id] : [], { x, y });
  }
  return d;
}
// djuret dör (av hunger, ålder eller ett rovdjur) och tas bort ur byn
// hur ett tamdjur dog, skrivet efter "dog": orsaken som byns statistik räknar (tamDog_svalt …) och orden i texten
const DOG_HUR: Record<string, string> = { svalt: 'av hunger', alder: 'av ålder', kyla: 'av kölden', torst: 'av törst' }; // nycklar utan mellanslag i statistiken (steg 15.1.140)
export function tamDor(s: State, d: Tamdjur, orsak: string) {
  d.dog = s.now; s.tamdjur = (s.tamdjur ?? []).filter(q => q !== d);
  count(s, `tamDog_${orsak}`);
  const a = tamArt(d.art), q = d.agare !== undefined ? byId(s, d.agare) : undefined;
  if (orsak === 'rymde') return; // den som rymde har redan sin rad i loggen (hundRymmer)
  const hur = DOG_HUR[orsak] ?? orsak; // det som följer på "dog" (steg 12.1.199)
  kronikaBer(s, 'k_djur', d.id, { djur: `${a.ord[0]} ${a.ord[1]}`, hur, agare: q?.name }); // byn miste ett djur (steg 12.1.135)
  const sk = q && alive(q) ? q : byId(s, mestMatat(s, d)?.[0]); // ägaren, eller den som matat djuret mest (steg 12.1.131)
  if (sk && alive(sk)) tanke(sk, 'mittDjurDog', s.now);
  log(s, `${q ? `${gen(q.name)} ` : 'Byns '}${a.ord[1]} dog ${hur}.`, 'world', q ? [q.id] : []);
}
// vad djuret äter av det som finns, det bästa först (undefined: inget att ge det)
// det djuret äter som också är mat åt människorna (hundens kött) ges inte när byn svälter, efter samma mått som valet av aktivitet (steg 10.2.1)
export const foderFor = (s: State, p: Person, d: Tamdjur) => { const svalt = farorNu(s).svalt; return tamArt(d.art).foder.find(k => getable(s, p, k) >= 1 && !(svalt && isFood(k))); };

// det gamla djuret (över GAMMAL_FRAN av livet) dör av ålder med chansen dorAvAlderTim i timmen (steg 15.1.225 läser den)
export const GAMMAL_FRAN = 0.8;
export const dorAvAlderTim = (a: TamArt) => 1 / (a.liv * 0.4 * 24);
// en timme för djuren: hungern växer, det svultna och det gamla dör. dt: sekunderna sedan sist (steg 12.1.107)
export function stepTamdjur(s: State, dt = 3600) {
  const tim = dt / 3600;
  for (const d of tamdjurOf(s)) {
    const a = tamArt(d.art);
    if (!a.sjalv) { // det djur som letar mat själv blir inte hungrigt (hönan, steg 16.3.60)
      d.hunger = Math.min(1, d.hunger + TAM.hungerTim * a.ater * tim);
      d.svalt = d.hunger >= 1 ? (d.svalt ?? 0) + tim : 0;
      if (d.svalt >= TAM.svaltTim * tamEg(d).talighet) { tamDor(s, d, 'svalt'); continue; } // det tåliga djuret tål svälten längre (steg 10.10.29)
    }
    const alder = tamAlder(s, d);
    if (alder > a.liv * GAMMAL_FRAN && chansPer(s, dorAvAlderTim(a), 3600, dt, 'tamdjur')) { tamDor(s, d, 'alder'); continue; }
    if (a.varper) varpa(s, d, a.varper, dt); // hönan värper (steg 16.3.60)
    if (a.lojal) stepHund(s, d, tim); // det trogna djuret (steg 16.3.141)
  }
}

// timmarna tills djuret svälter (hungern når 1) med takten den växer i stepTamdjur; 0 när det redan svälter (raden mata i val.ts, steg 16.3.87)
export const svaltKvar = (d: Tamdjur) => { const a = tamArt(d.art); return a.sjalv ? Infinity : Math.max(0, 1 - d.hunger) / (TAM.hungerTim * a.ater); };
// ---------- att mata djuren ----------
// Den som äger ett hungrigt djur (eller den som sköter byns djur) och har foder ger det en sak foder. Djurskötseln växer
export function mataVal(s: State, p: Person) {
  if (ageOf(p, s.now) < ALDER.vuxen) return undefined;
  let b: Tamdjur | undefined, bd = Infinity;
  for (const d of tamdjurOf(s)) {
    if (d.hunger < TAM.matas || (d.agare !== undefined && d.agare !== p.id && byId(s, d.agare)?.died === undefined) || !foderFor(s, p, d)) continue;
    if (!enTillDar(s, 'mata', p, t => t.ref === d.id, d.id)) continue; // två kan hjälpas åt (steg 10.11.8)
    const dd = Math.hypot(d.x - p.x, d.y - p.y) - d.hunger * 10;
    if (Math.hypot(d.x - p.x, d.y - p.y) <= TAM.mataR && dd < bd) { b = d; bd = dd; }
  }
  return b;
}
export function mataKlar(s: State, p: Person, ref?: number) {
  const d = tamdjurOf(s).find(q => q.id === ref);
  if (!d) return;
  const k = foderFor(s, p, d);
  if (!k) return;
  takeMaterial(s, p, k, 1, d.agare !== p.id); // ett eget djur äter ägarens foder först och sedan byns, byns djur byns (steg 15.1.164)
  d.hunger = 0; // en sak foder gör djuret mätt
  (d.matad ??= {})[p.id] = (d.matad[p.id] ?? 0) + 1;
  if (tamArt(d.art).lojal && d.agare === p.id) d.lojal = Math.min(1, (d.lojal ?? HUND.start) + HUND.mata);
  ovaArbete(s, p, 'mata', TAM.mataMin); gjort(s, p, 'matat'); handelse(s, p, 'skotteDjur', undefined, tamArt(d.art).ord[3]); // (steg 12.1.134)
  if (forstaGang(s, 'matatDjur')) log(s, `${p.name} matade byns ${tamArt(d.art).ord[1]} för första gången.`, 'world', [p.id]);
}
// vad byns djur är värda (byns rikedom, varde.ts) och vad en persons djur är värda (förmögenheten)
export const djurVarde = (s: State, agare?: number) => tamdjurOf(s).reduce((a, d) => a + (agare === undefined || d.agare === agare ? tamVarde(d.art) : 0), 0);
// vad ett djur av arten är värt i silver (steg 16.3.94, Grundvärdet): summan av det som slaktas ur det, alltså grundvärdet av
// saken arten är värd lika mycket som (vardeAv), annars av slaktsaken (slaktas, varde.ts); det fasta värdet bara för det som
// inte slaktas och köps av handlaren (varde). Den levande varan är värd lika mycket (grundvarde i varde.ts)
export function tamVarde(a: TamArtId): number { const r: TamArt = TAMDJUR[a], k = r.vardeAv ?? r.slaktas; return k ? grundvarde(k) : r.varde ?? 0; }

// ---------- vargvalpen blir hund (steg 9.8.2, Djuren i detalj: Hunden) ----------
// Det finns ingen lya: i sällsynta fall går en valp med vargflocken (VALP.chans när flocken kommer, varg.ts), och när jägarna
// fäller flocken står valpen kvar. Svälter byn äts valpen som de andra vargarna, för behovsstegen går alltid före. Annars vill
// den av jägarna som har mest Empati ta den hem, och det lyckas efter jaktfärdigheten; en valp som inte fångas springer bort
export const VALP = balans('valp', {
  chans: 0.15, // chansen att en flock (minst två vargar) har en valp med sig
  fanga0: 0.3, fangaJakt: 0.05, // chansen att fånga valpen: fanga0 + fangaJakt × jakten (högst 0,95)
  kott: 3, // så mycket vargkött valpen ger när den äts
  lojal: 0.6, // hundens lojalitet mot den som bar hem den
});
export function vargValp(s: State, jagare: Person[]) {
  if (!jagare.length) return;
  const namn = jagare.map(p => p.name);
  if (farorNu(s).svalt) { // samma mått på svält som valet av aktivitet (steg 10.2.33)
    put(s, 'vargkott', VALP.kott); count(s, 'valpAten');
    log(s, `Vargflocken hade en valp. Byn svalt, och ${namn[0]} dödade den för köttet.`, 'world', jagare.map(p => p.id));
    return;
  }
  const p = [...jagare].sort((a, b) => stat(b, 'empati', s.now) - stat(a, 'empati', s.now) || a.id - b.id)[0];
  if (rnd(s, 'tamdjur') >= Math.min(0.95, VALP.fanga0 + VALP.fangaJakt * p.skill.jakt)) {
    count(s, 'valpBort');
    log(s, `Vargflocken hade en valp. ${p.name} försökte fånga den, men den sprang ut i skogen.`, 'world', [p.id]);
    return;
  }
  const h = nyttTamdjur(s, 'hund', p.x, p.y, p.id, s.now - 0.2 * DAY);
  h.lojal = VALP.lojal; count(s, 'valpFangad');
  log(s, `Vargflocken hade en valp. ${p.name} fångade den och bar hem den. Den blev byns ${forstaGang(s, 'forstaHund') ? 'första ' : ''}hund.`, 'world', [p.id]);
}

// ---------- hundens lojalitet och följe (steg 9.8.3, Djuren i detalj: Hunden) ----------
// Hunden är lojal mot en enda person. Lojaliteten (0–1) växer när ägaren matar den och är nära, och sjunker när den är hungrig
// eller lämnas; ingen egen träning. Ju lojalare, desto oftare följer den ägaren. Under gränsen byter den till den som matat den
// mer än ägaren, eller rymmer till skogen och blir varg igen. Dör ägaren går den till den som matat den mest, annars rymmer den
export const HUND = balans('hund', {
  start: 0.5, // lojaliteten hos en hund som saknar ett tal
  mata: 0.08, // lojaliteten växer så här mycket när ägaren matar den
  nara: 0.004, // och så här mycket i timmen när ägaren är nära
  naraR: 6, // nära: inom så här många rutor
  lamnad: 0.002, // den sjunker så här mycket i timmen när ägaren är långt borta
  hungrig: 0.01, // och så här mycket i timmen när den är hungrig (hunger minst 0,7)
  grans: 0.15, // under den här lojaliteten byter den ägare eller rymmer
  byte: 0.4, // lojaliteten mot den nya ägaren
  folj: 2, // en hund som följer håller sig inom så här många rutor från ägaren
});
const hundRymmer = (s: State, d: Tamdjur, varfor: string) => {
  const a = tamArt(d.art);
  count(s, 'hundRymde');
  log(s, `${varfor} ${stor(a.ord[3])} sprang ut i skogen och blev ${a.vild ?? 'vild'} igen.`, 'world', d.agare !== undefined ? [d.agare] : []);
  tamDor(s, d, 'rymde');
};
// den som matat hunden mest och lever (inte ägaren)
const mestMatat = (s: State, d: Tamdjur, utom?: number) => Object.entries(d.matad ?? {}).map(([id, n]) => [Number(id), n] as const)
  .filter(([id, n]) => id !== utom && n > 0 && byId(s, id)?.died === undefined).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
export function stepHund(s: State, d: Tamdjur, tim = 1) {
  const p = d.agare !== undefined ? byId(s, d.agare) : undefined, ord = tamArt(d.art).ord;
  if (!p || p.died !== undefined) {
    const ny = mestMatat(s, d, d.agare);
    if (!ny) { hundRymmer(s, d, p ? `${p.name} var död, och ingen annan hade matat ${ord[3]}.` : `Ingen tog hand om ${ord[3]}.`); return; }
    const q = byId(s, ny[0])!;
    d.agare = q.id; d.lojal = HUND.byte; count(s, 'hundArv');
    log(s, `${p ? `${gen(p.name)}` : 'Byns'} ${ord[1]} gick till ${q.name}, som hade matat den mest.`, 'world', [q.id]);
    return;
  }
  let l = d.lojal ?? HUND.start;
  const dist = Math.hypot(d.x - p.x, d.y - p.y);
  l += (dist <= HUND.naraR ? HUND.nara : -HUND.lamnad) * tim;
  if (d.hunger >= 0.7) l -= HUND.hungrig * tim;
  d.lojal = l = Math.max(0, Math.min(1, l));
  if (l < HUND.grans) {
    const ny = mestMatat(s, d, p.id), egen = d.matad?.[p.id] ?? 0;
    if (ny && ny[1] > egen) {
      const q = byId(s, ny[0])!;
      d.agare = q.id; d.lojal = HUND.byte; count(s, 'hundBytte');
      log(s, `${gen(p.name)} ${ord[1]} slutade lyda ${honom(p)} och följer nu ${q.name}, som matat den mer.`, 'world', [p.id, q.id]);
    } else hundRymmer(s, d, `${p.name} tog inte hand om sin ${ord[1]}.`);
    return;
  }
  if (halls(s, d)) return; // någon arbetar med den och håller den på plats (steg 16.3.449)
  if (tillVattnet(d)) return; // den törstiga hunden går till vattnet (djurTorstSteg) i stället för att följa ägaren eller vakta
  // var hunden står avgörs av en poäng (steg 15.1.226): att följa ägaren väger lojaliteten, och att stanna vid djuren väger faran för
  // det djur som är i störst fara (hundFara). En vakthund som väger faran högre ställer sig vid djuret
  const fara = tamArt(d.art).vaktar && l >= VAKTHUND.lojal ? tamUte(s).filter(t => !tamArt(t.art).vaktar).map(t => ({ t, f: hundFara(s, t) })).reduce<{ t: Tamdjur; f: number } | undefined>((a, b) => b.f > (a?.f ?? 0) ? b : a, undefined) : undefined;
  if (fara && VAKTHUND.stanna * fara.f > l) {
    if (Math.hypot(d.x - fara.t.x, d.y - fara.t.y) > 1.5) { const hx = fara.t.x + 1, hy = fara.t.y + 0.5; if (inMap(Math.floor(hx), Math.floor(hy)) && !blocked(s, hx, hy)) { d.x = hx; d.y = hy; } else { d.x = fara.t.x; d.y = fara.t.y; } }
    count(s, 'hundVaktarDjur');
    return;
  }
  // följer ägaren så ofta som lojaliteten säger, annars stannar den där den är
  if (rnd(s, 'tamdjur') < l) {
    const v = rnd(s, 'tamdjur') * Math.PI * 2, r = rnd(s, 'tamdjur') * HUND.folj;
    const hx = p.x + Math.cos(v) * r, hy = p.y + Math.sin(v) * r;
    if (inMap(Math.floor(hx), Math.floor(hy)) && !blocked(s, hx, hy)) { d.x = hx; d.y = hy; } else { d.x = p.x; d.y = p.y; } // inte i vattnet eller en vägg: då står den hos ägaren
    count(s, 'hundFoljer'); tanke(p, 'hundFoljer', s.now); // (steg 12.1.131)
  }
}


// ---------- vakthunden (steg 9.8.11, Djuren i detalj: Hunden) ----------
// En hund som är lojal nog vaktar: den hör och vädrar rovdjur och anfallare längre bort än vakten ser, också i mörker och dimma,
// och skäller. Skallet väcker ägaren, som ser faran och ropar, och väcker byn som vakten gör (varg.ts och rovare.ts: ses).
export const VAKTHUND = balans('vakthund', {
  lojal: 0.6, // hunden vaktar när lojaliteten är minst så här stor
  hor: 32, // hunden hör och vädrar faran inom så här många rutor, dag som natt
  skrammer: 2, // en vakthund skrämmer rovdjuret på så här många gånger avståndet där en vaken människa gör det (steg 15.1.168)
  stanna: 2, // att stanna vid djuren väger faran (0–1) gånger så här mycket mot lojaliteten, som väger att följa ägaren (steg 15.1.226)
  rykte: 0.5, // en flock som byn sett väger så här mycket till i faran, inom tre gånger hor från djuret (rykten om vargar, steg 15.1.226)
});
// faran för djuret t (0–1 och lite till): vargspåren hunden vädrar (en flock inom VAKTHUND.hor, mer ju närmare) och rykten om vargar
// (en flock som byn sett, VAKTHUND.rykte inom tre gånger hor) (steg 15.1.226)
export function hundFara(s: State, t: Tamdjur) {
  let f = 0;
  for (const v of s.vargar ?? []) {
    if (!v.vargar.length) continue;
    const a = Math.hypot(v.x - t.x, v.y - t.y);
    f = Math.max(f, Math.max(0, 1 - a / VAKTHUND.hor) + (v.sedd !== undefined ? VAKTHUND.rykte * Math.max(0, 1 - a / (3 * VAKTHUND.hor)) : 0));
  }
  return f;
}
// de vakthundar som vaktar nu: lojala nog, ute och med en ägare som lever
export const vakthundar = (s: State) => tamdjurOf(s).filter(d => !!tamArt(d.art).vaktar && (d.lojal ?? HUND.start) >= VAKTHUND.lojal && d.fahus === undefined && d.agare !== undefined && byId(s, d.agare)?.died === undefined);
// platsen (x, y) är vaktad för ett rovdjur (steg 9.8.12, 15.1.166 och 15.1.168): någon vaken är inom R rutor, eller en vakthund
// inom VAKTHUND.skrammer × R. Samma prov för vargflocken och björnen, för djuren och förrådet
export function vaktat(s: State, x: number, y: number, R: number, folk: Person[]) {
  return folk.some(q => vaken(q) && Math.hypot(q.x - x, q.y - y) < R)
    || vakthundar(s).some(d => Math.hypot(d.x - x, d.y - y) < VAKTHUND.skrammer * R);
}
// en vakthund som hör faran (avst: avståndet från hunden till faran), och ägaren som hör den skälla, eller undefined
export function hundSkaller(s: State, avst: (d: Tamdjur) => number) {
  for (const d of tamdjurOf(s)) {
    if (!tamArt(d.art).vaktar || (d.lojal ?? HUND.start) < VAKTHUND.lojal || d.fahus !== undefined || d.agare === undefined || avst(d) >= VAKTHUND.hor) continue;
    const p = byId(s, d.agare);
    if (!p || p.died !== undefined) continue;
    if (forstaGang(s, 'hundSkallde')) log(s, `${gen(p.name)} ${tamArt(d.art).ord[1]} skällde: den hade hört något ute i mörkret.`, 'world', [p.id]);
    return { hund: d, p };
  }
  return undefined;
}

// ---------- djuren i fara (steg 9.8.12) ----------
// betesdjuren som står ute (inte i fähuset): dem kan vargarna ta och rövarna driva bort
export const tamUte = (s: State) => tamdjurOf(s).filter(d => (tamArt(d.art).bete || tamArt(d.art).ute) && d.fahus === undefined); // betesdjuren utanför fähuset och de som går lösa (grisen, steg 10.10.13)
// rövarna driver bort djuret: det är borta ur byn
export function tamStulen(s: State, d: Tamdjur) {
  s.tamdjur = (s.tamdjur ?? []).filter(q => q !== d);
  count(s, 'boskapStulen');
}
