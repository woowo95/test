// npm run varldgranska -- [världar] [dygn] [mapp] (steg 15.7.2, Världsgranskningen efter varje fas): underlaget som
// världsgranskningens läsare går igenom (.claude/workflows/varldgranska.js). Hela spelet körs utan grafik, huvudbyn och världen,
// en process per värld, med förhistorien som i spelet (FORHIST.ar) och huvudbyns slag, så att handlarna, sällskapen, resmålen och
// anfallen mot huvudbyn också mäts. Underlaget skriver fem delar i mappen, med LASMIG.md överst:
//   (1) tidslinjen: varje dygn för varje by i världen folket, maten i dygn, rikedomen per person, teknikerna, tron, ledaren och
//       relationerna, och för världen byarna som lever, gått under och grundats, lägren, utposterna, lederna, de byggda platserna,
//       gruvorna och silvret kvar, färderna ute per sort, anfallen och handeln (varld-<frö>/tidslinje.tsv och byar.tsv)
//   (2) rörelsen: när något senast hände i varje by och i världen, den längsta tiden utan något, om talen planat ut de sista 30
//       dygnen, och olikheten mellan byarna efter 30, 60 och 90 dygn (rorelse.md)
//   (3) täckningen: varje rad i PERIODRADER, KOHANDELSER, LANDMARKEN, RESMAL och BYHANDLINGAR, hur många gånger den hänt i varje
//       värld (världens statistik, vl.stat, räknad när det händer) och var det syntes: tecknen på världskartan, byns ruta,
//       krönikan och notiserna (tackning.md)
//   (4) bilderna: världskartan efter 1, 10, 30, 60 och 90 dygn, kring huvudbyn och hela, på datorn i ljust och mörkt läge och i
//       mobilen, byns ruta för tre byar, färdens och sällskapets ruta och Omvärldens delar, med formvakterna från npm run
//       utseende, och översiktsbilder med flera små bilder på varje (varldbilder.ts; UTAN_BILDER=1 hoppar över dem)
//   (5) färderna: tre färder i varje värld följs från start till mål (farder.md)
// Handeln och anfallen mäts dessutom i egna världar (npm run radhandel och radanfall, handel.txt och anfall.txt). Underlaget
// prövar själv världens gränser (VARLDGRANS och VARLDKOSTNAD i varldgrans.ts) och skriver dem som grönt eller rött överst i
// LASMIG.md, med det som sticker ut, så att agenterna inte behöver räkna. Utan tal: 6 världar i 90 dygn (90 år i spelet)
import './utc';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  BYHANDLINGAR, BYSORTER, DAY, HOUR, KOHANDELSER, LANDMARK_IDS, LANDMARKEN, NOTISER, O_KANT, PERIODRADER, RESMAL, VARLDSHANDELSER,
  bynsKarta, createState, relation, fardLage, fardSort, ledKlass, lever, matDygn, radNr, sallskapLage, sallskapNu, serializeParts, silverKvar, step, syns, varldMark,
  type RadFard, type VarldRad,
} from '../sim';
import { BEAT, START } from './kor';
import { kandaRutor } from '../ui/varldbild';
import { LAG_PRIO, korSkript } from './pool';
import { VARLDGRANS, VARLDKOSTNAD } from './varldgrans';

export const BILDDYGN = [1, 10, 30, 60, 90]; // dygnen då världen sparas för bilderna
const FROER = [2101, 2213, 2347, 2459, 2593, 2711, 2843, 2971]; // världarna (byns frö); fler än så får frön efter dem
const PLAN = 30; // de sista så här många dygnen prövas talen för om de planat ut

// färdens sort: det den gör (byarnas färder, RadFard), och huvudbyns sällskap efter resmålet
export { fardSort }; // spelets egen (byhandling.ts, steg 16.1.59)
// byarnas handling och färden eller krönikans slag den syns som
const HANDLING_SYNS: Record<string, { fard?: string[]; kronika?: string[] }> = {
  gava: { fard: ['gava'], kronika: ['gava'] }, besked: { fard: ['besked'], kronika: ['ovanligt'] }, plundra: { fard: ['anfall'], kronika: ['rad'] }, hamnas: { fard: ['anfall'], kronika: ['rad'] }, heligt: { fard: ['anfall'], kronika: ['rad'] },
  krig: { fard: ['anfall'], kronika: ['krig'] }, fred: { kronika: ['fred'] }, handel: { fard: ['handel', 'handlare'], kronika: ['handelsfard'] },
  uppdrag: { fard: ['uppdrag'] }, gruva: { fard: ['gruva'] },
};

interface ByDag { d: number; nr: number; namn: string; sort: string; folk: number; matDygn: number; rikPer: number; tek: number; tro: string; ledare: string; relHuvud: number | ''; relMedel: number | '' }
interface VarldDag { d: number; byar: number; under: number; grundade: number; lager: number; utposter: number; handelslager: number; leder: number; byggda: number; gruvor: number; silver: number; farder: Record<string, number>; sallskap: number; anfall: number; handel: number; folk: number; storstaAndel: number }
export interface VarldUt { seed: number; dygn: number; granser: { id: string; ok: boolean; text: string }[]; sticker: string[]; stat: Record<string, number>; syns: Record<string, number>; kostnad: { andel: number; sista: number }; olikhet: Record<string, Record<string, number>> }

const i = process.argv.indexOf('--varld');
if (i >= 0) kor(Number(process.argv[i + 1]), Number(process.argv[i + 2]), process.argv[i + 3]);
else await huvud();

// en värld i en egen process
function kor(seed: number, dygn: number, mapp: string) {
  const ut = join(mapp, `varld-${seed}`);
  mkdirSync(ut, { recursive: true });
  // världens datortid: varje rad i PERIODRADER och varje sort i kön mäts för sig (som npm run varldkostnad); det ändrar inget
  let varldMs = 0;
  const tid = <A extends unknown[]>(fn: (...a: A) => void) => (...a: A) => { const t0 = performance.now(); try { fn(...a); } finally { varldMs += performance.now() - t0; } };
  for (const r of PERIODRADER) r.fn = tid(r.fn);
  for (const k of Object.keys(KOHANDELSER)) KOHANDELSER[k] = tid(KOHANDELSER[k]!);
  const s = createState(seed, START), vl = s.varld!, v = varldMark(s)!;
  varldMs = 0;
  const fran = new Set((vl.rader ?? []).filter(r => r.sort === 'by' && (lever(vl, r) || r.nr === vl.huvud)).map(r => r.nr)); // byarna från början
  const byDagar: ByDag[] = [], varldDagar: VarldDag[] = [];
  const syn: Record<string, number> = {}; // det som syntes: på kartan, känt i byns ruta, sällskap och färder på kartan
  const se = (k: string, n = 1) => { syn[k] = (syn[k] ?? 0) + n; };
  // rörelsen: när något senast hände i varje by och i världen, och vad
  const sistBy = new Map<number, { t: number; vad: string }>(), handelser: { d: number; nr?: number; vad: string }[] = [];
  const forra = new Map<number, { tek: Set<string>; haft: Set<string>; ledare: string; tro: string; folkRef: number }>(); // tek: det byn kan; haft: det byn någon gång kunnat (steg 16.1.109)
  let forraRader = new Set((vl.rader ?? []).map(r => r.nr)), forraUnder = 0, forraLeder = 0, forraFlytt = 0;
  // färderna som följs: de tre första som börjar, helst av olika sort
  const foljda = new Map<string, { sort: string; start: number; rader: string[]; slut?: number }>();
  const bilddygn = BILDDYGN.filter(d => d <= dygn).concat(BILDDYGN.includes(dygn) ? [] : [dygn]);
  let stepMs = 0, sistaStepMs = 0, sistaVarldMs = 0;
  const radNamn = (nr: number) => radNr(vl, nr)?.namn ?? `#${nr}`;
  const bysorter = (r: VarldRad) => r.sort === 'by' && (lever(vl, r) || r.nr === vl.huvud);
  const tekVid = new Map<number, Map<number, Set<string>>>(); // teknikerna per by de dygn olikheten mäts
  const dag = (d: number) => {
    const rader = (vl.rader ?? []).filter(bysorter);
    if ([30, 60, 90, dygn].includes(d)) tekVid.set(d, new Map(rader.map(r => [r.nr, new Set(r.tek)])));
    for (const r of rader) {
      const andra = rader.filter(x => x.nr !== r.nr).map(x => relation(vl, r.nr, x.nr)).filter((x): x is number => x !== undefined);
      const led = r.ledare !== undefined ? r.fasta[r.ledare]?.namn ?? '' : '';
      byDagar.push({ d, nr: r.nr, namn: r.namn, sort: r.nr === vl.huvud ? 'huvudbyn' : r.sort, folk: r.tal.folk, matDygn: Math.round(matDygn(r) * 10) / 10, rikPer: Math.round(r.tal.rikedom / Math.max(1, r.tal.folk)), tek: r.tek.length, tro: r.tro ? `${r.tro.namn} ${r.tro.andel} %` : '', ledare: led, relHuvud: r.nr === vl.huvud ? '' : relation(vl, r.nr, vl.huvud!) ?? ''  /* byns syn på huvudbyn, där spelet har den (steg 16.1.120) */, relMedel: andra.length ? Math.round(andra.reduce((a, b) => a + b, 0) / andra.length) : '' });
      const f = forra.get(r.nr), tro = r.tro?.namn ?? '';
      const hant = (vad: string) => { sistBy.set(r.nr, { t: d, vad }); handelser.push({ d, nr: r.nr, vad: `${r.namn}: ${vad}` }); };
      if (f) {
        // en ny teknik är en som byn aldrig haft; en som tappats och kommer tillbaka räknas för sig (steg 16.1.109)
        const nya = r.tek.filter(id => !f.haft.has(id)), ater = r.tek.filter(id => f.haft.has(id) && !f.tek.has(id));
        if (nya.length) hant(nya.length > 1 ? `${nya.length} nya tekniker` : 'en ny teknik');
        else if (ater.length) handelser.push({ d, nr: r.nr, vad: `${r.namn}: ${ater.length > 1 ? `${ater.length} tekniker tillbaka` : 'en teknik tillbaka'}` }); // inget nytt (gränsen b)
        for (const id of r.tek) f.haft.add(id);
        if (led !== f.ledare) hant(led ? `ny ledare (${led})` : 'utan ledare');
        if (tro !== f.tro) hant(tro ? `ny tro (${tro})` : 'ingen tro');
        if (Math.abs(r.tal.folk - f.folkRef) >= Math.max(1, f.folkRef / 10)) { hant(`folket ${f.folkRef} → ${r.tal.folk}`); f.folkRef = r.tal.folk; }
        f.tek = new Set(r.tek); f.ledare = led; f.tro = tro;
      } else forra.set(r.nr, { tek: new Set(r.tek), haft: new Set(r.tek), ledare: led, tro, folkRef: r.tal.folk });
    }
    // världen
    const alla = vl.rader ?? [], nya = alla.filter(r => !forraRader.has(r.nr));
    for (const r of nya) handelser.push({ d, nr: r.nr, vad: `ny ${BYSORTER[r.sort].namn.toLowerCase()}: ${r.namn}` });
    forraRader = new Set(alla.map(r => r.nr));
    const under = vl.stat?.['kronika:gattUnder'] ?? 0, flytt = vl.stat?.['ko:flytt'] ?? 0, leder = Object.keys(vl.leder ?? {}).filter(k => ledKlass(vl, Number(k)) !== 'obanad').length;
    if (under > forraUnder) handelser.push({ d, vad: `${under - forraUnder} by gick under` });
    if (flytt > forraFlytt) handelser.push({ d, vad: `${flytt - forraFlytt} flyttar kom fram` });
    if (leder > forraLeder) handelser.push({ d, vad: `${leder - forraLeder} rutor ny led` });
    forraUnder = under; forraFlytt = flytt; forraLeder = leder;
    const sort = (k: string) => alla.filter(r => r.sort === k && r.tal.folk > 0).length;
    const farder: Record<string, number> = {};
    for (const f of vl.farder ?? []) farder[fardSort(f)] = (farder[fardSort(f)] ?? 0) + 1;
    const folk = rader.reduce((a, r) => a + r.tal.folk, 0), storsta = Math.max(0, ...rader.map(r => r.tal.folk));
    const gruvor = (vl.platser ?? []).filter(p => p.k === 'silvergruva');
    varldDagar.push({ d, byar: rader.length, under, grundade: alla.filter(r => r.sort === 'by' && r.grundad > START).length, lager: sort('rovarlager'), utposter: sort('utpost'), handelslager: sort('handelslager'),
      leder, byggda: (vl.platser ?? []).filter(p => p.k === 'bro' || p.k === 'spang' || p.k === 'passage').length, gruvor: gruvor.length, silver: gruvor.reduce((a, p) => a + silverKvar(p), 0), // en orörd gruva med allt silver (steg 16.1.110)
      farder, sallskap: sallskapNu(vl).length, anfall: s.stat?.radanfall_fram ?? 0, handel: s.stat?.radhandel_fram ?? 0, folk, storstaAndel: folk ? storsta / folk : 0 });
    // det som syns i dag: platsernas tecken på kartan och det byn känner (byns ruta)
    const kn = bynsKarta(s);
    for (const p of vl.platser ?? []) { if (syns(kn, p)) se(`karta:${p.k}`); if ((kn?.niva(p.nr) ?? -1) >= O_KANT) se(`kand:${p.k}`); }
  };
  // varje timme: färderna och sällskapen på kartan, och de som följs
  const timme = () => {
    const kn = bynsKarta(s), kand = kn ? kandaRutor(vl, v, kn) : () => true;
    for (const f of vl.farder ?? []) {
      const l = fardLage(vl, f, s.now, v.w), sort = fardSort(f), k = `fard:${f.id}`;
      if (l && kand(Math.round(l.x), Math.round(l.y))) se(`fardkarta:${sort}`);
      if (!foljda.has(k) && foljda.size < 3 && ![...foljda.values()].some(x => x.sort === sort)) foljda.set(k, { sort, start: s.now, rader: [] });
      const fo = foljda.get(k);
      if (fo && !fo.slut) fo.rader.push(`${kl(s.now)} ${l ? `vid ${l.x.toFixed(1)},${l.y.toFixed(1)}${kand(Math.round(l.x), Math.round(l.y)) ? ' (ritas)' : ' (ritas inte: okänt land)'}` : 'ingen plats på kartan'} ${f.gar ?? ''} | ${radNamn(f.fran)} → ${radNamn(f.till)} | bär: ${barText(f)}${f.dagbok?.length ? ` | sist: ${f.dagbok[f.dagbok.length - 1]![1]}` : ''}`);
    }
    for (const sl of sallskapNu(vl)) {
      const l = sallskapLage(s, sl), k = `sl:${sl.id}`, sort = `sällskap (${RESMAL[sl.skal].namn.toLowerCase()})`;
      if (l) se(`sallskapkarta:${sl.skal}`);
      if (!foljda.has(k) && foljda.size < 3 && ![...foljda.values()].some(x => x.sort.startsWith('sällskap'))) foljda.set(k, { sort, start: s.now, rader: [] });
      const fo = foljda.get(k);
      if (fo && !fo.slut) fo.rader.push(`${kl(s.now)} ${sl.skede}${l ? ` vid ${l.x.toFixed(1)},${l.y.toFixed(1)}` : ''} | ${sl.medl.length} personer, ${sl.djur.length} djur${sl.fordon.length ? `, ${sl.fordon.join(' ')}` : ''} | packning: ${Object.entries(sl.pack).map(([a, b]) => `${a} ${b}`).join(', ') || 'inget'}${sl.dagbok.length ? ` | sist: ${sl.dagbok[sl.dagbok.length - 1]![1]}` : ''}`);
    }
    // de som följs och är borta har kommit fram (eller försvunnit)
    for (const [k, fo] of foljda) if (!fo.slut) {
      const finns = k.startsWith('fard:') ? (vl.farder ?? []).some(f => `fard:${f.id}` === k) : sallskapNu(vl).some(x => `sl:${x.id}` === k);
      if (!finns) { fo.slut = s.now; const sl = k.startsWith('sl:') ? vl.sallskap?.find(x => `sl:${x.id}` === k) : undefined; fo.rader.push(`${kl(s.now)} slut${sl ? ` (${sl.skede}); dagboken: ${sl.dagbok.map(x => x[1]).join(' · ')}` : ''}`); }
    }
  };
  const kl = (t: number) => `dygn ${((t - START) / DAY).toFixed(2)}`;
  dag(0);
  for (let d = 1; d <= dygn; d++) {
    const slut = START + d * DAY, sista = d > dygn - 10;
    let nastaTimme = s.now + HOUR;
    const v0 = varldMs;
    while (s.now < slut) {
      const t0 = performance.now(); step(s, BEAT); const dt = performance.now() - t0;
      stepMs += dt; if (sista) sistaStepMs += dt;
      if (s.now >= nastaTimme) { timme(); nastaTimme += HOUR; }
    }
    if (sista) sistaVarldMs += varldMs - v0;
    dag(d);
    if (bilddygn.includes(d)) writeFileSync(join(ut, `dag-${d}.json`), JSON.stringify({ t: s.now, delar: serializeParts(s) }));
    process.stderr.write(d % 10 ? '' : `${seed}:${d} `);
  }
  // (1) tidslinjen
  const fs = [...new Set(varldDagar.flatMap(x => Object.keys(x.farder)))].sort();
  writeFileSync(join(ut, 'tidslinje.tsv'), ['dygn\tbyar\tgått under\tgrundade\trövarläger\tutposter\thandelsläger\tledrutor\tbyggda platser\tsilvergruvor\tsilver kvar\tsällskap ute\t' + fs.map(k => `färder ${k}`).join('\t') + '\tanfall framme\thandelsfärder framme\tfolk\tstörsta byns andel',
    ...varldDagar.map(x => [x.d, x.byar, x.under, x.grundade, x.lager, x.utposter, x.handelslager, x.leder, x.byggda, x.gruvor, x.silver, x.sallskap, ...fs.map(k => x.farder[k] ?? 0), x.anfall, x.handel, x.folk, x.storstaAndel.toFixed(2)].join('\t'))].join('\n'));
  writeFileSync(join(ut, 'byar.tsv'), ['dygn\tnr\tby\tsort\tfolk\tmat i dygn\trikedom per person\ttekniker\ttro\tledare\trelation till huvudbyn\trelation i medel', ...byDagar.map(x => [x.d, x.nr, x.namn, x.sort, x.folk, x.matDygn, x.rikPer, x.tek, x.tro, x.ledare, x.relHuvud, x.relMedel].join('\t'))].join('\n'));
  // (2) rörelsen
  const dagar = [...new Set(handelser.map(h => h.d))].sort((a, b) => a - b);
  let tyst = 0, tystFran = 0, tystSista = 0;
  for (let k = 0, f0 = 0; k <= dagar.length; k++) { const d1 = dagar[k] ?? dygn, g = d1 - f0; if (g > tyst) { tyst = g; tystFran = f0; } if (d1 > dygn - PLAN && Math.min(g, d1 - (dygn - PLAN)) > tystSista) tystSista = Math.min(g, d1 - (dygn - PLAN)); f0 = d1; }
  const serier: [string, (x: VarldDag) => number][] = [['byar', x => x.byar], ['folk', x => x.folk], ['rövarläger', x => x.lager], ['utposter', x => x.utposter], ['ledrutor', x => x.leder], ['silver kvar', x => x.silver], ['färder ute', x => Object.values(x.farder).reduce((a, b) => a + b, 0)], ['anfall framme', x => x.anfall], ['handelsfärder framme', x => x.handel]];
  const plan = serier.map(([n, g]) => { const l = varldDagar.filter(x => x.d >= dygn - PLAN).map(g); return { n, plan: dygn > PLAN && l.length > 1 && Math.max(...l) === Math.min(...l), fran: l[0], till: l[l.length - 1] }; });
  const olikhet: Record<string, Record<string, number>> = {};
  for (const d of [30, 60, 90, dygn].filter((d, k, a) => d <= dygn && a.indexOf(d) === k)) olikhet[d] = olikhetVid(byDagar.filter(x => x.d === d), tekVid.get(d)!);
  const byRader = [...forra.keys()].map(nr => { const h = sistBy.get(nr); return `- ${radNamn(nr)}: ${h ? `senast dygn ${h.t} (${h.vad})` : 'inget hände'}`; });
  writeFileSync(join(ut, 'rorelse.md'), [`# Rörelsen i världen ${seed}`, '', `Den längsta tiden utan något nytt: ${tyst} dygn (från dygn ${tystFran}); de sista ${PLAN} dygnen: ${tystSista} dygn.`, '',
    '## Planat ut de sista 30 dygnen', ...plan.map(p => `- ${p.n}: ${p.plan ? `PLANAT UT (${p.till})` : `${p.fran} → ${p.till}`}`), '',
    '## Olikheten mellan byarna (folk: variationskoefficienten; tekniker: medelavståndet mellan två byars tekniker, 0–1; tro: andelen bypar med olika tro)', ...Object.entries(olikhet).map(([d, o]) => `- dygn ${d}: folk ${o.folk.toFixed(2)}, tekniker ${o.tek.toFixed(2)}, tro ${o.tro.toFixed(2)}`), '',
    '## Varje by: när något senast hände', ...byRader, '', '## Allt som hände, dygn för dygn', ...handelser.map(h => `- dygn ${h.d}: ${h.vad}`)].join('\n'));
  // (5) färderna
  writeFileSync(join(ut, 'farder.md'), [`# Färderna som följdes i världen ${seed}`, '', ...[...foljda.values()].flatMap(fo => [`## ${fo.sort}, från ${kl(fo.start)}${fo.slut ? ` till ${kl(fo.slut)} (${((fo.slut - fo.start) / DAY).toFixed(2)} dygn)` : ' (inte framme när körningen slutade)'}`, '', ...fo.rader, ''])].join('\n'));
  // gränserna i världen
  const sistaDag = varldDagar[varldDagar.length - 1]!, levande = [...fran].filter(nr => { const r = radNr(vl, nr); return r && (r.nr === vl.huvud || lever(vl, r)); }).length;
  const o30 = olikhet[30], oSlut = olikhet[dygn];
  const andel = stepMs > varldMs ? varldMs / (stepMs - varldMs) : 0, sistaAndel = sistaStepMs > sistaVarldMs ? sistaVarldMs / (sistaStepMs - sistaVarldMs) : 0;
  const granser = [
    { id: 'a', ok: levande >= VARLDGRANS.leverMin * fran.size, text: `${levande} av ${fran.size} byar från början lever` },
    { id: 'b', ok: tyst <= VARLDGRANS.tystMax && tystSista <= VARLDGRANS.tystMax, text: `längsta tiden utan något nytt ${tyst} dygn, de sista ${PLAN} dygnen ${tystSista}` },
    { id: 'c', ok: !o30 || !oSlut || (oSlut.folk >= o30.folk && oSlut.tek >= o30.tek && oSlut.tro >= o30.tro), text: o30 && oSlut ? `olikheten efter 30 → ${dygn} dygn: folk ${o30.folk.toFixed(2)} → ${oSlut.folk.toFixed(2)}, tekniker ${o30.tek.toFixed(2)} → ${oSlut.tek.toFixed(2)}, tro ${o30.tro.toFixed(2)} → ${oSlut.tro.toFixed(2)}` : 'för få dygn för att pröva' },
    { id: 'd', ok: Math.max(...varldDagar.map(x => x.storstaAndel)) <= VARLDGRANS.folkAndelMax, text: `den största byn hade som mest ${(100 * Math.max(...varldDagar.map(x => x.storstaAndel))).toFixed(0)} % av världens folk (i slutet ${(100 * sistaDag.storstaAndel).toFixed(0)} %)` },
    { id: 'f', ok: sistaAndel <= VARLDKOSTNAD.andel, text: `världens datortid ${(100 * andel).toFixed(2)} % av byns, de sista 10 dygnen ${(100 * sistaAndel).toFixed(2)} %` },
  ];
  const sticker = [...plan.filter(p => p.plan && p.till).map(p => `${p.n} har planat ut de sista ${PLAN} dygnen (${p.till})`),
    ...(tyst > VARLDGRANS.tystMax ? [`inget nytt i ${tyst} dygn från dygn ${tystFran}`] : []),
    ...[...forra.keys()].filter(nr => { const h = sistBy.get(nr); return dygn > PLAN && (!h || h.t < dygn - PLAN); }).map(nr => `${radNamn(nr)}: inget hänt ${sistBy.get(nr) ? `sedan dygn ${sistBy.get(nr)!.t}` : 'på hela tiden'}`)];
  const res: VarldUt = { seed, dygn, granser, sticker, stat: { ...vl.stat, ...Object.fromEntries(Object.entries(s.stat ?? {}).filter(([k]) => k.startsWith('notis_'))) }, syns: syn, kostnad: { andel, sista: sistaAndel }, olikhet };
  writeFileSync(join(ut, 'resultat.json'), JSON.stringify(res));
  console.log(JSON.stringify({ seed, granser: granser.map(g => `${g.id}:${g.ok ? 'ok' : 'RÖD'}`).join(' ') }));
}
function barText(f: RadFard) {
  const l: string[] = [];
  if (f.n) l.push(`${f.n} ${f.g}`); if (f.osald) l.push(`${f.osald} ${f.g} osålt`); if (f.silver) l.push(`${f.silver} silver`); if (f.hn) l.push(`${f.hn} ${f.h}`);
  if (f.pack) l.push(...Object.entries(f.pack).map(([k, n]) => `${k} ${n}`)); if (f.folk?.length) l.push(`folk: ${f.folk.join(', ')}`);
  return l.join(', ') || 'inget';
}
// olikheten mellan byarna en dag: folkets variationskoefficient, medelavståndet mellan två byars tekniker (Jaccard) och andelen
// bypar med olika tro
function olikhetVid(dag: ByDag[], tek: Map<number, Set<string>>) {
  const folk = dag.map(x => x.folk), m = folk.reduce((a, b) => a + b, 0) / Math.max(1, folk.length);
  const sd = Math.sqrt(folk.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, folk.length));
  let par = 0, avst = 0, tro = 0;
  for (let a = 0; a < dag.length; a++) for (let b = a + 1; b < dag.length; b++) {
    par++;
    const A = tek.get(dag[a]!.nr) ?? new Set(), B = tek.get(dag[b]!.nr) ?? new Set(), u = new Set([...A, ...B]).size;
    avst += u ? 1 - [...A].filter(x => B.has(x)).length / u : 0;
    if (dag[a]!.tro.split(' ')[0] !== dag[b]!.tro.split(' ')[0]) tro++;
  }
  return { folk: m ? sd / m : 0, tek: par ? avst / par : 0, tro: par ? tro / par : 0 };
}

// alla världar, täckningen, bilderna och LASMIG.md
async function huvud() {
  const arg = process.argv.slice(2), n = Number(arg[0] ?? 6), dygn = Number(arg[1] ?? 90);
  const froer = Array.from({ length: n }, (_, k) => FROER[k] ?? FROER[FROER.length - 1]! + 131 * (k - FROER.length + 1));
  const ut = resolve(arg[2] ?? `node_modules/.cache/varldgranska/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '')}`);
  mkdirSync(ut, { recursive: true });
  const t0 = Date.now();
  // en värld som redan är klar i mappen (resultat.json finns) körs inte om, så att ett avbrutet underlag fortsätter där det var
  const kor = await Promise.all(froer.map(f => existsSync(join(ut, `varld-${f}`, 'resultat.json')) ? { code: 0, out: `värld ${f}: klar sedan förut`, err: '' } : korSkript('varldgranska.ts', ['--varld', String(f), String(dygn), ut], {}, LAG_PRIO)));
  const res: VarldUt[] = [];
  kor.forEach((u, k) => { if (u.code) console.log(`värld ${froer[k]}: KRASCH ${u.err.slice(-500)}`); else { console.log(u.out.trim().split('\n').pop()); res.push(JSON.parse(readFileSync(join(ut, `varld-${froer[k]}`, 'resultat.json'), 'utf8'))); } });
  // (3) täckningen: varje rad i världens register, hur många gånger den hänt i varje värld och var den syntes
  const N = res.length, rad = (namn: string, hant: (r: VarldUt) => number, sett?: (r: VarldUt) => number) => {
    const h = res.map(hant), i = res.filter(r => hant(r) > 0).length, sy = sett ? res.reduce((a, r) => a + sett(r), 0) : undefined;
    return { namn, h, i, sy, ok: i >= VARLDGRANS.tackningMin * N && (sy === undefined || sy > 0) };
  };
  const st = (k: string) => (r: VarldUt) => r.stat[k] ?? 0, sy = (...k: string[]) => (r: VarldUt) => k.reduce((a, x) => a + (r.syns[x] ?? r.stat[x] ?? 0), 0);
  const delar = [
    { namn: 'PERIODRADER (inre: det syns genom det raden gör)', rader: [...new Set(PERIODRADER.map(r => r.namn))].map(k => rad(k, st('rad:' + k))) },
    { namn: 'KOHANDELSER (inre)', rader: Object.keys(KOHANDELSER).map(k => rad(k, st('ko:' + k))) },
    { namn: 'LANDMARKEN (syns: dygn med tecknet på kartan + dygn känd i byns ruta)', rader: LANDMARK_IDS.map(k => rad(`${k} (${LANDMARKEN[k].namn})`, st('plats:' + k), sy('karta:' + k, 'kand:' + k))) },
    { namn: 'RESMAL (syns: timmar med sällskapet på kartan)', rader: (Object.keys(RESMAL) as (keyof typeof RESMAL)[]).map(k => rad(`${k} (${RESMAL[k].namn})`, st('resmal:' + k), sy('sallskapkarta:' + k))) },
    { namn: 'BYHANDLINGAR (syns: timmar med färden på kartan + krönikans rader)', rader: Object.keys(BYHANDLINGAR).map(k => rad(k, st('byhandling:' + k), sy(...(HANDLING_SYNS[k]?.fard ?? []).map(f => 'fardkarta:' + f), ...(HANDLING_SYNS[k]?.kronika ?? []).map(x => 'kronika:' + x)))) },
    { namn: 'Krönikans slag (VARLDSHANDELSER)', rader: Object.keys(VARLDSHANDELSER).map(k => rad(k, st('kronika:' + k))) },
    { namn: 'Notiserna (NOTISER, i huvudbyn)', rader: Object.keys(NOTISER).map(k => rad(k, st('notis_' + k))) }, // också de som aldrig kom, med ✗ (steg 16.1.115)
  ];
  const tackRader = (d: typeof delar[number]) => [`## ${d.namn}`, '', `| rad | ${froer.slice(0, N).join(' | ')} | världar | syns |`, `|---|${'---|'.repeat(N)}---|---|`, ...d.rader.map(r => `| ${r.ok ? '' : '✗ '}${r.namn} | ${r.h.join(' | ')} | ${r.i}/${N} | ${r.sy ?? '–'} |`), ''];
  writeFileSync(join(ut, 'tackning.md'), [`# Täckningen: hur många gånger varje rad i världens register hänt i varje värld, och var det syntes`, '', 'Räknat i världens statistik när det händer (vl.stat, steg 15.7.2), också under förhistorien. ✗: händer i färre än hälften av världarna, eller syns inte någonstans.', '', ...delar.flatMap(tackRader)].join('\n'));
  // gränserna, prövade av underlaget
  const ejTack = delar.slice(0, 5).flatMap(d => d.rader.filter(r => !r.ok).map(r => `${d.namn.split(' ')[0]}: ${r.namn} (${r.i}/${N} världar${r.sy === 0 ? ', syns aldrig' : ''})`));
  const gr = ['a', 'b', 'c', 'd', 'f'].map(id => ({ id, rod: res.filter(r => !r.granser.find(g => g.id === id)!.ok) }));
  const GRANSTEXT: Record<string, string> = { a: 'minst hälften av byarna från början lever', b: `något nytt minst var ${VARLDGRANS.tystMax}:e dygn, också de sista 30`, c: 'byarna blir inte lika varandra', d: 'ingen by har mer än en fjärdedel av världens folk', e: 'varje rad i världens register händer i de flesta världarna och syns', f: `världens datortid under ${100 * VARLDKOSTNAD.andel} % av byns` };
  const granser = [...gr.map(g => `- ${g.rod.length ? 'RÖD' : 'grön'} (${g.id}) ${GRANSTEXT[g.id]}${g.rod.length ? `: ${g.rod.map(r => `värld ${r.seed}: ${r.granser.find(x => x.id === g.id)!.text}`).join('; ')}` : ''}`), `- ${ejTack.length ? 'RÖD' : 'grön'} (e) ${GRANSTEXT.e}${ejTack.length ? `: ${ejTack.length} rader, se nedan` : ''}`];
  // (4) bilderna
  let bilder = 'inga bilder (UTAN_BILDER=1)';
  if (!process.env.UTAN_BILDER) {
    spawnSync('node', ['build.mjs'], { stdio: 'inherit' });
    const b = spawnSync('npx', ['tsx', 'src/test/varldbilder.ts', ut, ...froer.slice(0, N).map(String)], { encoding: 'utf8', maxBuffer: 1 << 26 });
    writeFileSync(join(ut, 'form.txt'), (b.stdout ?? '') + (b.stderr ?? ''));
    console.log((b.stdout ?? '').split('\n').filter(x => x.startsWith('Bilderna') || x.startsWith('LARM')).join('\n') + (b.status ? `\nvarldbilder: felkod ${b.status} ${(b.stderr ?? '').slice(-300)}` : ''));
    bilder = 'bilder/: oversikt-*.png (översiktsbilderna: varje värld och dygn, kring huvudbyn och hela), varld-<frö>/ (alla bilder i full storlek), form.txt (formvakterna, och vilka bilder de larmat om)';
  }
  // handeln och anfallen i egna världar
  for (const [fil, skr] of [['handel.txt', 'radhandel.ts'], ['anfall.txt', 'radanfall.ts']] as const) {
    const u = spawnSync('npx', ['tsx', `src/test/${skr}`, String(Math.max(4, N)), String(Math.min(dygn, 35))], { encoding: 'utf8', maxBuffer: 1 << 26 });
    writeFileSync(join(ut, fil), (u.stdout ?? '') + (u.status ? `\nKRASCH ${(u.stderr ?? '').slice(-500)}` : ''));
  }
  const sticker = res.flatMap(r => r.sticker.map(x => `- värld ${r.seed}: ${x}`));
  writeFileSync(join(ut, 'LASMIG.md'), [`# Världsgranskningens underlag (steg 15.7.2)`, '', `${N} världar (${froer.slice(0, N).join(', ')}) i ${dygn} dygn (${dygn} år i spelet), med förhistorien och huvudbyns slag, skapat ${new Date().toISOString().slice(0, 16)}.`, '',
    '## Världens gränser (prövade av underlaget)', ...granser, '', '## Det som sticker ut', ...(ejTack.length ? ['Rader i världens register som inte händer i de flesta världarna eller aldrig syns:', ...ejTack.map(x => `- ${x}`)] : []), ...sticker, '',
    '## Filerna', '- tackning.md: (3) täckningen, varje rad i världens register per värld och var den syntes',
    ...froer.slice(0, N).map(f => `- varld-${f}/: tidslinje.tsv (1, världen dygn för dygn), byar.tsv (1, varje by dygn för dygn), rorelse.md (2, rörelsen, platta tal och olikheten), farder.md (5, tre färder från start till mål), dag-*.json (byn och världen sparade för bilderna)`),
    `- ${bilder}`, '- handel.txt och anfall.txt: handeln och anfallen mellan byarna i egna världar utan förhistoria (npm run radhandel och radanfall)', '',
    'Läsarna letar efter det som är fel i världen, inte det som är slump: en värld som stannar av, ett system som aldrig syns, en karta som ritar fel, en färd som går orimligt (.claude/workflows/varldgranska.js).'].join('\n'));
  console.log(`Underlaget: ${ut} (${Math.round((Date.now() - t0) / 1000)} s)`);
}
