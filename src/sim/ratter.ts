// Rätterna (system 9.6, Mat, matlagning och dryck): ingrediensgrupperna, måltidernas nivåer, sätten att laga mat och
// rätterna som blir av dem. Bara register och tal här, utan andra filer i spelet, så att saker.ts kan lägga rätterna bland
// sakerna; matlagningen (koka i lerkrukan, grilla) står i matlagning.ts och det man äter i behov.ts.
//
// Ur den långa kodkartan (steg 16.1.47):
// Rätterna (system 9.6), bara register: MATGRUPPER och INGREDIENSER (varje råvaras grupper, steg 9.6.1), MALTIDSNIVA
// (rått, enkel, lagad, fin, steg 9.6.2; nivån på en sak står i SAKER, steg 16.3.102), TILLAGNING och KATEGORIER (steg 9.6.3), RATT_HUVUD och
// `rattSaker` (rätterna som saker i saker.ts: `r_<huvud>_<kategori>_<nivå>`, `_l` för den som håller länge), VARIATION
// (steg 9.6.5) och `smakSak`. Matlagningen själv (kokningen i lerkrukan `kokRecept`/`kokaKlar`/`stepKok`, kocken,
// rökeriet, stekhällen och bakugnen) står i matlagning.ts. Scenarierna `matgrupper`, `maltidsniva`, `kokning`, `kocken`,
// `ratthaller`, `stek`, `brod`, `smakgrupp` (smaken ur gruppen och fältet ejKruka, steg 16.3.98).
import type { Act } from './typer';
import type { SakDef } from './saker';
import { KOTTSLAG } from './recept';
import { balans } from './balans';

// ---------- ingrediensgrupperna (steg 9.6.1) ----------
// varje råvara hör till en eller flera grupper. Gruppen avgör måltidens nivå (MALTIDSNIVA), och rättens huvudingrediens
export const MATGRUPPER = {
  starkelse: { namn: 'Stärkelse', tecken: '🟫' },
  protein: { namn: 'Protein', tecken: '🍖' },
  gront: { namn: 'Grönt', tecken: '🍃' },
  sott: { namn: 'Sött', tecken: '🫐' },
  smak: { namn: 'Smak', tecken: '🧂' },
  fett: { namn: 'Fett', tecken: '🧈' },
} satisfies Record<string, { namn: string; tecken: string }>;
export type Matgrupp = keyof typeof MATGRUPPER;
export const MATGRUPP_LIST = Object.keys(MATGRUPPER) as Matgrupp[];
// råvarorna och deras grupper. En ny råvara blir en rad här (och en sak i saker.ts). huvud = vilket slags huvudingrediens den
// är i en rätt (RATT_HUVUD), i den ordning huvudingrediensen väljs: kött och fisk, säd och rötter, grönt och bär.
// ejKruka = råvaran läggs inte i krukan, på stekhällen eller i gropen: det som först ska slaktas och det redan grillade (steg 16.3.98).
// Smaken i rätten är det som hör till gruppen smak, så en ny smakråvara är bara en rad här
export const INGREDIENSER: Record<string, { grupper: Matgrupp[]; huvud?: RattHuvud; ejKruka?: true }> = {
  vilt: { grupper: ['protein', 'fett'], huvud: 'kott', ejKruka: true }, fagel: { grupper: ['protein'], huvud: 'kott', ejKruka: true },
  kott: { grupper: ['protein', 'fett'], huvud: 'kott' }, vargkott: { grupper: ['protein', 'fett'], huvud: 'kott' },
  torrkott: { grupper: ['protein', 'fett'], huvud: 'kott' }, grillkott: { grupper: ['protein', 'fett'], huvud: 'kott', ejKruka: true },
  fisk: { grupper: ['protein'], huvud: 'fisk' }, abborre: { grupper: ['protein'], huvud: 'fisk' }, gaddkott: { grupper: ['protein'], huvud: 'fisk' },
  gadda: { grupper: ['protein'], huvud: 'fisk' }, mortkott: { grupper: ['protein', 'fett'], huvud: 'fisk' }, mort: { grupper: ['protein', 'fett'], huvud: 'fisk' },
  torrfisk: { grupper: ['protein'], huvud: 'fisk' }, rokfisk: { grupper: ['protein'], huvud: 'fisk' }, rokkott: { grupper: ['protein', 'fett'], huvud: 'kott' }, torrgadda: { grupper: ['protein'], huvud: 'fisk' }, torrmort: { grupper: ['protein', 'fett'], huvud: 'fisk' },
  grillfisk: { grupper: ['protein'], huvud: 'fisk', ejKruka: true }, grillgadda: { grupper: ['protein'], huvud: 'fisk', ejKruka: true }, grillmort: { grupper: ['protein', 'fett'], huvud: 'fisk', ejKruka: true },
  braxen: { grupper: ['protein', 'fett'], huvud: 'fisk' }, braxkott: { grupper: ['protein', 'fett'], huvud: 'fisk' }, sik: { grupper: ['protein', 'fett'], huvud: 'fisk' }, sikkott: { grupper: ['protein', 'fett'], huvud: 'fisk' }, // steg 9.6.17
  agg: { grupper: ['protein', 'fett'] }, arter: { grupper: ['protein', 'starkelse'] },
  korn: { grupper: ['starkelse'], huvud: 'sad' }, // steg 9.6.11
  mjol: { grupper: ['starkelse'] }, // steg 9.6.22: till brödet
  brod: { grupper: ['starkelse'] }, // steg 9.6.23
  kal: { grupper: ['gront'] }, surkal: { grupper: ['gront'] }, surfisk: { grupper: ['protein'], huvud: 'fisk' }, // steg 13.6.2
  bonor: { grupper: ['protein', 'starkelse'] }, // steg 9.7.8
  jordgubbar: { grupper: ['sott'], huvud: 'bar' }, // steg 9.7.9
  appel: { grupper: ['sott'], huvud: 'bar' }, torrappel: { grupper: ['sott'], huvud: 'bar' }, notter: { grupper: ['fett', 'protein'] }, // steg 9.7.13–9.7.14
  rotter: { grupper: ['starkelse'], huvud: 'rot' }, rovor: { grupper: ['starkelse'], huvud: 'rot' },
  svamp: { grupper: ['gront'], huvud: 'svamp' }, torrsvamp: { grupper: ['gront'], huvud: 'svamp' }, // steg 13.6.1
  bar: { grupper: ['sott'], huvud: 'bar' },
  honung: { grupper: ['sott'] }, // steg 10.7.25
  ost: { grupper: ['protein', 'fett'] }, // steg 12.4.7
  rolleka: { grupper: ['smak'] }, salt: { grupper: ['smak'] }, lok: { grupper: ['smak'] }, // löken (steg 9.6.20) // saltet (steg 9.6.19)
  saltfisk: { grupper: ['protein'], huvud: 'fisk' }, saltkott: { grupper: ['protein', 'fett'], huvud: 'kott' },
  talg: { grupper: ['fett'] },
};
for (const k of KOTTSLAG) INGREDIENSER[k] ??= { grupper: ['protein', 'fett'], huvud: 'kott' }; // varje köttslag (steg 10.3.14)
export const grupperAv = (k: string): Matgrupp[] => INGREDIENSER[k]?.grupper ?? [];

// ---------- måltidernas nivåer (steg 9.6.2) ----------
// nivån avgörs av hur många grupper som ingår och hur maten lagats; humor = tanken när man ätit den (festmåltiden, fyra grupper
// eller fler, kommer i 10.5.25). Det råa köttets och den råa fiskens minus står i matlagning.ts (ratt)
const MALTID = balans('maltidsniva', {
  lagad: 0.03, // humöret efter en lagad måltid
  fin: 0.06, // och efter en fin måltid
  fest: 0.12, // och efter en festmåltid ur kokgropen (steg 10.7.28)
});
export const MALTIDSNIVA = {
  ratt: { namn: 'Rått', humor: 0, tanke: '' },
  enkel: { namn: 'Enkel', humor: 0, tanke: '' },
  lagad: { namn: 'Lagad', humor: MALTID.lagad, tanke: 'Åt en lagad måltid' },
  fin: { namn: 'Fin', humor: MALTID.fin, tanke: 'Åt en fin måltid' },
  fest: { namn: 'Fest', humor: MALTID.fest, tanke: 'Åt en festmåltid' }, // bara ur kokgropen (steg 10.7.28, matlagning.ts)
} satisfies Record<string, { namn: string; humor: number; tanke: string }>;
export type Maltidsniva = keyof typeof MALTIDSNIVA;
// nivån på en sak man äter står i sakens rad (niva i saker.ts, `maltidsNiva` och `basta` där, steg 16.3.102)
// variationen (steg 9.6.5): proteinet i det man åt, som ett namn (Fisk, Kött, Ägg, Ärter), eller undefined
export function proteinAv(k: string, namn: (k: string) => string): string | undefined {
  const r = rattInfo(k); if (r) return r.huvud === 'kott' || r.huvud === 'fisk' ? RATT_HUVUD[r.huvud].namn : undefined;
  const i = INGREDIENSER[k]; if (!i?.grupper.includes('protein')) return undefined;
  return i.huvud === 'kott' || i.huvud === 'fisk' ? RATT_HUVUD[i.huvud].namn : namn(k);
}
export const VARIATION = balans('variation', {
  minns: 8, // man minns proteinet i så många måltider ...
  trott: 6, // ... och tröttnar när lika många av dem var samma
  tanke: -0.02, tankeTim: 6, // tanken "Fisk igen": lite, så att en ny by som lever på fisk inte mår dåligt av det
});
// smaken för en rätt gäller huvudingrediensen (steg 9.6.6): fiskgrytan smakar fisk
const SMAK_SAK: Record<RattHuvud, string> = { kott: 'kott', fisk: 'fisk', sad: 'korn', rot: 'rotter', svamp: 'svamp', bar: 'bar' };
export const smakSak = (k: string) => { const r = rattInfo(k); return r ? SMAK_SAK[r.huvud] : k; };
export const nivaAvGrupper = (g: Set<Matgrupp>): Maltidsniva => g.size >= 3 && g.has('smak') ? 'fin' : g.size >= 2 ? 'lagad' : 'enkel';

// ---------- tillagningen och kategorierna (steg 9.6.3) ----------
// sätten att laga mat: vad som behövs, tekniken och vilka kategorier det ger. Grillen är grillställningen över elden
// (matlagning.ts), kokningen en mellanstor lerkruka i elden
// Matlagningen är en följd av delar (steg 16.3.103, Mat, matlagning och dryck: Rätterna och tillagningen): act är handlingen
// som lagar maten, och delar är arbetet i tur och ordning, förberedelsen (hacka, skära) och tillagningen (lägga i krukan, steka,
// forma degen), med var sin text och var sin tid i minuter. Sedan kommer väntan (KATEGORIER.passiv), som inte är arbete. Den
// sista delen gör maten (KLAR i steg.ts, nastaMatDel). Grillen har inga delar: där grillas en bit i taget under ett pass
export const MATDEL = balans('matdelar', {
  forbered: 2, // så många minuters arbete tar förberedelsen (hacka, skära), en liten sak i Arbetstider
  tillaga: 2, // ... och tillagningen (lägga i krukan, steka, forma degen)
});
export interface MatDel { text: string; min: number }
export const TILLAGNING = {
  grilla: { namn: 'Grilla', act: 'grilla', behover: 'Grillställningen och elden', tek: 'grill', kategorier: ['grillat'], gor: 'En råvara i taget över elden. Rätten blir enkel' },
  baka: { namn: 'Baka', act: 'baka', behover: 'Bakugnen, mjöl och vatten', tek: 'bakugn', kategorier: ['brod'], gor: 'Degen jäser och gräddas i ugnen utan bagaren. Brödet håller sex dygn',
    delar: [{ text: 'Blandar mjöl och vatten till en deg.', min: MATDEL.forbered }, { text: 'Formar degen och sätter in den i bakugnen.', min: MATDEL.tillaga }] }, // steg 9.6.23
  steka: { namn: 'Steka', act: 'steka', behover: 'Stekhällen på härden, och talg', tek: 'stekhall', kategorier: ['stek'], gor: 'Kött eller fisk med talg på den heta stenen. Steken smakar bättre',
    delar: [{ text: 'Skär köttet eller fisken och tar fram talgen.', min: MATDEL.forbered }, { text: 'Steker kött eller fisk i talg på stekhällen.', min: MATDEL.tillaga }] }, // steg 9.6.21
  grop: { namn: 'Gropbaka', act: 'gropa', behover: 'Kokgropen och heta stenar', tek: 'kokgrop', kategorier: ['grop'], gor: 'En stor sats med fyra grupper inför en högtid eller ett bröllop, som ligger i gropen utan kocken. Festmåltiden',
    delar: [{ text: 'Hackar och skär råvarorna till en festmåltid.', min: MATDEL.forbered }, { text: 'Lägger festmåltiden i kokgropen bland heta stenar.', min: MATDEL.tillaga }] }, // steg 10.7.28
  koka: { namn: 'Koka', act: 'koka_mat', behover: 'En mellanstor lerkruka i elden', tek: 'kruka', kategorier: ['gryta', 'soppa', 'grot'], gor: 'Två eller tre grupper i krukan, som står på elden utan kocken. Kokningen dödar smitta',
    delar: [{ text: 'Hackar och skär råvarorna till en rätt.', min: MATDEL.forbered }, { text: 'Lägger råvarorna i lerkrukan och ställer den i elden.', min: MATDEL.tillaga }] },
} satisfies Record<string, { namn: string; act: Act; behover: string; tek: string; kategorier: string[]; gor: string; delar?: readonly MatDel[] }>;
export type Tillagning = keyof typeof TILLAGNING;
const TILLAGNING_DELAR = TILLAGNING as Record<Tillagning, { act: Act; delar?: readonly MatDel[] }>;
// delarna för handlingen act, och hela arbetstiden för ett sätt att laga mat (summan av delarna, minuter)
export const matDelar = (act: Act) => Object.values(TILLAGNING_DELAR).find(t => t.act === act)?.delar;
export const tillagMin = (k: Tillagning) => (TILLAGNING_DELAR[k].delar ?? []).reduce((n, d) => n + d.min, 0);
// valet av matlagningen: den första delens text och tid (val.ts)
export const forstaDel = (k: Tillagning) => TILLAGNING_DELAR[k].delar![0];
// vattnet som soppan och grytan tar ur en behållare (steg 16.3.100, Mat, matlagning och dryck: Rätterna och tillagningen):
// soppan kokas i mycket vatten och grytan i lite, i hela delar per sats
export const KOKVATTEN = balans('kokvatten', {
  gryta: 1, // så många vatten tar en sats gryta
  soppa: 2, // ... och en sats soppa
});
// kategorierna: namnet efter huvudingrediensen, symbolen, hur länge rätten står på elden (minuter, passiv tid) och vattnet den
// kokas i (vatten, hela delar per sats; utan fältet tar den inget)
export const KATEGORIER = {
  grillat: { namn: 'grillat', tecken: '🔥', passiv: 0 },
  gryta: { namn: 'gryta', tecken: '🏺', passiv: 10, vatten: KOKVATTEN.gryta },
  soppa: { namn: 'soppa', tecken: '🍽', passiv: 15, vatten: KOKVATTEN.soppa, varm: 0 as number }, // soppan värmer den som fryser som teet: TE.varm, satt i vatskor.ts (steg 15.1.206)
  grot: { namn: 'gröt', tecken: '🍽', passiv: 5 },
  stek: { namn: 'stek', tecken: '🔥', passiv: 0 }, // på stekhällen (steg 9.6.21)
  brod: { namn: 'bröd', tecken: '🍽', passiv: 25, ett: true },
  grop: { namn: 'gropbakat', tecken: '🔥', passiv: 30 }, // i kokgropen med heta stenar (steg 10.7.28): bara på nivån Fest // degen jäser 20 minuter och gräddas 5 i bakugnen (steg 9.6.23)
} satisfies Record<string, { namn: string; tecken: string; passiv: number; ett?: true; varm?: number; vatten?: number }>;
export type Kategori = keyof typeof KATEGORIER;
// huvudingredienserna (den som byn har mest av i värde väljs först, ravaraPoang i matlagning.ts, steg 10.2.37) och kategorierna de kan bli i krukan (den första när rätten har stärkelse,
// annars den sista)
export const RATT_HUVUD = {
  kott: { namn: 'Kött', kat: ['gryta', 'soppa'], grop: 'Gropbakat kött', gropEtt: true },
  fisk: { namn: 'Fisk', kat: ['gryta', 'soppa'], grop: 'Gropbakad fisk' },
  sad: { namn: 'Korn', kat: ['grot'], grop: 'Gropbakat korn', gropEtt: true }, // steg 9.6.11
  rot: { namn: 'Rot', kat: ['grot'], grop: 'Gropbakade rötter' },
  svamp: { namn: 'Svamp', kat: ['soppa'], grop: 'Gropbakad svamp' },
  bar: { namn: 'Bär', kat: ['grot'], grop: 'Gropbakade bär' },
} satisfies Record<string, { namn: string; kat: Kategori[]; grop: string; gropEtt?: true }>; // grop = festmåltidens namn (steg 10.7.28), gropEtt: namnet är ett ett-ord
export type RattHuvud = keyof typeof RATT_HUVUD;
export const RATT_HUVUD_LIST = Object.keys(RATT_HUVUD) as RattHuvud[];

// rättens hållbarhet (steg 9.6.7): medelvärdet av ingrediensernas, avrundat till närmaste steg här (dygn, år i spelet)
export const HALLER_STEG = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20] as const;
export const hallerSteg = (d: number) => HALLER_STEG.reduce((b, h) => Math.abs(h - d) < Math.abs(b - d) ? h : b, HALLER_STEG[0] as number);
// rätten: huvudingrediensen, kategorin, nivån och hur många dygn den håller (inget tillägg för RATT.haller)
export const rattId = (h: RattHuvud, k: Kategori, n: Maltidsniva, haller: number = RATT.haller) => `r_${h}_${k}_${n}${haller !== RATT.haller ? '_h' + haller : ''}`;
export interface RattInfo { huvud: RattHuvud; kat: Kategori; niva: Maltidsniva; haller: number }
export function rattInfo(id: string): RattInfo | undefined {
  const m = /^r_(\w+?)_(\w+?)_(lagad|fin|fest)(?:_h(\d+))?$/.exec(id);
  return m ? { huvud: m[1] as RattHuvud, kat: m[2] as Kategori, niva: m[3] as Maltidsniva, haller: m[4] ? +m[4] : RATT.haller } : undefined;
}
// hur länge rätten håller, i ord efter namnet (steg 16.1.41): två rätter som bara skiljer sig i hållbarheten går att skilja åt
export const hallerOrd = (k: string) => { const i = rattInfo(k); return i ? `håller ${i.haller} år` : undefined; };
// rättens namn: huvudingrediensen och kategorin; nivån sätts efter i saker.ts (Fiskgryta · Fin)
export const rattNamn = (h: RattHuvud, k: Kategori) => k === 'grop' ? RATT_HUVUD[h].grop : RATT_HUVUD[h].namn + KATEGORIER[k].namn;
export const RATT = {
  ...balans('ratt', {
    tankeTim: 6, // tanken efter en lagad eller fin måltid varar så många timmar (steg 9.6.2)
    portioner: 4, // en sats i krukan ger så många portioner
    huvud: 2, andra: 2, smak: 1, // av huvudingrediensen, den andra gruppen och smaken
    haller: 3, // en rätt av ingredienser som inte ruttnar håller så många dygn (år i spelet); annars medelvärdet av ingrediensernas (HALLER_STEG)
  }),
};
// i vilken ordning rätten äts (mat i saker.ts): den som håller kortast först, och en färsk rätt före den råa maten
const rattMat = (haller: number) => Math.round(Math.min(6, Math.max(0.3, 0.45 * haller - 0.95)) * 100) / 100; // högst 6: det torkade äts sist
// rätterna som saker (saker.ts): en rad per huvudingrediens, kategori och nivå, och en som håller längre
const NARING: Record<RattHuvud, SakDef['naring']> = {
  kott: { protein: 1.6, fett: 0.8, energi: 1.1, mineral: 0.6, vitamin: 0.6 },
  fisk: { protein: 1.6, fett: 0.6, energi: 1, mineral: 0.7, vitamin: 0.6 },
  sad: { energi: 1.6, mineral: 0.7, vitamin: 0.6, protein: 0.6, fett: 0.3 },
  rot: { energi: 1.4, mineral: 0.6, vitamin: 0.9, protein: 0.4, fett: 0.2 },
  svamp: { protein: 0.6, mineral: 0.8, vitamin: 1, energi: 0.9, fett: 0.2 },
  bar: { energi: 1.1, vitamin: 1.6, mineral: 0.4, protein: 0.2, fett: 0.1 },
};
// en portion av en lagad rätt väger ett halvt kilo (steg 16.3.295)
const RATT_VIKT = 0.5;
export function rattSaker(): Record<string, SakDef> {
  const ut: Record<string, SakDef> = {};
  const rad = (h: RattHuvud, k: Kategori, n: Maltidsniva, haller: number) => { const ett = k === 'grop' ? (RATT_HUVUD[h] as { gropEtt?: true }).gropEtt : (KATEGORIER[k] as { ett?: true }).ett; ut[rattId(h, k, n, haller)] = { namn: rattNamn(h, k), niva: n, kat: k, ...(ett ? { ett } : {}), vikt: RATT_VIKT, stack: 25, ruta: 75, mapp: 'Mat', mat: rattMat(haller), naring: NARING[h], haller }; };
  for (const haller of HALLER_STEG) for (const n of ['lagad', 'fin'] as Maltidsniva[]) {
    for (const h of ['kott', 'fisk'] as RattHuvud[]) rad(h, 'stek', n, haller); // steken (steg 9.6.21)
    for (const h of RATT_HUVUD_LIST) for (const k of RATT_HUVUD[h].kat) rad(h, k, n, haller);
  }
  for (const haller of HALLER_STEG) for (const h of RATT_HUVUD_LIST) rad(h, 'grop', 'fest', haller); // festmåltiden ur kokgropen (steg 10.7.28)
  return ut;
}
export const RATT_SAKER = Object.keys(rattSaker());
// utsädet som sparas av fröet k (steg 10.2.32): det fälten byn har och planerar behöver (utsade i odling.ts, satt där)
// behall: det p behåller av fröet till familjens fält, ar: fröet sås på fälten (BRUK_UTSADE i behov.ts, steg 15.1.210)
export const utsadeKrok = { av: (_s: import('./typer').State, _k: string) => 0, behall: (_s: import('./typer').State, _p: import('./typer').Person, _k: string) => 0, ar: (_k: string) => false };
// har byn gjort vin nog för att komma på drycken? Sätts i brygg.ts och läses på teknikernas rader i TEKNIK (steg 16.3.459)
export const vinKrok = { nog: (_s: import('./typer').State, _d: 'olVin' | 'mjodVin'): boolean => false };
// festmåltiden (steg 10.7.28): kult.ts säger om en ritual med mat väntar (eller pågår), och matlagning.ts öppnar kokgropen vid
// ritualens måltid och ger var och en som är med en portion. servera svarar med dem som åt ur gropen. om: tiden tills nästa
// ritual med mat börjar (0 när en pågår, Infinity när ingen väntar), som kokgropens poäng i Rädda läser (steg 16.3.87)
export const festKrok = {
  vantar: (_s: import('./typer').State, _inom?: number) => false,
  om: (_s: import('./typer').State) => Infinity,
  servera: (_s: import('./typer').State, _med: import('./typer').Person[]): Set<number> => new Set(),
};
