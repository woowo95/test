// en rövare tas till fånga (som scenariot fangar) och följs; med BALANS=fangelse.bryt=0 vill hen alltid ut
import '/home/user/wf-fange/src/test/svensktid';
import * as SIM from '/home/user/wf-fange/src/sim';
import { medHus, rovarGang, klockan, korTills } from '/home/user/wf-fange/src/test/scenarier/hjalp';
import { START } from '/home/user/wf-fange/src/test/kor';
const s = SIM.createState(1, START); klockan(s, 10); medHus(s);
for (const c of SIM.klanerOf(s)) c.inst = -60;
s.seder.v.fejd = -1;
const h = SIM.housesOf(s)[0]; h.fn = 'fangelse'; SIM.fangelseDorr(s, h)!.dorr = 'tradorr'; SIM.touch(s);
const z = SIM.zoneOf(s)!, f = rovarGang(s, 1, { x: z.x + z.w / 2 + 10, y: z.y + z.h / 2 }, { anfaller: true });
for (const id of f.folk) { const r = s.people.find(q => q.id === id)!; r.pot.mod = 3; }
korTills(s, () => (s.stat?.fange_tagen ?? 0) > 0 || (s.stat?.kartStridSlut ?? 0) > 0 && !SIM.kartStrider(s).length && !(s.rovare?.folk.length), 6 * 3600);
const q = SIM.gasterNu(s, 'fange').find(x => x.fange);
console.log('tagen', s.stat?.fange_tagen, 'gav', s.stat?.fange_gav, 'fånge', q?.name);
if (!q) process.exit(0);
const tid = (t: number) => new Date(t).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' });
const b0 = s.stat?.fangelse_bryter ?? 0; let n = 0, inneT: number | undefined, sonder: number | undefined, last: SIM.Task | undefined, nTask = 0;
const acts: Record<string, number> = {};
for (let i = 0; i < 6 * 360; i++) {
  SIM.step(s, 10); n++;
  if (!inneT && SIM.roomAt(s, Math.floor(q.x), Math.floor(q.y))?.hus === h.id) inneT = s.now;
  if (q.task !== last) { if (process.env.SPAR && nTask < 30) console.log(`  ${tid(s.now)} ${q.task?.act}/${q.task?.phase} until ${q.task ? tid(q.task.until) : '-'} utVilja ${q.fange ? SIM.utVilja(s, q).toFixed(2) : '-'} vakter ${q.fange ? SIM.vakterVid(s, q.fange.hus).length : '-'} stoppad ${s.stat?.fangelse_stoppad ?? 0} slagsmål/strider ${s.stat?.kartStrid ?? 0} inne ${SIM.roomAt(s, Math.floor(q.x), Math.floor(q.y))?.hus === h.id}`); last = q.task; nTask++; if (q.task) acts[q.task.act] = (acts[q.task.act] ?? 0) + 1; }
  if (sonder === undefined && !SIM.fangelseDorr(s, h)?.dorr) sonder = s.now;
}
console.log(`inne ${inneT ? tid(inneT) : '-'}; 6 timmar till ${tid(s.now)}: fangelse_bryter ${(s.stat?.fangelse_bryter ?? 0) - b0}, uppgifter ${nTask} ${JSON.stringify(acts)}, dörren sönder ${sonder ? tid(sonder) : 'aldrig'}, rymning ${s.stat?.rymning ?? 0}, fortfarande fånge ${!!q.fange}, utVilja ${q.fange ? SIM.utVilja(s, q).toFixed(2) : '-'}, hunger ${q.hunger.toFixed(2)} törst ${q.torst.toFixed(2)} vald ${q.gast?.vald} val ${Object.entries(s.stat ?? {}).filter(([k]) => k.startsWith('fange_')).map(([k, v]) => k + '=' + v).join(' ')}`);
console.log('logg: ' + (s.log ?? []).filter((e: any) => /fängelse|fånge|rymde/i.test(e.text ?? '')).slice(-5).map((e: any) => e.text).join(' | '));
