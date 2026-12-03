// följer fångar i en sparad testby: fall A (dömd bybo, normal), B (dömd bybo med farlig hunger), C (rövare tagen i strid)
import '/home/user/wf-fange/src/test/svensktid';
import * as SIM from '/home/user/wf-fange/src/sim';
import { lasBy } from '/home/user/wf-fange/src/test/delby';
import { medHus, rovarGang } from '/home/user/wf-fange/src/test/scenarier/hjalp';
import { BEAT } from '/home/user/wf-fange/src/test/kor';
const [fil, fall, timArg] = process.argv.slice(2);
const s = lasBy('/home/user/wf-fange/test/facit-byar/' + fil + '.json.gz');
const tim = Number(timArg ?? 6);
const f2 = (x: number) => x.toFixed(2);
const tid = (t: number) => new Date(t).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' });
// ett fängelse
const h = SIM.housesOf(s).filter(x => x.klar && x.fn === 'forrad').slice(-1)[0];
h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
console.log(`By ${fil}, ${tid(s.now)}, fängelse hus ${h.id} klart=${SIM.fangelseKlart(s, h)} rutor inne=${SIM.gridOf(s).rooms.filter(r => r.hus === h.id).flatMap(r => r.tiles).length} ledigt=${!!SIM.fangelseLedigt(s)}`);
if (process.env.DAG) { const mal = new Date(s.now); while (Number(new Date(s.now).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit' })) !== Number(process.env.DAG)) SIM.step(s, 60); console.log('  stegat till ' + tid(s.now) + ' ljust=' + SIM.isLight(s.now)); }
const st0 = { ...(s.stat ?? {}) };
let fangar: SIM.Person[] = [];
const l = s.styre?.ledare !== undefined ? SIM.byId(s, s.styre.ledare) : undefined;
if (fall === 'A' || fall === 'B') {
  const kand = SIM.living(s).filter(p => !p.gast && p !== l && SIM.ageOf(p, s.now) >= SIM.ALDER.vuxen && SIM.kanGa(p));
  const u = (p: SIM.Person) => (SIM.stat(p, 'mod', s.now) - 10) * SIM.FANG.modV + (1 - SIM.moodOf(p, s.now)) * SIM.FANG.humorV;
  const q = kand.sort((a, b) => u(a) - u(b))[0]!; // den som troligast sitter kvar
  SIM.satt(s, q, h, 'Dömd i provet', s.now + 2 * SIM.DAY, true); q.fange!.av = l?.id;
  if (fall === 'B') { q.hunger = 0.02; }
  fangar = [q];
} else if (fall === 'C') {
  for (const c of SIM.klanerOf(s)) c.inst = -60;
  s.seder.v.fejd = -1;
  const z = SIM.zoneOf(s)!; const f = rovarGang(s, 2, { x: z.x + z.w / 2 + 10, y: z.y + z.h / 2 }, { anfaller: true });
  for (const id of f.folk) { const r = s.people.find(q => q.id === id)!; r.pot.mod = 3; }
}
const sedd = new Map<number, { tasks: number; acts: Record<string, number>; inne: number; ute: number; minH: number; minT: number; minW: number; forst?: number; slut?: string; senast?: SIM.Task; perTim: number[] }>();
const SL = Number(process.env.SLAG ?? 10); const stegPerTim = Math.round(3600 / SL);
let n = 0, maxIn = 0;
const statDiff = () => Object.entries(s.stat ?? {}).filter(([k, v]) => /fange|fangelse|rymning|bar mat|eld at|dorr_sonder|kartStrid|straff_9|fangvakt/.test(k) && v !== (st0[k] ?? 0)).map(([k, v]) => `${k}=${(v as number) - (st0[k] as number ?? 0)}`).join(' ');
for (let i = 0; i < tim * stegPerTim; i++) {
  if (process.env.SVALT) for (const p of fangar) if (p.fange) p.hunger = 0.02;
  SIM.step(s, SL); n++;
  for (const p of s.people) if (p.fange && !fangar.includes(p)) fangar.push(p);
  maxIn = Math.max(maxIn, SIM.fangar(s).length);
  for (const p of fangar) {
    const r = sedd.get(p.id) ?? { morkt: [] as number[], tasks: 0, acts: {}, inne: 0, ute: 0, minH: 1, minT: 1, minW: 1, perTim: [] };
    sedd.set(p.id, r);
    if (p.died !== undefined) { r.slut ??= `död ${tid(p.died)}`; continue; }
    if (!p.fange) { r.slut ??= `fri ${tid(s.now)} (${p.task?.act})`; continue; }
    r.forst ??= s.now;
    if (p.task && p.task !== r.senast) { r.tasks++; r.acts[p.task.act] = (r.acts[p.task.act] ?? 0) + 1; r.senast = p.task; const ti = Math.floor(i / stegPerTim); r.perTim[ti] = (r.perTim[ti] ?? 0) + 1; }
    { const ti = Math.floor(i / stegPerTim); ((r as any).bits ??= [])[ti] = (((r as any).bits[ti] ?? 0) | SIM.farligaBehov(p)); ((r as any).toa ??= [])[ti] = Math.min((r as any).toa[ti] ?? 1, p.toa); }
    if (!SIM.isLight(s.now)) { const ti = Math.floor(i / stegPerTim); (r as any).morkt[ti] = ((r as any).morkt[ti] ?? 0) + 1; }
    if (SIM.roomAt(s, Math.floor(p.x), Math.floor(p.y))?.hus === p.fange.hus) r.inne++; else { r.ute++; if (r.ute % 20 === 1) console.log(`    UTE ${tid(s.now)} ${p.task?.act}/${p.task?.phase} why=${p.task?.why} pos ${p.x.toFixed(1)},${p.y.toFixed(1)} rum ${SIM.roomAt(s, Math.floor(p.x), Math.floor(p.y))?.hus} sex ${p.sex} foder ${!!p.foder} gravid ${JSON.stringify((p as any).gravid ?? (p as any).preg ?? null)}`); }
    if (process.env.SPAR && r.tasks <= 40 && p.task === r.senast && !(r as any).sp?.has(p.task)) { ((r as any).sp ??= new Set()).add(p.task); console.log(`    ${tid(s.now)} ${p.task!.act}/${p.task!.phase} nod=${p.task!.nod} farliga=${SIM.farligaBehov(p)} hunger ${f2(p.hunger)} why=${p.task!.why} humör ${f2(SIM.moodOf(p, s.now))} mod ${f2(SIM.stat(p, "mod", s.now))} utVilja ${f2(SIM.utVilja(s, p))} brinner ${SIM.fangelseKrok.brinner(s, p.x, p.y)} tankar ${(p.thoughts ?? []).map(x => x.text + ":" + f2(x.v)).join(",")}`); }
    r.minH = Math.min(r.minH, p.hunger); r.minT = Math.min(r.minT, p.torst); r.minW = Math.min(r.minW, p.warm);
  }
}
console.log(`Efter ${tim} timmar (${tid(s.now)}), slag ${SL}s, ${n} slag. Mest fångar samtidigt ${maxIn}`);
for (const p of fangar) {
  const r = sedd.get(p.id)!;
  console.log(`  ${p.name} (${p.gast ? 'gäst ' + p.gast.sort : 'bybo'}) varför="${p.fange?.varfor ?? '-'}" inne ${r.inne} slag, ute ${r.ute} slag; uppgifter ${r.tasks} ${JSON.stringify(r.acts)}; per timme ${JSON.stringify(Array.from(r.perTim, x => x ?? 0))}; farliga bitar per timme ${JSON.stringify(Array.from((r as any).bits ?? [], (x: any) => x ?? 0))}; min toa per timme ${JSON.stringify(Array.from((r as any).toa ?? [], (x: any) => (x ?? 1).toFixed(2)))}; mörka slag per timme ${JSON.stringify(Array.from((r as any).morkt, (x: any) => x ?? 0))}; min hunger ${f2(r.minH)} törst ${f2(r.minT)} värme ${f2(r.minW)}; nu hunger ${f2(p.hunger)} törst ${f2(p.torst)} humör ${f2(SIM.moodOf(p, s.now))} utVilja ${p.fange ? f2(SIM.utVilja(s, p)) : '-'}; ${r.slut ?? 'sitter kvar'}; till ${p.fange?.till ? tid(p.fange.till) : '-'}; gast ${p.gast ? JSON.stringify({ tagen: p.gast.tagen, vald: p.gast.vald, losen: p.gast.losen, utan: p.gast.utan, fas: p.gast.fas }) : '-'}`);
}
console.log('  stat: ' + statDiff());
const vakt = s.people.filter(p => p.task?.act === 'fangvakt').length;
console.log(`  vakter nu ${vakt}, fångar i fängelset nu ${SIM.fangar(s).length}`);
console.log('  logg: ' + (s.log ?? []).filter((e: any) => /fängelse|fånge|rymde|lösen|släppt/i.test(e.text ?? e.t ?? '')).slice(-8).map((e: any) => e.text ?? e.t).join(' | '));
