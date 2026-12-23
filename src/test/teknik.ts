// npm run teknik -- [--dygn n] [by …]: när byarna kommer på varje teknik under 90 dygn (90 år i spelet), räknat från när den blev
// öppen (någon som är gammal nog kan kraven och materialet finns i byn), och arbetstimmarna byn lade på den under tiden
// (stat tekTim_, teknik.ts), och det byn gjort mot ett antal-sätt (tekAntal_, steg 16.2.10). En by utan timmar och utan antal räknas som ointresserad, inte som långsam (steg 2.12.9).
// Byarna körs samtidigt, en per processorkärna
// Teknikerna som ingen arbetar mot (steg 16.3.170): en teknik med sättet tid som varit öppen med materialet i byn minst målet för
// nivån men där byn har färre arbetstimmar i sättets arbete än radens tid, i fler än hälften av byarna (utanTimmar; scenariot tekniktimmar)
import './utc';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
import { createState, step, living, TEKNIK, TEK, TEKTAL, knows, canThink, hasMaterial, oppen as tekOppen, tidSatt, ageOf, ALDER, DAY, tingOf, amountOf, stationerOf, isKlar, skaRojas, cloneState, materialOf, harSak, isTool, addTool, setAmount, count, kalender, iIstiden, dagNr, HOST, FOOD } from '../sim';
import type { Act, State, Tek } from '../sim';
import { BEAT, START, STEG_DYGN, STEG_TIM } from './kor';
import { korJson, pool } from './pool';

interface Rad { oppen?: number; pa?: number; tim: number; antal?: number; mat?: number } // mat: timmarna tekniken var öppen med materialet i byn innan någon kom på den (steg 16.3.170) // antal: det byn gjort av ett antal-sätts statistik medan tekniken var öppen (steg 16.2.10)
const DYGN_ALLA = 90;
const dygn = (s: { now: number; founded: number }) => Math.round((s.now - s.founded) / DAY * 10) / 10;

// det som görs av ben (steg 12.1.151): hur många sylar, nålar och benspadar byn gjort (statistiken), och flest snaror samtidigt
const BENSAKER = { bensyl: 'bensylGjorda', nal: 'nalarGjorda', benspade: 'benspadarGjorda' }, SNARA = 'snara';
export function enBy(seed: number, DYGN = DYGN_ALLA) {
  const s = createState(seed, START), r: Record<string, Rad> = Object.fromEntries(TEKNIK.map(t => [t.id, { tim: 0 }]));
  let snaror = 0, bank: number | undefined; // bank: dygnet då byn först hade en färdig slaktbänk (steg 12.1.174)
  for (let i = 0; i < DYGN * STEG_DYGN; i++) {
    step(s, BEAT);
    if (i % STEG_TIM) continue;
    const vuxna = living(s).filter(p => ageOf(p, s.now) >= ALDER.uppfinner);
    snaror = Math.max(snaror, tingOf(s).filter(t => t.k === SNARA).length + amountOf(s, SNARA));
    if (bank === undefined && stationerOf(s).some(t => t.k === 'slaktbank' && isKlar(t))) bank = dygn(s);
    for (const t of TEKNIK) {
      const x = r[t.id];
      if (x.pa === undefined && living(s).some(p => knows(p, t.id))) x.pa = dygn(s);
      if (x.oppen === undefined && (x.pa !== undefined || (hasMaterial(s, t) && vuxna.some(p => canThink(p, t))))) x.oppen = x.pa ?? dygn(s);
      if (x.pa === undefined && tidSatt(t) && tekOppen(s, t) && hasMaterial(s, t) && vuxna.some(p => canThink(p, t))) x.mat = (x.mat ?? 0) + 1;
    }
  }
  for (const t of TEKNIK) { r[t.id].tim = Math.round(((s.stat?.['tekTim_' + t.id] as number) ?? 0) * 10) / 10; const a = s.stat?.['tekAntal_' + t.id]; if (a) r[t.id].antal = Math.round(a * 10) / 10; }
  const ben: Record<string, number> = { ...Object.fromEntries(Object.entries(BENSAKER).map(([k, st]) => [k, Math.round((s.stat?.[st] as number) ?? 0)])), [SNARA]: snaror };
  // röjningen (steg 12.1.174): stubbarna som grävts bort och träden som står kvar där byn vill ha fritt i slutet
  const roj = { stubbar: Math.round((s.stat?.stubbarGravda as number) ?? 0), tradKvar: skaRojas(s).length };
  return { seed, folk: living(s).length, r, ben, bank, roj };
}

export type By = ReturnType<typeof enBy>;
// byarna med fröna, var och en i en egen process, samtidigt
export const byarAv = (seeds: number[], DYGN = DYGN_ALLA) => pool(seeds.map(n => () => korJson<By>('teknik.ts', ['--en', String(n), String(DYGN)], `by ${n}`)));
// teknikerna som ingen arbetar mot (steg 16.3.170): en teknik med sättet tid räknas i en by som varit öppen länge nog när den var
// öppen med materialet i byn minst målet för nivån (TEKTAL.nivaDygn, i timmar), och den har nästan inga timmar där när byns
// arbetstimmar i sättets arbete är färre än radens tid. Den kommer med när den har nästan inga timmar i fler än hälften av
// testbyarna
export function utanTimmar(byar: By[]): { id: string; byar: string[] }[] {
  const ut: { id: string; byar: string[] }[] = [];
  for (const t of TEKNIK) {
    if (!tidSatt(t)) continue;
    const mal = TEKTAL.nivaDygn[Math.min(TEKTAL.nivaDygn.length, t.niva) - 1] * 24;
    const lange = byar.filter(b => (b.r[t.id]?.mat ?? 0) >= mal), fa = lange.filter(b => b.r[t.id].tim < t.tid);
    if (fa.length * 2 > byar.length) ut.push({ id: t.id, byar: lange.map(b => `by ${b.seed}: ${b.r[t.id].tim} tim på ${b.r[t.id].mat} öppna`) });
  }
  return ut;
}

// Varje teknik för sig (steg 16.3.190): scenariot tekniktimmar ställer själv upp läget det prövar, en testby där tekniken är
// öppen med materialet från början, i stället för att vänta på att det händer i en by. Byn (det första fröet i PROV_FRON) börjar på våren,
// med mat (PROV_MAT) och tänd eld; alla som är gamla nog att komma på något kan teknikens krav och allt de i sin tur kräver,
// sakerna i haft har byn haft, och materialet (materialOf, ett av varje grupp) finns i byn och fylls på i varje slag när det
// tagit slut, så att tekniken är öppen hela tiden: fylldes det bara på en gång i timmen tog det som byggs virket direkt, och
// resten av timmens arbete räknades inte. Byn går målet för nivån (TEKTAL.nivaDygn, i dygn) och slutar när någon kommit
// på tekniken eller arbetet gett radens tid i timmar (tekTim_). En teknik vars arbete bara kan göras under istiden
// (ISTIDSARBETE) börjar på hösten, och dygnen fram till istiden läggs till målet (jämför steg 16.3.170)
const PROV_MAT = { torkat: 60, bar: 40 };
// handlingarna som bara kan göras under istiden: att smälta snö när sjön är frusen (torst.ts)
export const ISTIDSARBETE: readonly Act[] = ['smalta'];
const kravAlla = (t: Tek, ut = new Set<string>()): Set<string> => { for (const k of t.krav) if (!ut.has(k)) { ut.add(k); kravAlla(TEK[k], ut); } return ut; };
export const istidsTeknik = (t: Tek) => (tidSatt(t)?.omr ?? t.omr).every(a => ISTIDSARBETE.includes(a));
// dygnets nummer för den första måndagen efter dagen n (dag 0, 1 januari 1970, var en torsdag), som kalendern i tid.ts
const nastaMandag = (n: number) => n + 1 + (7 - (n + 4) % 7) % 7;
export interface Prov { id: string; fro: number; tid: number; tim: number; pa?: number; mat: number; timmar: number; host: boolean; borjan: number }
// den nya byn grundas en gång per process och frö (förhistorien tar en stund) och varje teknik prövas i en kopia
const provBas = new Map<number, State>();
// Det som i sig är slump prövas i flera byar: dör alla som kunde komma på tekniken (en björn, en sjukdom), prövas den i nästa by
// i PROV_FRON, så att tekniken prövas i en by där den varit öppen hela tiden
export const PROV_FRON = [6, 7, 8];
export function provTeknik(id: string): Prov {
  let r: Prov | undefined;
  for (const fro of PROV_FRON) { r = provIBy(id, fro); if (r.mat >= r.timmar) break; }
  return r!;
}
function provIBy(id: string, fro: number): Prov {
  if (!provBas.has(fro)) provBas.set(fro, createState(fro, START));
  const t = TEK[id], s: State = cloneState(provBas.get(fro)!), host = istidsTeknik(t);
  if (host) s.kal = { t0: s.now, a0: HOST, b0: nastaMandag(dagNr(s.now)) }; // hösten, och istiden från nästa måndag
  const borjan = kalender(s).ai;
  for (const k of FOOD) setAmount(s, k, PROV_MAT[k as keyof typeof PROV_MAT] ?? 0);
  Object.assign(s.fire, { lit: true, fuel: 4, ring: true });
  const krav = kravAlla(t);
  for (const p of living(s)) if (ageOf(p, s.now) >= ALDER.uppfinner) for (const k of krav) (p.tek ??= {})[k] = 1;
  for (const k of t.haft ?? []) count(s, k + 'Haft');
  const fyll = () => {
    for (const g of materialOf(t)) if (!g.some(k => harSak(s, k))) {
      const k = g[0], p = living(s).find(q => ageOf(q, s.now) >= ALDER.vuxen) ?? living(s)[0];
      if (isTool(k)) addTool(s, k, p); else setAmount(s, k, Math.max(amountOf(s, k), TEKTAL.materialMin));
    }
  };
  fyll();
  const mal = TEKTAL.nivaDygn[Math.min(TEKTAL.nivaDygn.length, t.niva) - 1] * 24, fore = s.now;
  let timmar = mal, h = 0, mat = 0, pa: number | undefined;
  const tim = () => (s.stat?.['tekTim_' + t.id] as number) ?? 0;
  for (; h < timmar && pa === undefined && tim() < t.tid; h++) {
    if (host && !iIstiden(kalender(s).ai)) timmar = h + 1 + mal; // målet räknas från när istiden börjar
    let oppen = true; // tekniken är öppen med materialet i varje slag under timmen
    for (let i = 0; i < STEG_TIM && oppen; i++) {
      fyll();
      oppen = tekOppen(s, t) && hasMaterial(s, t) && living(s).some(p => ageOf(p, s.now) >= ALDER.uppfinner && (canThink(p, t) || knows(p, t.id)));
      step(s, BEAT);
    }
    if (oppen) mat++; else { h++; break; } // alla som kunde komma på den är döda: nästa by (provTeknik)
    if (living(s).some(p => knows(p, t.id))) pa = Math.round((s.now - fore) / 36e5 * 10) / 10;
  }
  return { id, fro, tid: t.tid, tim: Math.round(tim() * 10) / 10, pa, mat, timmar: h, host, borjan };
}
// teknikerna delas på lika många processer som datorn har kärnor, och varje process prövar sina en i taget. Testbyn är en ny by
// som i spelet (kartan, kläderna och förhistorien), inte scenariernas by på 120 × 120 utan kläder (scenarier/storlek.ts): BALANS
// som scenarierna satt följer inte med. Utan kläder var alla vuxna i testbyn döda efter ett dygn, och då prövades inget
export const provAv = async (ids: string[]) => {
  const n = Math.max(1, Math.min(cpus().length, ids.length)), delar = Array.from({ length: n }, (_, i) => ids.filter((_, j) => j % n === i));
  return (await pool(delar.map(d => () => korJson<Prov[]>('teknik.ts', ['--prova', d.join(',')], `teknik ${d.join(', ')}`, { BALANS: '' })))).flat();
};

// medianen, med medelvärdet av de två mittersta (median i nyckeltal.ts tar det övre) och NaN för en tom lista (skrivs –)
const med = (xs: number[]) => { if (!xs.length) return NaN; const a = [...xs].sort((x, y) => x - y); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
const f = (n: number) => Number.isNaN(n) ? '–' : String(Math.round(n * 10) / 10);

// namnkolumnens bredd: det längsta namnet och två mellanslag
const NAMN = Math.max(...TEKNIK.map(t => t.namn.length)) + 2;
async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--prova') { console.log(JSON.stringify(args[1].split(',').map(provTeknik))); return; }
  if (args[0] === '--en') { console.log(JSON.stringify(enBy(Number(args[1]), args[2] ? Number(args[2]) : undefined))); return; }
  const d = args.indexOf('--dygn'), DYGN = d >= 0 ? Number(args.splice(d, 2)[1]) : DYGN_ALLA;
  const seeds = args.length ? args.map(Number) : [1, 2, 3, 4, 5, 6];
  const byar = await byarAv(seeds, DYGN);
  console.log(`${byar.length} byar i ${DYGN} dygn (${DYGN} år i spelet). Dygn = år i spelet; timmar = byns arbetstimmar i arbetet som låser upp, medan tekniken var öppen.`);
  console.log('✗ = medianen är längre än målet för nivån (TEKTAL.nivaDygn: ' + TEKTAL.nivaDygn.join(', ') + ' dygn för nivå 1, 2 …)');
  console.log('  ' + 'teknik'.padEnd(NAMN) + 'nivå  påkommen  öppen→påkommen dygn (median, längst)  timmar (median)  ointresserade  aldrig öppen');
  for (const t of TEKNIK) {
    const xs = byar.map(b => b.r[t.id]);
    const pa = xs.filter(x => x.pa !== undefined), vantar = xs.filter(x => x.oppen !== undefined && x.pa === undefined);
    const tid = pa.map(x => x.pa! - x.oppen!);
    const ointr = vantar.filter(x => x.tim === 0 && !x.antal).length, langsam = vantar.length - ointr;
    const mal = TEKTAL.nivaDygn[Math.min(TEKTAL.nivaDygn.length, TEK[t.id].niva) - 1];
    console.log(`${med(tid) > mal ? '✗' : ' '} ${t.namn.padEnd(NAMN)}${String(TEK[t.id].niva).padEnd(6)}${`${pa.length}/${xs.length}`.padEnd(10)}${`${f(med(tid))}, ${f(tid.length ? Math.max(...tid) : NaN)}${langsam ? ` (+${langsam} öppna utan att komma på den)` : ''}`.padEnd(38)}${`${f(med(pa.map(x => x.tim)))}${xs.some(x => x.antal) ? ` (antal ${f(med(xs.filter(x => x.antal).map(x => x.antal!)))})` : ''}`.padEnd(17)}${String(ointr).padEnd(15)}${xs.filter(x => x.oppen === undefined).length}`);
  }
  // teknikerna som ingen arbetar mot (steg 16.3.170)
  const utan = utanTimmar(byar);
  console.log(`Öppna med materialet minst målet för nivån men färre timmar i arbetet än radens tid, i de flesta byarna: ${utan.length ? '' : 'inga'}`);
  for (const u of utan) console.log(`✗ ${TEK[u.id].namn} (tid i ${(tidSatt(TEK[u.id])!.omr ?? TEK[u.id].omr).join(', ')}, ${TEK[u.id].tid} tim): ${u.byar.join('; ')}`);
  // den längsta tiden utan något nytt (öppna tekniker fanns men ingen kom på något)
  for (const b of byar) {
    const pa = Object.values(b.r).map(x => x.pa).filter((x): x is number => x !== undefined).sort((x, y) => x - y);
    let langst = 0, fran = 0; [0, ...pa].forEach((d, i, a) => { if (i && d - a[i - 1] > langst) { langst = d - a[i - 1]; fran = a[i - 1]; } });
    console.log(`by ${b.seed}: ${b.folk} invånare, ${pa.length} tekniker, längst utan något nytt ${f(langst)} dygn (från dygn ${f(fran)})`);
  }
  // det som görs av ben (steg 12.1.151): dygnen till benspaden, och sylarna, nålarna och benspadarna som gjorts och flest snaror samtidigt
  console.log('Benet: by, dygn till benspaden, gjorda sylar, nålar och benspadar, flest snaror samtidigt');
  for (const b of byar) console.log(`  by ${b.seed}: benspaden ${b.r.benspade?.pa === undefined ? 'aldrig' : `dygn ${f(b.r.benspade.pa)}`}, ${Object.entries(b.ben).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const sum = (k: string) => byar.reduce((n, b) => n + (b.ben[k] ?? 0), 0);
  console.log(`  alla: ${Object.keys(byar[0]?.ben ?? {}).map(k => `${k} ${sum(k)}`).join(', ')}`);
  // slaktbänken och röjningen (steg 12.1.174)
  console.log('Slaktbänken och röjningen: dygnet då bänken först stod färdig, stubbar som grävts bort och träd kvar där byn vill ha fritt');
  for (const b of byar) console.log(`  by ${b.seed}: slaktbänken ${b.bank === undefined ? 'aldrig' : `dygn ${f(b.bank)}`}, stubbar ${b.roj.stubbar}, träd kvar ${b.roj.tradKvar}`);
  console.log(`  ${byar.filter(b => b.bank !== undefined).length} av ${byar.length} byar byggde slaktbänken`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(); // scenariot tekniktimmar läser bara utanTimmar
