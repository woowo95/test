// Gångfarten (steg 3.10.10). Allt som gör att någon går fortare eller långsammare är en rad i registret GANGFART, och farten
// är GANG.fart rutor i sekunden (en frisk vuxen på kort gräs eller en stig) gånger raderna. Kroppens rader (åldern, skadade
// ben och fötter, yrseln, att kravla och att bära någon) gäller hela vägen och räknas i kroppFaktor; markens rader (skog,
// gräs, sand, sten och saker på golvet) gäller rutan man går på (markFart och speedAt i vag.ts, som vägsökningen också
// frågar), och den smidiga tar igen en del av det marken tar, medan den klumpiga förlorar lika mycket mer (steg 3.7.6).
// Ingen går väldigt långsamt (steg 6.2.7): marken bromsar som mest till 0,75, barn och gamla går 0,75 av en vuxens fart, och
// skadade ben ger aldrig mindre än rorGolv. Den som inte kan gå kravlar i fast fart (krypFart, ungefär en ruta på två
// sekunder) som marken inte drar ner, och bara korta sträckor (kravlaMax; längre bort väntar hen på att bäras, val.ts).
// Personrutan visar raderna som drar ner farten just nu (gangDelar)
//
// Ur den långa kodkartan (steg 16.1.47):
// Snön på marken saktar gången ute (`snoFart`, `GANG.snoBroms`), och ett plagg med `snoTar` (snöskorna) tar bort det
// mesta (steg 7.7.3). Balanstalen i blocket `GANG` (en frisk vuxens fart, barnens och de gamlas, golvet för skadade ben
// och fötter `rorGolv`, krypandet, att bära någon, marken, saker på golvet och smidigheten) och registret `GANGFART`: en
// rad per orsak (namn, symbol, `varde`, och `kropp` för det som gäller hela vägen). Vägsökningen läser bara markens tal.
// En ny orsak blir en rad i GANGFART. Scenario: `gangfart`.
import { busksort } from './buskar';
import { balans } from './balans';
import { ALDER, ageOf, franMitt } from './folk';
import { kanGa, rorlighetSkador } from './halsa';
import { yrselFaktor } from './naring';
import { groundOf, tileOf } from './mark';
import { ACTS } from './handlingar';
import { BAR, FOREST, Ground, HIGH, VAG, isSoil, markFart, myrBroms, speedAt } from './vag';
import { Act, Person, State, W } from './typer';
import { SAKER } from './saker';
import { tingOf } from './agande';
import { leraPaMarken, snoPaMarken } from './vader';
import { snoSmalt } from './brand';
import { roofed } from './byggnad';
import { fartI, fordonI } from './fordon';

// Balanstalen (regel 8): farten för en frisk vuxen och det som gör den långsammare
export const GANG = balans('gang', {
  fart: 1.6, // rutor i sekunden för en frisk vuxen på kort gräs eller en stig
  fartBarn: 1.2, // ... för ett barn (under ALDER.gangBarn): 0,75 av en vuxens
  fartGammal: 1.2, // ... och för den gamla (över ALDER.gangGammal)
  rorGolv: 0.5, // skadade ben och fötter gör gången aldrig långsammare än så här (steg 3.10.10; förr 0,2, som händerna)
  krypFart: 0.3, // den som inte kan gå (HALSA.krypFel) kravlar med den här farten, i byn och i striden (steg 3.7.19), och marken drar inte ner den (steg 6.2.7)
  kravlaMax: 15, // ... men bara så här många rutor utanför byn; längre bort väntar hen på att bäras (steg 6.2.7)
  baraFart: 0.6, // den som bär någon går så här fort
  fartMark: [0, 0.9, 1, 1, 1, 0.9], // marken: vatten, sand, de två jordslagen, sten och torr sjöbotten (steg 3.8.2); som mest till 0,75 (steg 6.2.7)
  fartSkog: 0.75, // ... en ruta med skog
  fartUng: 0.85, // ... med ungskog
  fartHog: 0.9, // ... med högt gräs (kort gräs och stigar går man fortast på: 1)
  fartSaker: 0.9, // över lösa saker och högar på golvet (steg 2.3.6), gånger marken
  leraBroms: 0.05, // på en bar stig i den blötaste leran går man så här mycket långsammare (steg 16.3.23); inte på en färdig väg
  vagFart: 1.25, // på en färdig väg går man så här mycket fortare än på stigen, också på torr mark (steg 16.3.52); snön och leran bromsar inte där
  snoBroms: 0.05, // med snö på hela marken går man så här mycket långsammare ute; under tak inget (snöskorna tar bort det mesta, snoTar i PLAGG)
  smidTerr: 0.3, // i skog och snår (marken långsammare än 1) tar den smidiga igen så här stor del av det man förlorar, gånger (smidigheten − 10) / 10 (steg 3.7.6)
});

// en rad: namnet, symbolen och farten gånger detta (1 = ingen skillnad). kropp = gäller hela vägen; annars marken, för rutan i
// i marken g. text = vad det är just nu, när raden drar ner farten
export interface GangLage { s: State; p: Person; now: number; bar: boolean; g: Ground; i: number; sm: number }
interface GangRad { namn: string; tecken: string; kropp?: true; varde(l: GangLage): number; text?(l: GangLage): string }
const MARKNAMN = ['Vatten', 'Sand', 'Jord', 'Jord', 'Sten', 'Torr sjöbotten'];
// rutan utan saker och smidighet, och med (det steg.ts går med)
const utanSaker = (l: GangLage) => kanGa(l.p) ? markFart(l.g, l.i) || 1 : 1; // den som kravlar: marken drar inte ner farten
const medSaker = (l: GangLage) => utanSaker(l) * (kanGa(l.p) && l.g.lost?.[l.i] ? GANG.fartSaker : 1);
// snön på marken (steg 7.7.3): farten ute gånger detta, 1 när det inte ligger någon snö. Den som kravlar har redan sin fasta fart.
// Snöskorna tar bort det mesta (snoTar på plagget). Räknas en gång per gångsträcka; taket frågas för rutan (snoPaRutan)
// det bästa snöplagget p har på sig: så stor del av snöns broms det tar bort (snoTar i klader.ts, 0 utan), i byn och på resan
export function snoTarAv(s: State, p: Person) {
  let tar = 0;
  for (const t of tingOf(s)) if (t.bar === p.id) tar = Math.max(tar, SAKER[t.k]?.klad?.snoTar ?? 0);
  return tar;
}
export function snoFart(s: State, p: Person) {
  const sno = snoPaMarken(s);
  if (sno <= 0 || !kanGa(p)) return 1;
  return 1 - GANG.snoBroms * sno * (1 - snoTarAv(s, p));
}
// runt en eld och vid en brand har snön smält (steg 10.2.51): bromsen gånger det som är kvar av snön på rutan
// farten av snön och leran på rutan i (steg 16.3.23), som om ingen väg låg där: snöbromsen utom där snön smält runt en eld, gånger
// leran på en bar stig (jord med låg täckning); under tak 1. snoF = snoFart, lera = leraPaMarken (0 för den som kravlar)
function barVader(s: State, i: number, snoF: number, lera: number) {
  if (snoF >= 1 && lera <= 0) return 1;
  const x = i % W + 0.5, y = Math.floor(i / W) + 0.5;
  if (roofed(s, x, y)) return 1;
  const g = groundOf(s), sno = snoF < 1 ? 1 - (1 - snoF) * (1 - snoSmalt(s, x, y)) : 1;
  return lera > 0 && isSoil(g.tiles[i]) && g.cover[i] < BAR ? sno * (1 - GANG.leraBroms * lera) : sno;
}
// rutan arbetet gäller när den som valdes inte går att stå på och man står på en annan (steg 16.3.550, Task.ruta): för arbetet med det
// som står på en ruta (vidRutan i ACTS), men inte med ett djur, som följs (hallerDjur)
export const annanRuta = (act: Act, vald: { x: number; y: number } | undefined, star: { x: number; y: number }) => {
  const d = ACTS[act], i = vald && d.vidRutan && !d.hallerDjur ? tileOf(vald.x, vald.y) : undefined;
  return i !== undefined && i !== tileOf(star.x, star.y) ? i : undefined;
};
// kan p gå dit uppgiften v går (steg 16.3.494): samma väg som gången söker (walk i steg.ts, satt där), så att valet inte säger ja till
// en plats som gången avbryter
export const gangKrok: { nar: (s: State, p: Person, v: { act: Act; ref?: number; site?: { x: number; y: number }; spot?: { x: number; y: number } }, till: { x: number; y: number }) => boolean;
  // tiden (ms) det tar p att gå från fran till till, längs samma väg och med samma fart (steg 16.3.499); Infinity utan väg
  tid: (s: State, p: Person, fran: { x: number; y: number }, till: { x: number; y: number }) => number } = { nar: () => true, tid: () => 0 };
// farten på rutan i av vägen och vädret (steg 16.3.23 och 16.3.52): på en färdig väg GANG.vagFart, där varken snön eller leran
// bromsar; annars snön och leran på den bara marken (barVader)
export const vaderFart = (s: State, i: number, snoF: number, lera: number) => groundOf(s).vag?.[i] ? GANG.vagFart : barVader(s, i, snoF, lera);
// den del av gångtiden på rutan i som en färdig väg sparar (steg 16.3.24 och 16.3.52, vägnyttans minne). f är farten utan väg
// (snön, leran och myren) och vägens fart GANG.vagFart: på en bar ruta 1 − f / GANG.vagFart av tiden man gick där, och på en väg
// GANG.vagFart / f − 1 (tiden man hade gått utan vägen, minus tiden man gick). 0 = ingen nytta
export function vagSparar(s: State, g: Ground, i: number, snoF: number, lera: number) {
  const r = barVader(s, i, snoF, lera) * myrBroms(g, i) / GANG.vagFart;
  return Math.max(0, g.vag?.[i] ? 1 / r - 1 : 1 - r);
}
// leran på marken för p: den som kravlar har redan sin fasta fart
export const leraFor = (s: State, p: Person) => kanGa(p) ? leraPaMarken(s) : 0;
// snön på rutan där (x, y) ligger, 1 på en färdig väg (personrutan och scenarierna)
export const snoPaRutan = (s: State, p: Person, x: number, y: number) => { const i = tileOf(x, y); return groundOf(s).vag?.[i] ? 1 : barVader(s, i, snoFart(s, p), 0); };
const leraPaRutan = (s: State, p: Person, x: number, y: number) => { const i = tileOf(x, y); return groundOf(s).vag?.[i] ? 1 : barVader(s, i, 1, leraFor(s, p)); };
export const GANGFART = {
  alder: { namn: 'Åldern', tecken: '🧒', kropp: true, varde: l => { const a = ageOf(l.p, l.now); return a < ALDER.gangBarn ? GANG.fartBarn / GANG.fart : a > ALDER.gangGammal ? GANG.fartGammal / GANG.fart : 1; }, text: l => ageOf(l.p, l.now) < ALDER.gangBarn ? 'Barn' : 'Gammal' },
  skador: { namn: 'Skadade ben och fötter', tecken: '🦵', kropp: true, varde: l => kanGa(l.p) ? rorlighetSkador(l.p) : 1 },
  yrsel: { namn: 'Yrsel (brist på mineraler)', tecken: '😵', kropp: true, varde: l => kanGa(l.p) ? yrselFaktor(l.p) : 1 },
  kryper: { namn: 'Kravlar: kan inte gå', tecken: '🐌', kropp: true, varde: l => kanGa(l.p) ? 1 : GANG.krypFart },
  bar: { namn: 'Bär någon', tecken: '🧍', kropp: true, varde: l => l.bar ? GANG.baraFart : 1 },
  smyger: { namn: 'Smyger på ett djur', tecken: '👁', kropp: true, varde: l => l.p.task?.smyg?.fart ?? 1 }, // steg 16.3.400 (jakt.ts)
  mark: { namn: 'Marken', tecken: '🌲', varde: utanSaker, text: l => {
    const t = l.g.tiles[l.i];
    if (!isSoil(t)) return MARKNAMN[t] ?? 'Marken';
    if (l.g.myr?.[l.i]) return l.g.myrVatten ? 'Myr under vatten' : 'Myr'; // steg 12.1.1
    return l.g.trees[l.i] >= FOREST ? 'Skog' : l.g.trees[l.i] >= VAG.ungskog ? 'Ungskog' : busksort(l.g, l.i)?.namn ?? (l.g.cover[l.i] >= HIGH ? 'Högt gräs' : 'Marken');
  } },
  sno: { namn: 'Snö på marken', tecken: '❄', varde: l => snoPaRutan(l.s, l.p, l.p.x, l.p.y) },
  lera: { namn: 'Lera på stigen', tecken: '🟫', varde: l => leraPaRutan(l.s, l.p, l.p.x, l.p.y) }, // steg 16.3.23
  vag: { namn: 'Färdig väg', tecken: '🛤', varde: l => l.g.vag?.[l.i] ? GANG.vagFart : 1 }, // fortare på vägen (steg 16.3.52; steg.ts räknar den i gången genom vaderFart)
  fordon: { namn: 'Kälken eller släden på barmark', tecken: '📦', varde: l => { const fo = fordonI(l.s, l.p.task); return fo ? fartI(l.s, fo, l.p.x, l.p.y) : 1; } }, // steg 10.10.2–10.10.3 (fordon.ts; steg.ts räknar den i gången)
  saker: { namn: 'Saker på golvet', tecken: '📦', varde: l => kanGa(l.p) && l.g.lost?.[l.i] ? GANG.fartSaker : 1 },
  smidig: { namn: 'Smidigheten i skog och snår', tecken: '🤸', varde: l => { const sp0 = medSaker(l); return markFaktor(sp0, l.sm) / sp0; },
    text: l => l.sm > 0 ? 'Smidig: tar igen en del i skog och snår' : 'Klumpig: ännu långsammare i skog och snår' },
} satisfies Record<string, GangRad>;
export type GangOrsak = keyof typeof GANGFART;
const RADER = Object.values(GANGFART) as GangRad[], KROPP_RADER = RADER.filter(r => r.kropp);

// den smidigas del av det marken tar, för hela vägen; den klumpiga förlorar högst lika mycket som den smidigaste tar igen.
// Den som kravlar: 0 (marken räknas inte)
export const smidig = (p: Person, now: number) => kanGa(p) ? GANG.smidTerr * Math.max(-1, Math.min(1, franMitt(p, 'smidighet', now))) : 0;
// farten på rutan i marken g för den som går (1 för den som kravlar), med det den smidiga tar igen (steg.ts)
export const rutFart = (p: Person, g: Ground, i: number, sm: number) => kanGa(p) ? markFaktor(speedAt(g, i) || 1, sm) : 1;
// farten på rutan (speedAt i vag.ts, 1 i vatten), med det den smidiga tar igen
export const markFaktor = (sp0: number, sm: number) => sp0 < 1 ? Math.min(1, sp0 + (1 - sp0) * sm) : sp0;
// bär hen någon: en levande (bar), eller en död till graven (steg 8.5.1: grava på väg dit)
export const barKropp = (t: { bar?: number; act: string; phase: string } | undefined) => !!t && (t.bar !== undefined || t.act === 'grava' && t.phase === 'go');
// rutor i sekunden för kroppen: GANG.fart gånger kroppens rader (marken räknas för varje ruta i steg.ts)
export function kroppFart(p: Person, now: number, bar = false) {
  const l = { p, now, bar } as GangLage;
  let f = GANG.fart;
  for (const r of KROPP_RADER) f *= r.varde(l);
  return f;
}
// ... och som del av en frisk vuxens fart (1 = som en frisk vuxen som inte bär någon)
export const kroppFaktor = (p: Person, now: number, bar = false) => kroppFart(p, now, bar) / GANG.fart;
// personrutan: farten nu som del av en frisk vuxens på en stig, och raderna som ändrar den (v = farten gånger detta, minus 1)
export function gangDelar(s: State, p: Person) {
  const g = groundOf(s), i = tileOf(p.x, p.y);
  const l: GangLage = { s, p, now: s.now, bar: barKropp(p.task), g, i: Math.max(0, Math.min(g.tiles.length - 1, i)), sm: smidig(p, s.now) };
  const delar: { k: GangOrsak; namn: string; tecken: string; v: number }[] = [];
  let f = 1;
  for (const k of Object.keys(GANGFART) as GangOrsak[]) {
    const r: GangRad = GANGFART[k], v = r.varde(l);
    f *= v;
    if (Math.abs(v - 1) > 1e-9) delar.push({ k, namn: r.text?.(l) ?? r.namn, tecken: r.tecken, v: v - 1 });
  }
  return { fart: f, rutor: GANG.fart * f, delar };
}

// vakten i testerna (steg 9.2.101): den som ritas gående (kan gå, inte kravlar) ska inte röra sig under VAKT_DEL av en frisk
// vuxens fart om inte minst två saker saktar ner hen samtidigt, eller en sak ensam halverar farten (raderna i GANGFART som drar ner farten, och mörkret).
// steg.ts frågar lyss för varje bit av vägen när testerna satt den; i spelet är den tom
export const VAKT_DEL = 0.5;
export const gangVakt: { lyss?: (s: State, p: Person, rutor: number, mork: boolean) => void } = {};
export function gangLangsam(s: State, p: Person, rutor: number, mork: boolean): string | undefined {
  if (!kanGa(p) || rutor >= GANG.fart * VAKT_DEL) return undefined;
  const d = gangDelar(s, p).delar.filter(x => x.v < -1e-9), n = d.length + (mork ? 1 : 0);
  if (n >= 2 || d.some(x => 1 + x.v <= VAKT_DEL + 1e-9)) return undefined; // två saker, eller en som ensam halverar farten (ett skadat ben)
  return `${p.name} (${p.task?.act ?? 'inget'}) går ${rutor.toFixed(2)} rutor i sekunden: ${[...d.map(x => `${x.namn} ${Math.round((1 + x.v) * 100)} %`), ...(mork ? ['mörker'] : [])].join(', ') || 'inget saktar ner'}`;
}

// lek och sport (steg 9.2.91): man rör sig på platsen i sin vanliga gångfart (rutor i sekunden, kroppFart) till en ny punkt
// högst r rutor bort och står sedan still där tills nästa förflyttning, hellre än att glida runt mycket långsamt. Bara i bilden:
// punkterna kommer ur personens id och tiden t (millisekunder), så att bilden blir densamma varje gång
const lekHash = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export function lekGang(id: number, r: number, still: number, fart: number, t: number) {
  const L = still + 2 * r / Math.max(0.05, fart), k = t / 1000 + lekHash(id, 0.5) * L, i = Math.floor(k / L), u = k - i * L;
  const pkt = (j: number) => { const a = lekHash(id, j) * Math.PI * 2, d = r * Math.sqrt(lekHash(j, id + 0.3)); return { x: Math.cos(a) * d, y: Math.sin(a) * d }; };
  const a = pkt(i - 1), b = pkt(i), dist = Math.hypot(b.x - a.x, b.y - a.y), gang = dist / Math.max(0.05, fart);
  if (u >= gang) return { dx: b.x, dy: b.y, gar: false };
  const f = u / gang;
  return { dx: a.x + (b.x - a.x) * f, dy: a.y + (b.y - a.y) * f, gar: true };
}
