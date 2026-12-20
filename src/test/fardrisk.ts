// npm run fardrisk -- [frö …] (fröna 5, 6 och 7 om inget anges; förhistorien 400 år, FORHIST.ar): världens färder i förhistorien
// mot risken byn räknade med (steg 15.2.14, Flera samhällen: Packningen i tal). När en färd ger sig av räknas fardRisk som byn
// väger den i byVal (byhandling.ts), och varje död på vägen skrivs med orsaken och om färden var på väg dit, nere i gruvan eller
// hem. Utskriften: färderna och de döda per sort och per väntad risk (0, under 10 %, 10–50 %, över 50 %), och de döda färderna med
// risken 0: var de dog och hur många dygn efter avfärden. VISA=n skriver de n första döda färderna med risken 0 timme för timme
// (SORT=gava och ORSAK=torst väljer bland dem). Inget i spelet ändras; mätningen sätts med FARDMATT i fardresa.ts.
import './utc';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const FIL = fileURLToPath(import.meta.url);
type Fard = { sort: string; risk: number; n: number; dog: number; dod: [string, string, number][]; t0: number; plan?: string; slut?: string; tl?: string[]; rut?: string };

if (process.argv[2] === '--en') {
  process.env.BALANS = [process.env.BALANS, 'forhist.ar=400'].filter(Boolean).join(',');
  const SIM = await import('../sim');
  const { FARDMATT, fardRisk } = await import('../sim/fardresa');
  const { radNr } = await import('../sim/radtal');
  const { radLedare, fastEgenskaper } = await import('../sim/radperson');
  const { START } = await import('./kor');
  const ut = new Map<number, Fard>();
  FARDMATT.ut = (s, vl, f) => {
    const r = radNr(vl, f.fran), mal = SIM.fardDit(vl, f), n = SIM.fardAntal(f, SIM.BYHANDLING.barare);
    if (!r || !mal) return;
    const l = radLedare(r), e = l ? fastEgenskaper(l) : undefined, marg = e ? SIM.margAv(e.flit, e.mod) : SIM.RESA.margMitt;
    let dbg = '';
    if (process.env.VISA) FARDMATT.risk = (s2, o) => { const r = SIM.vattenLangsVagen(s2, { ...o, forlust: 0, matForlust: 0 }); const ut1 = SIM.vattenLangsVagen(s2, { ...o, forlust: 0, matForlust: 0, hem: false, stanna: 0 }), v = SIM.varldMark(s2)!, kk = SIM.kostnader(s2.varld!, v, 'fots'); dbg = `dit ${(ut1.tim / 24).toFixed(2)} dygn [${o.rutor.map(i => kk[i]!.toFixed(1)).join(',')}] frusen ${s2.varld!.frusen ? 1 : 0}, rutor ${o.rutor.length} kost ${o.rutor.slice(1).reduce((a, i) => a + kk[i]!, 0).toFixed(1)} gpd ${SIM.VARLD.gangPerDygn} stanna ${o.stanna} t0 ${new Date(o.t0).toISOString().slice(5, 16)}; skattning: ${(r.tim / 24).toFixed(2)} dygn, mat ${o.matHall?.map(x => x.map(y => +y.toFixed(1)).join('/')).join(' ')}, fart ${o.fart.toFixed(2)}, skada ${r.skada.toFixed(2)}`; };
    const risk = fardRisk(s, vl, r, mal, n, f.flytt ? { hem: false, mat: false, gang: f.gang, fs: SIM.fardsattAv(f) } : { fs: SIM.fardsattAv(f), nere: f.gruva ? f.nere ?? 0 : 0, marg }).dod;
    const v = SIM.varldMark(s), a = SIM.byPlats(vl, f.fran), vd = process.env.VISA && v && a ? SIM.vagDygn(s, a.y * v.w + a.x, mal.y * v.w + mal.x) : undefined;
    const tim = (x: number) => new Date(x).toISOString().slice(5, 16);
    ut.set(f.id, { sort: SIM.fardSort(f), risk, n, dog: 0, dod: [], t0: f.t0, plan: `risk ${risk.toFixed(3)} ${dbg} t0 ${tim(f.t0)} vid ${tim(s.now)}, väg ${vd?.dygn.toFixed(2)} dygn, torr ${vd?.torr.toFixed(2)}, slut ${vd?.slut.toFixed(2)}, pack ${JSON.stringify(f.pack)}, gruva ${f.nere ?? '-'}` });
  };
  if (process.env.VISA) FARDMATT.steg = (_s, _vl, f, t) => {
    const x = ut.get(f.id); if (!x) return;
    if (!x.rut && f.vg) { const v = SIM.varldMark(_s)!, r = SIM.vagRutor(f.vg.vag as never, v.w), k = SIM.kostnader(_vl, v, 'fots'); x.rut = `verklig väg ${r.length} rutor kost ${r.slice(1).reduce((a, i) => a + k[i]!, 0).toFixed(1)} [${r.map(i => k[i]!.toFixed(1)).join(',')}] frusen ${_vl.frusen ? 1 : 0} ${new Date(t).toISOString().slice(5, 16)}`; }
    if (Math.floor(t / SIM.HOUR) % 3) return;
    const tl = x.tl ??= []; const key = Math.floor(t / SIM.HOUR); if (tl.length && tl[tl.length - 1]!.startsWith(`${key}|`)) return;
    const mat = ['kott', 'torrkott', 'bar', 'svamp', 'fisk'].reduce((a, k) => a + (f.pack?.[k] ?? 0), 0), b = f.behov;
    tl.push(`${key}|${((t - x.t0) / SIM.DAY).toFixed(2)}d ${new Date(t).toISOString().slice(11, 13)}h ${f.gar ?? '-'} p${f.vg?.pos} mat${mat} m${b?.matt.toFixed(2)} v${b?.vatska.toFixed(2)} o${b?.ork.toFixed(2)} h${(f.halsa ?? 1).toFixed(2)} vatten${SIM.rutaVid(_s, f.vg?.ruta).vatten ? 1 : 0} g${(f.vg?.gang ?? 0).toFixed(2)} fl${(f.vg?.forlorat ?? 0).toFixed(1)} k${(() => { const v = SIM.varldMark(_s)!, r = f.vg ? SIM.vagRutor(f.vg.vag as never, v.w) : []; const k = SIM.kostnader(_vl, v, 'fots'); return r[(f.vg?.pos ?? 0) + 1] !== undefined ? (k[r[(f.vg?.pos ?? 0) + 1]!]!).toFixed(2) : '-'; })()} l${SIM.isLight(t) ? 1 : 0}`);
  };
  FARDMATT.dor = (_s, _vl, f, n, orsak, t) => {
    const x = ut.get(f.id); if (!x) return;
    x.dog += n; x.dod.push([orsak, f.gar ?? (f.gruva ? 'nere' : '?'), (t - x.t0) / SIM.DAY]);
    x.slut = `död ${new Date(t).toISOString().slice(5, 16)}, pack ${JSON.stringify(f.pack)}, behov ${JSON.stringify(f.behov)}, pos ${f.vg?.pos}/${f.vg ? SIM.vagRutor(f.vg.vag as never, SIM.varldMark(_s)!.w).length : '-'}, leta ${f.letaHel ? 'ja' : 'nej'}, gar ${f.gar}, dagbok ${JSON.stringify((f.dagbok ?? []).map(d => [((d[0] - x.t0) / SIM.DAY).toFixed(2), d[1]]))}, t1 ${f.t1 ? ((f.t1 - x.t0) / SIM.DAY).toFixed(2) : '-'}`;
  };
  const s = SIM.createState(Number(process.argv[3]), START);
  if (process.env.STAT) console.error(Object.entries(s.stat ?? {}).filter(([k]) => /^(resa|fard) /.test(k)).map(([k, v]) => `${k} ${Math.round(v)}`).join('\n'));
  console.log(JSON.stringify([...ut.values()]));
} else {
  const fron = process.argv.slice(2).length ? process.argv.slice(2) : ['5', '6', '7'];
  console.error(`Världens färder i förhistorien (400 år), fröna ${fron.join(', ')}`);
  const svar = (await Promise.all(fron.map(f => new Promise<Fard[]>((ok, fel) => {
    const p = spawn(process.execPath, [...process.execArgv, FIL, '--en', f], { stdio: ['ignore', 'pipe', 'inherit'] });
    let txt = ''; p.stdout.on('data', d => { txt += d; });
    p.on('close', c => { if (c) fel(new Error(`frö ${f}: felkod ${c}`)); else { process.stderr.write('.'); ok(JSON.parse(txt.trim().split('\n').pop()!)); } });
  })))).flat();
  process.stderr.write('\n');
  const kl = (r: number) => r <= 1e-9 ? 'risk 0' : r < 0.1 ? 'under 10 %' : r <= 0.5 ? '10–50 %' : 'över 50 %';
  const pr = (x: number, n: number) => n ? `${(100 * x / n).toFixed(1).replace('.', ',')} %` : '–';
  const rad = (namn: string, l: Fard[]) => { const d = l.filter(f => f.dog > 0); console.log(`${namn.padEnd(12)} ${String(l.length).padStart(6)} färder  ${String(d.length).padStart(5)} med döda (${pr(d.length, l.length).padStart(7)})  ${String(l.reduce((a, f) => a + f.dog, 0)).padStart(5)} döda av ${l.reduce((a, f) => a + f.n, 0)}`); };
  console.log('Per sort:'); for (const s of [...new Set(svar.map(f => f.sort))].sort()) rad(s, svar.filter(f => f.sort === s));
  rad('alla', svar);
  console.log('Per väntad risk:'); for (const k of ['risk 0', 'under 10 %', '10–50 %', 'över 50 %']) rad(k, svar.filter(f => kl(f.risk) === k));
  const noll = svar.filter(f => f.risk <= 1e-9 && f.dog > 0 && (!process.env.ORSAK || f.dod.some(d => d[0] === process.env.ORSAK)) && (!process.env.SORT || f.sort === process.env.SORT)), var_ = new Map<string, number>();
  for (const f of noll) for (const [o, g] of f.dod) var_.set(`${o} ${g}`, (var_.get(`${o} ${g}`) ?? 0) + 1);
  console.log(`De döda med risken 0 (orsak, var): ${[...var_].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  console.log(`  dygn från avfärden till döden: ${noll.flatMap(f => f.dod.map(d => d[2].toFixed(1))).slice(0, 30).join(' ')}`);
  if (process.env.VISA) for (const f of noll.slice(0, Number(process.env.VISA))) console.log(`\n${f.sort} n ${f.n}: ${f.plan}\n  ${f.rut}\n  ${f.slut}\n  ${(f.tl ?? []).map(x => x.split('|')[1]).join('\n  ')}`);
  const mitt = svar.filter(f => f.risk > 0.1), ms = new Map<string, number>(); for (const f of mitt) ms.set(f.sort, (ms.get(f.sort) ?? 0) + 1);
  console.log(`Färderna med väntad död över 10 %: ${[...ms].map(([k, v]) => `${k} ${v}`).join(', ') || 'inga'}`);
  const hog = svar.filter(f => f.risk > 0.5), hs = new Map<string, number>(); for (const f of hog) hs.set(f.sort, (hs.get(f.sort) ?? 0) + 1);
  console.log(`Färderna med väntad död över 50 %: ${[...hs].map(([k, v]) => `${k} ${v}`).join(', ') || 'inga'}`);
}
